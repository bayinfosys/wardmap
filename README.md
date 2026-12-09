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
  fits in a link, for sharing or bookmarking. A link names a group or a
  ward by its public identifier, each under its own key
  (`?group=<id>`); nothing is saved in the browser.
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
picked in the Groups section of the Explore column, each ward's Census
2021 figures, and colouring the wards by a measure.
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

The page has two columns at the map's left. **Find** holds the lookup and
everything it finds: the ward card, the ward's figures and, with a
group selected, the verdict. **Explore** holds a Data section (colour
wards by a measure, the boundary date) above a Groups section (the
group drop-down, and the group's organisation and ward count); each
section collapses on its header. Either column collapses to a strip
with its chevron and its title; a click anywhere on a column's header,
or anywhere on its strip, opens or collapses it. Find sits beside the
map, which widens when Find collapses. Explore opens over the map's
left edge, so the map never moves; while it is open, fitting a group
and centring a found place keep clear of it, and the zoom buttons sit
at the map's top right, out of its way.
Escape, or the x at the top right of the ward card, clears a found
place: the pin, the highlight, the cards and the search box; the group
stays. Explore starts collapsed, with its chevron always there; only
the user opens it. Nothing about the columns is saved or put in the URL. Under
760 px the columns stack under the map.

1. **Locate** - postcodes go to postcodes.io, anything else to OpenStreetMap
   Nominatim. Both are free and keyless. A map click or a dragged pin skips
   this step.
2. **Find the ward** - `site/assets/data/boundaries/manifest.json` lists
   every local authority with its bounding box. Only the one or two
   authority files whose box contains the point are fetched, then tested
   with point-in-polygon.
3. **The ward** - a card shows the ward, its authority and how the
   place was located, the same whether or not a group is selected, with
   notes about the lookup (a postcode is a centre point; the postcode
   service may name a different ward). With no group chosen (no
   `?group=`), the page shows all of Wales on the newest ward vintage.
4. **Figures** - under the ward card, the ward's figures from every dataset
   in `site/assets/data/datasets/manifest.json` built on the ward vintage
   in use, the group's or, with no group, the newest (Census 2021 usual
   residents, for now), each with its source, licence and census day. A
   ward with no figure says "no value", never zero. The datasets are
   loaded once, at start-up; a point outside Wales shows no figures.
5. **Decide** - only when a group is selected, a verdict card follows the
   figures: the ward is inside if the group lists it. The distance to
   the group's outer boundary is shown, with a warning under 50 m,
   because a postcode is a centre point and may not be the house, and
   the group's note.
6. **Colour** - "Colour wards by" colours the drawn wards by one
   measure, in five classes, with a legend of the ranges, unit and
   source in the map's bottom-right corner. The breaks are quantiles
   across every ward in the dataset, not only those on screen: the
   wards' values are sorted and cut into five classes of about the same
   number of wards, each class ending at a value from the data, so a
   colour means the same wherever the map is panned. Tied values, such
   as the many wards with no one in a communal establishment, give fewer
   classes rather than empty ones. A ward with no value has a dashed
   edge and no colour. The colours are the `--map-scale-1` to
   `--map-scale-5` and `--map-no-value` properties in
   `site/assets/style.css`, light to dark, and stay in order in
   greyscale. While a measure is chosen it replaces the group's fill;
   the group's outline stays. Wards are drawn from zoom 11, or within
   the group's authorities.

Every page ends with the same footer, built by
`site/assets/js/render/footer.js` into an empty
`<footer id="siteFooter">`: About, Data, Privacy and www.bayis.co.uk,
"(c) <year> Bay Information Systems", and the deployed version from
`site/version.json` (written by the pages workflow), linked to its
commit on GitHub. Without that file, as under `make serve`, or with a
bad one, the version says "latest" and the year is the browser's.

## Layout

```text
site/                              everything GitHub Pages publishes
site/index.html                    the map page
site/about.html                    About: what it is, what it does not
                                   do, how it works, who made it
site/data.html                     Data: every source, with its
                                   licence, attribution and download
site/privacy.html                  Privacy: outside services, what is
                                   recorded, no cookies
site/version.json                  the deployed version, written by the
                                   pages workflow (not committed)
site/CNAME                         wardmap.bayis.co.uk
site/assets/bayis.css              corporate styles, copied from bayis.co.uk
site/assets/style.css              app layout and map colours
site/assets/img/                   logos
site/assets/js/main.js             UI wiring only, for the map page
site/assets/js/page.js             entry module for document pages
site/assets/js/analytics.js        clientlog set-up and logEvent, for
                                   every page
site/assets/js/core/               pure maths and queries, no DOM, no fetch
site/assets/js/core/analytics.js   whether analytics may record
site/assets/js/core/groupid.js     a group's id (MD5 of its wards and
                                   vintage) and generated alias
site/assets/js/core/md5.js         MD5, as Web Crypto has none
site/assets/js/core/version.js     the footer's version label and link
site/assets/js/load/version.js     version.json, once; null if absent
site/assets/js/render/footer.js    the footer, and its one link list
site/assets/js/render/groups.js    the group drop-down's options and the
                                   group's details
site/assets/js/render/panel.js     opening and collapsing the Find and
                                   Explore columns and their sections
site/assets/js/load/               fetch + prepare data files, cached
site/assets/js/geocode/            postcodes.io and Nominatim clients
site/assets/js/render/             all Leaflet calls; <template> filling
site/assets/js/state/state.js      the only mutable state
site/assets/vendor/leaflet/        pinned Leaflet 1.9.4 ES module build
site/assets/vendor/bootstrap/      pinned Bootstrap 5.3.0 stylesheet
site/assets/data/groups/           the published groups (ETL): index.json
                                   and one <id>.json per group
site/assets/data/boundaries/       built boundary files (committed)
site/assets/data/datasets/         built datasets, one JSON file per
                                   dataset, census and ward vintage,
                                   with a manifest (committed)
etl/                               the ETL: boundary pipeline, manifest,
                                   group check, Leaflet copy; pinned
                                   npm tools
etl/definitions/ward-mappings.csv  ward codes recoded to ONS codes, by hand
etl/tabular/                       the tabular ETL: layers of SQL in
                                   SQLite, Python standard library only
docker/etl.Dockerfile              the container the ETL runs in
docker/test.Dockerfile             the container the JS tests run in
docker/tabular.Dockerfile          the container the tabular ETL and its
                                   tests run in
groups/                            the group registry: one file per
                                   group of wards, named by its id
                                   (groups/README.md)
tests/                             JS tests (never published)
tests/tabular/                     Python tests of the tabular ETL
docs/datasets.md                   candidate open datasets (notes)
source/                            raw downloads (not committed)
build/                             local outputs, such as the tabular
                                   ETL's layers (not committed)
workplans/                         planned work (workplan)
```

Document pages (`about.html` and those after it) share one layout: the
map page's navbar, with "Ward Map" linking back to the map, then
`<main class="page">` in a `<body class="page">`, styled in
`style.css`, then `analytics.js` and `page.js`.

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
make vendor          # refresh site/assets/vendor (Leaflet, Bootstrap; pinned)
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
against the manifest, that every layer's vintage names its source, and
that no code the mappings file recodes is left in the files. It also
resolves the points in `etl/definitions/landmarks.json` to wards with
the page's own lookup code (`site/assets/js/core`), and fails if any
lands somewhere else. It prints a short report with an example record;
any failure fails `make data`. Run it alone with `etl/run.sh check` in
the container.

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

A group is one file in `groups/`, named by its id: the MD5 of its ward
codes and vintage, so the same wards are never listed twice. The file
holds the name, organisation, an optional note, the vintage, aliases and
the ward codes; `groups/README.md` describes it, the id and review. Run
`make data`: the ETL checks every file (its name is its id, its wards
are in its vintage, its aliases are its own) and refuses to write
anything if one fails, naming the file. Otherwise it writes
`site/assets/data/groups/index.json` and one `<id>.json` per group,
where the page loads them. The page checks again at start-up rather
than silently shrinking the boundary.

Pick a group in the Groups section of the Explore column, or open one
with `?group=<id or alias>`. Choosing a group sets `?group=<id>` in the
URL without reloading the page; "All of Wales" removes it. There is no
default group: without `?group=` the page opens on all of Wales, so
bookmark the link with the group you use.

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

The container gets `site/` and `tests/` read-only, at the same relative
paths as in the repository, and runs as the calling user; the footer's
tests read the pages in `site/` to check every page has the footer and
every footer link has a page. A run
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
The committed files are served as they are. The workflow adds one
file, `site/version.json`, holding the deployed commit's `git describe`,
hash and date, for the footer; it changes nothing else in `site/`, and
the file is never committed. Under `make serve` there is no
`version.json`, and the footer says "latest".

One-time settings: Settings, Pages, Source: **GitHub Actions**, with the
custom domain `wardmap.bayis.co.uk` kept there. `site/CNAME` records the
domain alongside the site.

## Attribution

`site/data.html` holds the full list, with licences and download
links, including the services and software; this list and that page
change together.

- Ward and authority boundaries: Welsh Government, DataMapWales
  (Electoral Wards Wales, May 2022; Local Authorities - High Water
  mark). Open Government Licence v3.0. Contains OS data (c) Crown
  copyright and database right.
- Census 2021 figures: Source: Office for National Statistics licensed
  under the Open Government Licence v3.0, via Nomis.
- Map tiles: (c) OpenStreetMap contributors.
- Leaflet: BSD-2-Clause, see `site/assets/vendor/leaflet/LICENSE`.
- Bootstrap: MIT, see `site/assets/vendor/bootstrap/LICENSE`.

## Analytics

The site uses clientlog, Bay Information Systems' own event logging,
set up once in `site/assets/js/analytics.js`. `site/privacy.html` says
the same for visitors, in plain words; the two change together.

- **What clientlog records by itself:** page views (with the
  referrer), page exits (time on page and deepest scroll), scroll
  milestones, and clicks on links and buttons (the element's tag, id,
  href and up to 100 characters of its text). Every event carries the
  page path and the full query string.
- **What wardmap adds:** `wardmap_view` with the group shown
  (`group`), and `wardmap_check` with the kind of lookup and its
  outcome (`source`, `inside`, `near_boundary`).
- **What it never records:** a postcode, address or coordinate, typed
  or found. The page URL and the text of links and buttons never hold
  one (`workplans/PRINCIPLES.md`), because both are sent.
- **IP addresses:** the clientlog service uses the visitor's IP
  address to enrich each event, and does not store it.
- **Cookies and storage:** wardmap sets no cookies and keeps nothing
  in browser storage. clientlog keeps one random session id in
  `sessionStorage` (`clientlog-session-id`), so events from one tab can
  be grouped; it ends when the tab closes. That is storage on the
  visitor's device under PECR, covered by the statistics exemption
  added by the Data (Use and Access) Act 2025, which needs a clear
  notice and a simple way to object.
- **Turning it off:** a browser that sends Do Not Track or Global
  Privacy Control records nothing; `analytics.js` creates no logger.
