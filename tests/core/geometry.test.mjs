// Tests for site/assets/js/core/geometry.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bboxContains, bboxIntersects, bboxUnion, geometryBbox, forEachRing, pointInGeometry, distanceToSegmentsMetres
} from '../../site/assets/js/core/geometry.js';
import { fixtureAuthority, ward, A, B, C } from '../helpers/fixture.mjs';

const BOX = [0, 0, 2, 1]; // west, south, east, north

test('bboxUnion: the smallest bbox holding them all', () => {
  assert.deepEqual(bboxUnion([BOX, [-1, 0.5, 1, 3]]), [-1, 0, 2, 3]);
  assert.deepEqual(bboxUnion([BOX]), BOX);
});

test('bboxUnion: nothing given is an empty bbox', () => {
  assert.deepEqual(bboxUnion([]), [Infinity, Infinity, -Infinity, -Infinity]);
});

test('bboxContains: a point inside', () => {
  assert.equal(bboxContains(BOX, 1, 0.5), true);
});

test('bboxContains: a point beyond each side is outside', () => {
  for (const [lng, lat] of [[-0.1, 0.5], [2.1, 0.5], [1, -0.1], [1, 1.1]]) {
    assert.equal(bboxContains(BOX, lng, lat), false, 'at ' + lng + ', ' + lat);
  }
});

test('bboxContains: a point on each edge is inside', () => {
  for (const [lng, lat] of [[0, 0.5], [2, 0.5], [1, 0], [1, 1], [0, 0], [2, 1]]) {
    assert.equal(bboxContains(BOX, lng, lat), true, 'at ' + lng + ', ' + lat);
  }
});

test('bboxIntersects: overlapping boxes, either way round', () => {
  const other = [1, 0.5, 3, 2];
  assert.equal(bboxIntersects(BOX, other), true);
  assert.equal(bboxIntersects(other, BOX), true);
});

test('bboxIntersects: a box inside another', () => {
  assert.equal(bboxIntersects(BOX, [0.5, 0.25, 1, 0.75]), true);
});

test('bboxIntersects: boxes touching at an edge or a corner', () => {
  assert.equal(bboxIntersects(BOX, [2, 0, 3, 1]), true);
  assert.equal(bboxIntersects(BOX, [2, 1, 3, 2]), true);
});

test('bboxIntersects: boxes apart', () => {
  assert.equal(bboxIntersects(BOX, [2.1, 0, 3, 1]), false);
  assert.equal(bboxIntersects(BOX, [0, 1.1, 2, 2]), false);
});

// ---- on the fixture ----

const fixture = fixtureAuthority();
const POINT = { type: 'Point', coordinates: [0, 0] };

test('geometryBbox: a Polygon and a MultiPolygon', () => {
  assert.deepEqual(geometryBbox(ward(fixture, A).geometry), [0, 0, 1, 1]);
  assert.deepEqual(geometryBbox(ward(fixture, C).geometry), [3, 0, 6, 1]);
});

test('forEachRing: visits every ring, outer and holes, of every part', () => {
  const count = geometry => { let n = 0; forEachRing(geometry, () => n++); return n; };
  assert.equal(count(ward(fixture, A).geometry), 2);
  assert.equal(count(ward(fixture, B).geometry), 1);
  assert.equal(count(ward(fixture, C).geometry), 2);
});

test('forEachRing: throws on a Point', () => {
  assert.throws(() => forEachRing(POINT, () => {}), /Unsupported geometry type Point/);
});

test('pointInGeometry: inside, outside and in the hole', () => {
  const a = ward(fixture, A).geometry;
  assert.equal(pointInGeometry(0.2, 0.2, a), true);
  assert.equal(pointInGeometry(1.5, 0.5, a), false);
  assert.equal(pointInGeometry(0.5, 0.5, a), false, 'in the hole');
  assert.equal(pointInGeometry(0.3, 0.5, a), true, 'beside the hole');
});

test('pointInGeometry: either part of a MultiPolygon, not the gap between', () => {
  const c = ward(fixture, C).geometry;
  assert.equal(pointInGeometry(3.5, 0.5, c), true);
  assert.equal(pointInGeometry(5.5, 0.5, c), true);
  assert.equal(pointInGeometry(4.5, 0.5, c), false);
});

test('pointInGeometry: throws on a Point', () => {
  assert.throws(() => pointInGeometry(0, 0, POINT), /Unsupported geometry type Point/);
});

// ---- distances ----

const ONE_DEGREE_M = 111195; // of latitude, on a sphere of radius 6,371,008.8 m

test('distanceToSegmentsMetres: a perpendicular foot', () => {
  const d = distanceToSegmentsMetres(0, 1, [[[-1, 0], [1, 0]]]);
  assert.ok(Math.abs(d - ONE_DEGREE_M) < 1, d + ' m');
});

test('distanceToSegmentsMetres: a foot beyond the end measures to the end', () => {
  const d = distanceToSegmentsMetres(3, 0, [[[-1, 0], [1, 0]]]);
  assert.ok(Math.abs(d - 2 * ONE_DEGREE_M) < 1, d + ' m');
});

test('distanceToSegmentsMetres: a zero-length segment is a point', () => {
  const d = distanceToSegmentsMetres(0, 1, [[[0, 0], [0, 0]]]);
  assert.ok(Math.abs(d - ONE_DEGREE_M) < 1, d + ' m');
});

test('distanceToSegmentsMetres: the nearest of several segments', () => {
  const d = distanceToSegmentsMetres(0, 0.5, [[[-1, 0], [1, 0]], [[-1, 0.75], [1, 0.75]]]);
  assert.ok(Math.abs(d - 0.25 * ONE_DEGREE_M) < 1, d + ' m');
});

test('distanceToSegmentsMetres: no segments gives Infinity', () => {
  assert.equal(distanceToSegmentsMetres(0, 0, []), Infinity);
});
