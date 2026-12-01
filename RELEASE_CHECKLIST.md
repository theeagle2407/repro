# Release gates (do not mark unverified items as complete)

- [ ] Run `npm install`, `npm test`, `npm run test:crypto`, `npm run build`; preserve actual terminal output and package-lock.json.
- [ ] Run the five Security Lab checks; import a registered public card and verify its live raw registry record.
- [ ] Confirm all navigation opens real product workflows and no dedicated demo route is shipped.
- [ ] Full support request link: create, open in fresh browser tab, verify, confirm, import, seal, download, decrypt with correct local recovery, reject outsider and modified package. Uncheck confirmation and ensure import/seal is blocked.
- [ ] Real benign HAR: open DevTools on a non-sensitive page, Network, reload, export HAR (sanitized if offered), import into Repro. Check actual retained fields and exact decrypt result. Never commit HAR or recovery files. Test invalid and oversized files.
- [ ] Mobile navigation, keyboard focus, charts, no horizontal viewport overflow (tables may scroll internally), reduced-motion preference.
- [ ] Recover real registration transaction hashes from workshop logs or the chain explorer; validate sender, message, height and successful execution. Do not substitute a registration block for a transaction hash.
- [ ] Confirm clean git status; inspect tracked files for private keys and raw reports; no private recovery or identity backup files, env files, node_modules or original HARs. Verify actual source matches deployed commit.
- [ ] Build and deploy only dist/ with HTTPS and equivalent security headers. Check browser console, network, CSP, live registry requests, all public links and a fresh-browser end-to-end test.
- [ ] Final README, AI usage disclosures, license (including dependencies), documented limitations, test evidence and demo video. Do not claim formal audit, production wallet onboarding or transaction inclusion proofs unless independently demonstrated.

### Native identity release gate

- [ ] Install pinned SDK dependencies and run `npm test`, `npm run test:crypto`, `npm run build`.
- [ ] Create fresh dedicated identity, download encrypted backup, confirm it is saved, lock and restore the same address.
- [ ] Fund from faucet; register both keys and capture actual transaction hashes; verify registry and public card.
- [ ] Create support request using unlocked identity; open link in another browser session, verify recipient, seal report and decrypt using the restored identity.
- [ ] Confirm wrong password and modified backup rejected, wrong recipient cannot decrypt, no secret file committed, only password-encrypted backup persists when explicitly remembered; no plaintext key or password persistence.
- [ ] Verify browser POST/CORS behavior on deployment origin before claiming registration is working.

### Final controlled incident test

- [ ] Run `npm run test:incident` in a separate terminal, open the local test page in a fresh browser, record Network activity before clicking Run requests, export a sanitized HAR, then stop the server. This development-only fixture is not part of the shipped application.
- [ ] Send the captured report through a real support link and confirm 200/404/503 and a delayed 200 appear after decryption. No claim of an actual service outage: these are deliberate local HTTP responses.
- [ ] Confirm a nonempty minimized report never displays a 100% reduction.
