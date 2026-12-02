# Breakdown

1. Write tests/helpers/fetch.mjs.
2. Write the geocode tests, then the load tests; load/boundaries.js
   keeps its cache for the life of the test file, so each test uses its
   own URLs or runs in an order that allows for it.
3. Write tests/render/result.test.mjs. formatDistance returns "1000 m"
   for 999.5 up to 1000; leave result.js as it is and do not test that
   range; 0003 raises it.
4. Run `make test`.
