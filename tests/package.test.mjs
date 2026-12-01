import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN, context, validateReport, validatePackage, encodeKeys, decodeKeys } from '../src/package.mjs';
const address = 'qor1wnkfaqh3qvk2t7382zuvxgpzdx4vajplqtn0pl', id = 'a'.repeat(32), report = { schema: 'repro.diagnostics.v1', requests: [{ request: 1, route: 1, method: 'GET', status: 502, durationMs: 100, waitMs: 20 }] };
const p = { schema: 'repro.sealed.v1', chainId: CHAIN, recipient: address, id, envelope: 'qoreseal:AA' };
test('valid report and envelope schema', () => { assert.equal(validateReport(report), report); assert.equal(validatePackage(p), p); });
test('report refuses extra fields and string payloads', () => { assert.throws(() => validateReport({ ...report, secret: 'no' })); assert.throws(() => validateReport({ ...report, requests: [{ ...report.requests[0], url: 'secret' }] })); assert.throws(() => validateReport({ ...report, requests: [{ ...report.requests[0], method: 'secret' }] })); });
test('report refuses invalid status and timings', () => { for (const change of [{ status: 700 }, { durationMs: 13 }, { route: 999 }, { request: 2 }])
    assert.throws(() => validateReport({ ...report, requests: [{ ...report.requests[0], ...change }] })); });
test('package binds recipient, chain and case', () => { assert.notEqual(context(address, id), context(address, 'b'.repeat(32))); assert.throws(() => validatePackage({ ...p, chainId: 'mainnet' })); assert.throws(() => validatePackage({ ...p, id: 'bad' })); assert.throws(() => validatePackage({ ...p, recipient: 'evil' })); });
test('package rejects extraneous plaintext', () => assert.throws(() => validatePackage({ ...p, report })));
test('recovery serialization preserves bytes and numeric metadata', () => { const keys = { example: new Uint8Array([1, 2, 255]), index: 0 }; assert.deepEqual(decodeKeys({ schema: 'repro.recovery.v1', address, keys: encodeKeys(keys) }), keys); });
test('recovery refuses mnemonic backups and malformed byte values', () => { assert.throws(() => decodeKeys({ mnemonic: 'test' })); assert.throws(() => decodeKeys({ schema: 'repro.recovery.v1', address, keys: { example: { bytes: [256] } } })); });
