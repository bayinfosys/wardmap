# Workplan 2026-12-02-project-structure: project structure

## Goal

The repository separates what is published from how it is built.
Everything GitHub Pages serves sits under site/, with generated data
in site/assets/data/. The data pipeline is in etl/, the Dockerfiles in
docker/, and the Makefile, README.md, .gitignore and the planning
files stay at the root. GitHub Pages publishes site/ and nothing else.

## Context

- index.html, at the root: links assets/bayis.css, assets/style.css,
  assets/vendor/leaflet/leaflet.css and assets/img/*, and loads
  assets/js/main.js as a module
- assets/js/: main.js; core/ (geometry.js, lookup.js, groups.js);
  load/boundaries.js, which fetches `data/boundaries/...` relative to
  the page; load/groups.js, which fetches `data/groups.json`;
  geocode/; render/map.js, which imports
  `../../vendor/leaflet/leaflet-src.esm.js`; render/result.js;
  state/state.js
- data/boundaries/: generated: manifest.json,
  wards/2022-05/<authority code>.json,
  authorities/2022-05/wales.json
- data/groups.json: written by hand; the page checks at start-up that
  every ward it lists is in the boundary files
- build/Dockerfile: node:22-slim, `npm ci` of build/package.json
  (mapshaper 0.8.17, leaflet 1.9.4), entry point build/run.sh
- build/run.sh: `boundaries <vintage>` runs build-boundaries.sh,
  `vendor` runs vendor.sh
- build/build-boundaries.sh: source/<vintage>/*.json to
  data/boundaries/, through Mapshaper and build/make-manifest.mjs
- build/vendor.sh: copies Leaflet into assets/vendor/leaflet/
- Makefile: `image` builds build/Dockerfile; `data` and `vendor` run
  it with the repository mounted at /work; `serve` runs
  `python3 -m http.server 8000` at the root; `venv` builds .venv
- source/<vintage>/: raw downloads, ignored by git; source/README.md
  is committed
- CNAME, at the root: wardmap.bayis.co.uk, written when Pages was
  enabled to publish the branch root
- README.md: the Layout, Building the data, Planning work and
  Deploying sections name these paths
- workplans/, requirements-dev.txt, .venv/: workplan, unchanged

## Findings

- Pages publishes the branch root, so the Makefile, build scripts,
  README.md, source/README.md and workplans/ are public beside the
  page (0000, 0003)
- build/ holds a Dockerfile, the data pipeline and the step that
  copies Leaflet, so where a file sits says nothing about what it does
  (0001)
- generated data and hand-written data share data/, and a group that
  names a missing ward is only caught in the browser (0002)
- the JS tests in BACKLOG.md need a home outside the published folder,
  which the root-published layout cannot give

## Decisions

1. site/ is the published folder: index.html and assets/. Nothing
   outside it is served. It is named site/ rather than docs/ (the only
   subfolder the branch setting can publish) or public/, because a
   workflow publishes it.
2. Generated data goes to site/assets/data/. The page fetches
   `assets/data/...` relative to index.html.
3. etl/ holds every step that writes generated files into site/: the
   boundary pipeline, the manifest, the group check, and the copy of
   Leaflet into site/assets/vendor/ (a pinned dependency extracted,
   not data, but generated the same way). etl/package.json pins the
   tools.
4. docker/ holds Dockerfiles only, named by purpose:
   docker/etl.Dockerfile now; docker/test.Dockerfile comes with the JS
   tests backlog item. The build context is the folder the image
   needs, so `docker build -f docker/etl.Dockerfile etl`.
5. Hand-written definitions live in etl/definitions/. groups.json
   moves there; the ETL checks every ward it lists exists in the
   boundary files of its vintage, then writes
   site/assets/data/groups.json. The page keeps its own check.
6. .github/workflows/pages.yml publishes site/ on every push to main.
   The Pages source changes from the branch to GitHub Actions in the
   repository settings, by hand. CNAME moves to site/.
7. source/ stays at the root, as the ETL's input, ignored by git.
8. Make targets: `etl-image` replaces `image`; `data`, `vendor`,
   `serve` (now serving site/) and `venv` keep their names.

## Tasks

0000  Move the published site into site/
0001  Split build/ into etl/ and docker/
0002  Check group definitions in the ETL
0003  Publish site/ with a Pages workflow

## Dropped
