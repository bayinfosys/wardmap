# Write each dataset to the site from the gold layer

export.py writes every dataset in reference.datasets from
gold.dataset_values to site/assets/data/datasets/, and `make data`
runs the tabular ETL after the boundaries, so the population file is
built and committed like the boundary files.

Effects:

- etl/tabular/export.py: for each dataset,
  site/assets/data/datasets/<dataset>/<census>/<vintage>.json with
  keys in this order: id, title, source, licence, census_day, vintage,
  measures (id, label, unit, aggregation "sum", in census-measures
  order), codes (sorted), values (one array per measure id, in codes
  order, null where missing), wards (expected and with_values); and
  site/assets/data/datasets/manifest.json listing each dataset's id,
  title, census, vintage and file. JSON with sorted codes, two-space
  indent for the top level and one line per array, a final newline; a
  rerun on the same inputs writes the same bytes
- run.py: `--site <folder>` exports there after the report
- Makefile: `tabular` also mounts site/assets/data/datasets writable
  and passes `--site site/assets/data/datasets`; `data` runs the
  tabular step after the boundary steps and the check
- site/assets/data/datasets/population/2021/2022-05.json and
  manifest.json are committed
- tests: the export of a small gold table, byte-identical on a
  rerun; nulls for a missing ward; the manifest entry
- README.md: Building the data says `make data` also writes the
  datasets; the Layout lists site/assets/data/datasets/

Depends: 0002
Change: feat
Audience: developers
