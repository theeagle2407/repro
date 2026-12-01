import { getRemembered, remember, forget } from './remembered-identity.mjs';
import { createIdentity, restoreIdentity, disposeIdentity, identityStatus, registerIdentity, verifiedIdentityCard, recoveryOf } from './identity.mjs';
const $ = id => document.getElementById(id);
const say = (msg, cls = '') => { $('identity-status').textContent = msg; $('identity-status').className = cls; };
const download = (data, name) => { const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
let active = null, backup = null, card = null, busy = false, ack = false, remembered = null, storageOk = true, storageInvalid = false;
function readSaved() { try {
    remembered = getRemembered(localStorage);
    storageOk = true;
    storageInvalid = false;
}
catch {
    remembered = null;
    storageInvalid = true;
    try {
        localStorage.getItem('repro.encrypted-identity.v1');
        storageOk = true;
    }
    catch {
        storageOk = false;
    }
} }
export function currentCard() { return card; }
export function currentRecovery() { return active ? recoveryOf(active) : null; }
export function identityAddress() { return active?.address ?? null; }
function paint() { const unlocked = !!active; $('remembered-unlock').hidden = !remembered || unlocked; $('remembered-address').textContent = remembered?.address ?? ''; $('forget-identity').hidden = (!remembered && !storageInvalid) || unlocked; $('remember-identity').hidden = !unlocked || !backup || !storageOk || remembered?.address === active?.address; $('remember-identity').disabled = busy || !ack; $('unlock-remembered').disabled = busy; $('forget-identity').disabled = busy; $('identity-start').hidden = unlocked; $('identity-manage').hidden = !unlocked; $('identity-address').textContent = active?.address ?? ''; $('identity-save').hidden = !backup; $('backup-confirm-wrap').hidden = !unlocked || ack; $('identity-register').disabled = busy || !ack; $('identity-refresh').disabled = busy; $('identity-lock').disabled = busy; $('identity-recovery').disabled = busy || !ack; $('registration-steps').hidden = !!card; $('receiving-ready').hidden = !card; $('identity-card').hidden = !card; $('identity-request').hidden = !card; for (const id of ['identity-create', 'identity-restore', 'identity-save', 'identity-copy'])
    $(id).disabled = busy; const use = $('use-identity-card'), rx = $('use-identity-recovery'); use.hidden = !card; use.disabled = !card || busy; rx.disabled = !active || busy; $('active-recovery-wrap').hidden = !active; if (!active)
    rx.checked = false;
else if (!busy && !$('recovery-file').files.length)
    rx.checked = true; $('support-setup').hidden = !!card; $('support-setup-note').textContent = card ? 'Your receiving identity is ready. Create a request for your customer.' : 'Set up secure receiving to create a request.'; $('receiver-setup').hidden = unlocked; $('profile-indicator').hidden = !card; $('account-link').setAttribute('aria-label', card ? 'Profile — receiving enabled' : unlocked ? 'Profile — account unlocked' : remembered ? 'Profile — account locked' : 'Profile'); }
function clearIdentity() { disposeIdentity(active); active = null; backup = null; card = null; ack = false; $('backup-confirm').checked = false; $('fee-approve').checked = false; $('identity-password').value = ''; $('identity-confirm-password').value = ''; $('restore-password').value = ''; $('remembered-password').value = ''; $('identity-file').value = ''; $('identity-pq').textContent = '—'; $('identity-kem').textContent = '—'; $('identity-balance').textContent = '—'; $('receiving-balance').textContent = '—'; $('identity-height').textContent = '—'; $('identity-txs').replaceChildren(); paint(); }
async function task(fn) { if (busy)
    return; busy = true; paint(); try {
    await fn();
}
catch (e) {
    say(e.message || 'Operation failed.', 'bad');
}
finally {
    busy = false;
    paint();
} }
async function refresh() { card = null; const s = await identityStatus(active); $('identity-pq').textContent = s.pq === 'match' ? 'Registered' : s.pq === 'missing' ? 'Not registered' : 'Different key registered'; $('identity-kem').textContent = s.kem === 'match' ? 'Registered' : s.kem === 'missing' ? 'Not registered' : 'Different key registered'; $('identity-balance').textContent = /^\d+$/.test(s.balance) ? `${(Number(s.balance) / 1e6).toLocaleString('en-US', { maximumFractionDigits: 6 })} QOR` : 'Unavailable'; $('receiving-balance').textContent = $('identity-balance').textContent; $('identity-height').textContent = s.height; if (s.pq === 'match' && s.kem === 'match') {
    const result = await verifiedIdentityCard(active);
    card = result.card;
    say('Secure receiving is enabled.', 'good');
}
else if (s.pq === 'conflict' || s.kem === 'conflict')
    say('Registered keys differ. Repro will not overwrite them.', 'bad');
else
    say('Fund your receiving identity, then enable secure receiving.'); }
export function mountIdentity() { readSaved(); paint(); $('remember-identity').addEventListener('click', () => task(async () => { if (!active || !backup || !ack)
    throw Error('Save your backup first.'); if (remembered && remembered.address !== active.address && !confirm('Replace the encrypted identity saved in this browser? Your downloaded backup is unchanged.'))
    return; remember(localStorage, backup); readSaved(); say('Encrypted identity saved in this browser. You will still need your password.', 'good'); })); $('unlock-remembered').addEventListener('click', () => task(async () => { if (!remembered)
    throw Error('No saved identity.'); const p = $('remembered-password').value; $('remembered-password').value = ''; say('Unlocking locally…'); active = await restoreIdentity(remembered, p); backup = remembered; ack = true; paint(); await refresh(); })); $('forget-identity').addEventListener('click', () => task(async () => { if (!confirm('Remove the encrypted identity from this browser? Keep your downloaded backup to restore access.'))
    return; forget(localStorage); readSaved(); say('Saved identity removed from this browser.', 'good'); })); $('identity-create').addEventListener('click', () => task(async () => { const p = $('identity-password').value, c = $('identity-confirm-password').value; $('identity-password').value = ''; $('identity-confirm-password').value = ''; if (p !== c || p.length < 12 || p.length > 256)
    throw Error('Enter matching passwords of 12–256 characters.'); say('Creating a dedicated identity on this device…'); const result = await createIdentity(p); active = result.identity; backup = result.backup; ack = false; paint(); say('Receiving identity created. Save your encrypted backup to continue.', 'good'); })); $('identity-restore').addEventListener('click', () => task(async () => { const f = $('identity-file').files[0], p = $('restore-password').value; $('restore-password').value = ''; $('remembered-password').value = ''; $('identity-file').value = ''; if (!f || f.size > 16384)
    throw Error('Choose a valid Repro identity backup.'); const parsed = JSON.parse(await f.text()); say('Unlocking locally…'); active = await restoreIdentity(parsed, p); backup = parsed; ack = true; paint(); await refresh(); })); $('identity-save').addEventListener('click', () => { if (backup)
    download(backup, `repro-${active.address.slice(-8)}.identity.json`); }); $('backup-confirm').addEventListener('change', () => { ack = $('backup-confirm').checked; paint(); }); $('identity-copy').addEventListener('click', async () => { try {
    await navigator.clipboard.writeText(active.address);
    say('Address copied.', 'good');
}
catch {
    say('Select and copy the displayed address.');
} }); $('identity-refresh').addEventListener('click', () => task(refresh)); $('identity-register').addEventListener('click', () => task(async () => { if (!active || !ack)
    throw Error('Save your identity backup first.'); if (!$('fee-approve').checked)
    throw Error('Approve the maximum registration fee first.'); card = null; $('fee-approve').checked = false; await registerIdentity(active, ({ message, hash }) => { say(hash ? 'Transaction submitted. Waiting for confirmation…' : 'Enabling secure receiving…'); if (hash) {
    const a = document.createElement('a');
    a.href = 'https://dashboard.qorechain.io/explorer/tx/' + hash;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `Registration transaction: ${hash}`;
    const li = document.createElement('li');
    li.append(a);
    $('identity-txs').append(li);
} }); await refresh(); })); $('identity-card').addEventListener('click', () => { if (card)
    download(card, `repro-${active.address.slice(-8)}.card.json`); }); $('identity-recovery').addEventListener('click', () => { if (!active || !ack)
    return; if (!confirm('This recovery file is NOT password protected. It can decrypt reports addressed to this identity. Keep it private. Continue?'))
    return; download(recoveryOf(active), `repro-${active.address.slice(-8)}.recovery.json`); }); $('identity-lock').addEventListener('click', () => { if (busy)
    return; if (!ack && !confirm('You have not confirmed saving your backup. Locking may permanently lose this identity. Continue?'))
    return; clearIdentity(); say('Identity locked. Restore the encrypted backup to continue.'); }); }
