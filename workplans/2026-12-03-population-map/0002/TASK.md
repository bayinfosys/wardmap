# Build census values per ward and measure in silver and gold

SQL layers turn bronze census cells into one value per ward, dataset
and measure, with classifiers for every way the data can disagree
with the reference tables and the register.

Effects:

- silver/census_cells.sql: the bronze cells of each dataset's table
  (reference.datasets by table_id and census) whose geography is
  "2022 ward" and code starts W05, joined to
  reference.census_measures by dataset and category; columns dataset,
  area_code, category, measure, role, value, and classifiers
  err_unknown_category (no measure row), err_duplicate (the same
  dataset, ward and category more than once, as from two files),
  err_not_in_register (a ward not in ingest.ward_register for the
  dataset's vintage), err_value (bronze's err_not_integer or
  err_negative)
- silver/measure_values.sql: the sum of value per dataset, ward and
  measure over rows with no err_ set and role not exclude
- gold/dataset_values.sql: one row per register ward of the dataset's
  vintage and measure of the dataset, with its value from
  silver.measure_values or null, and err_missing when null
- only SQL that SQLite and DuckDB share
- tests over ingest and reference tables loaded by the test: a clean
  dataset gives every ward a value; an unknown category, a duplicate
  file, a ward not in the register, a missing ward and a bad value are
  each counted by their classifier, and the missing ward has a null
  value in gold
- `make tabular` over the real downloads reports gold.dataset_values
  with 2,286 rows (762 wards, 3 measures) and no err_missing, once the
  total-only TS001 download is removed from source/census/2021/
- README.md: the silver and gold layers in the Tabular data section

Depends: 0001
Change: feat
Audience: developers
