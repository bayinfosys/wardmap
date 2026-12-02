# Test the core modules on hand-made fixtures

The rest of core/geometry.js, and core/lookup.js and core/groups.js,
are tested against a small fixture authority whose answers can be
checked by eye.

Effects:

- tests/fixtures/authority.json: a FeatureCollection of three wards in
  degrees near 0,0: A, the square 0..1 by 0..1 with a hole 0.4..0.6;
  B, the square 1..2 by 0..1, sharing A's east edge with identical
  coordinates; C, a MultiPolygon of the squares 3..4 and 5..6 by 0..1
- tests/core/geometry.test.mjs also covers geometryBbox (Polygon,
  MultiPolygon), forEachRing (ring counts; throws on a Point),
  pointInGeometry (inside, outside, in the hole, in C's second square,
  throws on a Point) and distanceToSegmentsMetres (a perpendicular foot
  on the equator, one degree of latitude being 111,195 m within 1 m;
  a foot beyond a segment's end measuring to the end; a zero-length
  segment; an empty list giving Infinity)
- tests/core/lookup.test.mjs covers vintageEntry (found; throws naming
  an unknown layer, and an unknown vintage), vintagesOf (newest first,
  with labels), authoritiesAt (one box; two overlapping boxes both
  returned; none), authoritiesInView and wardAt on the fixture (A, B,
  null in A's hole, C by its second square, null outside)
- tests/core/groups.test.mjs covers groupContains, missingWards
  (listed as "code (name)") and groupOutline: A and B together give 10
  segments with the shared edge gone; A alone gives 8
- the fixture is prepared in the tests as load/boundaries.js prepares a
  file: code, name, geometry and geometryBbox
- `make test` passes; nothing under site/ changes

Depends: 0000
Change: test
Audience: developers
