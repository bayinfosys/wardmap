# Raw boundary downloads

Not committed. Each time layer ("vintage") gets a folder named `YYYY-MM`
holding two files, both downloaded as GeoJSON from DataMapWales in
British National Grid (EPSG:27700):

```text
source/2022-05/electoral-wards.json      Electoral Wards Wales (May 2022)
source/2022-05/local-authorities.json    Local Authorities - High Water mark
```

- https://datamap.gov.wales/layers/geonode:electoral_wards_wales_may_2022
- https://datamap.gov.wales/layers/geonode:localauthorities_hwm
  (Local Authorities - High Water mark)

Then run `make data VINTAGE=2022-05`. The build checks every ward against
its authority and refuses to write anything if they disagree. Ward codes
that differ from the ONS codes are recoded from
`etl/definitions/ward-mappings.csv` (see the README, Building the data);
a new vintage needs its own `datamapwales-<vintage>` rows if its codes
differ too.

Both datasets are Open Government Licence v3.0 and contain OS data
(c) Crown copyright and database right.

## Census

Not committed either. Census tables are downloaded from Nomis
(https://www.nomisweb.co.uk), one CSV per table, into a folder named
for the census:

```text
source/census/2021/ts054-tenure.csv      any file name ending .csv
```

For each table, in the Nomis web query: pick the table (for example
TS054 Tenure) with every category ticked; as the geography, "2022
ward" (or local authorities, or countries); and download as CSV. The
table, its population, units and geography are read from the file
itself, so the file name is only for people. Then run `make tabular`.

Census data: Office for National Statistics, Open Government Licence
v3.0.
