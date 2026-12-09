// Tests for site/assets/js/core/groupid.js: a group's id and generated
// alias. The rules: the id depends only on the set of wards and the
// vintage, never on their order; a ward listed twice is refused; an
// alias is the name in lower-case snake_case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupId, aliasOf } from '../../site/assets/js/core/groupid.js';

// The Ancient Parish of Hawarden, on the May 2022 wards.
const HAWARDEN = ['W05001573', 'W05001579', 'W05001592', 'W05001593', 'W05001594',
  'W05001610', 'W05001611', 'W05001612', 'W05001613'];
const HAWARDEN_ID = '7912772636b78bb425b7650581da84e5';

test('groupId: Hawarden on 2022-05', () => {
  assert.equal(groupId(HAWARDEN, '2022-05'), HAWARDEN_ID);
});

test('groupId: the order of the wards does not change the id', () => {
  assert.equal(groupId([...HAWARDEN].reverse(), '2022-05'), HAWARDEN_ID);
});

test('groupId: the vintage is part of the id', () => {
  assert.notEqual(groupId(HAWARDEN, '2021-02'), HAWARDEN_ID);
});

test('groupId: does not change the list it is given', () => {
  const wards = [...HAWARDEN].reverse();
  const before = [...wards];
  groupId(wards, '2022-05');
  assert.deepEqual(wards, before);
});

test('groupId: refuses a ward listed twice, naming it', () => {
  assert.throws(() => groupId([...HAWARDEN, 'W05001592'], '2022-05'), /ward W05001592 is listed twice/);
});

test('aliasOf: lower-case snake_case of the name', () => {
  assert.equal(aliasOf('Ancient Parish of Hawarden'), 'ancient_parish_of_hawarden');
});

test('aliasOf: runs of other characters become one "_", none at either end', () => {
  assert.equal(aliasOf(' -- A&B -- '), 'a_b');
});
