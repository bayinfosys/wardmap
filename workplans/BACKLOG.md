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
  Time the boundary date and, where a dataset has more than one
  census, the census year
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

Ward-level data is held as static files keyed by ward code, one file
per topic, census and boundary vintage, with metadata saying how every
measure aggregates and how the figures were fitted to the wards.

- site/assets/data/datasets/<topic>/<census>/<vintage>.json: title,
  source, licence, census day, ward vintage, method (published or
  best-fit), measures with label, unit and aggregation (sum, ratio of
  two summed measures, or not aggregatable, such as a median), a codes
  array and one array of values per stored measure
- only counts are stored; ratio measures are computed in core from
  their parts, never stored
- a reference block holds the published authority and Wales figures,
  used by the checks and for measures that cannot be aggregated
- an ETL step converting a published table into that format, run in
  the ETL container, with its ward codes passed through the ward
  mappings its source declares
- the ETL refuses a dataset whose ward codes, after mapping, do not
  match its boundary vintage exactly, whose ratio measures name
  missing measures, whose counts are not whole and non-negative, or
  whose ward sums differ from the reference by more than a stated
  tolerance
- a manifest entry per dataset, so the page can list them

Depends: ward-mappings

## Ward mappings

Ward codes that differ between sources are reconciled by mapping files
kept as inputs beside the raw downloads, so the ETL can be rerun and
the mappings tested on every run; a new mismatch is fixed by editing a
mapping, not the code. The canonical key is the ONS code for each
boundary vintage, since ONS, Nomis and postcodes.io all use it.

- etl/definitions/mappings/<id>.json, written by hand and committed:
  the source it applies to, the target vintage, kind, the evidence
  (such as the electoral arrangements order), and its pairs with names
- kinds: recode (one code to another, same area, names must agree)
  and best-fit (many to one, read from an ONS lookup kept in
  source/lookups/ and named, not copied, by the mapping file)
- the first mapping: DataMapWales May 2022 to ONS codes, for the 11
  Merthyr Tydfil wards (new codes under the 2021 order) and Sirhowy
- each source declares the mappings it needs; the boundary build and
  the dataset build apply them the same way
- checks: no source code mapped twice, every target exists in the
  vintage, recode names agree, nothing left unmatched afterwards; the
  build report lists every mapping applied and how many codes it
  changed
- core functions for applying a mapping, with tests on a fixture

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

Usual resident population from Census 2021 (table TS001) on the May
2022 wards is the first dataset, so the format, choropleth and summary
have real data.

- the TS001 ward CSV for Wales, with its authority and Wales rows for
  the reference, kept in source/census/2021/ like the boundary
  downloads; ONS publishes Census 2021 on the May 2022 wards, so no
  refitting is needed
- converted with the dataset ETL step and committed as
  site/assets/data/datasets/population/2021/2022-05.json
- a landmark-style check pins one ward's population
- its source, licence, census day and method shown wherever its
  numbers appear

Depends: dataset-format

## Census 2011 population

Usual residents from the 2011 Census on the May 2022 wards, fitted
from output areas, so a region shows change between censuses and the
best-fit route is proven before a new set of wards needs it.

- the ONS census change over time data (2011 and 2021 on 2021 output
  areas) in source/census/, and the ONS output area 2021 to ward May
  2022 best-fit lookup in source/lookups/, used through a best-fit
  ward mapping
- converted with the dataset ETL step and committed
  as site/assets/data/datasets/population/2011/2022-05.json
- the 2021 figures from the same route compared with the published
  2021 ward table, and the differences reported
- the page marks best-fit figures as such

Depends: census-population, ward-mappings

## Census households

Census 2021 housing and household tables on the May 2022 wards, the
census side of the housing and income sources in the datasets list.

- TS054 tenure, TS044 accommodation type, TS003 household composition
  and TS052 occupancy rating (bedrooms), all counted in households
- TS062 NS-SeC and TS066 economic activity (residents aged 16 and
  over), standing in for income, which the census does not ask
- TS032 Welsh language skills (residents aged 3 and over) and TS007A
  age in five-year bands
- each table downloaded with every category, for wards, authorities
  and Wales, into source/census/2021/; each dataset's ratios use its
  own table's total as the denominator

Depends: census-population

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
