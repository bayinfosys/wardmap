# Breakdown

1. Write layers/bronze/census_cells.sql.
2. Write etl/tabular/run.py.
3. Add the `tabular` target and its line in the header comment.
4. Write tests/tabular/test_bronze.py; run `make test`.
5. Run `make tabular` over the real downloads; check every file is
   listed in ingest.nomis_files with no err_ counts, and note the
   report's bronze line in the commit's review.
6. Write the Census section of source/README.md and the README
   section.
