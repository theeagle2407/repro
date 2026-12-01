import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withIncident } from '../src/incident-context.mjs';
import { minimizeHar } from '../src/report.mjs';
import { validateReport } from '../src/package.mjs';
const r = minimizeHar({ log: { entries: [{ request: { url: 'https://secret.example/SECRET?token=SECRET', method: 'GET' }, response: { status: 502 }, time: 100 }] } });
const empty = { type: '', reference: '', description: '', routes: [] };
const c = { type: 'api', reference: 'CASE-42', description: 'Request fails', routes: [{ route: 1, type: 'rpc' }] };
test('no optional context preserves v1 report exactly', () => assert.equal(withIncident(r, empty, false), r));
test('manual context requires explicit approval', () => assert.throws(() => withIncident(r, c, false), /confirm/));
test('approved context preserves sanitized rows and validates v2', () => { const v = withIncident(r, c, true); assert.deepEqual(v.requests, r.requests); assert.deepEqual(v.incident, c); assert.equal(validateReport(v), v); assert.ok(!JSON.stringify(v).includes('SECRET')); assert.equal(validateReport(r), r); });
test('context rejects unknown fields, invalid route, duplicate route, arbitrary category and oversized text', () => { for (const x of [{ ...c, url: 'x' }, { ...c, routes: [{ route: 2, type: 'rpc' }] }, { ...c, routes: [...c.routes, ...c.routes] }, { ...c, type: 'secret' }, { ...c, description: 'x'.repeat(1201) }, { ...c, reference: '\u0000' }])
    assert.throws(() => withIncident(r, x, true)); });
test('v2 rejects unexpected capture fields and malformed incident context', () => { const v = withIncident(r, c, true); assert.throws(() => validateReport({ ...v, incident: { ...c, headers: [] } })); assert.throws(() => validateReport({ ...v, requests: [{ ...r.requests[0], url: 'SECRET' }] })); });
import { localRouteMap, readHarWithAudit } from '../src/report.mjs';
test('local route lookup is separate from shareable report and strips query strings', async () => { const h = { log: { entries: [{ request: { url: 'https://example.test/private-path?secret=TOKEN', method: 'GET' }, response: { status: 500 } }] } }; const t = JSON.stringify(h); const { report, localRoutes } = await readHarWithAudit({ size: t.length, text: async () => t }); assert.equal(localRoutes.get(1), 'https://example.test/private-path'); assert.equal(localRouteMap(h).get(1), localRoutes.get(1)); assert.ok(!JSON.stringify(report).includes('private-path')); assert.ok(!JSON.stringify(report).includes('TOKEN')); });
