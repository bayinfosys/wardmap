# Tabular ETL fixtures

Nomis web-query CSVs (Census 2021, downloaded 3 December 2026), cut
down so every expected value can be checked by eye. Each keeps its
source's metadata lines, quoting and footer exactly; only areas and
category columns were removed. They sit in `census/2021/` as
`source/census/2021/` would.

```text
ts054-wd22.csv             TS054 tenure, 2022 wards: Hawarden: Aston,
                           Bedlinog and Trelewis, Burn Valley (England);
                           the first three categories
ts066-wd22.csv             TS066 economic activity, two wards; the first
                           five categories, whose labels mix ":" and ": "
ts052-wd22-bad-row.csv     TS052 bedroom occupancy, three wards, the
                           second row cut short by two cells
ts044-wd22-no-header.csv   TS044 accommodation type, two wards, the
                           header row removed
ts001-lad.csv              TS001 usual residents in the layout of the
                           total-only download (no "Date :" line, one
                           column headed "2021"), with two local
                           authority rows
```

`ts001-lad.csv` is built, not cut: its header's first cell is the label
the Nomis geography list gives local authorities, and its two values
are the sums of the wards in the 2022 ward download, not the published
authority figures. Replace it with a cut of a real local authority
download when one is in `source/`.

`definitions/` holds copies of `etl/definitions/datasets.csv` and
`census-measures.csv`, which the silver layer needs when the bronze
tests run the whole build. The test container mounts only
`etl/tabular` and `tests/tabular`, so the tests cannot read
`etl/definitions` itself.

Census data: Office for National Statistics, Open Government Licence
v3.0.
