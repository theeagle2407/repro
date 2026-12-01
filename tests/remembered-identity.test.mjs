import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remember, getRemembered, forget, STORAGE_KEY } from '../src/remembered-identity.mjs';
const b = { schema: 'repro.identity.v1', chainId: 'qorechain-diana', address: 'qor1wnkfaqh3qvk2t7382zuvxgpzdx4vajplqtn0pl', kdf: 'PBKDF2-SHA256', iterations: 600000, salt: btoa('a'.repeat(16)), iv: btoa('b'.repeat(12)), ciphertext: btoa('c'.repeat(60)) };
function store() { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; }
test('remember stores only explicit encrypted backup and supports removal', () => { const s = store(); assert.equal(getRemembered(s), null); remember(s, b); assert.deepEqual(getRemembered(s), b); forget(s); assert.equal(getRemembered(s), null); });
test('rejects plaintext private material or malformed backup before saving', () => { const s = store(); for (const x of [{ ...b, mnemonic: 'SECRET' }, { ...b, password: 'SECRET' }, { ...b, ciphertext: 'invalid' }, { ...b, iterations: 1 }])
    assert.throws(() => remember(s, x)); assert.equal(getRemembered(s), null); s.setItem(STORAGE_KEY, 'oops'); assert.throws(() => getRemembered(s)); });
