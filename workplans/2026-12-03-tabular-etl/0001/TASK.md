# Read Nomis census downloads into long ingest tables

etl/tabular/ingest.py reads every Nomis web-query CSV under
source/census/<census>/ into two ingest tables: one row per file, and
one row per area and category. Files that do not fit the layout are
recorded with their problems, not refused.

Effects:

- `read_nomis(path)` parses one file: the title line ("TS054 -
  Tenure") gives table_id and title; the "Population :", "Units :"
  and "Date :" lines give population, units and date; the header row
  is the first row whose second cell is "mnemonic", and its first cell
  is the geography (for example "2022 ward"); data rows are rows with
  as many cells as the header and a non-empty code; blank rows are
  skipped; rows after the data whose first cell is empty are the
  footer; any other row is counted as bad and not loaded
- `ingest_census(conn, root)` loads every `<root>/<census>/*.csv`,
  sorted by path, with the runner's `load`:
  - ingest.nomis_files (file, census, table_id, title, population,
    units, date, geography, areas, categories, cells, err_no_title,
    err_no_header, err_bad_rows): err_bad_rows holds the count
  - ingest.nomis_cells (file, census, table_id, geography, area_name,
    area_code, category, value): one row per area and category, the
    value as the text in the file
- census is the folder name; file is the path relative to `root`;
  files are read as UTF-8 with or without a byte order mark
- tests/tabular/test_ingest.py uses fixture files in
  tests/tabular/fixtures/ cut from real downloads to a few areas: a
  2022 ward file with three categories, the TS066 file's mixed ":"
  and ": " labels, a local authority download, a file with a bad row,
  and a file with no header row

Depends: 0000
Change: feat
Audience: developers
