# Add a layout for document pages, and the About page

Pages other than the map share one layout. The first of them,
site/about.html, explains in plain words for the public what wardmap
is for and how it works.

Effects:

- site/about.html has:
  - the map page's head, with the title "About | Ward Map | Bay
    Information Systems" and its own description
  - the map page's navbar, with "Ward Map" linking to ./
  - `<body class="page">` and `<main class="page">` holding the
    content
  - the clientlog script, analytics.js, then assets/js/page.js
- Its sections, in order:
  - What it is: published data about Wales, ward by ward, from the
    README's opening and Goals; what works now (the inside/outside
    check for a group of wards, a ward's figures, colouring wards by
    a measure) and what is planned
  - What it does not do: no rankings, no judgement, no commentary,
    and colour scales that run light to dark, from the README
  - How it works: no server; data from official sources, built
    offline by a pipeline in the public GitHub repository (linked)
  - Who made it: Bay Information Systems (linked), first for a local
    charity
- site/assets/js/page.js is the entry module for document pages. For
  now it only imports analytics.js; task 0006 adds the footer.
- site/assets/style.css: rules scoped to body.page give main.page a
  measure of about 42rem, with margins and comfortable line spacing.
  The map page is unaffected.
- README.md: Layout lists about.html and page.js, and says that
  document pages share the navbar, body.page and page.js.

Depends: 0000
Change: feat
Audience: users
