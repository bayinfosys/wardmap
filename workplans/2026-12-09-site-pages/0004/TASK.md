# Load nothing that can set a cookie

Every outside request is made so that no cookie can be sent or
stored, and a check in the browser confirms that the site leaves no
cookie behind.

Effects:

- Bootstrap 5.3.0's bootstrap.min.css is vendored under
  site/assets/vendor/bootstrap/, with its LICENSE, as Leaflet is.
  Every page links the local copy, and cdn.jsdelivr.net is no longer
  used.
- site/assets/js/render/map.js: the OpenStreetMap tile layer sets
  crossOrigin: true, so tiles are fetched in anonymous CORS mode.
- The clientlog.js script tag on every page gets
  crossorigin="anonymous", if www.clientlog.bayis.co.uk sends
  Access-Control-Allow-Origin for it. If it doesn't, the attribute is
  left off, and NOTES.md records why.
- The browser check, done after a postcode check, an address check,
  and panning and zooming the map, on https://wardmap.bayis.co.uk
  after publishing, and under `make serve` before:
  - DevTools, Application, Cookies lists no cookie for any site
  - the network panel shows no Set-Cookie on any response
  The result, with the date and browser, goes in NOTES.md.
- If any host still sets a cookie, the task stops there, and NOTES.md
  names the host and the cookie for the maintainer.
- README.md: Layout lists vendor/bootstrap; Attribution names the
  vendored copy.

Depends: 0000
Change: fix
Audience: users
