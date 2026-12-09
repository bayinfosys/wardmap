# Breakdown

1. Add the authorities source to etl/manifest.mjs, and the missing
   source check to etl/check.mjs.
2. Run `make data`. Check that `git diff -- site/assets/data` shows
   only the new source field in manifest.json, then stage it.
3. Change the boundary note in main.js to name both sources.
4. Copy the layout from site/about.html into site/data.html.
5. For each source, open its download page and its terms page; take
   the licence link and attribution wording from the terms page.
6. Write the three groups, and link the Data page from about.html.
7. Run `make check`. Run `make serve`, and check every link opens and
   the boundary note reads well.
8. Update source/README.md, PRINCIPLES.md and README.md.
