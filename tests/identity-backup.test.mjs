import { test } from 'node:test';
import assert from 'node:assert/strict';
import { protectIdentity, unprotectIdentity } from '../src/identity-backup.mjs';
const address = 'qor1wnkfaqh3qvk2t7382zuvxgpzdx4vajplqtn0pl';
// Public fixture, never use it as a funded account.
const mnemonic = Array(24).fill('abandon').join(' '), password = 'fixture-only-long-password';
const backup = await protectIdentity(mnemonic, address, password);
test('password-protected backup restores the original identity material', async () => { assert.deepEqual(await unprotectIdentity(backup, password), { address, mnemonic }); assert.ok(!JSON.stringify(backup).includes(mnemonic)); assert.ok(!JSON.stringify(backup).includes(password)); });
test('identity backups use fresh salt and nonce', async () => { const second = await protectIdentity(mnemonic, address, password); assert.notEqual(second.salt, backup.salt); assert.notEqual(second.iv, backup.iv); assert.notEqual(second.ciphertext, backup.ciphertext); });
test('wrong password cannot unlock identity', async () => assert.rejects(unprotectIdentity(backup, 'different-long-password')));
test('changed backup address and ciphertext fail authentication', async () => { await assert.rejects(unprotectIdentity({ ...backup, address: 'qor1w93p3ej850sutzdqn5c6jykwqzy534s0uxnuv2' }, password)); const changed = (backup.ciphertext[0] === 'A' ? 'B' : 'A') + backup.ciphertext.slice(1); await assert.rejects(unprotectIdentity({ ...backup, ciphertext: changed }, password)); });
test('rejects weak password, hostile iteration count and unknown fields', async () => { await assert.rejects(protectIdentity(mnemonic, address, 'short')); await assert.rejects(unprotectIdentity({ ...backup, iterations: 999999999 }, password)); await assert.rejects(unprotectIdentity({ ...backup, secret: mnemonic }, password)); });
