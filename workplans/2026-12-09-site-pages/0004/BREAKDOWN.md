# Breakdown

1. Download bootstrap.min.css and LICENSE for 5.3.0 into
   site/assets/vendor/bootstrap/, and switch every page's link tag to
   it.
2. Check whether clientlog.js is served with CORS:
   `curl -sI -H 'Origin: https://wardmap.bayis.co.uk'
   https://www.clientlog.bayis.co.uk/clientlog.js`
   and look for Access-Control-Allow-Origin. Add the attribute only
   if it is there.
3. Set crossOrigin: true on the tile layer.
4. Run `make serve`, then check that tiles, styles and analytics all
   still load, with no console errors.
5. Do the browser check, and write the result in NOTES.md.
6. Update README.md.
