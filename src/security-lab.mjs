import { generateSealKeys, seal, recipientOf, envelopeToText, envelopeFromText } from '@qorechain/qoreseal';
import { CHAIN, REST, context, encodeKeys, validatePackage, validateReport } from './package.mjs';
import { openReport, recipientSnapshot, checkRecipientSnapshot } from './crypto.mjs';
import { publicCard } from './requests.mjs';
import { checkMinimization } from './lab-fixture.mjs';
export const localCases = [['minimize', 'Secret exclusion', 'Known synthetic tokens, cookies, query and body values must not survive minimization.'], ['open', 'Authorized opening', 'Fresh hybrid envelope must restore the exact minimized report.'], ['outsider', 'Wrong recovery key', 'A separately generated encryption key must be refused.'], ['tamper', 'Modified encrypted bytes', 'Change one byte near the end of the envelope; the package must be refused.'], ['context', 'Changed report identity', 'The same ciphertext under a different report ID must be refused.']];
const demoAddress = 'qor1' + 'q'.repeat(38); // context label only, never looked up or presented as a registered account
const randomId = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
const yieldUI = () => new Promise(resolve => setTimeout(resolve, 0));
function rejects(action) { try {
    action();
}
catch {
    return true;
} return false; }
function wipe(keys) { if (!keys)
    return; for (const v of Object.values(keys)) {
    if (v instanceof Uint8Array)
        v.fill(0);
} }
function wipeRecovery(recovery) { if (!recovery)
    return; for (const v of Object.values(recovery.keys)) {
    if (Array.isArray(v?.bytes))
        v.bytes.fill(0);
} }
export async function runLocalLab(onResult = () => { }) {
    const results = [];
    let keys, other, recovery, wrong, report, p;
    const put = (id, state, detail) => { const result = { id, state, detail }; results.push(result); onResult(result); };
    try {
        try {
            report = checkMinimization();
            put('minimize', 'pass', 'Six known marker strings excluded; all expected diagnostic fields retained.');
        }
        catch {
            put('minimize', 'fail', 'Minimized output did not match the expected safe fixture.');
        }
        await yieldUI();
        try {
            if (!report)
                throw Error('No minimized fixture');
            keys = generateSealKeys();
            other = generateSealKeys();
            const id = randomId();
            const envelope = seal({ chainId: CHAIN, purpose: context(demoAddress, id), mode: 'hybrid', recipients: [recipientOf(keys)], plaintext: new TextEncoder().encode(JSON.stringify(report)) });
            p = validatePackage({ schema: 'repro.sealed.v1', chainId: CHAIN, recipient: demoAddress, id, envelope: envelopeToText(envelope) });
            recovery = { schema: 'repro.recovery.v1', address: demoAddress, keys: encodeKeys(keys) };
            wrong = { schema: 'repro.recovery.v1', address: demoAddress, keys: encodeKeys(other) };
            const received = validateReport(openReport(p, recovery));
            if (JSON.stringify(received) !== JSON.stringify(report))
                throw Error('Mismatch');
            put('open', 'pass', 'Real QoreSeal hybrid seal/open restored the report exactly.');
        }
        catch {
            put('open', 'fail', 'Could not complete the positive control. Negative tests will not be counted as passes.');
        }
        if (results.find(x => x.id === 'open').state !== 'pass') {
            for (const id of ['outsider', 'tamper', 'context'])
                put(id, 'blocked', 'Positive control did not pass.');
            return results;
        }
        await yieldUI();
        put('outsider', rejects(() => openReport(p, wrong)) ? 'pass' : 'fail', 'Same valid envelope, unrelated generated key.');
        await yieldUI();
        try {
            const raw = envelopeFromText(p.envelope);
            if (raw.length < 20)
                throw Error('Unexpected envelope length');
            raw[raw.length - 20] ^= 1;
            const changed = validatePackage({ ...p, envelope: envelopeToText(raw) });
            put('tamper', rejects(() => openReport(changed, recovery)) ? 'pass' : 'fail', 'One byte flipped; outer Repro package remains valid.');
        }
        catch {
            put('tamper', 'blocked', 'Could not construct a valid tampered test package.');
        }
        await yieldUI();
        const changed = validatePackage({ ...p, id: p.id[0] === 'a' ? 'b' + p.id.slice(1) : 'a' + p.id.slice(1) });
        put('context', rejects(() => openReport(changed, recovery)) ? 'pass' : 'fail', 'Only the report identifier changed; encrypted bytes unchanged.');
        return results;
    }
    finally {
        wipe(keys);
        wipe(other);
        wipeRecovery(recovery);
        wipeRecovery(wrong);
    }
}
export async function runRegistryLab(input) { const card = publicCard(input); const snapshot = await recipientSnapshot(card.address); await checkRecipientSnapshot(snapshot, card); const forged = structuredClone(card); const x = forged.x25519PublicKey; forged.x25519PublicKey = (x[0] === '0' ? '1' : '0') + x.slice(1); publicCard(forged); let refused = false; try {
    await checkRecipientSnapshot(snapshot, forged);
}
catch {
    refused = true;
} await checkRecipientSnapshot(snapshot, card); return { address: card.address, chain: CHAIN, height: snapshot.height, fingerprint: card.mlkemKeySha3, endpoint: `${REST}/qorechain/pqc/v1/kem/${card.address}`, checkedAt: new Date().toISOString(), forgedRefused: refused }; }
