# Check and report the built boundary files

etl/check.mjs reads back every file the manifest names, checks it, and
prints a short report; `make data` runs it last.

Effects:

- for each ward vintage: the files hold as many wards as the manifest
  says; every ward code is `W05` and six digits and appears once across
  the files; every ward's authority code matches its file
- every geometry is a Polygon or MultiPolygon whose rings are closed
  and have at least four positions, and every coordinate is inside the
  Wales envelope
- each authority's manifest bbox contains all its wards, and its
  `bytes` figure is the file's size
- the authorities overview holds one feature per authority in the
  manifest, with the same codes
- the report: per vintage, wards, authorities, positions and megabytes;
  the wards with the fewest and the most positions; one example record,
  the first ward of the default group, with its code, name, authority,
  positions and bbox
- any failed check prints its reason and the run exits non-zero after
  all checks have run, so `make data` fails
- etl/run.sh `check` runs it; docker/etl.Dockerfile copies it; the
  Makefile's `data` target runs it last
- README.md's Building the data section describes the check

Depends: none
Change: feat
Audience: developers
