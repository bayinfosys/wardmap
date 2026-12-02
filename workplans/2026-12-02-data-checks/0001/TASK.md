# Look up known places in the check

The check resolves a handful of known points to wards with the page's
own lookup code, and fails if any point lands somewhere else.

Effects:

- etl/definitions/landmarks.json: points across Wales, each with a
  name, longitude, latitude and the expected ward code, or null for a
  point outside Wales (one in England, one at sea)
- etl/check.mjs imports authoritiesAt and wardAt from
  site/assets/js/core/lookup.js, and geometryBbox from
  core/geometry.js, and resolves each landmark against the vintage the
  file names
- a landmark that resolves to another ward, or to none, fails the
  check, naming the landmark, the expected ward and the ward found
- the report gains a line: how many landmarks resolved as expected
- README.md's Building the data section mentions the landmarks and how
  to add one

Depends: 0000
Change: test
Audience: developers
