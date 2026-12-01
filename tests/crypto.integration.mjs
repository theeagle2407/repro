import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSealKeys, seal, recipientOf, envelopeToText, envelopeFromText } from '@qorechain/qoreseal';
import { CHAIN, context, encodeKeys } from '../src/package.mjs';
import { openReport } from '../src/crypto.mjs';
const address = 'qor1wnkfaqh3qvk2t7382zuvxgpzdx4vajplqtn0pl', id = 'a'.repeat(32), report = { schema: 'repro.diagnostics.v1', requests: [{ request: 1, route: 1, method: 'GET', status: 502, durationMs: 100, waitMs: 20 }] };
const keys = generateSealKeys(), other = generateSealKeys();
const recovery = k => ({ schema: 'repro.recovery.v1', address, keys: encodeKeys(k) });
const envelope = seal({ chainId: CHAIN, purpose: context(address, id), recipients: [recipientOf(keys)], mode: 'hybrid', plaintext: new TextEncoder().encode(JSON.stringify(report)) });
const p = { schema: 'repro.sealed.v1', chainId: CHAIN, recipient: address, id, envelope: envelopeToText(envelope) };
test('real SDK opens minimized report', () => assert.deepEqual(openReport(p, recovery(keys)), report));
test('real SDK rejects unrelated keys', () => assert.throws(() => openReport(p, recovery(other))));
test('real SDK rejects modified ciphertext', () => { const e = envelopeFromText(p.envelope); e[e.length - 20] ^= 1; assert.throws(() => openReport({ ...p, envelope: envelopeToText(e) }, recovery(keys))); });
test('real SDK rejects wrong case context', () => assert.throws(() => openReport({ ...p, id: 'b'.repeat(32) }, recovery(keys))));
import { runLocalLab, localCases } from '../src/security-lab.mjs';
test('security lab runs the real SDK, exact round trip and negative controls', async () => { const results = await runLocalLab(); assert.equal(results.length, localCases.length); assert.ok(results.every(x => x.state === 'pass'), JSON.stringify(results)); });
import { createIdentity, restoreIdentity, disposeIdentity, recoveryOf, authBytes } from '../src/identity.mjs';
import { AuthInfo } from 'cosmjs-types/cosmos/tx/v1beta1/tx';
test('dedicated identity restores same keys and can decrypt a real SDK envelope', async () => { const pass = 'fixture-only-identity-password'; const { identity, backup } = await createIdentity(pass); let restored; try {
    restored = await restoreIdentity(backup, pass);
    assert.equal(restored.address, identity.address);
    assert.deepEqual(restored.keys.mlkemPublicKey, identity.keys.mlkemPublicKey);
    const e = seal({ chainId: CHAIN, purpose: context(identity.address, id), recipients: [recipientOf(identity.keys)], mode: 'hybrid', plaintext: new TextEncoder().encode(JSON.stringify(report)) });
    assert.deepEqual(openReport({ ...p, recipient: identity.address, envelope: envelopeToText(e) }, recoveryOf(restored)), report);
    const auth = AuthInfo.decode(authBytes(identity, 4n, 600000n));
    assert.equal(auth.signerInfos[0].sequence, 4n);
    assert.equal(auth.fee.gasLimit, 600000n);
    assert.equal(auth.fee.amount[0].amount, '60000');
}
finally {
    disposeIdentity(identity);
    disposeIdentity(restored);
} });
import { withIncident } from '../src/incident-context.mjs';
test('real SDK round trips explicitly approved incident context and keeps it out of the envelope metadata', () => { const r = withIncident(report, { type: 'api', reference: 'TICKET-123', description: 'Synthetic-context-marker', routes: [{ route: 1, type: 'rpc' }] }, true); const envelope = seal({ chainId: CHAIN, purpose: context(address, id), recipients: [recipientOf(keys)], mode: 'hybrid', plaintext: new TextEncoder().encode(JSON.stringify(r)) }); const pkg = { ...p, envelope: envelopeToText(envelope) }; assert.ok(!JSON.stringify(pkg).includes('Synthetic-context-marker')); assert.deepEqual(openReport(pkg, recovery(keys)), r); assert.throws(() => openReport(pkg, recovery(other))); });
