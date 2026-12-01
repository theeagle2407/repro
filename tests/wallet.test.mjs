import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fundingAmount, connectFundingWallet, fundReceiving } from '../src/wallet.mjs';
const a = 'qor1wnkfaqh3qvk2t7382zuvxgpzdx4vajplqtn0pl', b = 'qor1w93p3ej850sutzdqn5c6jykwqzy534s0uxnuv2';
test('funding amount converts exactly and refuses malformed or excessive amounts', () => { assert.equal(fundingAmount('1.000001'), '1000001'); for (const x of ['0', '-1', '1e2', '10.1', '0.0000001', 'NaN', '01'])
    assert.throws(() => fundingAmount(x)); });
test('wallet connection uses native Diana and requires a real provider', async () => { await assert.rejects(connectFundingWallet(null)); assert.equal(await connectFundingWallet({ enable: async (c) => assert.equal(c, 'qorechain-diana'), getKey: async () => ({ bech32Address: a }) }), a); });
test('funding uses a native approved transfer to the distinct receiving account', async () => { let calls = 0; const provider = { getKey: async () => ({ bech32Address: a }), signAndBroadcast: async (args) => { calls++; assert.equal(args.chainId, 'qorechain-diana'); assert.equal(args.messages[0].typeUrl, '/cosmos.bank.v1beta1.MsgSend'); assert.deepEqual(args.messages[0].value, { fromAddress: a, toAddress: b, amount: [{ denom: 'uqor', amount: '1000000' }] }); return { code: 0, txHash: 'a'.repeat(64) }; } }; await fundReceiving({ provider, from: a, to: b, amount: '1', encode: x => x }); assert.equal(calls, 1); await assert.rejects(fundReceiving({ provider, from: b, to: a, amount: '1', encode: x => x })); assert.equal(calls, 1); });
