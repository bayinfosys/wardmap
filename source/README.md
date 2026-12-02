# Raw boundary downloads

Not committed. Each time layer ("vintage") gets a folder named `YYYY-MM`
holding two files, both downloaded as GeoJSON from DataMapWales in
British National Grid (EPSG:27700):

```text
source/2022-05/electoral-wards.json      Electoral Wards Wales (May 2022)
source/2022-05/local-authorities.json    Local Authorities (Wales)
```

- https://datamap.gov.wales/layers/geonode:electoral_wards_wales_may_2022
- https://datamap.gov.wales (search "local authorities")

Then run `make data VINTAGE=2022-05`. The build checks every ward against
its authority and refuses to write anything if they disagree.

Both datasets are Open Government Licence v3.0 and contain OS data
(c) Crown copyright and database right.
