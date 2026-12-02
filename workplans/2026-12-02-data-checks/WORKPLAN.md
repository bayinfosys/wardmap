# Workplan 2026-12-02-data-checks: data checks

## Goal

`make data` ends with a check of everything it wrote: the boundary
files are counted and tested for the mistakes that would otherwise pass
silently, a handful of known places resolve to their expected wards
through the page's own lookup code, and a short report shows what was
built, with an example record. Any failed check fails `make data`.

## Context

- Makefile: `data` runs the ETL container twice, `boundaries
  $(VINTAGE)` then `groups`
- etl/run.sh: the container's entry point; `boundaries`, `groups`,
  `vendor`
- docker/etl.Dockerfile: node:22-slim with etl/'s pinned packages;
  copies the scripts by name; the repository is mounted at /work
- etl/manifest.mjs: already refuses duplicate ward codes and wards
  whose named and spatial authorities disagree, and prints a line per
  authority; it checks the processed all-Wales file, not the files it
  writes
- etl/groups.mjs: checks etl/definitions/groups.json against the
  written files and copies it
- site/assets/data/boundaries/: manifest.json (per vintage: each
  authority's file, bbox, ward count, bytes), wards/2022-05/<code>.json
  (762 wards, 22 files), authorities/2022-05/wales.json
- site/assets/js/core/lookup.js and geometry.js: pure, no DOM, no
  fetch; authoritiesAt, wardAt, geometryBbox, pointInGeometry; already
  importable from Node
- the `make data` output on a maintainer's machine matched the
  committed files

## Findings

- nothing reads back the files the ETL writes: a reprojection or
  axis-order mistake would produce valid-looking GeoJSON in the wrong
  place, and the manifest's bbox and byte figures are never compared
  with the files (0000)
- no check exercises a lookup end to end; the page's lookup code has
  only ever been tried in a browser (0001)
- the ETL's output is a long Mapshaper log; there is no short summary
  of what was built to read at the end of `make data` (0000)

## Decisions

1. The check is a Node script, etl/check.mjs, run in the ETL container
   as the last step of `make data`. It needs no packages, and the
   project's rule is that build steps run in the container; Python
   would be a second toolchain on the host for the same job.
2. It reads only what the page reads: the manifest and the files it
   names.
3. Failures and the report are separate: a failure prints its reason
   and exits non-zero after all checks have run; the report always
   prints.
4. Coordinates must fall inside a Wales envelope, west -5.9, south
   51.2, east -2.5, north 53.6, which catches a missed reprojection
   (metres) or swapped axes.
5. Landmark points live in etl/definitions/landmarks.json, each a
   point and the ward code it resolves to today, or null for a point
   outside Wales. They pin current behaviour; they are not surveyed
   truth, so names say "near".
6. The landmark lookup imports site/assets/js/core/ from /work, so it
   tests the code the page runs, not a copy.

## Tasks

0000  Check and report the built boundary files
0001  Look up known places in the check

## Dropped
