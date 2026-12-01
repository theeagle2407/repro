import { privacyAudit } from './insights.mjs';
export const MAX_BYTES = 8 * 1024 * 1024;
const methods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'CONNECT', 'TRACE']);
const millis = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 86400000 ? Math.round(n / 10) * 10 : null;
function reconstructHar(har) {
    const entries = har?.log?.entries;
    if (!Array.isArray(entries) || !entries.length || entries.length > 2000)
        throw Error('Choose a HAR with 1–2,000 network requests.');
    const groups = new Map();
    const rows = entries.map((e, i) => {
        if (!e || typeof e !== 'object')
            throw Error('Invalid network entry.');
        let key = null;
        try {
            const u = new URL(e.request?.url);
            if (['https:', 'http:'].includes(u.protocol))
                key = u.origin + u.pathname;
        }
        catch { }
        if (key !== null && !groups.has(key))
            groups.set(key, groups.size + 1);
        const status = e.response?.status;
        return { request: i + 1, route: key === null ? null : groups.get(key), method: methods.has(e.request?.method) ? e.request.method : 'OTHER', status: Number.isInteger(status) && status >= 100 && status <= 599 ? status : status === 0 ? 0 : null, durationMs: millis(e.time), waitMs: millis(e.timings?.wait) };
    });
    return { report: { schema: 'repro.diagnostics.v1', requests: rows }, localRoutes: new Map([...groups].map(([url, route]) => [route, url])) };
}
export function minimizeHar(har) { return reconstructHar(har).report; }
export function localRouteMap(har) { return reconstructHar(har).localRoutes; }
export async function readHar(file) { if (!file || file.size > MAX_BYTES)
    throw Error('Choose a HAR file up to 8 MB.'); let value; try {
    value = JSON.parse(await file.text());
}
catch {
    throw Error('This is not valid JSON.');
} return minimizeHar(value); }
export function summarize(report) { return { requests: report.requests.length, failed: report.requests.filter(r => r.status === 0 || r.status >= 400).length, unknown: report.requests.filter(r => r.status === null).length }; }
// Preserve the exact v1 report schema. Audit is local and never sealed.
export async function readHarWithAudit(file) { if (!file || file.size > MAX_BYTES)
    throw Error('Choose a HAR file up to 8 MB.'); let value; try {
    value = JSON.parse(await file.text());
}
catch {
    throw Error('This is not valid JSON.');
} const { report, localRoutes } = reconstructHar(value); return { report, localRoutes, audit: privacyAudit(value, report, file.size) }; }
