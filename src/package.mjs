import { validateIncident } from './incident-context.mjs';
export const CHAIN = 'qorechain-diana';
export const REST = 'https://api-testnet.qore.host';
export const MAX_PACKAGE = 2 * 1024 * 1024;
const methods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'CONNECT', 'TRACE', 'OTHER']);
const exact = (o, names) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === names.length && names.every(k => Object.hasOwn(o, k));
export function addressOf(s) { if (typeof s !== 'string' || !/^qor1[ac-hj-np-z02-9]{38}$/.test(s))
    throw Error('Enter a valid QoreChain account address.'); return s; }
export function validateReport(r) { if (!(r?.schema === 'repro.diagnostics.v1' && exact(r, ['schema', 'requests']) || r?.schema === 'repro.diagnostics.v2' && exact(r, ['schema', 'requests', 'incident'])) || !Array.isArray(r.requests) || !r.requests.length || r.requests.length > 2000)
    throw Error('Invalid diagnostic report.'); const ms = n => n === null || (Number.isInteger(n) && n >= 0 && n <= 86400000 && n % 10 === 0); for (const [i, x] of r.requests.entries()) {
    if (!exact(x, ['request', 'route', 'method', 'status', 'durationMs', 'waitMs']) || x.request !== i + 1 || !(x.route === null || (Number.isInteger(x.route) && x.route >= 1 && x.route <= i + 1)) || !methods.has(x.method) || !(x.status === null || x.status === 0 || (Number.isInteger(x.status) && x.status >= 100 && x.status <= 599)) || !ms(x.durationMs) || !ms(x.waitMs))
        throw Error('Unexpected diagnostic fields.');
} if (r.schema === 'repro.diagnostics.v2')
    validateIncident(r.incident, r.requests); return r; }
export function context(recipient, id) { addressOf(recipient); if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id))
    throw Error('Invalid report identifier.'); return `repro-diagnostics-v1:${recipient}:${id}`; }
export function validatePackage(p) { if (!exact(p, ['schema', 'chainId', 'recipient', 'id', 'envelope']) || p.schema !== 'repro.sealed.v1' || p.chainId !== CHAIN || typeof p.envelope !== 'string' || p.envelope.length > MAX_PACKAGE || !/^qoreseal:[A-Za-z0-9_-]+={0,2}$/.test(p.envelope))
    throw Error('Invalid Repro package.'); context(p.recipient, p.id); return p; }
export function encodeKeys(keys) { const out = {}; for (const [k, v] of Object.entries(keys)) {
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(k) || ['constructor', 'prototype'].includes(k))
        throw Error('Unsupported key field.');
    if (v instanceof Uint8Array)
        out[k] = { bytes: Array.from(v) };
    else if (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0)
        out[k] = v;
    else
        throw Error('Unsupported encryption key representation.');
} if (!Object.keys(out).length)
    throw Error('Empty keys.'); return out; }
export function decodeKeys(file) { if (!exact(file, ['schema', 'address', 'keys']) || file.schema !== 'repro.recovery.v1')
    throw Error('Choose a Repro recovery file, not a wallet backup.'); addressOf(file.address); const keys = {}; if (!file.keys || typeof file.keys !== 'object' || Array.isArray(file.keys) || Object.keys(file.keys).length > 20)
    throw Error('Invalid recovery keys.'); for (const [k, v] of Object.entries(file.keys)) {
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(k) || ['constructor', 'prototype'].includes(k))
        throw Error('Invalid key field.');
    if (exact(v, ['bytes']) && Array.isArray(v.bytes) && v.bytes.length > 0 && v.bytes.length <= 8192 && v.bytes.every(x => Number.isInteger(x) && x >= 0 && x <= 255))
        keys[k] = Uint8Array.from(v.bytes);
    else if (Number.isSafeInteger(v) && v >= 0)
        keys[k] = v;
    else
        throw Error('Invalid recovery key.');
} if (!Object.keys(keys).length)
    throw Error('Empty recovery keys.'); return keys; }
