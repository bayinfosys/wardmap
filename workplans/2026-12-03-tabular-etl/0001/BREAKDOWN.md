# Breakdown

1. Cut the fixtures from the real downloads: keep the metadata lines,
   the header, two or three areas and the footer.
2. Write `read_nomis` returning the file's metadata, its cells and
   its problem counts.
3. Write `ingest_census` loading both tables through `load`.
4. Write tests/tabular/test_ingest.py; run `make test`.
