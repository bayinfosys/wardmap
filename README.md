# wardmap

Explore published data about Wales, ward by ward, and share what you
find. Served at https://wardmap.bayis.co.uk.

wardmap began as a boundary checker for a local charity: type a
postcode or address (or click the map) and see whether it falls inside
a named group of electoral wards - first up, the Ancient Parish of
Hawarden. It is growing into a browser of ward-level data, where that
check is one feature among several. Runs entirely in the browser and is
served as plain files by GitHub Pages (or `make serve` for local
testing). Everything published is under `site/`. No backend, no API
keys.

## Goals

- **Wards as the unit.** Every figure is held per electoral ward.
  Wards are public, familiar and represented: each elects councillors,
  and people know which one they live in. Finer data (output areas,
  LSOAs, postcodes) is added up into wards; coarser data (MSOAs, local
  authorities) stays on its own layer and is never spread across wards.
- **Any group of wards.** A selection is a set of ward codes, however
  it was made: a named region such as Hawarden or an authority, wards
  clicked on the map, or a range picked on a chart. Every selection
  gets the same treatment: an outline, an inside/outside answer for any
  address, and totals worked out by each measure's own rule (counts
  add; rates are recomputed from their added parts; medians are not
  combined).
- **Linked views.** Histograms and scatterplots of any measure, linked
  to the map: pick a range on a chart and its wards light up; pick
  wards and their spread shows against the rest of Wales.
- **Share and keep.** The whole view - selection, measures, ranges -
  fits in a link, for sharing or bookmarking. Selections can be saved
  in the browser, written only when the user saves one.
- **Economic topics.** Population and households from the census; what
  is made in an area (jobs by industry, business floorspace, output,
  energy generation); what is earned and paid (council tax bands, house
  prices, income); what is spent; energy used and emissions.
- **Open data, open pipeline.** Every dataset can be downloaded with
  its source, licence and method; every input file is listed with
  where it came from; the ETL that turns one into the other is in this
  repository and reruns from the raw downloads.

## What it does not do

wardmap presents data; it does not interpret it. There are no
rankings, no "best" or "worst" areas, no composite indices and no
commentary. Colour scales run light to dark, never good to bad. What a
figure is - its source, its date, how it was fitted to wards, and
whether it counts people where they live or where they work - is shown
beside it, because that is description, not judgement. Comparisons are
the user's to make and to share.

## Why

- The charity's question, "is this address inside the parish?",
  generalises: anyone can ask it, and more, of any group of wards.
- Official data is published, but scattered across departments,
  formats and geographies. Gathering it into one shape, per ward, makes
  it usable by people who are not analysts.
- It is a worked example of data engineering: the ETL does the heavy
  work offline, checks refuse bad data instead of publishing it, every
  published number traces to its source, and the browser does the rest
  with no server.

## Status

Working now: the inside/outside check for any named group of wards,
each ward's Census 2021 figures, and colouring the wards by a measure.
Planned work, as candidate workplans, is in `workplans/BACKLOG.md`.

## Related services

Other public tools cover some of the same ground:

- [ONS Explore Local Statistics](https://www.ons.gov.uk/explore-local-statistics/):
  indicators for local authorities and larger areas across the UK; its
  tidy data is published on GitHub
- [ONS Build a custom area profile](https://www.ons.gov.uk/visualisations/customprofiles/):
  census and other figures for a drawn area, fitted from LSOAs or
  output areas
- [ONS Census maps](https://www.ons.gov.uk/census/maps/): Census 2021
  topics by output area
- [DataMapWales](https://datamap.gov.wales): the Welsh Government's
  catalogue of map layers, and the source of wardmap's boundaries

wardmap differs in working with exact sets of wards, linking its views,
keeping the whole view in a link, and running with no server.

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
4. **Figures** - under the result, the ward's figures from every dataset
   in `site/assets/data/datasets/manifest.json` built on the group's ward
   vintage (Census 2021 usual residents, for now), each with its source,
   licence and census day. A ward with no figure says "no value", never
   zero. The datasets are loaded once, at start-up; a point outside Wales
   shows no figures.
5. **Colour** - "Colour wards by" colours the drawn wards by one measure,
   in five classes, with a legend of the ranges, unit and source. The
   breaks are quantiles across every ward in the dataset, not only those
   on screen: the wards' values are sorted and cut into five classes of
   about the same number of wards, each class ending at a value from the
   data, so a colour means the same wherever the map is panned. Tied
   values, such as the many wards with no one in a communal
   establishment, give fewer classes rather than empty ones. A ward with
   no value has a dashed edge and no colour. The colours are the
   `--map-scale-1` to `--map-scale-5` and `--map-no-value` properties in
   `site/assets/style.css`, light to dark, and stay in order in greyscale.
   While a measure is chosen it replaces the group's fill; the group's
   outline stays. Wards are drawn from zoom 11, or within the group's
   authorities.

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
site/assets/data/datasets/         built datasets, one JSON file per
                                   dataset, census and ward vintage,
                                   with a manifest (committed)
etl/                               the ETL: boundary pipeline, manifest,
                                   group check, Leaflet copy; pinned
                                   npm tools
etl/definitions/groups.json        named groups of wards, written by hand
etl/definitions/ward-mappings.csv  ward codes recoded to ONS codes, by hand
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
make data            # source/2022-05 -> site/assets/data/boundaries,
                     # then source/census -> site/assets/data/datasets
make vendor          # refresh site/assets/vendor/leaflet (pinned)
make serve           # site/ on http://localhost:8000
```

The ETL reprojects from British National Grid to WGS84, simplifies at a
1 m tolerance (shared edges once, so neighbouring wards stay flush), splits
by authority and checks every ward's authority two ways. It writes nothing
if a check fails.

Ward codes are ONS codes, the ones the census and most other datasets
use. Where the boundary source carries a different code for a ward, a
row in `etl/definitions/ward-mappings.csv` recodes it during the build:
`mapping` is `datamapwales-<vintage>`, then `from_code` (the source's
code), `to_code` (the ONS code), `name` (the ward's name in the source,
which must match) and `evidence`. For May 2022 it recodes the 11
Merthyr Tydfil wards, new under the 2021 electoral arrangements order,
and Sirhowy. A row whose code is not in the data, or whose name does
not match, stops the build; to fix a newly found mismatch, add a row
and run `make data`.

The last step, `etl/check.mjs`, reads back what the page will read and
checks it: ward counts and file sizes against the manifest, every ward
code once, closed rings, every coordinate inside Wales (a missed
reprojection or swapped axes fails here), and the authorities overview
against the manifest, and that no code the mappings file recodes is left
in the files. It also resolves the points in
`etl/definitions/landmarks.json` to wards with the page's own lookup
code (`site/assets/js/core`), and fails if any lands somewhere else. It
prints a short report with an example record; any failure fails `make
data`. Run it alone with `etl/run.sh check` in the container.

A landmark pins today's answer, not surveyed truth: add one with a
point, the ward code and name it resolves to now (or `null` for outside
Wales), and the check will flag any later change in the data or the
lookup that moves it.

`make data` then runs the tabular ETL (`make tabular`, below), which
reads the ward register from the files just written and writes the
datasets to `site/assets/data/datasets/`. Commit them with the
boundary files.

Current output: 762 wards in 22 files, 0.1-3.3 MB each (Flintshire 600 KB,
about 165 KB gzipped).

## Tabular data

Tables such as the census go through a second ETL, separate from the
boundaries: `etl/tabular/`, in Python with its standard library only
(no pip packages), run in `docker/tabular.Dockerfile`.

```bash
make tabular         # source/census -> report; layers in build/tabular/;
                     # datasets in site/assets/data/datasets/
```

`etl/tabular/ingest.py` reads every Nomis download in
`source/census/<census>/` into two long tables, `ingest.nomis_files`
(one row per file) and `ingest.nomis_cells` (one row per area and
category). Two more inputs are loaded before any SQL:

- the reference layer: every hand-written table
  `etl/definitions/<name>.csv` becomes `reference.<name>`, with hyphens
  as underscores (`census-measures.csv` is `reference.census_measures`),
  its header naming the columns and every value text. `datasets.csv`
  lists each dataset to publish (its census table, ward vintage, title,
  source, licence and census day); `census-measures.csv` names the
  measures each dataset's census categories add up to, with a label,
  unit and role (`total`, `part` or `exclude`); `ward-mappings.csv` is
  the boundary build's recode table
- the ward register: `ingest.ward_register` (vintage, code, name,
  la_code) for every ward in the committed boundary files, read from
  their properties without the geometry

Then each folder under `etl/tabular/layers/` is a layer of plain SQL,
one SELECT per file, the file name naming the table, run in the order
bronze, silver, gold; a layer with no folder stays empty.
`etl/tabular/runner.py` runs the layers in SQLite and knows nothing
about the census. The census tables are:

- `bronze.census_cells`: every ingested cell, its value typed and its
  category label made consistent
- `silver.census_cells`: the 2022 ward cells of the census tables in
  `datasets.csv`, Welsh wards only (`W05`), each with the measure and
  role its category has in `census-measures.csv`; marked
  `err_unknown_category` (no measure for the category),
  `err_duplicate` (the same ward and category in more than one file),
  `err_not_in_register` (a ward not in the boundary files) and
  `err_value` (not a whole number, or negative)
- `silver.measure_values`: one value per dataset, ward and measure,
  the sum of its categories, from the rows with no `err_` mark and
  not `exclude`
- `gold.dataset_values`: one row for every ward in the register, in
  the dataset's vintage, and every measure, with the value or null;
  marked `err_missing` where there is no value. This is what is
  published

Problems in the data never stop the run: they are columns named
`err_<reason>`, and the report prints every table's row count and how
many rows each `err_` column marks. Only a broken pipeline (a missing
table, a cycle, an SQL error, a malformed hand-written table) fails
`make tabular`. Each layer is also
saved as `build/tabular/<layer>.sqlite`, replaced on every run, to
look at with any SQLite tool:

```bash
sqlite3 build/tabular/bronze.sqlite "SELECT * FROM census_cells LIMIT 5"
```

`etl/tabular/export.py` then writes each dataset in `datasets.csv`
from `gold.dataset_values` to
`site/assets/data/datasets/<dataset>/<census>/<vintage>.json`, and
lists them in `site/assets/data/datasets/manifest.json` (id, title,
census, vintage, file). A dataset file holds:

```text
id, title, source, licence,   from datasets.csv
census_day, vintage
measures                      id, label, unit and aggregation ("sum"),
                              in census-measures.csv order
codes                         every register ward of the vintage, sorted
values                        one array per measure id, in codes order;
                              null where gold has no value, never zero
wards                         expected (the register) and with_values
                              (wards with a value for every measure)
```

The JSON is ASCII, each array on one line, so a rerun on the same
inputs writes the same bytes and a change shows as a small diff. A
dataset with no value for any ward, as when `source/census/` is
missing, is refused: `make tabular` fails and writes nothing, rather
than replace the published figures with nulls. The container mounts
only `build/` and `site/assets/data/datasets/` writable.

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

`make check` runs `make data`, then `make test`, then fails if
anything under `site/assets/data` differs from the git index: the data
rebuilt by the code under test must be what is staged or committed.
A change to the data is reviewed and staged with `git add`, then
`make check` again.

workplan runs `make check` through two hooks in
`workplans/config.toml`: `post-patch-apply`, so `wp patch apply` fails
before `wp patch accept` when a patch breaks the data or the tests,
and `pre-merge`, so a workplan that fails cannot merge. A hook's
output is shown only when it fails; run `make check` by hand to read
the reports.

```bash
wp patch add <n> reply.md && wp patch show <n>
wp patch apply <n>       # runs make check
wp patch accept <n>      # commits the patch and anything staged
```

When `make check` fails on the tests or the data build, `wp patch
reject <n>` takes the patch back out. When it fails only because the
data changed, as it does for a patch that changes the data on purpose,
read `git diff -- site/assets/data`, `git add` it, run `make check`,
then accept. `make check` needs the raw downloads in `source/`
(`source/README.md`).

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
- Census 2021 figures: Source: Office for National Statistics licensed
  under the Open Government Licence v3.0, via Nomis.
- Map tiles: (c) OpenStreetMap contributors.
- Leaflet: BSD-2-Clause, see `site/assets/vendor/leaflet/LICENSE`.

clientlog records page views and the kind and outcome of each check
(`source`, `inside`, `near_boundary`). It never records postcodes,
addresses or coordinates.
