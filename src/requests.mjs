import { CHAIN, addressOf } from './package.mjs';
export const MAX_REQUEST = 16 * 1024;
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o, k));
const hex64 = s => typeof s === 'string' && /^[a-fA-F0-9]{64}$/.test(s);
const b64 = (s, n) => { if (typeof s !== 'string' || s.length > Math.ceil(n / 3) * 4 || !(/^[A-Za-z0-9+/]+={0,2}$/).test(s))
    return false; try {
    return atob(s).length === n;
}
catch {
    return false;
} };
// Only the documented public QoreSeal v1 card fields may enter a share link.
export function publicCard(card) { const fail = () => { throw Error('Choose a signed public QoreSeal v1 recipient card, not a recovery file.'); }; if (!exact(card, ['version', 'chainId', 'address', 'mlkemKeySha3', 'x25519PublicKey', 'issuedAt', 'signature']) || card.version !== 1 || card.chainId !== CHAIN || !hex64(card.mlkemKeySha3) || !hex64(card.x25519PublicKey) || typeof card.issuedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(card.issuedAt))
    fail(); addressOf(card.address); const s = card.signature; if (!exact(s, ['signatureType', 'classical', 'pq']) || s.signatureType !== 'ml-dsa-87-hybrid' || !exact(s.classical, ['keyType', 'publicKey', 'signature']) || s.classical.keyType !== 'secp256k1' || !b64(s.classical.publicKey, 33) || !b64(s.classical.signature, 64) || !exact(s.pq, ['algorithmId', 'signature']) || s.pq.algorithmId !== 1 || !b64(s.pq.signature, 4627))
    fail(); return JSON.parse(JSON.stringify(card)); }
export function makeRequest(card) { const c = publicCard(card); return { schema: 'repro.request.v1', card: c }; }
export function validateRequest(r) { if (!exact(r, ['schema', 'card']) || r.schema !== 'repro.request.v1')
    throw Error('Invalid support request.'); return makeRequest(r.card); }
export function requestFragment(r) { const data = JSON.stringify(validateRequest(r)); return '#request=' + btoa(data).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export function parseRequestFragment(hash) { if (typeof hash !== 'string' || !hash.startsWith('#request=') || hash.length > MAX_REQUEST || !/^#request=[A-Za-z0-9_-]+$/.test(hash))
    throw Error('Invalid support request link.'); return validateRequest(JSON.parse(atob(hash.slice(9).replace(/-/g, '+').replace(/_/g, '/')))); }
