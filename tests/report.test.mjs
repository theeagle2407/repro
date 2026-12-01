import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimizeHar, readHar, summarize, MAX_BYTES } from '../src/report.mjs';
const entry = (url = 'https://private.example/api/user/SECRET?token=SECRET') => ({ request: { url, method: 'POST', headers: [{ name: 'Authorization', value: 'SECRET' }], cookies: [{ value: 'SECRET' }], postData: { text: 'SECRET' } }, response: { status: 502, content: { text: 'SECRET' }, headers: [{ value: 'SECRET' }] }, time: 1234, timings: { wait: 456 }, comment: 'SECRET', startedDateTime: 'SECRET' });
const har = (...entries) => ({ log: { entries, creator: { name: 'SECRET' } } });
test('reconstructs exact allowlisted fields', () => { const r = minimizeHar(har(entry())); assert.deepEqual(r, { schema: 'repro.diagnostics.v1', requests: [{ request: 1, route: 1, method: 'POST', status: 502, durationMs: 1230, waitMs: 460 }] }); assert.ok(!JSON.stringify(r).includes('SECRET')); assert.ok(!JSON.stringify(r).includes('private.example')); });
test('same route groups without query strings', () => { const r = minimizeHar(har(entry('https://a.example/a?x=1'), entry('https://a.example/a?x=2'), entry('https://a.example/b'))); assert.deepEqual(r.requests.map(x => x.route), [1, 1, 2]); });
test('unknown method and invalid numeric fields do not propagate', () => { const e = entry(); e.request.method = 'SECRET'; e.response.status = 'SECRET'; e.time = Infinity; e.timings.wait = -1; assert.deepEqual(minimizeHar(har(e)).requests[0], { request: 1, route: 1, method: 'OTHER', status: null, durationMs: null, waitMs: null }); });
test('invalid URL cannot expose text', () => { assert.equal(minimizeHar(har(entry('file:///SECRET'))).requests[0].route, null); });
test('rejects empty malformed and oversized arrays', () => { for (const h of [{}, har(), har(null), har(...Array(2001).fill(entry()))])
    assert.throws(() => minimizeHar(h)); });
test('counts HTTP errors and transport failures', () => { const a = entry(), b = entry(), c = entry(); b.response.status = 0; c.response.status = 200; assert.deepEqual(summarize(minimizeHar(har(a, b, c))), { requests: 3, failed: 2, unknown: 0 }); });
test('file cap enforced before reading', async () => { await assert.rejects(readHar({ size: MAX_BYTES + 1, text() { throw Error('must not read'); } }), /8 MB/); });
test('invalid JSON refused', async () => { await assert.rejects(readHar({ size: 4, text: async () => 'oops' }), /valid JSON/); });
