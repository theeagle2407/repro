import { localCases, runLocalLab, runRegistryLab } from './security-lab.mjs';
import { MAX_REQUEST } from './requests.mjs';
const $ = id => document.getElementById(id);
const element = (tag, text, cls) => { const e = document.createElement(tag); if (text)
    e.textContent = text; if (cls)
    e.className = cls; return e; };
export function mountLab() {
    const list = $('lab-cases'), rows = new Map();
    for (const [id, title, desc] of localCases) {
        const row = element('article', null, 'lab-case');
        const text = element('div');
        text.append(element('h3', title), element('p', desc), element('small', 'Not run', 'lab-detail'));
        const badge = element('span', 'Ready', 'lab-state');
        row.append(text, badge);
        list.append(row);
        rows.set(id, { badge, detail: text.lastChild });
    }
    const update = ({ id, state, detail }) => { const row = rows.get(id); row.badge.textContent = { pass: 'Passed', fail: 'Failed', blocked: 'Blocked', ready: 'Ready' }[state]; row.badge.dataset.state = state; row.detail.textContent = detail; };
    $('lab-run').addEventListener('click', async () => { $('lab-run').disabled = true; for (const [id] of localCases)
        update({ id, state: 'ready', detail: 'Waiting…' }); $('lab-summary').textContent = 'Running actual SDK operations…'; try {
        const results = await runLocalLab(update);
        $('lab-summary').textContent = `${results.filter(x => x.state === 'pass').length} of ${localCases.length} checks passed. ${results.every(x => x.state === 'pass') ? 'All local checks passed.' : 'Review failed or blocked checks.'}`;
    }
    catch {
        $('lab-summary').textContent = 'Run interrupted. No additional passes recorded.';
    }
    finally {
        $('lab-run').disabled = false;
    } });
    let epoch = 0;
    const reset = () => { epoch++; $('registry-output').hidden = true; $('registry-status').textContent = ''; $('registry-status').className = ''; $('registry-run').disabled = false; };
    $('registry-card').addEventListener('change', reset);
    $('registry-run').addEventListener('click', async () => { reset(); const current = epoch; $('registry-run').disabled = true; $('registry-status').textContent = 'Checking current Diana registry keys…'; try {
        const f = $('registry-card').files[0];
        if (!f || f.size > MAX_REQUEST)
            throw Error('Invalid card file');
        const data = await runRegistryLab(JSON.parse(await f.text()));
        if (current !== epoch)
            return;
        for (const [id, value] of Object.entries({ address: data.address, chain: data.chain, height: data.height, fingerprint: data.fingerprint, time: data.checkedAt, forged: data.forgedRefused ? 'Rejected — passed' : 'Accepted — failed' }))
            $('registry-' + id).textContent = value;
        $('registry-link').href = data.endpoint;
        $('registry-output').hidden = false;
        $('registry-status').textContent = data.forgedRefused ? 'Live card verified; modified binding rejected.' : 'Valid card verified, but modified binding was accepted.';
        $('registry-status').className = data.forgedRefused ? 'good' : 'bad';
    }
    catch {
        if (current === epoch) {
            $('registry-status').textContent = 'Verification incomplete: invalid card, missing keys or registry unavailable. No live pass recorded.';
            $('registry-status').className = 'bad';
        }
    }
    finally {
        if (current === epoch)
            $('registry-run').disabled = false;
    } });
}
