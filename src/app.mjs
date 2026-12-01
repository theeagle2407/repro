import { mountContext, resetContext, reportWithContext, showReceivedContext } from './context-ui.mjs';
import { mountWallet } from './wallet-ui.mjs';
import { mountIdentity, currentCard, currentRecovery } from './identity-ui.mjs';
import { mountLab } from './lab-ui.mjs';
import { makeRequest, validateRequest, requestFragment, parseRequestFragment, MAX_REQUEST } from './requests.mjs';
import { privacyAudit, filterRequests, filterLabel } from './insights.mjs';
import { renderPrivacy, renderInsights } from './insights-ui.mjs';
import { readHarWithAudit, minimizeHar, summarize, localRouteMap } from './report.mjs';
import { verifyRecipient, sealReport, openReport } from './crypto.mjs';
import { MAX_PACKAGE } from './package.mjs';
const $ = id => document.getElementById(id);
let generation = 0, report = null, verified = null, sealed = null, rxGeneration = 0, linked = null, linkReady = false, linkEpoch = 0, created = null, createEpoch = 0;
const status = (id, msg, type = '') => { $(id).textContent = msg; $(id).className = (id === 'request-header-status' ? 'request-header-status ' : '') + type; };
function setRequestStep(step) { for (const name of ['import', 'review', 'share']) {
    const el = $('step-' + name);
    if (name === step)
        el.setAttribute('aria-current', 'step');
    else
        el.removeAttribute('aria-current');
} }
function resetShare() { $('share-next').hidden = true; setRequestStep(report ? 'review' : 'import'); }
function invalidate() { resetShare(); generation++; verified = null; sealed = null; $('seal').disabled = true; $('download').hidden = true; $('verify').disabled = false; status('seal-status', ''); }
function clear() { invalidate(); report = null; setRequestStep('import'); resetContext(null); $('har').value = ''; $('report').hidden = true; $('rows').replaceChildren(); $('privacy-inspector').replaceChildren(); $('incident-insights').replaceChildren(); $('message').textContent = ''; $('source').textContent = ''; $('recipient').value = ''; $('card').value = ''; if (linked)
    $('recipient').value = linked.card.address; for (const id of ['count', 'failed', 'unknown'])
    $(id).textContent = '0'; }
function clearReceive() { rxGeneration++; showReceivedContext(null); $('sealed-file').value = ''; $('recovery-file').value = ''; $('use-identity-recovery').checked = false; $('received').hidden = true; $('rx-rows').replaceChildren(); $('rx-incident-insights').replaceChildren(); $('open-sealed').disabled = false; status('open-status', ''); }
function linkGate() { const allowed = !!linked && linkReady && $('confirm-request').checked; $('upload-section').hidden = $('request-banner').hidden ? false : !allowed; $('report').hidden = !report || (!$('request-banner').hidden && !allowed); }
async function loadLinked(hash, epoch) { try {
    const req = parseRequestFragment(hash);
    linked = req;
    $('request-address').textContent = req.card.address;
    $('linked-recipient').textContent = req.card.address;
    $('recipient').value = req.card.address;
    status('request-info', 'Checking the recipient against QoreChain…');
    const result = await verifyRecipient(req.card.address, req.card);
    if (epoch !== linkEpoch)
        return;
    linkReady = true;
    status('request-info', `Recipient verified`, 'good');
    status('request-header-status', 'Recipient verified', 'good');
}
catch {
    if (epoch !== linkEpoch)
        return;
    linkReady = false;
    status('request-header-status', 'Recipient not verified', 'bad');
    status('request-info', 'Request could not be verified. Ask your support provider for a fresh request.', 'bad');
}
finally {
    if (epoch === linkEpoch) {
        $('confirm-wrap').hidden = !linkReady;
        linkGate();
    }
} }
function route() { const hash = location.hash, isLink = hash.startsWith('#request='), prepare = hash === '#prepare' || isLink, receive = hash === '#receive', support = hash === '#support', lab = hash === '#lab', identity = hash === '#identity' || hash === '#profile', overview = hash === '#app', docs = ['#docs', '#docs-capture', '#docs-receiving', '#docs-sharing', '#docs-security'].includes(hash), product = prepare || receive || support || identity || overview, documentation = docs || lab; document.body.classList.toggle('product-mode', product); document.body.classList.toggle('docs-mode', documentation); $('site-header').hidden = product || documentation; $('site-footer').hidden = product || documentation; $('product-header').hidden = !product || isLink; $('product-nav').hidden = !product || isLink; document.body.classList.toggle('request-mode', isLink); $('request-header').hidden = !isLink; $('prepare-heading').hidden = isLink; $('request-heading').hidden = !isLink; status('request-header-status', 'Checking recipient'); $('docs-header').hidden = !documentation; $('docs-nav').hidden = !documentation; $('overview').hidden = !overview; $('documentation').hidden = !docs; document.querySelectorAll('[data-doc]').forEach(el => el.hidden = el.dataset.doc !== hash.slice(1)); $('product-location').textContent = prepare ? 'Prepare report' : receive ? 'Open report' : support ? 'Support requests' : identity ? 'Profile' : 'Overview'; linkEpoch++; linked = null; linkReady = false; $('confirm-request').checked = false; $('request-banner').hidden = !isLink; $('confirm-wrap').hidden = true; $('request-address').textContent = ''; $('linked-recipient').hidden = !isLink; $('linked-recipient').textContent = ''; $('manual-recipient').hidden = isLink; $('verify').hidden = isLink; clear(); linkGate(); $('landing').hidden = product || documentation; $('workspace').hidden = !prepare; $('receiver').hidden = !receive; $('support').hidden = !support; $('lab').hidden = !lab; $('identity').hidden = !identity; document.querySelectorAll('nav a').forEach(a => { if (a.getAttribute('href') === (isLink ? '#prepare' : hash))
    a.setAttribute('aria-current', 'page');
else
    a.removeAttribute('aria-current'); }); if (identity)
    $('account-link').setAttribute('aria-current', 'page');
else
    $('account-link').removeAttribute('aria-current'); $('mobile-nav').open = false; if (!receive)
    clearReceive();
else if (currentRecovery()) {
    $('use-identity-recovery').checked = true;
} if (!support)
    resetRequest(); if (isLink)
    loadLinked(hash, linkEpoch); if (product || documentation || hash === '#home' || !hash)
    window.scrollTo(0, 0);
else
    requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()); }
window.addEventListener('hashchange', route);
$('confirm-request').addEventListener('change', () => { invalidate(); if (!$('confirm-request').checked)
    clear(); linkGate(); });
$('leave-request').addEventListener('click', () => { location.hash = '#prepare'; });
function render(r, prefix = '') { const s = summarize(r); $(prefix + 'count').textContent = s.requests; $(prefix + 'failed').textContent = s.failed; $(prefix + 'unknown').textContent = s.unknown; function renderRows(filter = 'all') { const fragment = document.createDocumentFragment(); let shown = 0; for (const row of filterRequests(r, filter)) {
    shown++;
    const tr = document.createElement('tr');
    for (const [i, v] of [row.request, row.route === null ? '—' : `Route ${row.route}`, row.method, row.status === null ? '—' : row.status === 0 ? 'No response' : row.status, row.durationMs === null ? '—' : `${row.durationMs} ms`, row.waitMs === null ? '—' : `${row.waitMs} ms`].entries()) {
        const td = document.createElement('td');
        td.textContent = v;
        if (i === 3 && (row.status === 0 || row.status >= 400))
            td.className = 'error';
        tr.append(td);
    }
    fragment.append(tr);
} $(prefix + 'rows').replaceChildren(fragment); $(prefix + 'table-count').textContent = `${filterLabel(filter)} · Showing ${shown} of ${r.requests.length} requests`; } renderRows(); renderInsights($(prefix + 'incident-insights'), r, renderRows, () => $(prefix + 'table-count').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); }
function show(r, source, audit, routeMap) { renderPrivacy($('privacy-inspector'), audit); report = r; setRequestStep('review'); resetContext(r, routeMap); $('source').textContent = source; render(r); if (linked && linkReady && $('confirm-request').checked) {
    verified = { address: linked.card.address, card: linked.card };
    $('seal').disabled = false;
    status('seal-status', 'Verified support recipient selected. Keys will be checked again before sealing.', 'good');
} $('report').hidden = false; $('report').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
async function importHar(file) { if (!file || $('upload-section').hidden)
    return; clear(); const current = generation; try {
    const { report: r, audit, localRoutes } = await readHarWithAudit(file);
    if (current === generation)
        show(r, 'LOCAL FILE', audit, localRoutes);
}
catch (err) {
    if (current === generation)
        $('message').textContent = err.message;
} }
$('har').addEventListener('change', e => importHar(e.target.files[0]));
const drop = $('har-drop');
for (const event of ['dragenter', 'dragover'])
    drop.addEventListener(event, e => { e.preventDefault(); drop.classList.add('dragging'); });
drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('dragging'); if (e.dataTransfer.files.length === 1)
    importHar(e.dataTransfer.files[0]);
else
    status('message', 'Choose one HAR file.', 'bad'); });
$('sample').addEventListener('click', () => { clear(); const entries = [200, 200, 502, 200, 0, 201].map((status, i) => ({ request: { url: `https://example.invalid/api/${i % 3}?session=synthetic`, method: i % 2 ? 'POST' : 'GET', headers: [{ name: 'Authorization', value: 'synthetic-only' }], cookies: [{ name: 'session', value: 'synthetic-only' }], ...(i % 2 ? { postData: { text: 'synthetic-only' } } : {}) }, response: { status, content: { text: 'synthetic private payload' } }, startedDateTime: '2026-01-01T00:00:00Z', time: i === 2 ? 1680 : 80 + i * 167, timings: { wait: i === 2 ? 1400 : 50 + i * 120 } })); const har = { log: { entries } }; const r = minimizeHar(har); show(r, 'SYNTHETIC EXAMPLE', privacyAudit(har, r, new TextEncoder().encode(JSON.stringify(har)).length), localRouteMap(har)); });
$('reset').addEventListener('click', clear);
async function jsonFile(input, max) { const f = $(input).files[0]; if (!f || f.size > max)
    throw Error('Choose a valid file within the size limit.'); return JSON.parse(await f.text()); }
$('recipient').addEventListener('input', invalidate);
$('card').addEventListener('change', invalidate);
$('verify').addEventListener('click', async () => { invalidate(); const g = generation; $('verify').disabled = true; status('seal-status', 'Verifying recipient…'); try {
    if (!$('request-banner').hidden && (!linked || !linkReady || !$('confirm-request').checked))
        throw Error('Confirm the verified support recipient first.');
    const address = linked ? linked.card.address : $('recipient').value.trim();
    const card = linked ? linked.card : await jsonFile('card', 128 * 1024);
    const result = await verifyRecipient(address, card);
    if (g !== generation)
        return;
    verified = { address, card };
    $('seal').disabled = false;
    status('seal-status', `Recipient verified`, 'good');
}
catch (e) {
    if (g === generation)
        status('seal-status', `Verification failed: ${e.message}`, 'bad');
}
finally {
    if (g === generation)
        $('verify').disabled = false;
} });
$('seal').addEventListener('click', async () => { if (!verified || !report)
    return; let r; try {
    r = reportWithContext(report);
}
catch (e) {
    status('seal-status', e.message, 'bad');
    $('incident-details').open = true;
    $('incident-details').scrollIntoView({ block: 'center' });
    return;
} const g = ++generation, v = verified; sealed = null; resetShare(); $('download').hidden = true; $('verify').disabled = true; $('seal').disabled = true; status('seal-status', 'Verifying recipient and encrypting…'); try {
    const result = await sealReport(r, v.address, v.card);
    if (g !== generation)
        return;
    sealed = result;
    setRequestStep('share');
    $('download').hidden = false;
    status('seal-status', 'Encrypted report ready. Share only the downloaded package.', 'good');
}
catch (e) {
    if (g === generation) {
        verified = linked && linkReady && $('confirm-request').checked ? { address: linked.card.address, card: linked.card } : null;
        status('seal-status', `Encryption failed: ${e.message}`, 'bad');
    }
}
finally {
    if (g === generation) {
        $('verify').disabled = false;
        $('seal').disabled = !verified;
    }
} });
$('download').addEventListener('click', () => { if (!sealed)
    return; const url = URL.createObjectURL(new Blob([JSON.stringify(sealed)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `repro-${sealed.id.slice(0, 10)}.repro`; a.click(); $('share-next').hidden = false; setTimeout(() => URL.revokeObjectURL(url), 1000); });
for (const id of ['sealed-file', 'recovery-file', 'use-identity-recovery'])
    $(id).addEventListener('change', () => { rxGeneration++; showReceivedContext(null); $('received').hidden = true; $('rx-rows').replaceChildren(); $('rx-incident-insights').replaceChildren(); $('open-sealed').disabled = false; status('open-status', ''); });
$('recovery-file').addEventListener('change', () => { if ($('recovery-file').files.length)
    $('use-identity-recovery').checked = false; });
$('clear-receiver').addEventListener('click', () => { clearReceive(); if (currentRecovery())
    $('use-identity-recovery').checked = true; });
$('open-sealed').addEventListener('click', async () => { const g = ++rxGeneration; showReceivedContext(null); $('open-sealed').disabled = true; $('received').hidden = true; $('rx-rows').replaceChildren(); $('rx-incident-insights').replaceChildren(); status('open-status', 'Opening on device…'); try {
    const p = await jsonFile('sealed-file', MAX_PACKAGE), k = $('use-identity-recovery').checked ? currentRecovery() : await jsonFile('recovery-file', 128 * 1024);
    if (g !== rxGeneration)
        return;
    if (!k)
        throw Error('Unlock identity first.');
    const r = openReport(p, k);
    render(r, 'rx-');
    showReceivedContext(r);
    $('received').hidden = false;
    status('open-status', 'Report opened securely.', 'good');
}
catch {
    if (g === rxGeneration)
        status('open-status', 'Unable to open: incorrect recovery key, modified package or invalid report.', 'bad');
}
finally {
    if (g === rxGeneration) {
        $('recovery-file').value = '';
        $('open-sealed').disabled = false;
    }
} });
function resetRequest() { createEpoch++; created = null; $('request-card').value = ''; $('request-link').value = ''; $('request-output').hidden = true; $('preview-request').removeAttribute('href'); $('create-request').disabled = false; $('import-request').value = ''; status('create-status', ''); status('import-status', ''); }
$('reset-request').addEventListener('click', resetRequest);
$('request-card').addEventListener('change', () => { createEpoch++; created = null; $('request-output').hidden = true; $('request-link').value = ''; $('preview-request').removeAttribute('href'); $('create-request').disabled = false; status('create-status', ''); });
async function createSupportRequest(useActive = false) { const epoch = ++createEpoch; created = null; $('request-output').hidden = true; $('create-request').disabled = true; status('create-status', 'Verifying recipient…'); try {
    const req = makeRequest(useActive ? currentCard() : await jsonFile('request-card', MAX_REQUEST));
    const result = await verifyRecipient(req.card.address, req.card);
    if (epoch !== createEpoch)
        return;
    const url = new URL(location.href);
    url.search = '';
    url.hash = requestFragment(req);
    created = req;
    $('request-link').value = url.href;
    $('preview-request').href = url.href;
    $('request-output').hidden = false;
    status('create-status', `Recipient verified`, 'good');
}
catch (e) {
    if (epoch === createEpoch)
        status('create-status', `Request refused: ${e.message}`, 'bad');
}
finally {
    if (epoch === createEpoch)
        $('create-request').disabled = false;
} }
$('create-request').addEventListener('click', () => createSupportRequest());
$('use-identity-card').addEventListener('click', () => createSupportRequest(true));
$('copy-request').addEventListener('click', async () => { if (!created)
    return; try {
    await navigator.clipboard.writeText($('request-link').value);
    status('create-status', 'Request link copied.', 'good');
}
catch {
    $('request-link-details').open = true;
    $('request-link').select();
    status('create-status', 'Select and copy the link manually.');
} });
$('save-request').addEventListener('click', () => { if (!created)
    return; const url = URL.createObjectURL(new Blob([JSON.stringify(created)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'support.repro-request'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
$('load-request').addEventListener('click', async () => { const epoch = linkEpoch; try {
    const req = validateRequest(await jsonFile('import-request', MAX_REQUEST));
    if (epoch === linkEpoch)
        location.hash = requestFragment(req);
}
catch {
    if (epoch === linkEpoch)
        status('import-status', 'Invalid public support request file.', 'bad');
} });
mountContext(() => { generation++; sealed = null; resetShare(); $('download').hidden = true; $('verify').disabled = false; $('seal').disabled = !verified; status('seal-status', ''); });
mountIdentity();
mountWallet();
mountLab();
route();
