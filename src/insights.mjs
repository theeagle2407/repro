// Local metadata only. No raw HAR strings are returned or sealed.
const length = x => Array.isArray(x) ? x.length : 0;
const present = x => x !== null && x !== undefined;
export function privacyAudit(har, report, inputBytes) {
    const counts = { urls: 0, queryUrls: 0, headers: 0, authHeaders: 0, cookies: 0, requestBodies: 0, responseBodies: 0, timestamps: 0 };
    for (const e of har.log.entries) {
        const q = e.request, r = e.response;
        if (typeof q?.url === 'string') {
            counts.urls++;
            try {
                if (new URL(q.url).search)
                    counts.queryUrls++;
            }
            catch { }
        }
        for (const h of [q?.headers, r?.headers]) {
            counts.headers += length(h);
            if (Array.isArray(h))
                for (const x of h)
                    if (typeof x?.name === 'string' && /^(authorization|proxy-authorization|cookie|set-cookie|x-api-key)$/i.test(x.name))
                        counts.authHeaders++;
        }
        counts.cookies += length(q?.cookies) + length(r?.cookies);
        if (present(q?.postData))
            counts.requestBodies++;
        if (present(r?.content?.text))
            counts.responseBodies++;
        if (present(e.startedDateTime))
            counts.timestamps++;
    }
    return { inputBytes, outputBytes: new TextEncoder().encode(JSON.stringify(report)).length, counts };
}
export function classify(s) { return s === null ? 'unknown' : s === 0 ? 'transport' : s >= 500 ? 'server' : s >= 400 ? 'client' : s >= 300 ? 'redirect' : s >= 200 ? 'success' : 'informational'; }
export const statusLabels = { success: '2xx successful', redirect: '3xx redirect', informational: '1xx informational', client: '4xx client error', server: '5xx server error', transport: 'No response', unknown: 'Unknown status' };
export function analyze(report) {
    const counts = Object.fromEntries(Object.keys(statusLabels).map(k => [k, 0]));
    const rows = report.requests, timed = rows.filter(r => r.durationMs !== null), sorted = timed.map(r => r.durationMs).sort((a, b) => a - b), groups = new Map();
    for (const r of rows) {
        const c = classify(r.status);
        counts[c]++;
        if (r.route === null)
            continue;
        const g = groups.get(r.route) || { route: r.route, total: 0, failed: 0 };
        g.total++;
        if (['transport', 'server', 'client'].includes(c))
            g.failed++;
        groups.set(r.route, g);
    }
    return { counts, total: rows.length, timed: timed.length, avg: sorted.length ? Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length) : null, p95: sorted.length ? sorted[Math.ceil(sorted.length * .95) - 1] : null, slow: timed.filter(r => r.durationMs >= 1000).length, slowest: [...timed].sort((a, b) => b.durationMs - a.durationMs || a.request - b.request).slice(0, 10), routes: [...groups.values()].filter(g => g.failed).sort((a, b) => b.failed - a.failed || a.route - b.route).slice(0, 5) };
}
// A view-only selection; never changes the report that will be encrypted.
export function filterRequests(report, filter = 'all') {
    if (filter === 'all')
        return report.requests;
    if (typeof filter === 'string' && /^request:[1-9]\d*$/.test(filter))
        return report.requests.filter(r => r.request === Number(filter.slice(8)));
    return report.requests.filter(r => classify(r.status) === filter);
}
export function filterLabel(filter) { return filter === 'all' ? 'All requests' : filter.startsWith('request:') ? `Request #${filter.slice(8)}` : statusLabels[filter] ?? 'Unknown filter'; }
// Never round a nonempty minimized report to a misleading 100% reduction.
export function reductionLabel(inputBytes, outputBytes) {
    if (!Number.isSafeInteger(inputBytes) || inputBytes <= 0 || !Number.isSafeInteger(outputBytes) || outputBytes < 0)
        return null;
    const delta = (1 - outputBytes / inputBytes) * 100, magnitude = Math.abs(delta);
    if (delta === 0)
        return 'Same size before encryption';
    const value = magnitude < 0.01 ? 'Less than 0.01' : delta > 0 && outputBytes > 0 && magnitude >= 99.995 ? 'More than 99.99' : magnitude.toFixed(2).replace(/\.?0+$/, '');
    return `${value}% ${delta > 0 ? 'smaller before encryption' : 'larger before encryption (schema overhead)'}`;
}
