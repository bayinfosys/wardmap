# wardmap

A static boundary checker: type a postcode or address (or click the map)
and see whether it falls inside a named group of electoral wards - first
up, the Ancient Parish of Hawarden. Runs entirely in the browser and is
served as plain files by GitHub Pages (or `python3 -m http.server 8000`
for local testing). No backend, no API keys.

## How it works

1. **Locate** - postcodes go to postcodes.io, anything else to OpenStreetMap
   Nominatim. Both are free and keyless. A map click or a dragged pin skips
   this step.
2. **Find the ward** - `data/boundaries/manifest.json` lists every local
   authority with its bounding box. Only the one or two authority files
   whose box contains the point are fetched, then tested with
   point-in-polygon.
3. **Decide** - the ward is inside if the group lists it. The distance to
   the group's outer boundary is shown, with a warning under 50 m, because a
   postcode is a centre point and may not be the house.

## Layout

```text
index.html                    the page (served from the root)
assets/bayis.css              corporate styles, copied from bayis.co.uk
assets/style.css              app layout and map colours
assets/img/                   logos
assets/js/main.js             UI wiring only
assets/js/core/               pure maths and queries, no DOM, no fetch
assets/js/load/               fetch + prepare data files, cached
assets/js/geocode/            postcodes.io and Nominatim clients
assets/js/render/             all Leaflet calls; <template> filling
assets/js/state/state.js      the only mutable state
assets/vendor/leaflet/        pinned Leaflet 1.9.4 ES module build
data/groups.json              named groups of wards
data/boundaries/              built boundary files (committed)
build/                        build container: Mapshaper, scripts
source/                       raw downloads (not committed)
```

## Time layers

Boundaries are stored per layer, per vintage, per local authority:

```text
data/boundaries/wards/2022-05/W06000005.json
data/boundaries/authorities/2022-05/wales.json
```

The manifest is merged on every build, so adding an older (or newer) set
is: put the raw files in `source/YYYY-MM/`, run `make data VINTAGE=YYYY-MM`.
The "Show boundaries as at" control appears once a layer has more than one
vintage. Groups are pinned to the vintage they were defined against.

## Building the data

Everything that needs npm runs in the build container; the host needs
only docker and make.

```bash
make data            # source/2022-05 -> data/boundaries (about 3 s)
make vendor          # refresh assets/vendor/leaflet from the pinned version
make serve           # http://localhost:8000
```

The build reprojects from British National Grid to WGS84, simplifies at a
1 m tolerance (shared edges once, so neighbouring wards stay flush), splits
by authority and checks every ward's authority two ways. It writes nothing
if a check fails.

Current output: 762 wards in 22 files, 0.1-3.3 MB each (Flintshire 600 KB,
about 165 KB gzipped).

## Adding a group

Add an entry to `data/groups.json` with the wards (`W05...` codes, names
for readability) and the authorities they sit in. A code missing from the data stops the page with
an error rather than silently shrinking the boundary. Select it with
`?group=<id>`.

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

GitHub Pages, deploy from branch `main`, folder `/`. `.nojekyll` is
present so files are served as-is.

## Attribution

- Ward and authority boundaries: Welsh Government, DataMapWales. Open
  Government Licence v3.0. Contains OS data (c) Crown copyright and
  database right.
- Map tiles: (c) OpenStreetMap contributors.
- Leaflet: BSD-2-Clause, see `assets/vendor/leaflet/LICENSE`.

clientlog records page views and the kind and outcome of each check
(`source`, `inside`, `near_boundary`). It never records postcodes,
addresses or coordinates.
