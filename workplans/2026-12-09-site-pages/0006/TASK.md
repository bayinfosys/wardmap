# End every page with the site footer

Every page ends with the same footer. It links to About, Data, Privacy
and www.bayis.co.uk, gives the copyright, and shows the deployed
version linked to its commit.

Effects:

- site/assets/js/core/version.js exports versionInfo(file):
  - for a file with a non-empty describe, a 40-character lower-case
    hex commit and an ISO date: { label: describe, href:
    https://github.com/bayinfosys/wardmap/commit/<commit>, year: the
    date's first four digits }
  - for anything else, including null: { label: 'latest', href:
    null, year: null }
- site/assets/js/load/version.js exports loadVersion(). It fetches
  version.json from the site root once, and resolves null when the
  request fails, is not ok, or does not parse; it never rejects.
- site/assets/js/render/footer.js exports renderFooter(el, info), and
  holds the footer's one link list: About (about.html), Data
  (data.html), Privacy (privacy.html) and www.bayis.co.uk
  (https://www.bayis.co.uk/). It builds:
  - the links
  - "(c) <year> Bay Information Systems", with info.year, or the
    browser's year when info.year is null
  - the version: a link to the commit, or the plain label
  All text goes in through textContent. Hrefs come only from the link
  list and versionInfo.
- index.html, about.html, data.html and privacy.html get `<footer
  id="siteFooter" class="site-footer"></footer>` after main. main.js
  and page.js call loadVersion, versionInfo and renderFooter.
- site/assets/style.css: .site-footer is one line about 2rem tall,
  with --light-bg text on --dark-bg, small type and spaced items. On
  the map page, #app takes the rest of the height. Under 760 px the
  footer ends the page.
- tests/core/version.test.mjs covers a good file, null, a short hash,
  an upper-case or non-hex hash, a missing describe, and a bad date.
- tests/load/version.test.mjs covers 200, 404, a network failure,
  malformed JSON, and one fetch for two calls.
- README.md: How it works and Layout describe the footer,
  version.json, and the "latest" fallback.

Depends: 0001, 0003, 0005
Change: feat
Audience: users
