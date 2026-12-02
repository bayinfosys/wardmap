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
docker/etl.Dockerfile              the container the ETL runs in
source/                            raw downloads (not committed)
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

Current output: 762 wards in 22 files, 0.1-3.3 MB each (Flintshire 600 KB,
about 165 KB gzipped).

## Adding a group

Add an entry to `etl/definitions/groups.json` with the wards (`W05...`
codes and their names) and the authorities they sit in, then run `make
data`. The ETL checks every ward is in those authorities under that name,
and refuses to write anything if one is not; otherwise it copies the file
to `site/assets/data/groups.json`, where the page loads it. The page
checks again at start-up rather than silently shrinking the boundary.
Select a group with `?group=<id>`.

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
