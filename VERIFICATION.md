# Repro — verification record

Release: **0.11.0**. Network: **qorechain-diana**. These are observed maintainer results, not an independent audit or a cryptographic light-client proof.

## Native registration

Receiving account: `qor19fsy6fuq7qw29u5ez9q63vn46p6e33yka5l8pk`.

| Operation | Block | Execution code | Transaction |
|---|---:|---:|---|
| `/qorechain.pqc.v1.MsgRegisterPQCKeyV2` | 11093328 | 0 | [03D7383E57703114070C50273B86414968AC3CC35B1F347C6BCF1B961961CA00](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/03D7383E57703114070C50273B86414968AC3CC35B1F347C6BCF1B961961CA00) |
| `/qorechain.pqc.v1.MsgRegisterKEMKey` | 11093333 | 0 | [2DB366D6F9BCDF71A2CD92FE0B698298C315F6DA3D512727295FA63828524818](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/2DB366D6F9BCDF71A2CD92FE0B698298C315F6DA3D512727295FA63828524818) |

The maintainer's December 1, 2026 REST output reports a successful KEM registration, algorithm ID 2 (`mlkem1024`), hybrid verification status `verified`, 247499 gas used and 25453 uqor fee for that transaction. The [public KEM registry record](https://api-testnet.qore.host/qorechain/pqc/v1/kem/qor19fsy6fuq7qw29u5ez9q63vn46p6e33yka5l8pk) reports `found: true` and registered height `11093333`. These are public records; no private recovery material is needed to inspect them.

Reproduce the lookups:

```bash
curl -fsS 'https://api-testnet.qore.host/qorechain/pqc/v1/kem/qor19fsy6fuq7qw29u5ez9q63vn46p6e33yka5l8pk' | python3 -m json.tool
curl -fsS 'https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/03D7383E57703114070C50273B86414968AC3CC35B1F347C6BCF1B961961CA00' | python3 -m json.tool
curl -fsS 'https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/2DB366D6F9BCDF71A2CD92FE0B698298C315F6DA3D512727295FA63828524818' | python3 -m json.tool
```

## Automated checks — 0.11.0

Run `npm ci`, `npm test`, `npm run test:crypto`, `npm run build`.

Maintainer results: **51/51 unit tests; 7/7 real SDK integration tests; browser bundle created in dist/** (final focused customer-flow refinement). The SDK integration suite covers authorized opening, unrelated keys, modified ciphertext, changed case context, Security Lab execution, identity restoration and encryption of approved incident context. The dependency-free suite was also rerun on the reconstructed release archives with 50 passing tests. QoreX adapter unit tests use mocked providers.

## Browser evidence

- Earlier Security Lab: five local checks passed; a live registered public card was accepted and a modified binding rejected. The workshop recipient used for this check was a different account, registered at height 11074303.
- Native receiving identity: application showed the new account ready to receive; the public transaction records above confirm both registrations.
- Cross-browser handoff: engineer generated a support link; developer opened it in an incognito session, verified the recipient, imported a benign real HAR, added context and encrypted the report. The engineer opened it using the unlocked identity. The UI displayed three requests, zero HTTP errors, and the submitted incident context.
- The benign capture displayed 363.5 KB before minimization and 283 B after minimization, excluding 73 header entries, three full URL fields, three response-text fields and three absolute timestamps. Sizes are rounded display values, not encrypted package sizes; excluded-field counts are not counts of confirmed secrets.
- A separate controlled local HTTP incident produced actual 200, 404, 503 and delayed 200 responses. Repro's sender view showed four requests, two failed requests and a 1350 ms slow request (rounded). This was a deliberate development test, not an actual company outage.

## Still to verify before publication

- Complete the encrypted handoff of the controlled failure capture and reopen after browser profile lock/restore.
- Inspect the actual staged source, lockfile, and any locally added files for private material.
- Verify deployed HTTPS headers, browser console, registration and registry access from the production origin, and run the complete workflow in fresh browser sessions.
- Check mobile layout and keyboard interactions in the deployed build.

No independent security audit, live QoreX transfer, mainnet support, customer adoption, organizational identity attestation or production deployment is claimed by this record.
