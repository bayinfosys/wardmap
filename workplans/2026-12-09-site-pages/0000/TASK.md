# Set up analytics in one module and honour objections

The clientlog set-up moves out of an inline script in site/index.html
and into site/assets/js/analytics.js. The new module records nothing
when the browser sends Do Not Track or Global Privacy Control.

Effects:

- site/assets/js/core/analytics.js exports shouldRecord({ doNotTrack,
  globalPrivacyControl }). It is false when either is true, and true
  otherwise. It is pure, with no DOM.
- site/assets/js/analytics.js:
  - reads navigator.globalPrivacyControl, and navigator.doNotTrack
    or window.doNotTrack equal to "1"
  - when shouldRecord allows and window.clientlog exists, creates the
    logger with the endpoint and project now in site/index.html, and
    respectDoNotTrack: true
  - exports logEvent(name, data), which never throws and does nothing
    without a logger
  - uses no browser storage of its own
- site/index.html loads analytics.js as a module, after the
  clientlog.js script and before main.js. The inline createLogger
  script is removed.
- main.js imports logEvent from analytics.js, and its own copy is
  removed. Nothing else reads window.logger. The events and their
  fields stay the same.
- tests/core/analytics.test.mjs covers each signal alone, neither,
  both, and that values other than true count as no signal.
- workplans/PRINCIPLES.md gets three lines next to the analytics line:
  - the site sets no cookies, and loads nothing by a request that can
    set one; its only browser storage is clientlog's per-tab session
    id
  - the page URL never holds a postcode, address or coordinate,
    because analytics send the full query string
  - the text of a link, button or [data-clientlog] element never
    holds one, because analytics send the text of clicked links and
    buttons
- README.md replaces the closing clientlog sentence with an Analytics
  section. It covers:
  - what clientlog records, as in WORKPLAN.md, Findings
  - that the service uses the IP address to enrich events and does
    not store it
  - what wardmap adds (wardmap_view and wardmap_check, and their
    fields)
  - the per-tab session id, and the PECR statistics exemption it
    relies on
  - that Do Not Track and Global Privacy Control turn it off
  Layout lists analytics.js and core/analytics.js.

Depends: none
Change: fix
Audience: users
