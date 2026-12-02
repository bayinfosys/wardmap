# Run tests in a container with make test

docker/test.Dockerfile runs Node's test runner over tests/, and `make
test` runs it with the modules and the tests mounted read-only. A first
test file covers the bounding box functions, so the run has something
to pass.

Effects:

- docker/test.Dockerfile: node:22-slim, working directory /work; it
  runs `node --test "tests/**/*.test.mjs"`, and fails with "no tests
  found under tests/" when no test file matches, so a missing mount
  cannot pass silently
- Makefile: `test-image` builds it as wardmap-test with docker/ as the
  context; `test` depends on it and runs it as the calling user, with
  site/assets/js mounted read-only at /work/site/assets/js and tests/
  read-only at /work/tests
- tests/core/geometry.test.mjs imports
  `../../site/assets/js/core/geometry.js` and tests bboxContains
  (inside, outside, on each edge) and bboxIntersects (overlapping,
  touching, apart)
- `make test` passes; nothing under site/ changes
- README.md gains a Testing section: where tests live, `make test`,
  what is not tested (DOM rendering, Leaflet); the Layout section lists
  tests/ and docker/test.Dockerfile

Depends: none
Change: test
Audience: developers
