# Workplan 2026-12-03-footer-and-sources: footer and sources

## Goal

The sidebar ends with a footer: the released version, "(c) 2026 Bay
Information Systems" linking to www.bayis.co.uk, and a link to a
Sources page. The Sources page lists every data provider, service and
library the site relies on, with links, licences and the attribution
each asks for. It is rendered from site/assets/data/sources.json, which
the ETL writes from a hand-written definition after checking that
every boundary layer and vintage in the manifest has a source.

## Context

- site/index.html: a dark navbar linking to www.bayis.co.uk; an
  `<aside id="panel">` ending with the vintage picker and
  `<p id="sourceNote">`; `<template>`s for results; loads
  assets/js/main.js as a module, then clientlog
- site/assets/js/main.js: sets sourceNote to "Boundaries: " plus the
  manifest vintage's `source` string
- etl/manifest.mjs: writes that `source` string into every wards
  vintage, hard-coded: "Welsh Government, DataMapWales: Electoral Wards
  Wales. Open Government Licence v3.0. Contains OS data (c) Crown
  copyright and database right."
- etl/groups.mjs and etl/definitions/groups.json: the pattern to
  follow: a hand-written definition, checked against the built files,
  then copied into site/assets/data/
- etl/run.sh, docker/etl.Dockerfile and the Makefile's `data` target:
  each ETL step is a run.sh command, copied into the image by name and
  run in order by `make data`
- etl/check.mjs: reads back what the ETL wrote; the last step of
  `make data`
- what the page uses from outside: DataMapWales ward and authority
  boundaries (OGL, OS data); OpenStreetMap tiles; Nominatim;
  postcodes.io (built on ONS, OS and Royal Mail data); Leaflet 1.9.4
  (BSD-2-Clause, vendored); Bootstrap 5.3 CSS from jsDelivr; clientlog
- .github/workflows/pages.yml: runs on a push to main and by hand;
  checks out with the default shallow fetch, so tags are absent;
  uploads site/ as committed
- README.md: an Attribution section listing the boundaries, tiles and
  Leaflet; "There is no build step" in Deploying
- the repository is tagged v0.0.1 on main; `wp publish` pushes main and
  the tags on HEAD together
- tests/: node:test in docker/test.Dockerfile; `make test` runs before
  every `wp merge`

## Findings

- attribution lives in three places that can drift: the manifest's
  `source` string, the README and the map's attribution control; the
  services (Nominatim, postcodes.io) are credited nowhere on the page
- the page cannot know its own version: the tag is made after the
  commit it names, so no committed file can hold it
- nothing links back to www.bayis.co.uk from the panel, and there is
  no copyright line

## Decisions

1. etl/definitions/sources.json is written by hand: one entry per
   source with id, title, provider, url, licence (name and url),
   attribution (the exact words the provider asks for), used_for, and
   kind: data, service or software. A data entry lists the
   layer/vintage pairs it supplies.
2. etl/sources.mjs checks it: every layer/vintage in the manifest is
   supplied by exactly one data entry, every listed pair exists, every
   url is https, required fields are present; then it copies the file
   to site/assets/data/sources.json. It runs in `make data` after
   `groups` and before `check`. The manifest format does not change.
3. site/sources.html is a second page with the same navbar and footer,
   a `<template>` per source, filled by textContent; links are set as
   attributes only from https urls. Its module is
   assets/js/sources.js, with load/sources.js and render/sources.js,
   as main.js has.
4. The version is stamped at deploy: pages.yml checks out with full
   history and tags, writes site/assets/data/build.json (`version`
   from `git describe --tags --always`, `commit`, `built`) into the
   upload only, and also runs on pushed `v*` tags. build.json is never
   committed; without it, as under `make serve`, the footer says
   "development".
5. The footer is the same markup on both pages: version, "(c) 2026 Bay
   Information Systems" linking to https://www.bayis.co.uk, and a link
   between the two pages. The year is fixed text.
6. The panel's sourceNote line stays as it is. README's Attribution
   section points to the Sources page and the definition file as the
   one full list.
7. Each provider's attribution text is taken from its own terms page
   when the task is done, not from memory, and the url of those terms
   is the licence url.
8. Tests cover load/sources.js with fetch stubbed, and any pure
   helper the page needs (grouping sources by kind) in core/.

## Tasks

## Dropped
