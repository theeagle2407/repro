import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
test('navigation exposes real workflows without a special demonstration route', () => {
    const html = read('index.html'), app = read('src/app.mjs').replace(/\s+/g, '');
    for (const [hash, id] of [['prepare', 'workspace'], ['receive', 'receiver'], ['support', 'support'], ['lab', 'lab'], ['identity', 'identity']]) {
        assert.ok(html.includes(`href="#${hash === 'identity' ? 'profile' : hash}"`));
        assert.ok(html.includes(`id="${id}"`));
        assert.ok(app.includes(`hash==='#${hash}'`));
    }
    assert.doesNotMatch(html, /href="#demo"|id="demo(?:"|-)/i);
    assert.doesNotMatch(app, /mountDemo|demo-ui|hash==='#demo'/);
    assert.equal(Object.hasOwn(JSON.parse(read('package.json')).scripts, 'demo:card'), false);
});
