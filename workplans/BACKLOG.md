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

## Regions

A region is a named set of wards; standard regions come from the data
and custom ones, such as the Ancient Parish of Hawarden, are written by
hand in the same format. The page picks any region from the panel.

- etl/definitions/groups.json becomes etl/definitions/regions/: one
  format for standard and custom regions, each pinned to a boundary
  vintage, checked by the ETL and written to site/assets/data/regions/
- the ETL writes the standard regions it can derive: each local
  authority from its wards
- a region picker in the panel, grouped standard and custom, and
  `?region=<id>` in the URL; `?group=` keeps working
- the outline, fit and highlight follow the selected region

## Browser panel

The page becomes a browser of ward-level data rather than a single
boundary checker: the left panel holds Area, Data, Summary, Find and
Time sections, and the Hawarden check is one region in it.

- the panel's sections as templates in site/index.html, each filled by
  its own render module; sections with nothing to show stay hidden
- Area holds the region picker, Data the dataset and measure pickers,
  Summary the region's figures, Find the postcode and address lookup,
  Time the boundary date
- the selected region, dataset, measure and date are kept in the URL,
  so a view can be shared as a link
- the layout still works on a phone: map above, panel below

Depends: regions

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

- site/assets/data/datasets/<id>/<vintage>.json: title, source,
  licence, ward vintage, and measures with label, unit and aggregation
  (sum, ratio of two summed measures, or not aggregatable, such as a
  median)
- an ETL step converting a CSV of ward codes and values into that
  format, run in the ETL container
- the ETL refuses a dataset whose ward codes do not match its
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
- converted with the dataset ETL step and committed under
  site/assets/data/datasets/
- its source and licence shown wherever its numbers appear

Depends: dataset-format

## Custom selection

A user builds a region by clicking wards on the map, and keeps it as a
region file or a link.

- click to add or remove a ward from the selection; the outline and
  summary update as it changes
- export the selection as a region JSON file in the regions format
- a link that carries the ward codes, for sharing without a file

Depends: regions

## Second vintage

A second set of ward boundaries exercises the time layers: the date
picker appears and every region and dataset stays on the vintage it was
defined against.

- run the ETL on the February 2021 wards from DataMapWales
- the date picker changes the map; lookups, regions and summaries name
  the vintage they used
- a region or dataset viewed on another vintage is marked as such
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

## Ward details

Clicking a ward shows its name, authority and its figures from every
loaded dataset, starting with Census 2021 population.

- a click on a ward, as well as a lookup, fills a details section in
  the panel; values through textContent, with each dataset's source
  and vintage
- wards with no value for a measure say so rather than showing zero

Depends: dataset-format, census-population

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

Depends: dataset-format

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

Depends: dataset-format

## Site footer

Every page ends with the same footer: links to About, Data, Sources
and www.bayis.co.uk, the copyright, and the version deployed, linked
to its commit on GitHub.

- a `<footer>` in each page, filled by one render module, so the links
  and wording live in one place
- the pages workflow writes site/version.json while deploying: the
  output of `git describe --tags --always`, the commit and its date,
  from a checkout with full history and tags; the file is never
  committed
- the footer shows the version as a link to that commit on GitHub;
  without the file, as under `make serve`, it says "development"
- "(c) <year> Bay Information Systems"; data licences stay on the
  Sources page

## About page

about.html says what wardmap is for and how it works, in plain words
for the public, from the goals in the README.

- the goals, what the site does not do, and who made it
- what the page stores in the browser and what its analytics record,
  matching the analytics check
- the attribution list, kept in step with the README's

Depends: site-footer

## Data sources page

data-sources.html lists every original file the ETL reads from
source/: what it is, who publishes it, where it downloads from, its
licence, and when it was downloaded.

- etl/definitions/sources.csv, written by hand: one row per input file,
  with its path, title, publisher, download page, licence, retrieval
  date and SHA-256, so anyone can confirm they hold the same download
- the ETL fails if a file in source/ has no row, a row names a missing
  file, or a checksum differs
- the ETL writes the list as data for the page; the page renders it
  through textContent, linking each download page and licence
- the footer and the Data page link here; Sources lists providers
  and licences, Data describes the content

Depends: site-footer

## Data page

data.html offers the data behind the map as CSV, JSON and SQLite
downloads, each described: its tables, columns, types, row counts and
ranges.

- one long CSV per dataset, with the column names ONS's Explore Local
  Statistics uses (areacd, areanm, geography, indicator, period,
  value, unit, status), so tools that read ONS data read it unchanged
- the dataset JSON files as the map loads them, and one SQLite file of
  the published (gold) tables, written by the tabular ETL; byte for
  byte the same on a rerun, or `make check` compares its contents
- a profile written by the ETL beside them: per table, its rows and
  columns; per column, its type, nulls, distinct values and, for
  numbers, the minimum and maximum
- the page renders the profile and links each file and the Sources
  page; the files are rebuilt by `make data` and checked by
  `make check` like the rest of site/assets/data

Depends: site-footer

## Analytics check

What clientlog sends is checked against the principle that analytics
never record postcodes, addresses or coordinates, and the About page
says what is recorded.

- clientlog keeps a per-tab session id in sessionStorage and sends the
  page path and query string with each event, and on a click up to 100
  characters of the clicked element's text: check that no postcode,
  address or coordinate can reach the query string, and that a click
  on the result panel cannot send its text
- decide whether view state carried in the URL is sent, and keep it
  out if it is
- whether the session id needs consent, or falls under an exception
  with a notice and a way to object, decided and recorded

## Branch rename

The default branch is renamed from main to master, with everything
that names it.

- rename the branch on GitHub, and in each local clone
- workplans/config.toml (`parent`), the pages workflow trigger, and the
  github-pages environment's deployment branch rule
- the README, the principles and any other document that says main
