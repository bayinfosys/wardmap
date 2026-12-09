# Notes

clientlog.js keeps no crossorigin attribute. Whether
www.clientlog.bayis.co.uk sends Access-Control-Allow-Origin for it
was not checked: the planning session cannot reach the host, and the
maintainer made the check optional (2026-12-09). clientlog.js itself
reads and writes no cookies; only a Set-Cookie on its response could
add one, and the browser check below would show it.

The vendored stylesheet is bootstrap@5.3.0's dist/css/bootstrap.min.css
from npm, the same file jsDelivr served, copied by `make vendor`.

Browser check (DevTools, Application, Cookies, after a postcode check,
an address check, and panning and zooming): optional, by the
maintainer's choice. Result:
