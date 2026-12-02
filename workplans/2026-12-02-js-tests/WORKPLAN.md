# Workplan 2026-12-02-js-tests: JS tests

## Goal

The front-end modules that can run without a browser have tests. The
tests live in tests/, outside the published site/ folder, and run in a
container with Node alone and no npm packages. `make test` runs them,
and `wp merge` runs `make test` first, so a workplan whose tests fail
cannot merge.

## Context

- site/assets/js/core/geometry.js: bboxContains, bboxIntersects,
  geometryBbox, forEachRing, pointInGeometry (ray casting, Polygon and
  MultiPolygon, holes), distanceToSegmentsMetres (local equirectangular
  projection); pure, no imports
- site/assets/js/core/lookup.js: vintageEntry (throws on an unknown
  layer or vintage), vintagesOf (newest first), authoritiesAt,
  authoritiesInView, wardAt; imports geometry.js
- site/assets/js/core/groups.js: groupContains, missingWards,
  groupOutline (drops segments shared by two wards of the group)
- site/assets/js/geocode/postcodes.js: normalisePostcode,
  looksLikePostcode, lookupPostcode (fetches api.postcodes.io; errors
  for 404, other failures and a null location; returns the service's
  ward code); geocode/nominatim.js: searchAddress (one request, errors
  for no match); geocode/index.js: locate, which picks between them
- site/assets/js/load/boundaries.js: loadManifest, loadAuthority,
  loadOverview; fetches `assets/data/boundaries/...`, caches each URL's
  promise and forgets it after a failure; load/groups.js: loadGroups
- site/assets/js/render/result.js: formatDistance is pure; the render
  functions need a DOM; render/map.js imports Leaflet, which needs a
  browser window
- the modules are plain .js files with no package.json; Node 22 loads
  them as ES modules by detecting their syntax, as etl/check.mjs
  already relies on
- docker/etl.Dockerfile: node:22-slim; the Makefile mounts the
  repository and runs it as the calling user
- etl/check.mjs already resolves real landmarks through core/lookup.js
  on the full data at the end of `make data`
- workplans/config.toml: `[hooks]` has `pre-merge = "make test"`
  commented out
- workplans/BACKLOG.md: the "JS tests" item this workplan comes from

## Findings

- no unit tests exist; the only test of the lookup is etl/check.mjs on
  real data, which cannot reach the edge cases: holes, multipolygons,
  points on a bbox edge, distances
- the geocoders and loaders have only been run in a browser, against
  stubs in a headless session that is not in the repository
- formatDistance is the one pure function in render/; the rest of
  render/ needs a DOM, which Node alone does not have

## Decisions

1. tests/ at the repository root mirrors site/assets/js: for example
   tests/core/geometry.test.mjs. The .mjs extension makes each test an
   ES module without relying on detection; tests import the modules by
   relative path, `../../site/assets/js/core/geometry.js`.
2. Hand-made fixtures live in tests/fixtures/: a small authority file
   of squares with a hole, a multipolygon and a shared edge, small
   enough to check by eye.
3. docker/test.Dockerfile is node:22-slim and nothing else. `make test`
   builds it and runs `node --test` with site/assets/js and tests/
   mounted read-only at the same relative paths, as the calling user.
   No npm packages: `node:test` and `node:assert` only.
4. Network modules are tested with `globalThis.fetch` replaced by a
   stub that records the URL and returns a canned response; no test
   touches the network.
5. Out of scope: the render functions that need a DOM, and
   render/map.js. Browser tests would need a headless browser in a
   container; that is a backlog item, not this workplan.
6. `pre-merge = "make test"` is enabled in workplans/config.toml once
   the tests pass, in the last task.

## Tasks

0000  Run tests in a container with make test
0001  Test the core modules on hand-made fixtures
0002  Test the geocoders, the loaders and formatDistance
0003  Run the tests before every merge

## Dropped
