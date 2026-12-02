# Move the published site into site/

index.html and assets/ move to site/, and data/ moves to
site/assets/data/. Every path that named them follows.

Effects:

- site/index.html, site/assets/{bayis.css,style.css,img,js,vendor} and
  site/assets/data/{boundaries,groups.json}; no index.html, assets/ or
  data/ at the root
- site/assets/js/load/boundaries.js fetches `assets/data/boundaries/`
  and site/assets/js/load/groups.js fetches `assets/data/groups.json`
- build/build-boundaries.sh writes to site/assets/data/boundaries/ and
  build/vendor.sh to site/assets/vendor/leaflet/
- `make serve` serves site/ on port 8000
- CNAME moves to site/CNAME
- README.md's Layout section shows site/; the other sections name the
  new paths
- the page loads, draws Hawarden and answers a lookup as before, served
  from site/

Depends: none
Change: refactor
Audience: developers
Breaking: Pages publishing the branch root no longer finds the page at the root; 0003 and the settings change restore it
