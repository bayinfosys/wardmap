# Workplan 2026-12-09-site-pages: footer, About, Data and Privacy pages

## Goal

Every page ends with the same footer. It links to About, Data, Privacy
and www.bayis.co.uk, gives the copyright, and shows the deployed
version linked to its commit. Three new pages explain the site:

- About says in plain words what wardmap is for, what it does not do,
  and who made it.
- Data lists every source the site uses: who publishes it, what
  wardmap takes from it, where to download the same data, its licence
  and the attribution it asks for.
- Privacy is the standard short notice: the outside services the site
  uses and what each one receives, what clientlog records, and that
  the site sets no cookies and does not follow anyone between visits.

The site sets no cookies, and loads nothing that could set one. Its
only browser storage is clientlog's per-tab session id. Analytics stop
when the browser sends Do Not Track or Global Privacy Control. No data
files are offered for download yet.

## Context

- site/index.html is the only page. It has the navbar, then main#app
  (the panel and the map), which fills the window. The body is a flex
  column; under 760 px it is display: block, with the map above the
  panel. The page ends with the clientlog script and an inline
  createLogger call.
- site/assets/js/main.js wires up the map page. Its logEvent sends
  wardmap_check (source, inside, near_boundary) and wardmap_view
  (group) through window.logger.
- site/assets/js is split into load/ (fetch, cached, as in
  load/datasets.js), core/ (pure, tested with Node) and render/
  (templates filled through textContent). tests/ mirrors that layout
  and runs with `make test`. Leaflet 1.9.4 is vendored under
  site/assets/vendor/leaflet.
- site/assets/style.css holds the app layout. site/assets/bayis.css
  holds the corporate tokens: --dark-bg for the navbar and footers,
  and --light-bg.
- .github/workflows/pages.yml uploads site/ exactly as committed, from
  a depth-1 checkout, with no build step. The repository has one tag,
  v0.0.1.
- README.md has Goals, What it does not do, Deploying and Attribution
  sections, and ends with one sentence on what clientlog records.
- What the page loads or calls from outside:
  - cdn.jsdelivr.net: the Bootstrap 5.3.0 stylesheet (a link tag)
  - www.clientlog.bayis.co.uk: clientlog.js (a script tag)
  - api.clientlog.bayis.co.uk: events (fetch)
  - tile.openstreetmap.org: map tiles (Leaflet image tags)
  - api.postcodes.io and nominatim.openstreetmap.org: lookups (fetch)
  - GitHub Pages serves the site itself
- What the site uses as data: DataMapWales ward and authority
  boundaries; Census 2021 TS001 from ONS, via Nomis.
- The branch workplan/2026-12-03-footer-and-sources/definition holds
  an earlier plan for this work, cut from an older main. This plan
  replaces it.

## Findings

- clientlog.js (from www.clientlog.bayis.co.uk, read 2026-12-03 and
  2026-12-09):
  - It reads and writes no cookies. Its only storage is a session id
    in sessionStorage, under clientlog-session-id, which ends when
    the tab closes. It does not use localStorage.
  - It sends events with a plain fetch, with no credentials option,
    so no cookie goes with them or comes back from them.
  - Every event carries the page path and the full query string,
    unfiltered.
  - By itself it records page views (with the referrer), page exits
    (time on page and deepest scroll), scroll milestones, and clicks
    on `a`, `button` and `[data-clientlog]` elements. A click sends
    the element's tag, id, href and up to 100 characters of its text.
  - respectDoNotTrack is off by default.
- The clientlog service uses the visitor's IP address to enrich each
  event, and does not store the address (the maintainer, 2026-12-09).
- wardmap's own code (site/*.html, site/assets/js) uses no cookies, no
  localStorage and no sessionStorage, and sets no fetch credentials.
- Cookies, request by request:
  - The postcodes.io, Nominatim and clientlog API calls are
    cross-origin fetches with the default credentials mode, so the
    browser neither sends nor stores cookies for them.
  - The Bootstrap stylesheet, clientlog.js and the map tiles are
    loaded by link, script and img tags without a crossorigin
    attribute. Those requests do carry cookies, and a Set-Cookie in
    their responses would be stored. The cookie would belong to the
    other host, not to wardmap.bayis.co.uk. www.clientlog.bayis.co.uk
    is on the same site as wardmap.bayis.co.uk, so a cookie set there
    for .bayis.co.uk would also reach wardmap.
  - Whether these hosts, or GitHub Pages, actually send Set-Cookie
    could not be checked from the planning session, so it is checked
    in the browser in task 0004.
- Under PECR, the session id counts as storing information on the
  visitor's device. The Data (Use and Access) Act 2025 added an
  exemption for statistics, in force since 5 February 2026. It covers
  storage used only to count how a service is used, as long as
  visitors get a clear notice and a simple way to object.
- So today no postcode, address or coordinate can reach clientlog. The
  result panel is not a link or a button, and the only query
  parameter is `?group=`. Both protections end as soon as a link
  carries view state or a button shows a looked-up place, so the
  principles must rule those out.

## Decisions

1. clientlog is accepted as it is. Analytics are set up in one
   module, site/assets/js/analytics.js, which every page loads before
   its own module. It creates the clientlog logger with
   respectDoNotTrack on, and creates none when the browser sends Do
   Not Track or Global Privacy Control. It exports logEvent (moved
   from main.js). A pure, tested function in core/analytics.js decides
   whether to record. There is no switch on the site, because it
   would need browser storage of its own.
2. New principles:
   - the site sets no cookies, and loads nothing by a request that
     can set one; its only browser storage is clientlog's per-tab
     session id
   - the page URL never holds a postcode, address or coordinate
   - the text of a link, button or [data-clientlog] element never
     holds one
   - the site uses only openly licensed data (the Open Government
     Licence or another open licence), and the Data page lists every
     source
3. Nothing is loaded with cookies:
   - Bootstrap's stylesheet is vendored under site/assets/vendor/
     bootstrap, as Leaflet is, so jsDelivr leaves the list of outside
     services.
   - The tile layer sets Leaflet's crossOrigin option, so tiles are
     fetched in anonymous CORS mode, which sends and stores no cookies.
   - The clientlog.js script tag gets crossorigin="anonymous". This
     needs www.clientlog.bayis.co.uk to send
     Access-Control-Allow-Origin; if it doesn't, the attribute stays
     off and the browser check decides.
4. The version is written at deploy time and never committed. The
   pages workflow checks out the full history and tags, then writes
   site/version.json before uploading. The file holds describe (from
   `git describe --tags --always`), commit, and date (the commit's ISO
   date). site/version.json goes in .gitignore.
5. The footer is built by one render module, render/footer.js, into an
   empty `<footer id="siteFooter">` on each page. Its link list lives
   in that module. It shows the links, "(c) <year> Bay Information
   Systems" and the version.
   - load/version.js fetches version.json once.
   - core/version.js turns the file into a label and a commit link.
     It only builds the URL from a 40-character hex commit hash.
   - If the file is missing or can't be read, the version shows
     "latest" with no link, and the year comes from the browser's
     clock. This is the only fallback; under `make serve` it also
     shows "latest".
6. Layout: on every page, the footer is one full-width line about
   2rem tall, on --dark-bg. On the map page it sits under the panel
   and the map, which shrink to make room. Under 760 px it ends the
   page.
7. Document pages share one layout: the navbar (with "Ward Map"
   linking to the map), then main.page with a readable measure of
   about 42rem, then the footer. They all load analytics.js and one
   entry module, assets/js/page.js, which fills the footer. The navbar
   is copied into each page; only the footer's wording is kept in one
   place.
8. The Data page is written by hand in HTML, in three groups: data,
   services and software. Each entry gives the publisher, what
   wardmap uses it for, a link to where the same data or service can
   be found, the licence (linked), and the attribution it asks for.
   Each attribution is copied from the provider's own terms page when
   the task is done, not from memory. The README's Attribution section
   says the Data page holds the full list, and that both change
   together. Downloads come later (backlog: Data downloads).
9. The Privacy page is short and plain. It names Bay Information
   Systems as the site's operator and links its contact details. It
   says what the outside services receive, what clientlog records and
   why, that there are no cookies, and that nothing follows a visitor
   between visits. It must describe clientlog accurately: clientlog
   records how the site is used (pages, clicks, which kind of lookup
   and its result) as well as errors, so the page says so, rather
   than describing it only as bug tracking.

## Tasks

0000  Set up analytics in one module and honour objections
0001  Write the deployed version to site/version.json
0002  Add a layout for document pages, and the About page
0003  Add the Data page: sources and attributions
0004  Load nothing that can set a cookie
0005  Add the Privacy page
0006  End every page with the site footer

## Dropped
