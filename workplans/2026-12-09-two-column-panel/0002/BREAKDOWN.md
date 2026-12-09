# Breakdown

1. In site/index.html, rename aside#panel to aside#find with a header
   (title "Find", collapse button), and move the group drop-down, the
   colour row and the date row into a new aside#explore with a header
   (title "Explore", collapse button) and two sections, Data then
   Groups, each with a header button; add div#groupDetails under the
   drop-down.
2. In site/assets/style.css, make #app's grid columns follow the
   classes find-collapsed, explore-open and explore-collapsed; style
   the column headers, the collapsed strips, the section headers and
   collapsed sections; keep the under-760 px rules stacking both
   columns under the map.
3. Add renderGroupDetails(el, entry) to render/groups.js.
4. In main.js, keep the index entries for renderGroupDetails; add the
   column and section toggles (class changes, aria-expanded, then
   view.resize()), with Explore starting closed.
5. Update README.md and site/about.html.
