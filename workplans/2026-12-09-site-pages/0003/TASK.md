# Add the Data page: sources and attributions

site/data.html lists every source the site uses, with who publishes
it, what wardmap takes from it, where to find the same data, its
licence and the attribution it asks for. Every boundary layer records
its source, as the principles require; today the authorities layer
does not.

Effects:

- etl/manifest.mjs writes a source for the authorities layer's
  vintage, as it does for the wards layer: "Welsh Government,
  DataMapWales: Local Authorities (Wales). Open Government Licence
  v3.0. Contains OS data (c) Crown copyright and database right.",
  with the title as it appears on the layer page named in
  0003/NOTES.md.
- etl/check.mjs refuses a manifest in which any layer's vintage has no
  source, or an empty one, naming the layer and vintage.
- `make data` rewrites site/assets/data/boundaries/manifest.json with
  the new field; no other data file changes. The change is reviewed
  and staged with the patch, as README.md (Testing) describes.
- The map page's boundary note (#sourceNote, set in main.js) names the
  source of both layers drawn: the wards and the authorities, once
  each when they are the same.
- site/data.html uses the document layout from task 0002, with the
  title "Data | Ward Map | Bay Information Systems".
- An opening paragraph says that every figure on the map comes from
  the sources below, that all of them are openly licensed, and that
  the pipeline which turns them into the map's files is in the GitHub
  repository (linked).
- Three groups. Each entry gives the publisher, what wardmap uses it
  for, a link to where the same data or service can be found, the
  licence (linked), and the attribution it asks for:
  - Data:
    - Welsh Government, DataMapWales: Electoral Wards Wales May 2022
      (https://datamap.gov.wales/layers/geonode:electoral_wards_wales_may_2022)
    - Welsh Government, DataMapWales: Local Authorities (Wales), on
      the layer page named in 0003/NOTES.md
    - Office for National Statistics: Census 2021, TS001 Number of
      usual residents, by 2022 ward, downloaded from Nomis
      (https://www.nomisweb.co.uk); ONS's own dataset page is
      https://www.ons.gov.uk/datasets/TS001
  - Services: OpenStreetMap map tiles and Nominatim (map data from
    OpenStreetMap contributors), and postcodes.io (built on ONS,
    Ordnance Survey and Royal Mail data)
  - Software: Leaflet 1.9.4 (BSD-2-Clause) and Bootstrap 5.3 (MIT)
- Each attribution and licence link is copied from the provider's
  own terms page when the task is done, not from memory. Each
  download link is opened to check it still leads to the data.
- about.html links to the Data page from How it works.
- source/README.md names the authorities layer page in place of
  "search local authorities".
- workplans/PRINCIPLES.md gains: the site uses only openly licensed
  data (the Open Government Licence or another open licence), and the
  Data page lists every source.
- README.md: Attribution says the Data page holds the full list, and
  that the two change together; Layout lists data.html; Building the
  data says check.mjs refuses a layer without a source.

Depends: 0002
Change: feat
Audience: users
