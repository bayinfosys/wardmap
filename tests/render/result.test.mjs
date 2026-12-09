// Tests for formatDistance and verdictText in
// site/assets/js/render/result.js. The rest of the module needs a DOM
// and is out of scope here; importing it must not, since Node has no
// document.
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDistance, verdictText } from '../../site/assets/js/render/result.js';

test('render/result.js imports without a DOM', () => {
  assert.equal(typeof globalThis.document, 'undefined');
});

test('formatDistance: metres below 1 km', () => {
  assert.equal(formatDistance(0), '0 m');
  assert.equal(formatDistance(999.4), '999 m');
});

test('formatDistance: kilometres to one decimal place from 1 km', () => {
  assert.equal(formatDistance(1000), '1.0 km');
  assert.equal(formatDistance(12345), '12.3 km');
});

test('formatDistance: unknown when there is no distance', () => {
  assert.equal(formatDistance(Infinity), 'unknown');
  assert.equal(formatDistance(NaN), 'unknown');
});

test('verdictText: inside or outside the named group', () => {
  assert.equal(verdictText(true, 'Ancient Parish of Hawarden'), 'Inside Ancient Parish of Hawarden');
  assert.equal(verdictText(false, 'Ancient Parish of Hawarden'), 'Outside Ancient Parish of Hawarden');
});

test('verdictText: no verdict when no group is chosen', () => {
  assert.equal(verdictText(null, null), null);
});
