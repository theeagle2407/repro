import { analyze, classify, statusLabels, filterRequests, filterLabel, reductionLabel } from './insights.mjs';
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls)
    n.className = cls; if (text !== undefined)
    n.textContent = text; return n; };
const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs))
    n.setAttribute(k, v); return n; };
const fmt = n => n === null ? '—' : `${n.toLocaleString()} ms`;
const size = n => n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`;
function panel(title, sub) { const box = el('section', 'intel-panel'); box.append(el('h3', '', title), el('p', 'intel-sub', sub)); return box; }
function stat(label, value) { const n = el('div', 'intel-stat'); n.append(el('span', '', label), el('strong', '', value)); return n; }
export function renderPrivacy(root, audit) { root.replaceChildren(); const a = panel('Privacy inspector', 'Observed fields excluded from the capture. Counts stay local; optional incident context is separate.'); const stats = el('div', 'intel-stats'); stats.append(stat('Original capture', size(audit.inputBytes)), stat('Minimized JSON', size(audit.outputBytes))); a.append(stats); const reduction = reductionLabel(audit.inputBytes, audit.outputBytes); if (reduction !== null)
    a.append(el('p', 'intel-note', reduction)); const rows = el('dl', 'audit-rows'); for (const [key, label] of Object.entries({ urls: 'Full URL fields', queryUrls: 'URLs with query strings', headers: 'Header entries', authHeaders: 'Auth / cookie / API-key headers', cookies: 'Cookie entries', requestBodies: 'Request body fields', responseBodies: 'Response text fields', timestamps: 'Absolute request timestamps' })) {
    rows.append(el('dt', '', label), el('dd', '', String(audit.counts[key])));
} a.append(rows, el('p', 'intel-note', 'Categories overlap. Counts indicate fields, not confirmed secrets. Unknown fields are also excluded. Timing, method, status and route patterns remain visible to the recipient.')); root.append(a); }
const colors = { success: '#287e66', redirect: '#7c8ad1', informational: '#a7a9b5', client: '#d28b38', server: '#b94353', transport: '#7a4ab2', unknown: '#82838b' };
export function renderInsights(root, report, onFilter, onView) { root.replaceChildren(); const a = analyze(report); const stats = el('div', 'intel-stats intel-summary'); stats.append(stat('Average duration', fmt(a.avg)), stat('95th percentile', fmt(a.p95)), stat('Requests ≥ 1 sec', String(a.slow))); root.append(stats, el('p', 'intel-note', `Timing coverage: ${a.timed} of ${a.total} requests. Durations rounded to 10 ms; percentile uses nearest rank.`)); const grid = el('div', 'intel-grid'); const breakdown = panel('Response distribution', 'Select a category to filter the request table.'); const bar = svg('svg', { viewBox: '0 0 300 14', role: 'group', 'aria-label': 'Filter by HTTP response category', class: 'distribution-bar' }); const segments = []; const requestBars = []; let offset = 0; for (const [key, count] of Object.entries(a.counts)) {
    if (!count)
        continue;
    const width = count / a.total * 300;
    const segment = svg('rect', { x: offset, y: 0, width, height: 14, fill: colors[key], role: 'button', tabindex: 0, 'aria-label': `Filter ${statusLabels[key]}`, 'aria-pressed': 'false', class: 'chart-hit' });
    bar.append(segment);
    segments.push([segment, key]);
    offset += width;
} breakdown.append(bar); const filters = el('div', 'intel-filters'); const all = el('button', 'intel-filter active', 'All requests'); all.type = 'button'; all.setAttribute('aria-pressed', 'true'); filters.append(all); const items = [[all, 'all']]; for (const [key, count] of Object.entries(a.counts)) {
    if (!count)
        continue;
    const btn = el('button', 'intel-filter');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'false');
    const dot = svg('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': 'true' });
    dot.append(svg('circle', { cx: 6, cy: 6, r: 5, fill: colors[key] }));
    btn.append(dot, el('span', '', statusLabels[key]), el('b', '', String(count)));
    filters.append(btn);
    items.push([btn, key]);
} const selected = el('p', 'filter-feedback'); selected.setAttribute('role', 'status'); const view = el('button', 'filter-view', 'View matching requests'); view.type = 'button'; view.addEventListener('click', () => onView?.()); const reset = el('button', 'filter-view', 'Reset filter'); reset.type = 'button'; const actions = el('div', 'filter-actions'); actions.append(view, reset); function select(key) { for (const [b, k] of [...items, ...segments, ...requestBars]) {
    b.classList.toggle('active', k === key);
    b.setAttribute('aria-pressed', String(k === key));
} const count = filterRequests(report, key).length; selected.textContent = `${filterLabel(key)} · ${count} of ${a.total} requests`; reset.hidden = key === 'all'; onFilter(key); } function bind(b, k) { b.addEventListener('click', () => select(k)); if (b.namespaceURI === 'http://www.w3.org/2000/svg')
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select(k);
    } }); } for (const [b, k] of [...items, ...segments])
    bind(b, k); reset.addEventListener('click', () => select('all')); breakdown.append(filters, selected, actions); const timing = panel('Slowest requests', 'Duration comparison · up to 10 requests.'); if (!a.slowest.length)
    timing.append(el('p', 'intel-note', 'No valid timing measurements.'));
else {
    const max = Math.max(1, ...a.slowest.map(r => r.durationMs));
    const chart = svg('svg', { viewBox: `0 0 340 ${a.slowest.length * 27 + 12}`, role: 'group', 'aria-label': 'Select a request by duration' });
    for (const [i, r] of a.slowest.entries()) {
        const y = i * 27 + 8;
        const name = svg('text', { x: 0, y: y + 11, class: 'chart-label' });
        name.textContent = `#${r.request}`;
        const value = svg('text', { x: 340, y: y + 11, 'text-anchor': 'end', class: 'chart-label' });
        value.textContent = fmt(r.durationMs);
        const group = svg('g', { role: 'button', tabindex: 0, 'aria-label': `Filter request ${r.request}`, 'aria-pressed': 'false', class: 'chart-hit request-hit' });
        group.append(svg('rect', { x: 0, y: y - 5, width: 340, height: 24, rx: 3, fill: 'transparent', class: 'request-bg' }), name, svg('rect', { x: 42, y, width: r.durationMs / max * 190, height: 14, rx: 3, fill: colors[classify(r.status)] }), value);
        const key = `request:${r.request}`;
        requestBars.push([group, key]);
        bind(group, key);
        chart.append(group);
    }
    timing.append(chart);
} grid.append(breakdown, timing); root.append(grid); const observations = panel('Incident observations', 'Evidence from minimized data, not a root-cause diagnosis.'); const ul = el('ul', 'intel-observations'); if (a.counts.server)
    ul.append(el('li', '', `${a.counts.server} server-side HTTP error(s). Check upstream service and gateway logs.`)); if (a.counts.client)
    ul.append(el('li', '', `${a.counts.client} client-side HTTP error(s). Check request configuration, permissions or resource availability.`)); if (a.counts.transport)
    ul.append(el('li', '', `${a.counts.transport} request(s) without an HTTP response. Check connectivity, cancellation and browser network logs.`)); if (a.counts.unknown)
    ul.append(el('li', '', `${a.counts.unknown} unknown status(es); do not treat these as successful.`)); if (a.slow)
    ul.append(el('li', '', `${a.slow} recorded duration(s) at or above the 1-second review threshold.`)); if (!ul.children.length)
    ul.append(el('li', '', 'No HTTP/transport failures or durations at or above the review threshold were observed. This does not establish that the application is healthy.')); for (const r of a.routes)
    ul.append(el('li', '', `Route ${r.route}: ${r.failed} failed of ${r.total} requests. Compare with the sender’s local capture.`)); observations.append(ul); root.append(observations); select('all'); }
