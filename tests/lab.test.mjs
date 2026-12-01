import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labFixture, checkMinimization, LAB_MARKERS } from '../src/lab-fixture.mjs';
test('lab fixture contains all six markers and minimization excludes them', () => { const raw = JSON.stringify(labFixture()); assert.ok(LAB_MARKERS.every(v => raw.includes(v))); const safe = checkMinimization(); assert.ok(LAB_MARKERS.every(v => !JSON.stringify(safe).includes(v))); assert.equal(safe.requests[0].status, 502); assert.equal(safe.requests[1].route, 1); });
