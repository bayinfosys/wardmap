# Workplan 2026-12-03-tabular-etl: tabular ETL, bronze

## Goal

A Python ETL for tabular data runs layers of plain SQL in SQLite and
loads every census download in source/census/ into one long bronze
table, with a report of row and error counts. Nothing is exported to
the site yet.

## Context

- etl/: the geometry ETL (shell, Node, mapshaper); unchanged here
- source/census/2021/: Nomis web-query CSVs, one per table, any file
  name. Layout: 7 lines of metadata ("TS054 - Tenure", copyright,
  "Population :", "Units :", "Date :"), a header row starting
  "2022 ward","mnemonic", a blank line, one row per area (name, code,
  one count per category), then 5 footer lines
- category labels separate levels with both ":" and ": " (TS066)
- tests/: JS tests run by `make test` in docker/test.Dockerfile

## Decisions

1. The tabular ETL lives in etl/tabular/, Python 3 standard library
   only (sqlite3, csv, unittest); no pip packages.
2. etl/tabular/runner.py knows nothing about the census: it attaches
   one in-memory SQLite schema per layer, runs each layer folder's
   .sql files (one SELECT each, file name = table name) as
   CREATE TABLE <layer>.<name> AS <select>, in dependency order found
   from <layer>.<table> references, and rebuilds everything each run.
3. etl/tabular/ingest.py reads every source/census/<census>/*.csv into
   ingest.nomis_cells (file, census, table_id, title, population,
   units, date, area_name, area_code, category, value), one row per
   area and category, value as text. The table id comes from the
   title line, not the file name.
4. etl/tabular/layers/bronze/census_cells.sql normalises category
   labels to ": " between levels, casts values, and adds classifier
   columns err_not_integer and err_negative. Errors never stop the
   run.
5. After the run the report prints, for every table, its row count
   and the count for each err_ column.
6. docker/tabular.Dockerfile (python:3.12-slim, nothing installed);
   `make tabular` runs it. unittest tests with small fixture CSVs
   live in tests/tabular/; `make test` runs them after the JS tests.
7. source/README.md says where the census files go.

## Tasks

0000  Run layers of SQL in SQLite with a row and error report
0001  Read Nomis census downloads into long ingest tables
0002  Build the bronze census table with make tabular
