# Backlog

Each `## ` heading is an item: a candidate workplan, named by its
heading as a slug. Under it, the first paragraph is the goal, `- `
lines are the tasks in view, and an optional trailer block, such as
`Depends: <item>`, ends it. The order of the items carries no meaning.

## Display boundaries

A light all-Wales ward file draws the whole country at low zoom; the
detailed per-authority files stay for lookups and close zoom.

- the ETL writes one simplified all-Wales ward file per vintage
  (around 25-50 m tolerance), with its size reported, and records it in
  the manifest
- the map draws it below the zoom where the detailed files load, and
  never uses it for an inside/outside answer
- measure page load at Wales zoom, before and after
- the colouring by a measure applies to the light file too, so wards
  are coloured at every zoom, not only from the zoom where the
  detailed files load

## Group registry

A group is a named list of wards on one boundary vintage, kept as one
file per group in groups/ and identified by a hash of its wards, so a
link names a group rather than describing it and the same wards are
never listed twice. The page picks any group from a drop-down.

- groups/<id>.json at the repository root: name, organisation,
  vintage, aliases and wards, the wards as a list of codes only
  (`"wards": ["W05001573", ...]`); names and authorities are looked up
- the id is the MD5 of `{"wards": [...], "vintage": "..."}`, the wards
  sorted, serialised by JSON.stringify with no spaces, as 32 hex
  characters; computed by a pure module in site/assets/js/core, the
  one implementation, which the ETL imports; tests with fixed vectors,
  checked against Node's own MD5
- the ETL refuses a file whose name is not its id, a ward not in its
  vintage, a ward listed twice, or an alias used by two groups, and
  writes site/assets/data/groups/index.json (id, name, organisation,
  vintage, aliases, ward count, authorities) and one file per group
- the Ancient Parish of Hawarden moves into groups/, and
  `?group=hawarden-ancient-parish` still opens it;
  etl/definitions/groups.json and site/assets/data/groups.json go
- a drop-down in the panel lists every group by name, its value the
  id; `?group=` takes an id or an alias
- the check, outline, fit and highlight follow the selected group,
  across every authority it spans
- the principles say the URL holds only public identifiers (group ids
  and aliases, ward codes, dataset and measure ids), as separate keys;
  the README's "Share and keep" goal says links name a group or a ward
  and nothing is saved in the browser

## Group figures

The panel shows the selected group's wards with their figures, and a
total for each measure by the measure's own rule.

- a table of the group's wards and each measure's value, with a total
  row: sums add; ratios are recomputed from their summed parts, never
  averaged; a measure that cannot be combined says so instead of
  showing a number
- core functions for the totals, with tests
- the table updates when the group, dataset or vintage changes

Depends: group-registry

## Ward selection

A user selects wards on the map, and the page treats the selection as
it treats a group: outline, inside/outside check and figures.

- a selection mode in which a click adds or removes a ward, rather
  than dropping the pin; the outline, check and figures update as it
  changes; a clear button
- `?ward=<code>` selects one ward
- when the selection's id matches a group in the registry, the page
  names that group

Depends: group-registry, group-figures

## Group submission

A user proposes their selection as a new group; it is reviewed before
it is added to the registry, since its name and organisation are free
text.

- a "+" button by the selection opens a dialog for the name and the
  organisation, each with a length limit
- the page builds the group JSON (id, aliases from the name in
  lower-case snake_case, vintage, wards) and sends it as the clientlog
  event `create-map-region`
- the page then says "Thank you for submitting, our team will review
  it and be in touch"; nothing is added to the drop-down until the
  group is merged
- the privacy page says what a submission sends
- handling the event (an email to the maintainers, for now) is outside
  this repository

Depends: ward-selection

## Browser panel

The page becomes a browser of ward-level data rather than a single
boundary checker: the left panel holds Area, Data, Summary, Find and
Time sections, and the Hawarden check is one group in it.

- the panel's sections as templates in site/index.html, each filled by
  its own render module; sections with nothing to show stay hidden
- Area holds the group drop-down, Data the dataset and measure
  pickers, Summary the group's figures, Find the postcode and address
  lookup, Time the boundary date
- the selected group or ward, dataset, measure and date are kept in
  the URL as separate keys (`group`, `ward`, `colour`, `vintage`), so
  a view can be shared as a link
- the layout still works on a phone: map above, panel below

Depends: group-registry

## Find section

Looking up a postcode, an address or a map point shows the ward and
every group that contains it, not only inside or outside one group.
The Find section is the lookup and its result, in the panel.

- the result lists each group the ward belongs to, with the distance
  to that group's boundary
- the selected group keeps its inside/outside verdict at the top
- the near-boundary and postcode notes stay as they are

Depends: group-registry

## Authority groups

Each local authority is available as a group, derived from its wards
rather than written by hand.

- the ETL writes a group for each authority of a vintage, in the
  registry format, with its organisation the boundary source
- the drop-down shows them apart from the submitted groups

Depends: group-registry

## Second vintage

A second set of ward boundaries exercises the time layers: the date
picker appears and every group and dataset stays on the vintage it was
defined against.

- run the ETL on the February 2021 wards from DataMapWales
- the date picker changes the map; lookups, groups and figures name
  the vintage they used
- a group or dataset viewed on another vintage is marked as such
  rather than silently applied

## Shared theme

The corporate styles come from one place instead of a copied
site/assets/bayis.css.

- link the live bayis.co.uk stylesheet, or adopt the shared
  bayis-application-theme once it exists
- remove the copy, and check the page renders the same

## Browser tests

The modules that need a browser are tested in one: the render
functions that fill the page's templates, and the Leaflet map, run in a
headless browser in a container, as the js-tests workplan left for
later.

- a headless browser in a container, with nothing installed on the
  host; `make test` or a target beside it runs it
- renderResult, renderMessage and renderVintages against the real
  templates in site/index.html: values reach the page as text, never as
  HTML
- the map draws a fixture authority, highlights a ward and moves the
  pin, with map tiles and outside services stubbed

## Distance at 1 km

formatDistance in site/assets/js/render/result.js shows "1000 m" for
distances from 999.5 m up to 1 km, where "1.0 km" is meant.

- round to whole metres before choosing metres or kilometres
- tests for 999.5 m and 999.9 m in tests/render/result.test.mjs

## Open datasets

The datasets after the census are chosen from docs/datasets.md by
licence, coverage of Wales and geography, and the choice is recorded
there.

- for each OGL source: does it cover Wales, at what geography, how
  often, and from where it downloads
- a Welsh source for each England-only one, or a note that there is
  none (StatsWales, the Welsh Housing Conditions Survey, Rent Smart
  Wales)
- a shortlist of three to five, each a backlog item of its own

## Statistical geographies

Boundary layers for the geographies most open data uses: LSOA, MSOA
and local authority, beside the wards, each with its own vintages.

- the ETL builds each layer per authority as it builds wards, with the
  same checks
- a ward-to-LSOA best-fit lookup, so LSOA data can be shown by ward
  with the fit stated
- the map and the Find panel name the layer a figure belongs to

## House prices

Land Registry Price Paid data aggregated to wards by year: sales and
the median price, under OGL with its attribution.

- an ETL step from the Price Paid CSV, placing each sale in a ward by
  its postcode, through a published postcode-to-ward lookup
- medians are marked not aggregatable, per the dataset format
- years with too few sales in a ward are suppressed, not shown

## Data downloads

The Data page offers the data behind the map as downloads, each
described: its columns, types, row counts and ranges.

- one long CSV per dataset, with the column names ONS's Explore Local
  Statistics uses (areacd, areanm, geography, indicator, period,
  value, unit, status), so tools that read ONS data read it unchanged
- the dataset JSON files as the map loads them; later, perhaps, one
  SQLite file of the published (gold) tables
- a profile written by the ETL beside them: per file, its rows and
  columns; per column, its type, nulls, distinct values and, for
  numbers, the minimum and maximum
- the Data page lists each file with its profile, beside the sources;
  the files are rebuilt by `make data` and checked by `make check`
  like the rest of site/assets/data

## Branch rename

The default branch is renamed from main to master, with everything
that names it.

- rename the branch on GitHub, and in each local clone
- workplans/config.toml (`parent`), the pages workflow trigger, and the
  github-pages environment's deployment branch rule
- the README, the principles and any other document that says main

## Tests as documentation

The tests explain the project to someone who has lost all context: what
each part promises, what it refuses, and the product decisions behind
the page, each pinned by a test whose name states the rule. A reader
starts at tests/README.md and can find, for any behaviour, the test
that fixes it.

- tests/README.md: how to read and run the tests; a map from each
  product rule and each module to the tests that pin it; the fixtures
  and why each is the size it is; the conventions below; what is not
  tested, and why
- conventions, applied to every test file: a header naming the module,
  what it promises and what it refuses; one rule per test, its name a
  sentence stating the rule; a test for each misuse the module refuses
- product decisions out of main.js into a core module, each with a
  named test: a check's verdict (inside, outside, near the boundary
  under 50 m), that a group answers only on its own ward vintage, the
  zoom from which wards are drawn, what a point outside Wales shows,
  and the fields a check logs (never a postcode, address or
  coordinate); main.js keeps only the wiring
- the boundary ETL tested: the pure parts of etl/manifest.mjs,
  check.mjs, groups.mjs and csv.mjs in modules with tests under
  tests/etl, on a small fixture, including each refusal check.mjs
  makes; run by `make test`
- contract tests on the committed data: the boundary manifest, the
  groups and the dataset manifest and files are read as published and
  their shapes checked, so the formats the ETL writes and the page
  reads are described, and held, in one place
- the hooks in workplans/config.toml: `make test` after each patch
  apply, `make check` (the full rebuild) before merge; README.md
  (Testing) says why

The render functions and the Leaflet map stay with Browser tests.
