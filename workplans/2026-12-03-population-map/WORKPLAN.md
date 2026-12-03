# Workplan 2026-12-03-population-map: population on the map

## Goal

Census 2021 usual residents (TS001) reach the page. The tabular ETL
writes site/assets/data/datasets/population/2021/2022-05.json from the
bronze census cells; clicking or looking up a ward shows its figures;
and the wards on the map can be coloured by a measure, with a legend.
`make data` builds it and `make serve` shows it.

## Context

- etl/tabular/: runner.py (layers of SQL in SQLite, err_ report),
  ingest.py (ingest.nomis_files, ingest.nomis_cells), run.py (ingest,
  bronze, report, layers saved to build/tabular/), layers/bronze/
  census_cells.sql; `make tabular` mounts the repository read-only and
  build/ writable
- etl/boundaries.sh: mapshaper builds the ward files, taking each
  ward's code from the DataMapWales census_code field; manifest.mjs
  splits by authority; check.mjs reads everything back
- site/assets/data/boundaries/wards/2022-05/<LA>.json: each ward's
  properties are code, name, la_code
- 12 ward codes in those files are not the ONS codes the census uses:
  the 11 Merthyr Tydfil wards (W05000707 to W05000716, W05000895; ONS
  W05001616 to W05001626, new wards under the County Borough of
  Merthyr Tydfil (Electoral Arrangements) Order 2021) and Sirhowy
  (W05000764; ONS W05001268); names match one to one
- source/census/2021/: the TS001 ward download with every category
- site/assets/js: main.js wiring; load/ (fetch, cached), core/ (pure),
  render/map.js (all Leaflet; showWards styles by isInGroup),
  render/result.js (fills tpl-result); colours are CSS custom
  properties in style.css
- etl/definitions/: hand-written inputs (groups.json, landmarks.json)

## Decisions

1. Ward codes are ONS codes everywhere. etl/definitions/
   ward-mappings.csv (mapping, from_code, to_code, name, evidence)
   holds the 12 recodes; the boundary build applies it, refusing a row
   whose name does not match the ward it recodes, so the map, the
   lookup and the datasets share one code per ward.
2. The tabular ETL gains a reference layer: every etl/definitions/
   *.csv becomes reference.<name> (hyphens as underscores). New:
   datasets.csv (dataset, table_id, census, vintage, title, source,
   licence, census_day) and census-measures.csv (dataset, category,
   measure, label, unit, role: total, part or exclude; a measure is the
   sum of the categories mapped to it).
3. Ingest also reads the ward register (vintage, code, name, la_code)
   from the properties of the committed ward files: no geometry.
4. silver: the census cells of each dataset's table at 2022 wards in
   Wales, joined to census-measures; classifiers err_unknown_category
   (a category with no row in census-measures) and err_duplicate (the
   same table, ward and category from two files). gold: one row per
   register ward, dataset and measure, err_missing when it has no
   value. Errors never stop the run.
5. etl/tabular/export.py writes, for each dataset,
   site/assets/data/datasets/<dataset>/<census>/<vintage>.json: id,
   title, source, licence, census day, vintage, measures (id, label,
   unit, aggregation "sum"), codes sorted, one array of values per
   measure, null for a missing ward, and the counts of wards expected
   and with values; plus site/assets/data/datasets/manifest.json.
   Rerun on the same inputs, the bytes are the same. `make tabular`
   mounts site/assets/data/datasets writable; `make data` runs it
   after the boundary steps.
6. The page: load/datasets.js fetches the manifest and a dataset,
   cached; core/datasets.js (pure, tested) gives a ward's values and
   quantile class breaks across all wards in the dataset. A lookup or
   a ward click shows the ward's figures under the result, through
   textContent, with the dataset's source line; a ward with no value
   says "no value", never zero.
7. A "Colour wards by" select (None, then each measure) colours the
   drawn wards in five classes, breaks computed across Wales, with a
   legend of ranges, unit and source. Colours are five CSS custom
   properties in style.css, a sequential scale that stays in order in
   greyscale. The group outline stays drawn; the group fill gives way
   to the colouring while a measure is chosen.

## Tasks

0000  Give the boundary files ONS ward codes from a mapping file
0001  Load reference tables and the ward register into the tabular ETL
0002  Build census values per ward and measure in silver and gold
0003  Write each dataset to the site from the gold layer
0004  Show a ward's figures when it is looked up or clicked
0005  Colour the wards by a measure, with a legend
0006  Check the data and the tests when a patch is applied
