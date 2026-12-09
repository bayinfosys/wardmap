# Add the Privacy page

site/privacy.html is a short, plain privacy notice: the outside
services the site uses, what clientlog records, and that the site sets
no cookies and does not follow anyone between visits.

Effects:

- site/privacy.html uses the document layout from task 0002, with the
  title "Privacy | Ward Map | Bay Information Systems".
- Its sections, in order:
  - Who runs this site: Bay Information Systems, with a link to its
    contact details at www.bayis.co.uk
  - Outside services: the site uses other services for map tiles,
    postcode lookups and address lookups. Each is listed with what it
    receives, and a link to its privacy policy (checked when the task
    is done):
    - map tiles: OpenStreetMap's tile servers receive the area being
      viewed
    - postcode lookup: postcodes.io receives the postcode typed
    - address lookup: OpenStreetMap's Nominatim receives the address
      typed
    - hosting: GitHub Pages serves the site
    Each sees the visitor's IP address, as any web server does.
  - What we record: clientlog records how the site is used, to find
    and fix problems and to improve it. That means pages viewed,
    links and buttons clicked, the kind of each lookup and whether
    the place was inside the group, and errors. It never records a
    postcode, address or coordinate typed or found. The service uses
    the IP address to enrich each event, and does not store it.
  - Cookies and storage: the site sets no cookies. It keeps one
    random id in the browser's session storage, so that events from
    one tab can be grouped together; it is deleted when the tab
    closes, so nothing follows a visitor from one visit to the next.
  - Turning it off: Do Not Track or Global Privacy Control in the
    browser stops all recording.
  - Your rights: to ask what is held about you, and to complain to the
    Information Commissioner's Office (ico.org.uk)
- The wording stays in step with README.md (Analytics) and
  PRINCIPLES.md. README.md's Analytics section links the Privacy page
  and says the two change together.
- about.html links to the Privacy page from How it works.
- README.md: Layout lists privacy.html.

Depends: 0002, 0004
Change: feat
Audience: users
