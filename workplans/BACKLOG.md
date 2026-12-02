# Backlog

Each `## ` heading is an item: a candidate workplan, named by its
heading as a slug. Under it, the first paragraph is the goal, `- `
lines are the tasks in view, and an optional trailer block, such as
`Depends: <item>`, ends it. The order of the items carries no meaning.

## Core tests

The pure modules under assets/js/core have tests that run with Node
alone, and `wp merge` runs them before every merge.

- tests for geometry.js: point in polygon with holes and multipolygons,
  bounding boxes, distance to segments against known distances
- tests for lookup.js and groups.js on a small hand-made authority
  file, including a shared edge that groupOutline must drop
- a test that every group in data/groups.json names wards present in
  the boundary files
- `node --test` as the `pre-merge` hook in workplans/config.toml, and
  a `make test` target

## Container build

`make data` and `make vendor` run in the build container on a
maintainer's machine and reproduce the committed files exactly.

- build the image from build/Dockerfile and fix what fails; it has not
  yet been run, only its scripts outside a container
- `make data` output matches the committed data/boundaries byte for
  byte, or the differences are explained
- the image runs as the calling user, so written files are not owned
  by root

## Pages deployment

The site is served from GitHub Pages at a stable address, with the
boundary files compressed in transit.

- enable Pages from `main`, folder `/`, and record the address in the
  README
- check the .json boundary files arrive gzipped; rename or configure
  if not
- check the live page against the headless screenshots: real map tiles,
  live postcodes.io and Nominatim lookups

## Display boundaries

A light all-Wales ward file draws the whole country at low zoom; the
detailed per-authority files stay for lookups and close zoom.

- the build writes one simplified all-Wales ward file per vintage
  (around 25-50 m tolerance), with its size reported, and records it in
  the manifest
- the map draws it below the zoom where the detailed files load, and
  never uses it for an inside/outside answer
- measure page load at Wales zoom, before and after

## Regions

A region is a named set of wards; standard regions come from the data
and custom ones, such as the Ancient Parish of Hawarden, are written by
hand in the same format. The page picks any region from the panel.

- data/groups.json becomes data/regions/: one format for standard and
  custom regions, each pinned to a boundary vintage
- the build writes the standard regions it can derive: each local
  authority from its wards
- a region picker in the panel, grouped standard and custom, and
  `?region=<id>` in the URL; `?group=` keeps working
- the outline, fit and highlight follow the selected region

## Find panel

Looking up a postcode, an address or a map point shows the ward and
every region that contains it, not only inside or outside one group.

- the result lists each region the ward belongs to, with the distance
  to that region's boundary
- the selected region keeps its inside/outside verdict at the top
- the near-boundary and postcode notes stay as they are

Depends: regions

## Dataset format

Ward-level data is held as static files keyed by ward code, each tied
to the boundary vintage its codes belong to, with metadata saying how
every measure aggregates.

- data/datasets/<id>/<vintage>.json: title, source, licence, ward
  vintage, and measures with label, unit and aggregation (sum, ratio of
  two summed measures, or not aggregatable, such as a median)
- a build step converting a CSV of ward codes and values into that
  format, run in the build container
- the build refuses a dataset whose ward codes do not match its
  boundary vintage, or whose ratio measures name missing measures
- a manifest entry per dataset, so the page can list them

## Choropleth

Wards can be coloured by any measure of any dataset, with a legend, at
every zoom.

- dataset and measure pickers in the panel, the colouring off by
  default
- class breaks computed from the measure across Wales, shown in a
  legend with units and the source
- a colour scale readable in greyscale and by common colour blindness

Depends: display-boundaries, dataset-format

## Region summary

The panel shows each measure for the selected region, aggregated by
the measure's own rule, beside its authority and Wales.

- sums add; ratios are recomputed from their summed parts, never
  averaged; measures that cannot be aggregated say so instead of
  showing a number
- core functions for the aggregation, with tests
- the summary updates when the region, dataset or vintage changes

Depends: regions, dataset-format

## Census population

Usual resident population from Census 2021 (table TS001) by ward is
the first dataset, so the format, choropleth and summary have real data.

- the CSV of TS001 by ward from Nomis or ONS, matched to the May 2022
  ward codes, kept in source/ like the boundary downloads
- converted with the dataset build step and committed under
  data/datasets/
- its source and licence shown wherever its numbers appear

Depends: dataset-format

## Custom selection

A user builds a region by clicking wards on the map, and keeps it as a
region file or a link.

- click to add or remove a ward from the selection; the outline and
  summary update as it changes
- export the selection as a region JSON file in the data/regions format
- a link that carries the ward codes, for sharing without a file

Depends: regions

## Second vintage

A second set of ward boundaries exercises the time layers: the date
picker appears and every region and dataset stays on the vintage it was
defined against.

- build the February 2021 wards from DataMapWales into the manifest
- the date picker changes the map; lookups, regions and summaries name
  the vintage they used
- a region or dataset viewed on another vintage is marked as such
  rather than silently applied

## Shared theme

The corporate styles come from one place instead of a copied
assets/bayis.css.

- link the live bayis.co.uk stylesheet, or adopt the shared
  bayis-application-theme once it exists
- remove the copy, and check the page renders the same
