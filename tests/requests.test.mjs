import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRequest, requestFragment, parseRequestFragment, validateRequest, publicCard } from '../src/requests.mjs';
const card = () => ({ version: 1, chainId: 'qorechain-diana', address: 'qor1wnkfaqh3qvk2t7382zuvxgpzdx4vajplqtn0pl', mlkemKeySha3: 'a'.repeat(64), x25519PublicKey: 'b'.repeat(64), issuedAt: '2026-12-01T00:00:00Z', signature: { signatureType: 'ml-dsa-87-hybrid', classical: { keyType: 'secp256k1', publicKey: Buffer.alloc(33).toString('base64'), signature: Buffer.alloc(64).toString('base64') }, pq: { algorithmId: 1, signature: Buffer.alloc(4627).toString('base64') } } });
test('public request link round trip (structural fixture, not a valid signature)', () => { const r = makeRequest(card()); assert.deepEqual(parseRequestFragment(requestFragment(r)), r); assert.ok(requestFragment(r).length < 16384); });
test('rejects recovery and extra secret fields', () => { assert.throws(() => makeRequest({ schema: 'repro.recovery.v1', keys: { secret: 'private' } })); assert.throws(() => makeRequest({ ...card(), mnemonic: 'private' })); const c = card(); c.signature.pq.secretKey = 'private'; assert.throws(() => makeRequest(c)); });
test('rejects wrong chain or classical only', () => { assert.throws(() => publicCard({ ...card(), chainId: 'wrong' })); const c = card(); c.signature.signatureType = 'secp256k1'; assert.throws(() => makeRequest(c)); });
test('rejects malformed, oversized and foreign fragments', () => { for (const hash of ['#prepare', '#request=%%%%', '#request=' + 'A'.repeat(17000), '#request=e30'])
    assert.throws(() => parseRequestFragment(hash)); });
test('rejects additional request metadata and malformed signatures', () => { assert.throws(() => validateRequest({ ...makeRequest(card()), note: 'secret' })); const c = card(); c.signature.pq.signature = 'AAAA'; assert.throws(() => makeRequest(c)); });
