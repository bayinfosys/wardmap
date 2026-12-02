# Check group definitions in the ETL

groups.json is written by hand in etl/definitions/; the ETL checks it
against the boundary files and writes site/assets/data/groups.json.

Effects:

- etl/definitions/groups.json is the source; site/assets/data/groups.json
  is written by the ETL
- etl/groups.mjs checks each group: its layer and vintage are in the
  manifest, each authority it names is in that vintage, and each ward
  it lists is in one of those authorities' files; any failure names the
  group and the ward, exits non-zero and writes nothing
- etl/run.sh `groups` runs it; `make data` runs `boundaries` then
  `groups`
- README.md's Adding a group section names etl/definitions/groups.json
  and `make data`

Depends: 0001
Change: feat
Audience: developers
