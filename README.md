# wardmap

A static boundary checker: type a postcode or address (or click the map)
and see whether it falls inside a named group of electoral wards - first
up, the Ancient Parish of Hawarden. Runs entirely in the browser and is
served as plain files by GitHub Pages (or `make serve` for local
testing). Everything published is under `site/`. No backend, no API keys.

## How it works

1. **Locate** - postcodes go to postcodes.io, anything else to OpenStreetMap
   Nominatim. Both are free and keyless. A map click or a dragged pin skips
   this step.
2. **Find the ward** - `site/assets/data/boundaries/manifest.json` lists
   every local authority with its bounding box. Only the one or two
   authority files whose box contains the point are fetched, then tested
   with point-in-polygon.
3. **Decide** - the ward is inside if the group lists it. The distance to
   the group's outer boundary is shown, with a warning under 50 m, because a
   postcode is a centre point and may not be the house.

## Layout

```text
site/                              everything GitHub Pages publishes
site/index.html                    the page
site/CNAME                         wardmap.bayis.co.uk
site/assets/bayis.css              corporate styles, copied from bayis.co.uk
site/assets/style.css              app layout and map colours
site/assets/img/                   logos
site/assets/js/main.js             UI wiring only
site/assets/js/core/               pure maths and queries, no DOM, no fetch
site/assets/js/load/               fetch + prepare data files, cached
site/assets/js/geocode/            postcodes.io and Nominatim clients
site/assets/js/render/             all Leaflet calls; <template> filling
site/assets/js/state/state.js      the only mutable state
site/assets/vendor/leaflet/        pinned Leaflet 1.9.4 ES module build
site/assets/data/groups.json       checked copy of the groups (ETL)
site/assets/data/boundaries/       built boundary files (committed)
etl/                               the ETL: boundary pipeline, manifest,
                                   group check, Leaflet copy; pinned
                                   npm tools
etl/definitions/groups.json        named groups of wards, written by hand
etl/tabular/                       the tabular ETL: layers of SQL in
                                   SQLite, Python standard library only
docker/etl.Dockerfile              the container the ETL runs in
docker/test.Dockerfile             the container the JS tests run in
docker/tabular.Dockerfile          the container the tabular ETL and its
                                   tests run in
tests/                             JS tests (never published)
tests/tabular/                     Python tests of the tabular ETL
docs/datasets.md                   candidate open datasets (notes)
source/                            raw downloads (not committed)
build/                             local outputs, such as the tabular
                                   ETL's layers (not committed)
workplans/                         planned work (workplan)
```

## Time layers

Boundaries are stored per layer, per vintage, per local authority:

```text
site/assets/data/boundaries/wards/2022-05/W06000005.json
site/assets/data/boundaries/authorities/2022-05/wales.json
```

The manifest is merged on every build, so adding an older (or newer) set
is: put the raw files in `source/YYYY-MM/`, run `make data VINTAGE=YYYY-MM`.
The "Show boundaries as at" control appears once a layer has more than one
vintage. Groups are pinned to the vintage they were defined against.

## Building the data

Everything that needs npm runs in the ETL container (`etl/`, built from
`docker/etl.Dockerfile`); the host needs only docker and make.

```bash
make etl-image       # build the ETL container (data and vendor do this)
make data            # source/2022-05 -> site/assets/data/boundaries
make vendor          # refresh site/assets/vendor/leaflet (pinned)
make serve           # site/ on http://localhost:8000
```

The ETL reprojects from British National Grid to WGS84, simplifies at a
1 m tolerance (shared edges once, so neighbouring wards stay flush), splits
by authority and checks every ward's authority two ways. It writes nothing
if a check fails.

The last step, `etl/check.mjs`, reads back what the page will read and
checks it: ward counts and file sizes against the manifest, every ward
code once, closed rings, every coordinate inside Wales (a missed
reprojection or swapped axes fails here), and the authorities overview
against the manifest. It also resolves the points in
`etl/definitions/landmarks.json` to wards with the page's own lookup
code (`site/assets/js/core`), and fails if any lands somewhere else. It
prints a short report with an example record; any failure fails `make
data`. Run it alone with `etl/run.sh check` in the container.

A landmark pins today's answer, not surveyed truth: add one with a
point, the ward code and name it resolves to now (or `null` for outside
Wales), and the check will flag any later change in the data or the
lookup that moves it.

Current output: 762 wards in 22 files, 0.1-3.3 MB each (Flintshire 600 KB,
about 165 KB gzipped).

## Tabular data

Tables such as the census go through a second ETL, separate from the
boundaries: `etl/tabular/`, in Python with its standard library only
(no pip packages), run in `docker/tabular.Dockerfile`.

```bash
make tabular         # source/census -> report; layers in build/tabular/
```

`etl/tabular/ingest.py` reads every Nomis download in
`source/census/<census>/` into two long tables, `ingest.nomis_files`
(one row per file) and `ingest.nomis_cells` (one row per area and
category). Then each folder under `etl/tabular/layers/` is a layer of
plain SQL, one SELECT per file, the file name naming the table: the
first, `layers/bronze/census_cells.sql`, types the values and makes
the category labels consistent. `etl/tabular/runner.py` runs the
layers in SQLite and knows nothing about the census.

Problems in the data never stop the run: they are columns named
`err_<reason>`, and the report prints every table's row count and how
many rows each `err_` column marks. Only a broken pipeline (a missing
table, a cycle, an SQL error) fails `make tabular`. Each layer is also
saved as `build/tabular/<layer>.sqlite`, replaced on every run, to
look at with any SQLite tool:

```bash
sqlite3 build/tabular/bronze.sqlite "SELECT * FROM census_cells LIMIT 5"
```

Nothing from the tabular ETL is published yet.

## Adding a group

Add an entry to `etl/definitions/groups.json` with the wards (`W05...`
codes and their names) and the authorities they sit in, then run `make
data`. The ETL checks every ward is in those authorities under that name,
and refuses to write anything if one is not; otherwise it copies the file
to `site/assets/data/groups.json`, where the page loads it. The page
checks again at start-up rather than silently shrinking the boundary.
Select a group with `?group=<id>`.

## Testing

The tests are in `tests/`, outside `site/`, so they are never published.
They mirror `site/assets/js` (`tests/core/geometry.test.mjs` tests
`site/assets/js/core/geometry.js`) and use Node's built-in runner,
`node:test` and `node:assert`, with no npm packages. Hand-made data
lives in `tests/fixtures/`: `authority.json` is three wards near 0,0,
drawn in a comment in `tests/helpers/fixture.mjs`, small enough that
every expected answer can be checked by eye. No test touches the
network: `tests/helpers/fetch.mjs` stands in for `fetch` with canned
responses and records each request.

```bash
make test            # build docker/test.Dockerfile, run tests/**/*.test.mjs;
                     # then build docker/tabular.Dockerfile, run tests/tabular
```

The container gets `site/assets/js` and `tests/` read-only, at the same
relative paths as in the repository, and runs as the calling user. A run
that finds no test files fails. Not tested here: the render functions
that need a DOM, and the Leaflet map in `site/assets/js/render/map.js`.

The tabular ETL's tests are in `tests/tabular/`, written with Python's
`unittest` and no pip packages. They run after the JS tests, in the
tabular container, with `etl/tabular` and `tests/tabular` mounted
read-only. Runner tests build the small layer folders they need in a
temporary directory; ingest tests read Nomis downloads cut to a few
areas, in `tests/tabular/fixtures/`, described in its README.

`wp merge` runs `make test` first, through the `pre-merge` hook in
`workplans/config.toml`, so a workplan whose tests fail cannot merge.

## Planning work

Work is planned with [workplan](https://workplan.bayis.co.uk): candidate
pieces of work are in `workplans/BACKLOG.md`, project rules in
`workplans/PRINCIPLES.md`. The command installs into a local venv:

```bash
make venv                       # .venv with workplan, pinned in requirements-dev.txt
.venv/bin/wp list               # or: source .venv/bin/activate; wp list
.venv/bin/wp serve              # the board in a local web page
```

## Deploying

`.github/workflows/pages.yml` publishes `site/`, and only `site/`, to
GitHub Pages on every push to `main` (or by hand from the Actions tab).
There is no build step: the committed files are served as they are.

One-time settings: Settings, Pages, Source: **GitHub Actions**, with the
custom domain `wardmap.bayis.co.uk` kept there. `site/CNAME` records the
domain alongside the site.

## Attribution

- Ward and authority boundaries: Welsh Government, DataMapWales. Open
  Government Licence v3.0. Contains OS data (c) Crown copyright and
  database right.
- Map tiles: (c) OpenStreetMap contributors.
- Leaflet: BSD-2-Clause, see `site/assets/vendor/leaflet/LICENSE`.

clientlog records page views and the kind and outcome of each check
(`source`, `inside`, `near_boundary`). It never records postcodes,
addresses or coordinates.
