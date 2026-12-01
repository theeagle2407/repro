import { CHAIN, addressOf } from './package.mjs';
const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });
const rounds = 600000;
const exact = (o, fields) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === fields.length && fields.every(k => Object.hasOwn(o, k));
const b64 = b => btoa(String.fromCharCode(...b));
function bytes(s, min, max = min) { if (typeof s !== 'string' || s.length > Math.ceil(max / 3) * 4 || !/^([A-Za-z0-9+/]+={0,2})$/.test(s))
    throw Error('Invalid identity backup.'); const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); if (b.length < min || b.length > max || b64(b) !== s)
    throw Error('Invalid identity backup.'); return b; }
function secret(s) { if (typeof s !== 'string' || s.length > 300 || !/^([a-z]+ ){23}[a-z]+$/.test(s))
    throw Error('Invalid dedicated identity.'); return s; }
function password(p) { if (typeof p !== 'string' || p.length < 12 || p.length > 256)
    throw Error('Use a password of 12–256 characters.'); return p; }
async function key(p, salt) { const k = await crypto.subtle.importKey('raw', enc.encode(password(p)), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: rounds, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
const aad = address => enc.encode(`repro.identity.v1:${CHAIN}:${address}`);
export async function protectIdentity(mnemonic, address, p) { secret(mnemonic); addressOf(address); const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const k = await key(p, salt); const clear = enc.encode(mnemonic); try {
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(address) }, k, clear);
    return { schema: 'repro.identity.v1', chainId: CHAIN, address, kdf: 'PBKDF2-SHA256', iterations: rounds, salt: b64(salt), iv: b64(iv), ciphertext: b64(new Uint8Array(ciphertext)) };
}
finally {
    clear.fill(0);
} }
export async function unprotectIdentity(o, p) { if (!exact(o, ['schema', 'chainId', 'address', 'kdf', 'iterations', 'salt', 'iv', 'ciphertext']) || o.schema !== 'repro.identity.v1' || o.chainId !== CHAIN || o.kdf !== 'PBKDF2-SHA256' || o.iterations !== rounds)
    throw Error('Invalid identity backup.'); addressOf(o.address); const salt = bytes(o.salt, 16), iv = bytes(o.iv, 12), ciphertext = bytes(o.ciphertext, 40, 316); const k = await key(p, salt); let clear; try {
    clear = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad(o.address) }, k, ciphertext));
    return { address: o.address, mnemonic: secret(dec.decode(clear)) };
}
catch {
    throw Error('Unable to unlock identity: incorrect password or modified backup.');
}
finally {
    clear?.fill(0);
} }
