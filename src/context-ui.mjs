import { issueTypes, routeTypes, withIncident } from './incident-context.mjs';
const $ = id => document.getElementById(id);
function option(value, label) { const o = document.createElement('option'); o.value = value; o.textContent = label; return o; }
function fill(el, types, placeholder) { el.replaceChildren(option('', placeholder), ...Object.entries(types).map(([v, t]) => option(v, t))); }
let rows = [], localRoutes = new Map();
export function mountContext(onChange) { fill($('incident-type'), issueTypes, 'Select a category'); for (const id of ['incident-type', 'incident-reference', 'incident-description', 'incident-confirm'])
    $(id).addEventListener(id === 'incident-reference' || id === 'incident-description' ? 'input' : 'change', () => { if (id !== 'incident-confirm')
        $('incident-confirm').checked = false; onChange(); }); $('reveal-routes').addEventListener('change', () => { for (const r of rows) {
    r.hint.hidden = !$('reveal-routes').checked;
    r.hint.textContent = r.hint.hidden ? '' : (localRoutes.get(r.route) ?? 'Unavailable');
} }); $('route-categories').addEventListener('change', () => { $('incident-confirm').checked = false; onChange(); }); }
export function resetContext(report, routeMap = new Map()) {
    localRoutes = routeMap;
    $('reveal-routes').checked = false;
    $('incident-type').value = '';
    $('incident-reference').value = '';
    $('incident-description').value = '';
    $('incident-confirm').checked = false;
    $('incident-details').open = false;
    rows = [];
    $('route-categories').replaceChildren();
    if (!report)
        return;
    const counts = new Map();
    for (const r of report.requests) {
        if (r.route === null)
            continue;
        counts.set(r.route, (counts.get(r.route) || 0) + (r.status === 0 || r.status >= 400 ? 1 : 0));
    }
    for (const [route] of [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 10)) {
        const label = document.createElement('label');
        label.textContent = `Route ${route}`;
        const select = document.createElement('select');
        fill(select, routeTypes, 'Keep anonymous');
        const hint = document.createElement('span');
        hint.className = 'route-hint';
        hint.hidden = true;
        label.append(hint, select);
        $('route-categories').append(label);
        rows.push({ route, select, hint });
    }
}
export function reportWithContext(report) { return withIncident(report, { type: $('incident-type').value, reference: $('incident-reference').value.trim(), description: $('incident-description').value.trim(), routes: rows.filter(r => r.select.value).map(r => ({ route: r.route, type: r.select.value })) }, $('incident-confirm').checked); }
export function showReceivedContext(report) { const box = $('rx-context'); box.replaceChildren(); box.hidden = !report?.incident; if (!report?.incident)
    return; const c = report.incident; const h = document.createElement('h2'); h.textContent = 'Incident context'; box.append(h); const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Provided by the sender; not independently verified.'; box.append(p); for (const [label, value] of [['Category', issueTypes[c.type]], ['Support reference', c.reference], ['Description', c.description], ['Route categories', c.routes.map(r => `Route ${r.route}: ${routeTypes[r.type]}`).join('\n')]]) {
    if (!value)
        continue;
    const dt = document.createElement('strong');
    dt.textContent = label;
    const dd = document.createElement('p');
    dd.className = 'context-value';
    dd.textContent = value;
    box.append(dt, dd);
} }
