import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8').replace(/\s+/g, '');
test('marketing, application and documentation have distinct navigation and routes', () => { for (const id of ['site-header', 'product-header', 'product-nav', 'docs-header', 'docs-nav', 'overview', 'documentation'])
    assert.ok(html.includes(`id="${id}"`)); for (const route of ['docs', 'docs-capture', 'docs-receiving', 'docs-sharing', 'docs-security']) {
    assert.ok(html.includes(`data-doc="${route}"`));
    assert.ok(app.includes(`'#${route}'`));
} assert.ok(app.includes("$('site-header').hidden=product||documentation")); assert.ok(app.includes("$('product-nav').hidden=!product||isLink")); });
test('all static element IDs are unique', () => { const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); });
test('application navigation is clean and the brand returns to the landing page', () => {
    const header = html.match(/<header[^>]*id="product-header"[^>]*>[\s\S]*?<\/header>/)[0];
    const sidebar = html.match(/<aside[^>]*id="product-nav"[^>]*>[\s\S]*?<\/aside>/)[0];
    const overview = html.match(/<main[^>]*id="overview"[^>]*>[\s\S]*?<\/main>/)[0];
    assert.match(header, /<a[^>]*class="brand"[^>]*href="#home"/);
    assert.doesNotMatch(header + sidebar, /Documentation|Back to website|Local processing|[↗↙]/);
    assert.doesNotMatch(overview, /tile-arrow|[↗↙]/);
    assert.equal((overview.match(/class="task-icon"/g) || []).length, 3);
    assert.equal((sidebar.match(/class="task-icon"/g) || []).length, 4);
});
test('profile is header-only and preserves old identity links', () => {
    const header = html.match(/<header[^>]*id="product-header"[^>]*>[\s\S]*?<\/header>/)[0];
    const sidebar = html.match(/<aside[^>]*id="product-nav"[^>]*>[\s\S]*?<\/aside>/)[0];
    assert.match(header, /href="#profile" id="account-link"/);
    assert.match(header, /<span>Profile<\/span>/);
    assert.doesNotMatch(sidebar, /PREFERENCES|Secure receiving|#identity|#profile/);
    assert.match(app, /identity=hash==='#identity'\|\|hash==='#profile'/);
    assert.match(html, /<h1>Profile<\/h1>/);
    assert.ok(html.includes('id="identity-manage"'));
    assert.ok(html.includes('id="identity-start"'));
});
test('support links use focused navigation with explicit recipient verification and actual encryption state', () => {
    for (const id of ['request-header', 'request-heading', 'step-import', 'step-review', 'step-share', 'share-next'])
        assert.ok(html.includes(`id="${id}"`));
    assert.ok(app.includes("$('product-header').hidden=!product||isLink"));
    assert.ok(app.includes("$('product-nav').hidden=!product||isLink"));
    assert.ok(app.includes("$('request-header').hidden=!isLink"));
    assert.ok(app.includes("linkReady&&$('confirm-request').checked"));
    assert.ok(app.includes("sealed=result;setRequestStep('share')"));
    assert.ok(app.includes("a.click();$('share-next').hidden=false"));
});
