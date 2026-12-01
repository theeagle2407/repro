import { open, envelopeToText, envelopeFromText, verifyRecipientCard } from '@qorechain/qoreseal';
import { fetchKemKey, sealToAddresses } from '@qorechain/qoreseal/network';
import { fetchPqKeyStatus } from '@qorechain/qoresign/network';
import { CHAIN, REST, addressOf, context, validateReport, validatePackage, decodeKeys } from './package.mjs';
const text = new TextEncoder();
export async function recipientSnapshot(address) { addressOf(address); const [kem, pq] = await Promise.all([fetchKemKey({ rest: REST, address }), fetchPqKeyStatus({ rest: REST, address })]); if (!kem.registered || !pq.registered || kem.publicKey?.length !== 1568 || !pq.publicKey)
    throw Error('Both registered keys are required.'); return { address, height: String(kem.registeredHeight ?? '—'), mlkemPublicKey: kem.publicKey, pqPublicKey: pq.publicKey }; }
export async function checkRecipientSnapshot(snapshot, card) { if (!card || typeof card !== 'object' || Array.isArray(card))
    throw Error('Choose the signed public recipient card.'); const checked = await verifyRecipientCard({ card, chainId: CHAIN, address: snapshot.address, mlkemPublicKey: snapshot.mlkemPublicKey, pqPublicKey: snapshot.pqPublicKey }); if (checked === false)
    throw Error('Recipient card refused.'); return { height: snapshot.height }; }
export async function verifyRecipient(address, card) { addressOf(address); if (!card || typeof card !== 'object' || Array.isArray(card))
    throw Error('Choose the signed public recipient card.'); return checkRecipientSnapshot(await recipientSnapshot(address), card); }
export async function sealReport(report, address, card) { validateReport(report); await verifyRecipient(address, card); const id = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''); const envelope = await sealToAddresses({ rest: REST, chainId: CHAIN, purpose: context(address, id), mode: 'hybrid', recipients: [{ address, card }], plaintext: text.encode(JSON.stringify(report)) }); return validatePackage({ schema: 'repro.sealed.v1', chainId: CHAIN, recipient: address, id, envelope: envelopeToText(envelope) }); }
export function openReport(p, recovery) { validatePackage(p); const keys = decodeKeys(recovery); try {
    const clear = open({ chainId: CHAIN, purpose: context(p.recipient, p.id), envelope: envelopeFromText(p.envelope), keys });
    return validateReport(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(clear)));
}
finally {
    for (const v of Object.values(keys))
        if (v instanceof Uint8Array)
            v.fill(0);
} }
