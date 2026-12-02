// Tests for site/assets/js/core/groups.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupContains, missingWards, groupOutline } from '../../site/assets/js/core/groups.js';
import { fixtureAuthority, ward, A, B } from '../helpers/fixture.mjs';

const fixture = fixtureAuthority();
const GROUP = {
  name: 'Fixture group',
  wards: [{ code: A, name: 'Ward A' }, { code: B, name: 'Ward B' }]
};

// A segment on the edge A and B share: both ends at longitude 1.
const onSharedEdge = s => s[0][0] === 1 && s[1][0] === 1;

test('groupContains: listed and unlisted wards', () => {
  assert.equal(groupContains(GROUP, A), true);
  assert.equal(groupContains(GROUP, 'W05000003'), false);
});

test('missingWards: none when all are loaded', () => {
  assert.deepEqual(missingWards(GROUP, [fixture]), []);
});

test('missingWards: lists a missing ward as "code (name)"', () => {
  const group = { wards: [...GROUP.wards, { code: 'W05009999', name: 'Nowhere' }] };
  assert.deepEqual(missingWards(group, [fixture]), ['W05009999 (Nowhere)']);
});

test('groupOutline: A alone is its outer ring and its hole', () => {
  const outline = groupOutline([ward(fixture, A)]);
  assert.equal(outline.length, 8);
  assert.equal(outline.filter(onSharedEdge).length, 1);
});

test('groupOutline: A and B together lose the edge they share', () => {
  const outline = groupOutline([ward(fixture, A), ward(fixture, B)]);
  assert.equal(outline.length, 10);
  assert.equal(outline.filter(onSharedEdge).length, 0);
});
