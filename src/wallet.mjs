import { CHAIN, addressOf } from './package.mjs';
export function fundingAmount(value) { if (typeof value !== 'string' || !/^(?:0|[1-9]\d?)(?:\.\d{1,6})?$/.test(value))
    throw Error('Enter a valid amount, up to six decimal places.'); const [whole, fraction = ''] = value.split('.'); const amount = BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0')); if (amount <= 0n || amount > 10000000n)
    throw Error('Choose between 0.000001 and 10 test QOR.'); return amount.toString(); }
export async function connectFundingWallet(provider) { if (typeof provider?.enable !== 'function' || typeof provider?.getKey !== 'function')
    throw Error('Install or open QoreX and switch to Diana testnet.'); await provider.enable(CHAIN); const key = await provider.getKey(CHAIN); return addressOf(key.bech32Address); }
export async function fundReceiving({ provider, from, to, amount, encode }) { addressOf(from); addressOf(to); if (from === to)
    throw Error('Choose a separate funding wallet.'); const value = fundingAmount(amount); if (typeof provider?.signAndBroadcast !== 'function')
    throw Error('Update QoreX to support approved transfers.'); const actual = addressOf((await provider.getKey(CHAIN)).bech32Address); if (actual !== from)
    throw Error('Wallet account changed. Reconnect first.'); const result = await provider.signAndBroadcast({ chainId: CHAIN, messages: [{ typeUrl: '/cosmos.bank.v1beta1.MsgSend', value: encode({ fromAddress: from, toAddress: to, amount: [{ denom: 'uqor', amount: value }] }) }], memo: 'Fund Repro receiving identity' }); if (Number(result?.code) !== 0)
    throw Error('Transfer not confirmed. Check QoreX before retrying.'); if (!/^[0-9a-f]{64}$/i.test(result.txHash ?? ''))
    throw Error('No transaction hash returned. Check QoreX before retrying.'); return result; }
