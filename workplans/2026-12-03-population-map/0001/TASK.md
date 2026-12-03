# Load reference tables and the ward register into the tabular ETL

The tabular ETL reads the hand-written tables in etl/definitions/ and
the ward register of the committed boundary files, so later layers can
join census cells to measures and to wards.

Effects:

- ingest.py: `ingest_reference(conn, folder)` loads every
  `<folder>/*.csv` into reference.<name>, hyphens in the file name as
  underscores, all columns as text, the header naming them;
  `ingest_register(conn, boundaries)` reads
  site/assets/data/boundaries/manifest.json and every ward file it
  lists into ingest.ward_register (vintage, code, name, la_code), from
  the properties only
- run.py connects with layers ingest, reference, bronze, silver, gold
  and runs both new steps before the SQL layers; empty silver and gold
  folders are allowed
- etl/definitions/datasets.csv: dataset, table_id, census, vintage,
  title, source, licence, census_day; one row: population, TS001,
  2021, 2022-05, "Usual residents", "Office for National Statistics,
  Census 2021, table TS001, via Nomis", "Open Government Licence
  v3.0", 2021-03-21
- etl/definitions/census-measures.csv: dataset, category, measure,
  label, unit, role; three rows for population: "Total: All usual
  residents" as residents, "Usual residents", total; "Lives in a
  household" as in_households, "Living in households", part; "Lives in
  a communal establishment" as in_communal, "Living in communal
  establishments", part; unit people
- tests: reference tables from a temporary folder, including a file
  name with hyphens and a quoted field with a comma; the register from
  a small manifest and ward file written by the test
- README.md: the reference layer and the register in the Tabular data
  section

Depends: 0000
Change: feat
Audience: developers
