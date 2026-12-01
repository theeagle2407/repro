import { CHAIN, addressOf } from './package.mjs';
export const STORAGE_KEY = 'repro.encrypted-identity.v1';
// Only the encrypted backup is persisted, never the password or unlocked key material.
export function checkedBackup(o) { const fields = ['schema', 'chainId', 'address', 'kdf', 'iterations', 'salt', 'iv', 'ciphertext']; if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).length !== fields.length || !fields.every(k => Object.hasOwn(o, k)) || o.schema !== 'repro.identity.v1' || o.chainId !== CHAIN || o.kdf !== 'PBKDF2-SHA256' || o.iterations !== 600000)
    throw Error('Invalid encrypted identity backup.'); addressOf(o.address); for (const [k, min, max] of [['salt', 16, 16], ['iv', 12, 12], ['ciphertext', 40, 316]]) {
    const v = o[k];
    if (typeof v !== 'string' || v.length > Math.ceil(max / 3) * 4 || !/^([A-Za-z0-9+/]+={0,2})$/.test(v))
        throw Error('Invalid encrypted identity backup.');
    const b = atob(v);
    if (b.length < min || b.length > max || btoa(b) !== v)
        throw Error('Invalid encrypted identity backup.');
} return Object.fromEntries(fields.map(k => [k, o[k]])); }
export function getRemembered(storage) { const v = storage.getItem(STORAGE_KEY); if (v === null)
    return null; if (v.length > 16384)
    throw Error('Invalid saved identity.'); return checkedBackup(JSON.parse(v)); }
export function remember(storage, backup) { storage.setItem(STORAGE_KEY, JSON.stringify(checkedBackup(backup))); }
export function forget(storage) { storage.removeItem(STORAGE_KEY); }
