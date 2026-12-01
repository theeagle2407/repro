# Repro

**Share the problem. Not your secrets.**

Repro is a private diagnostic exchange for developers and technical support teams. It turns browser network captures into actionable, minimized reports and encrypts them for a verified recipient using QoreChain's post-quantum infrastructure.

## Why Repro

A support ticket should never become a security incident.

In October 2023, Okta disclosed unauthorized access to its customer support system. Its investigation found that files associated with 134 customers had been accessed, including diagnostic HAR files containing session tokens. In March 2026, Cloudflare introduced controls to detect and sanitize HAR uploads, underscoring the continuing risk of exposing credentials during routine troubleshooting.

**Sources:** [Okta's October 20, 2023 advisory](https://sec.okta.com/articles/2023/10/tracking-unauthorized-access-oktas-support-system/), [Okta's root-cause report](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), and [Cloudflare's March 25, 2026 HAR protection update](https://developers.cloudflare.com/changelog/post/2026-03-25-har-file-detection-and-sanitization/).

Developers need to share evidence of a failure, not their credentials, private endpoints or customer payloads. Existing sanitizers address parts of this problem. Repro brings data minimization, diagnostic intelligence, recipient verification and post-quantum encrypted handoff into a single workflow. It complements existing support systems rather than replacing them.

Repro retains request methods, HTTP status codes, anonymous route groups and rounded timings while excluding raw URLs, headers, cookies, payloads and absolute timestamps from the default report. Developers review the minimized evidence, optionally add context and encrypt it on-device for a verified recipient. Engineers can investigate errors and latency without receiving the original capture. This reduces diagnostic exposure; it does not prevent every support-system compromise or guarantee anonymity.

## How it works

1. **Request:** A support engineer enables secure receiving in Profile and creates a support request link or file.
2. **Prepare:** The developer opens the request, confirms the recipient through a trusted support channel and imports a HAR. No developer account or wallet is required. A focused import, review and share flow separates the sender experience from the engineer application.
3. **Review:** Privacy Inspector shows excluded field counts and size reduction. Incident Intelligence highlights errors, slow requests and anonymous route groups. Optional incident context can be explicitly approved for sharing.
4. **Encrypt:** Repro verifies the signed recipient card against QoreChain's registered keys and encrypts the report locally.
5. **Investigate:** The developer sends the encrypted `.repro` file through the existing support channel. The engineer opens it using the unlocked receiving profile and reviews the reconstructed diagnostics.

```mermaid
flowchart LR
    E[Support engineer] -->|Public support request| D[Developer browser]
    H[HAR capture] --> D
    D --> M[Local minimization and review]
    M --> S[QoreSeal encryption]
    Q[QoreChain Diana public key registry] -->|Registered public keys| S
    S --> P[Encrypted .repro package]
    P -->|Existing support channel| R[Recipient browser]
    R --> A[Local decryption and incident analysis]
```

## Product capabilities

| Capability | Purpose |
|---|---|
| Privacy Inspector | Show observed excluded fields and actual report-size reduction before encryption |
| Incident Intelligence | Filter status categories, compare request durations, inspect average and p95 latency, and identify failures |
| Incident context | Share reviewed descriptions, support references and predefined route categories inside encryption |
| Support requests | Share a verified recipient card through a link or request file |
| Profile | Create a dedicated receiving identity, register keys, save an encrypted backup, lock and restore access |
| Secure exchange | Encrypt and open portable reports locally, with no diagnostic upload service |
| Security Lab | Execute local positive and negative controls and verify a real registered recipient card |

## QoreChain integration

Repro uses the official QoreSeal and QoreSign SDKs, pinned to version `0.1.0`.

- **ML-KEM-1024 and X25519:** QoreSeal hybrid recipient encryption.
- **ML-DSA-87:** post-quantum signing and signed recipient key binding.
- **Diana registry:** retrieve registered public keys and verify recipient cards before sealing.
- **Native enrollment:** generate dedicated receiving identities locally, submit signing-key and encryption-key registration transactions, confirm execution and verify the resulting card.
- **Client-side opening:** the intended recipient's private encryption material is used on-device; diagnostic reports are not stored on-chain.

QoreX is optional for funding a dedicated testnet receiving identity; it is not the report decryption key store. The funding adapter has mock-provider test coverage, but live QoreX funding is not verified. Repro does not request wallet seed phrases.

See [VERIFICATION.md](VERIFICATION.md) for successful native registration transactions, reproducible tests and direct public registry links.

## Run locally

Node.js 22+ recommended (package minimum: Node 20).

```bash
npm ci
npm test
npm run test:crypto
npm run dev
```

Open `http://127.0.0.1:4173`. The development command builds the browser bundle and serves it locally.

To create an engineer profile, open Profile, create a dedicated receiving identity, save the password-encrypted backup, fund its Diana address with test QOR and approve key registration. Keep backups outside the repository. A returning engineer can restore the backup or explicitly remember the encrypted backup on the device.

To generate a controlled network incident for development, run `npm run test:incident` and open `http://127.0.0.1:4174`. Record its requests in browser DevTools and export a sanitized HAR. The fixture intentionally generates two HTTP errors and a delayed response; it is not part of the deployed app.

## Architecture and source

| Module | Responsibility |
|---|---|
| `src/report.mjs` | Strict allowlisted HAR minimization |
| `src/insights.mjs`, `src/insights-ui.mjs` | Privacy counts, incident analysis and interactive views |
| `src/incident-context.mjs` | Explicitly approved context and v2 report validation |
| `src/crypto.mjs`, `src/package.mjs` | Registry verification, SDK sealing/opening and authenticated package format |
| `src/identity.mjs` | Key derivation, native enrollment and recipient card creation |
| `src/identity-backup.mjs`, `src/remembered-identity.mjs` | Password-encrypted backups and opt-in local persistence |
| `src/requests.mjs` | Public support request serialization and validation |
| `src/security-lab.mjs` | Reproducible security checks |
| `tests/` | Unit tests and real SDK integration tests |

## Verification and limitations

The maintainer verified release 0.11.0 with **50 passing unit tests, 7 passing real SDK integration tests and a successful production build**. A subsequent focused customer-flow refinement passed 51 unit tests in the development environment; rerun the SDK integration tests and production build for the final revision. Earlier browser tests demonstrated local security checks, wrong-recipient rejection and tamper rejection. Live native registration and cross-browser encrypted handoff were demonstrated on Diana. A real benign HAR and a separate controlled failure capture were processed successfully. See [VERIFICATION.md](VERIFICATION.md) for scope and remaining release gates.

Repro minimizes data; it does not guarantee anonymity, identify every secret typed manually, authenticate the sender or prove the root cause of every failure. An on-chain public key and signed card do not prove organizational authority: confirm the recipient address via a trusted channel. Private identity backups must be protected. The recipient can read and retain the decrypted report. The current release targets Diana testnet, has no automatic server delivery or team access management, and has not undergone independent security auditing. See [THREAT_MODEL.md](THREAT_MODEL.md).

## Deployment

```bash
npm run build
```

Host only `dist/` over HTTPS. The build includes `_headers` for compatible static hosts; verify equivalent response headers on the actual deployed origin. Recheck live registry calls, registration, fresh-browser support links, mobile layout and decryption after deployment. The development fixture and private files must not be deployed.

## References

- [QoreSeal documentation](https://docs.qorechain.io/developer-tools/qoreseal/)
- [QoreChain Workshop 3](https://docs.qorechain.io/build-before-qday/workshop-3/)
- [Official reference implementation](https://github.com/qorechain/build-before-qday/tree/main/workshop-3/01-qoreseal)
- [AI usage and development contributions](AI_USAGE.md)
- [Security and threat model](THREAT_MODEL.md)

MIT licensed for Repro's original code. Third-party dependencies retain their respective licenses.

Built for QoreChain.
