# Principles

Every task and every review holds to these.

- a task makes the change it states and nothing else
- documentation changes with the code, in the same task
- a change a task needs outside its scope, such as a refactoring or
  an unrelated fix, is raised for a later workplan
- every write goes through the maintainer: patches are reviewed and
  applied by hand

## This project

- the site is static files served as written: plain ES modules from
  `<script type="module">`, no framework, no bundler, no npm at runtime
- anything that needs npm runs in the ETL container (`make data`,
  `make vendor`); the host needs docker, make and python3 only
- data files hold data and call nothing; loading, pure computation and
  rendering stay in separate modules (site/assets/js/load, core, render)
- core modules are pure: no DOM, no fetch, testable with Node alone
- tests live in tests/, never under site/, and run with `make test` in
  a container
- all Leaflet calls live in site/assets/js/render/map.js
- values from outside services reach the page through `textContent`,
  never as HTML
- the site uses only openly licensed data (the Open Government
  Licence or another open licence), and the Data page lists every
  source
- every boundary file and dataset records its source, licence and
  vintage, and the page shows them
- a check that fails stops the build or the page loudly; data is never
  silently dropped or shrunk
- simplification of boundaries is stated in metres, and an
  inside/outside answer only ever uses the detailed files
- analytics never record postcodes, addresses or coordinates
- the site sets no cookies, and loads nothing by a request that can set
  one; its only browser storage is clientlog's per-tab session id
- the page URL never holds a postcode, address or coordinate, because
  analytics send the full query string
- the page URL holds only public identifiers (group ids and aliases,
  ward codes, dataset and measure ids), each under its own key
- the text of a link, button or `[data-clientlog]` element never holds
  one, because analytics send the text of clicked links and buttons
- British English, ASCII only, in code, comments and documents
