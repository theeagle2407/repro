// SDK operations follow QoreChain's documented Workshop 3 registration flow.
// Dedicated Diana accounts only; no arbitrary wallet seed import or key rotation.
import { generateMnemonic, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { addressFromPublicKey, deriveClassicalKey, deriveCanonicalPqKey, buildRegisterPqKeyMessage, signHybrid } from '@qorechain/qoresign';
import { fetchPqKeyStatus, simulateTx, broadcastTx, submitWithSignBytesFallback } from '@qorechain/qoresign/network';
import { deriveSealKeys, buildRegisterKemKeyMessage, signRecipientCard } from '@qorechain/qoreseal';
import { fetchKemKey } from '@qorechain/qoreseal/network';
import { TxBody, AuthInfo } from 'cosmjs-types/cosmos/tx/v1beta1/tx';
import { PubKey } from 'cosmjs-types/cosmos/crypto/secp256k1/keys';
import { CHAIN, REST, addressOf, encodeKeys } from './package.mjs';
import { publicCard } from './requests.mjs';
import { verifyRecipient } from './crypto.mjs';
import { protectIdentity, unprotectIdentity } from './identity-backup.mjs';
const eq = (a, b) => a instanceof Uint8Array && b instanceof Uint8Array && a.length === b.length && a.every((v, i) => v === b[i]);
export function deriveIdentity(mnemonic) { if (!validateMnemonic(mnemonic, wordlist))
    throw Error('Invalid identity backup.'); const classical = deriveClassicalKey({ mnemonic }), address = addressFromPublicKey(classical.publicKey, 'secp256k1').bech32, pq = deriveCanonicalPqKey({ mnemonic, address }), keys = deriveSealKeys({ mnemonic, index: 0 }); addressOf(address); return { address, classical, pq, keys }; }
export async function createIdentity(password) { const mnemonic = generateMnemonic(wordlist, 256), identity = deriveIdentity(mnemonic); try {
    return { identity, backup: await protectIdentity(mnemonic, identity.address, password) };
}
catch (e) {
    disposeIdentity(identity);
    throw e;
} }
export async function restoreIdentity(backup, password) { const s = await unprotectIdentity(backup, password), identity = deriveIdentity(s.mnemonic); if (identity.address !== s.address) {
    disposeIdentity(identity);
    throw Error('Identity address mismatch.');
} return identity; }
export function disposeIdentity(identity) { if (!identity)
    return; for (const group of [identity.classical, identity.pq, identity.keys])
    for (const v of Object.values(group || {}))
        if (v instanceof Uint8Array)
            v.fill(0); }
export function recoveryOf(identity) { return { schema: 'repro.recovery.v1', address: identity.address, keys: encodeKeys(identity.keys) }; }
async function json(path, { missing = false } = {}) { const r = await fetch(REST + path, { cache: 'no-store', signal: AbortSignal.timeout(15000) }); if (missing && r.status === 404)
    return null; if (!r.ok)
    throw Error(`QoreChain request failed (HTTP ${r.status}).`); return r.json(); }
export async function identityStatus(identity) { const a = identity.address; const [pq, kem, balance] = await Promise.all([fetchPqKeyStatus({ rest: REST, address: a }), fetchKemKey({ rest: REST, address: a }), json(`/cosmos/bank/v1beta1/balances/${a}/by_denom?denom=uqor`, { missing: true })]); return { pq: !pq.registered ? 'missing' : eq(pq.publicKey, identity.pq.publicKey) ? 'match' : 'conflict', kem: !kem.registered ? 'missing' : eq(kem.publicKey, identity.keys.mlkemPublicKey) ? 'match' : 'conflict', balance: String(balance?.balance?.amount ?? '0'), height: String(kem.registeredHeight ?? '—') }; }
export const MAX_GAS = 5000000n;
export function authBytes(identity, sequence, gas) { return AuthInfo.encode(AuthInfo.fromPartial({ signerInfos: [{ publicKey: { typeUrl: '/cosmos.crypto.secp256k1.PubKey', value: PubKey.encode({ key: identity.classical.publicKey }).finish() }, modeInfo: { single: { mode: 1 } }, sequence: BigInt(sequence) }], fee: { amount: [{ denom: 'uqor', amount: ((gas + 9n) / 10n).toString() }], gasLimit: gas } })).finish(); }
async function submit(identity, message, mode, progress) { const info = (await json(`/cosmos/auth/v1beta1/account_info/${identity.address}`, { missing: true }))?.info; if (!info)
    throw Error('Fund this identity using the Diana faucet first.'); const bodyBytes = TxBody.encode(TxBody.fromPartial({ messages: [message] })).finish(); const sign = gas => signHybrid({ chainId: CHAIN, accountNumber: BigInt(info.account_number), bodyBytes, authInfoBytes: authBytes(identity, info.sequence ?? '0', gas), classicalKey: identity.classical, pqKey: identity.pq, mode }).txBytes; const sim = await simulateTx({ rest: REST, txBytes: sign(600000n) }), gas = BigInt(sim.suggestedGasLimit); if (gas <= 0n || gas > MAX_GAS)
    throw Error('Registration exceeds the approved fee cap. No transaction sent.'); const result = mode === 'hybrid' ? await submitWithSignBytesFallback({ rest: REST, chainId: CHAIN, sign: () => sign(gas) }) : await broadcastTx({ rest: REST, txBytes: sign(gas) }); if (Number(result.code) !== 0)
    throw Error(`Registration rejected by chain (code ${result.code}).`); const hash = String(result.txhash ?? ''); if (!/^[0-9a-f]{64}$/i.test(hash))
    throw Error('Registration response did not include a transaction hash. Refresh chain status before retrying.'); progress({ hash, message: 'Transaction submitted. Waiting for confirmation…' }); for (let i = 0; i < 40; i++) {
    const record = await json(`/cosmos/tx/v1beta1/txs/${hash}`, { missing: true });
    if (record?.tx_response) {
        if (Number(record.tx_response.code) !== 0)
            throw Error('Registration transaction failed in a block.');
        return hash;
    }
    await new Promise(r => setTimeout(r, 1500));
} throw Error('Confirmation timed out. Refresh chain status before retrying.'); }
function noConflict(s) { if (s.pq === 'conflict' || s.kem === 'conflict')
    throw Error('Registered keys differ from this identity. Repro will not replace them.'); }
export async function registerIdentity(identity, progress = () => { }) { let s = await identityStatus(identity); noConflict(s); if (s.pq === 'missing') {
    progress({ message: 'Registering ML-DSA-87 signing key…' });
    await submit(identity, buildRegisterPqKeyMessage({ chainId: CHAIN, account: identity.address, pqKey: identity.pq, classicalPublicKey: identity.classical.publicKey }), 'classicalOnly', progress);
    s = await identityStatus(identity);
    noConflict(s);
    if (s.pq !== 'match')
        throw Error('Signing key not confirmed in registry. Refresh and retry.');
} if (s.kem === 'missing') {
    progress({ message: 'Registering ML-KEM-1024 encryption key…' });
    await submit(identity, buildRegisterKemKeyMessage({ sender: identity.address, mlkemPublicKey: identity.keys.mlkemPublicKey }), 'hybrid', progress);
} return verifiedIdentityCard(identity); }
export async function verifiedIdentityCard(identity) { const s = await identityStatus(identity); noConflict(s); if (s.pq !== 'match' || s.kem !== 'match')
    throw Error('Both matching public keys must be registered.'); const card = publicCard(await signRecipientCard({ chainId: CHAIN, address: identity.address, keys: identity.keys, classicalKey: identity.classical, pqKey: identity.pq })); const v = await verifyRecipient(identity.address, card); return { card, height: v.height }; }
