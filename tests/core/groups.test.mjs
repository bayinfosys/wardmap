// Tests for site/assets/js/core/groups.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { findGroup, groupContains, missingWards, groupOutline } from '../../site/assets/js/core/groups.js';
import { fixtureAuthority, ward, A, B } from '../helpers/fixture.mjs';

const fixture = fixtureAuthority();
const GROUP = {
  name: 'Fixture group',
  codes: new Set([A, B])
};

const ID = '7912772636b78bb425b7650581da84e5';
const INDEX = { groups: [
  { id: ID, name: 'Ancient Parish of Hawarden', aliases: ['ancient_parish_of_hawarden', 'hawarden-ancient-parish'] }
] };

test('findGroup: by id', () => {
  assert.equal(findGroup(INDEX, ID).id, ID);
});

test('findGroup: by any alias', () => {
  assert.equal(findGroup(INDEX, 'ancient_parish_of_hawarden').id, ID);
  assert.equal(findGroup(INDEX, 'hawarden-ancient-parish').id, ID);
});

test('findGroup: null for anything else', () => {
  assert.equal(findGroup(INDEX, 'nope'), null);
  assert.equal(findGroup(INDEX, ID.toUpperCase()), null);
  assert.equal(findGroup({ groups: [] }, ID), null);
});

// A segment on the edge A and B share: both ends at longitude 1.
const onSharedEdge = s => s[0][0] === 1 && s[1][0] === 1;

test('groupContains: listed and unlisted wards', () => {
  assert.equal(groupContains(GROUP, A), true);
  assert.equal(groupContains(GROUP, 'W05000003'), false);
});

test('missingWards: none when all are loaded', () => {
  assert.deepEqual(missingWards(GROUP, [fixture]), []);
});

test('missingWards: lists the codes of missing wards', () => {
  const group = { codes: new Set([A, B, 'W05009999']) };
  assert.deepEqual(missingWards(group, [fixture]), ['W05009999']);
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
