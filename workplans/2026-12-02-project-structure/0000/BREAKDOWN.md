# Breakdown

1. `git mv index.html assets CNAME site/` and
   `git mv data site/assets/data`.
2. Change the fetch paths in load/boundaries.js and load/groups.js to
   `assets/data/...`.
3. Change OUT in build/build-boundaries.sh and DEST in build/vendor.sh.
4. Make `make serve` run the server in site/
   (`python3 -m http.server 8000 -d site`).
5. Update README.md: Layout, Building the data, Adding a group,
   Attribution paths.
6. Serve site/ and check the page, the lookup and the browser console.
