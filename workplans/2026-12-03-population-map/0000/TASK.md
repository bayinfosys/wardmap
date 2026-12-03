# Give the boundary files ONS ward codes from a mapping file

The 12 wards whose DataMapWales codes differ from the ONS codes are
recoded when the boundaries are built, from a hand-written mapping
file, so the map, the lookup and the census share one code per ward.

Effects:

- etl/definitions/ward-mappings.csv, columns mapping, from_code,
  to_code, name, evidence; 12 rows with mapping
  datamapwales-2022-05: the 11 Merthyr Tydfil wards (W05000707 to
  W05000716 and W05000895 become W05001616 to W05001626, paired by
  name) and Sirhowy (W05000764 becomes W05001268); evidence names the
  County Borough of Merthyr Tydfil (Electoral Arrangements) Order 2021
  for Merthyr Tydfil and the ONS 2022 ward codes for Sirhowy
- etl/manifest.mjs takes the mappings file as a fifth argument, reads
  it with a small CSV reader (quoted fields allowed), and applies the
  rows whose mapping is datamapwales-<vintage> before its checks. A
  row whose from_code is not in the data, or whose name differs from
  the ward's name, is a problem: nothing is written. It prints how
  many codes each mapping changed
- etl/boundaries.sh passes etl/definitions/ward-mappings.csv
- etl/check.mjs fails if any ward code in the files is a from_code of
  the mappings file
- `make data` rebuilds the 2022-05 files: W06000024.json and
  W06000019.json change in their codes only; every other file,
  groups.json and the landmarks are unchanged
- README.md (Building the data) and source/README.md say that ward
  codes are recoded from the mappings file, and how to add a row

Depends: none
Change: fix
Audience: users
