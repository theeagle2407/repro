// Explicitly entered context only. Never derive labels or text from raw HAR data.
export const issueTypes = Object.freeze({ 'api': 'API / network failure', 'wallet': 'Wallet or transaction issue', 'auth': 'Sign-in or authorization', 'performance': 'Slow response', 'other': 'Other' });
export const routeTypes = Object.freeze({ 'auth': 'Authentication', 'api': 'API request', 'rpc': 'RPC request', 'payment': 'Payment', 'asset': 'Static asset', 'other': 'Other' });
const exact = (o, k) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === k.length && k.every(x => Object.hasOwn(o, x));
const clean = (v, max) => typeof v === 'string' && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v);
export function validateIncident(c, rows) {
    if (!exact(c, ['type', 'reference', 'description', 'routes']) || !(c.type === '' || Object.hasOwn(issueTypes, c.type)) || !clean(c.reference, 80) || !clean(c.description, 1200) || !Array.isArray(c.routes) || c.routes.length > 10)
        throw Error('Invalid incident context.');
    const known = new Set(rows.map(r => r.route).filter(r => r !== null)), seen = new Set();
    for (const r of c.routes) {
        if (!exact(r, ['route', 'type']) || !known.has(r.route) || seen.has(r.route) || !Object.hasOwn(routeTypes, r.type))
            throw Error('Invalid route category.');
        seen.add(r.route);
    }
    return c;
}
export function withIncident(report, context, confirmed) {
    if (report.schema !== 'repro.diagnostics.v1')
        throw Error('Expected a minimized report.');
    validateIncident(context, report.requests);
    if (!context.type && !context.reference && !context.description && !context.routes.length)
        return report;
    if (!confirmed)
        throw Error('Review and confirm the context you are sharing.');
    return { ...report, schema: 'repro.diagnostics.v2', incident: { type: context.type, reference: context.reference, description: context.description, routes: context.routes.map(r => ({ ...r })) } };
}
