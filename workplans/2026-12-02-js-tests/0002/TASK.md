# Test the geocoders, the loaders and formatDistance

The modules that fetch are tested with `globalThis.fetch` replaced by a
stub, and formatDistance with plain values; no test touches the
network.

Effects:

- tests/helpers/fetch.mjs: a stub that records each URL and answers
  from a list of canned responses (status and JSON body), and restores
  the real fetch after each test
- tests/geocode/postcodes.test.mjs: normalisePostcode; looksLikePostcode
  for "CH5 3NS", "ch53ns", "SW1A 1AA" and "M1 1AE", and not for
  "Hawarden", "CH5" or "12345"; lookupPostcode requests
  api.postcodes.io with the postcode encoded, maps a reply to lat, lng,
  label, source and serviceWardCode (null when the reply has no codes),
  and rejects for a 404 (naming the postcode), a 500, and a null
  location
- tests/geocode/nominatim.test.mjs: searchAddress sends q trimmed,
  format jsonv2, countrycodes gb, limit 1 and the Wales viewbox; turns
  lat and lon strings into numbers; rejects for no match and for a
  failed response
- tests/geocode/index.test.mjs: locate rejects empty text without a
  request, sends a postcode to postcodes.io and an address to Nominatim
- tests/load/boundaries.test.mjs: loadManifest requests
  `assets/data/boundaries/manifest.json` once for two calls; after a
  failed request a second call requests it again; loadAuthority
  prepares wards with their bboxes, and rejects an unknown authority
  without a request; loadOverview requests the file the manifest names
- tests/load/groups.test.mjs: loadGroups requests
  `assets/data/groups.json`, and rejects a failed response
- tests/render/result.test.mjs: formatDistance gives "0 m", "999 m"
  for 999.4, "1.0 km" for 1000, "12.3 km" for 12345, and "unknown" for
  Infinity and NaN; importing render/result.js needs no DOM
- `make test` passes; nothing under site/ changes

Depends: 0001
Change: test
Audience: developers
