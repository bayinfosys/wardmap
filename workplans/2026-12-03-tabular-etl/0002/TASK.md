# Build the bronze census table with make tabular

The first SQL layer: bronze.census_cells, every census cell with its
label normalised, its value as an integer, and classifier columns for
bad values. `make tabular` runs ingest and bronze over source/census/
and prints the report.

Effects:

- etl/tabular/layers/bronze/census_cells.sql selects from
  ingest.nomis_cells: file, census, table_id, geography, area_code,
  area_name; category with every ":" between levels written as ": "
  and outer spaces trimmed; value as an integer, or null when
  err_not_integer; err_not_integer (1 when the text is not an
  optional minus followed by digits); err_negative (1 when the
  integer is below zero). It uses only SQL that SQLite and DuckDB
  share
- etl/tabular/run.py: connects with layers ingest and bronze, runs
  `ingest_census(conn, "source/census")` and the bronze layer from
  etl/tabular/layers/bronze, and prints the report; it exits non-zero
  only on a pipeline error
- Makefile: `tabular` depends on `tabular-image` and runs
  `python3 etl/tabular/run.py` with the repository mounted read-only,
  since nothing is written yet; the header comment lists it
- tests/tabular/test_bronze.py runs ingest and the bronze layer over
  the fixtures: TS066 labels come out with ": " only; a bad value is
  null with err_not_integer 1; the report counts it
- source/README.md: a Census section: Nomis web query, the table with
  every category, geography "2022 ward" (or local authorities, or
  countries), downloaded as CSV into source/census/2021/, any file
  name
- README.md: a short section on the tabular ETL: what `make tabular`
  does, where layers and tests live, standard library only
- run.py also writes the whole database to build/tabular.sqlite (each
  layer as its own schema, via VACUUM INTO per layer or one file per
  layer), replacing any earlier file; build/ is git-ignored, and the
  mount for `make tabular` gives build/ write access

Depends: 0001
Change: feat
Audience: developers
