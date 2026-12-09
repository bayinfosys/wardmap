# Breakdown

1. Write core/version.js and tests/core/version.test.mjs.
2. Write load/version.js and tests/load/version.test.mjs, using
   tests/helpers/fetch.mjs.
3. Write render/footer.js with the link list.
4. Add the footer element to all four pages, and call it from main.js
   and page.js.
5. Add the .site-footer rules to style.css, and check the map page
   still fills the window.
6. Run `make test`. Run `make serve`, and check the footer shows
   "latest" on every page, at desktop and phone widths. Put a
   hand-written site/version.json in place, check the commit link,
   then delete the file.
7. Update README.md.
