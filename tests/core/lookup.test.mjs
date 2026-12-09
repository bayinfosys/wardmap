// Tests for site/assets/js/core/lookup.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  vintageEntry, vintagesOf, authoritiesAt, authoritiesInView, wardAt, boundarySources
} from '../../site/assets/js/core/lookup.js';
import { pointInGeometry } from '../../site/assets/js/core/geometry.js';
import { fixtureAuthority, ward, MANIFEST, A, B, C } from '../helpers/fixture.mjs';

const fixture = fixtureAuthority();
const MAY = MANIFEST.layers.wards.vintages['2022-05'];

test('vintageEntry: finds a vintage', () => {
  assert.equal(vintageEntry(MANIFEST, 'wards', '2022-05'), MAY);
});

test('vintageEntry: throws naming an unknown layer', () => {
  assert.throws(() => vintageEntry(MANIFEST, 'parishes', '2022-05'), /No layer "parishes"/);
});

test('vintageEntry: throws naming an unknown vintage', () => {
  assert.throws(() => vintageEntry(MANIFEST, 'wards', '1999-01'), /No vintage "1999-01" for layer "wards"/);
});

test('vintagesOf: newest first, with labels', () => {
  assert.deepEqual(vintagesOf(MANIFEST, 'wards'), [
    { id: '2022-05', label: 'May 2022' },
    { id: '2021-02', label: 'February 2021' }
  ]);
});

test('authoritiesAt: one box, two overlapping boxes, none', () => {
  assert.deepEqual(authoritiesAt(MAY, 0.5, 0.5), ['X']);
  assert.deepEqual(authoritiesAt(MAY, 1.75, 0.5), ['X', 'Y']);
  assert.deepEqual(authoritiesAt(MAY, 10, 10), []);
});

test('authoritiesInView: boxes that overlap the view', () => {
  assert.deepEqual(authoritiesInView(MAY, [5.5, 0.5, 7, 2]), ['Y']);
  assert.deepEqual(authoritiesInView(MAY, [-1, -1, 10, 10]), ['X', 'Y']);
  assert.deepEqual(authoritiesInView(MAY, [7, 7, 8, 8]), []);
});

test('wardAt: the ward containing the point', () => {
  assert.equal(wardAt(fixture, 0.2, 0.2).code, A);
  assert.equal(wardAt(fixture, 1.5, 0.5).code, B);
  assert.equal(wardAt(fixture, 5.5, 0.5).code, C, 'by its second part');
});

test('wardAt: null in a hole, in a gap and outside', () => {
  assert.equal(wardAt(fixture, 0.5, 0.5), null, 'in the hole of A');
  assert.equal(wardAt(fixture, 4.5, 0.5), null, 'between the parts of C');
  assert.equal(wardAt(fixture, 10, 10), null);
});

test('wardAt: a point on a shared edge lands in exactly one ward', () => {
  const inA = pointInGeometry(1, 0.5, ward(fixture, A).geometry);
  const inB = pointInGeometry(1, 0.5, ward(fixture, B).geometry);
  assert.equal(inA !== inB, true, 'in A: ' + inA + ', in B: ' + inB);
  assert.notEqual(wardAt(fixture, 1, 0.5), null);
});

// The map's boundary note names where every drawn boundary comes from.
const SOURCED = {
  layers: {
    wards: { vintages: { '2022-05': { source: 'Wards source' }, '2021-02': { source: 'Old wards source' } } },
    authorities: { vintages: { '2022-05': { source: 'Authorities source' } } }
  }
};

test('boundarySources: every layer at the vintage, in manifest order', () => {
  assert.deepEqual(boundarySources(SOURCED, '2022-05'), ['Wards source', 'Authorities source']);
});

test('boundarySources: a source shared by two layers is named once', () => {
  const same = { layers: { wards: { vintages: { v: { source: 'S' } } }, authorities: { vintages: { v: { source: 'S' } } } } };
  assert.deepEqual(boundarySources(same, 'v'), ['S']);
});

test('boundarySources: a layer without the vintage, or without a source, adds nothing', () => {
  assert.deepEqual(boundarySources(SOURCED, '2021-02'), ['Old wards source']);
  assert.deepEqual(boundarySources(MANIFEST, '2022-05'), []);
  assert.deepEqual(boundarySources(SOURCED, '1999-01'), []);
});
