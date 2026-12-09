# Breakdown

1. Write core/analytics.js and tests/core/analytics.test.mjs.
2. Write analytics.js, taking the endpoint and project from the
   inline script in site/index.html.
3. In site/index.html, replace the inline script with the module
   script, ahead of main.js. Move logEvent out of main.js and import
   it instead.
4. Run `make test`. Then run `make serve` and, in the browser's network
   panel, check two things:
   - a check still sends wardmap_check to api.clientlog.bayis.co.uk
   - with Do Not Track or Global Privacy Control on, nothing is sent
5. Update PRINCIPLES.md and README.md.
