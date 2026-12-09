# Workplan 2026-12-09-two-column-panel: a Find column and a collapsible Explore column beside the map

Page layout and rendering only: the panel becomes two columns, Find
and Explore, each collapsible, and the legend moves onto the map. No
data, ETL or URL changes.

## Goal

The panel splits into two columns beside the map. Find is the first
and always there: a postcode or address leads to a ward card, the same
with or without a group, then the ward's figures, then the
inside/outside verdict, shown only when a group is selected. Explore
is the second: a Data section (colour wards by a measure, the boundary
date) above a Groups section (the group drop-down and the group's
details), each collapsible. Explore starts closed, as a strip whose
open control is always there. Either column collapses to a thin
strip, so the map can have the room. The legend
is a control on the map, so the colours keep their key with the panel
collapsed. The "Boundary checker" label goes.

## Context

- site/index.html: main#app holds aside#panel and div#map. The panel
  runs, top to bottom: label "Boundary checker" for select#group;
  form#searchForm (postcode or address); div#result; div#figures;
  div#colourRow (select#colourBy and div#legend); div#vintageRow
  (select#vintage); p#sourceNote. Templates: tpl-result (verdict line,
  then a dl of Ward, Authority, Located by and To boundary, then a
  notes list), tpl-message, tpl-legend, tpl-figures.
- site/assets/style.css: #app is a grid, 24rem and 1fr; #panel scrolls
  on its own. Under 760 px the grid is one column, the map first and
  55vh high, the panel under it.
- render/result.js: renderResult fills tpl-result into #result, with
  verdictText(inside, groupName) deciding whether the verdict line and
  the To boundary row appear; renderMessage fills tpl-message into the
  same element for "Looking up...", errors and the prompt to start.
  render/figures.js fills #figures. render/legend.js fills #legend
  from tpl-legend. render/groups.js fills the group options.
- render/map.js holds every Leaflet call; createMapView returns the
  view object main.js uses (showWards, showOutline, highlightWard,
  setPin, clearPin, fitBbox, and so on).
- main.js: checkLocation builds the notes (near boundary, postcode
  centre, the postcode service's different ward, the group's note),
  renders the result and the figures, and highlights the ward;
  selectGroup sets a group or all of Wales; the group select's change
  handler clears the pin, highlight, result and figures.
- README.md describes the panel in "How it works" (the figures are
  "under the result"; "Colour wards by" with a legend) and in Status
  and "Adding a group" ("the drop-down in the panel").

## Findings

1. One card holds both the ward and the verdict, so the card changes
   shape with the group, and the verdict reads as the page's purpose.
   The ward card should be the same every time, with the verdict after
   the figures only when there is a group to be inside (0000).
2. The "Boundary checker" label over the group drop-down names a
   function as if it were the page (0000).
3. The legend lives in the panel, under the colour picker; once the
   picker moves to a collapsible column, collapsing it would leave
   coloured wards with no key (0001).
4. Finding a place and exploring data and groups share one column, so
   neither can be put away to give the map room, and there is no place
   for a group's details, its ward list or, later, ward selection
   (0002).

## Decisions

1. Find, top to bottom: the search form; div#ward, the ward card from
   a new template tpl-ward (Ward, Authority, Located by, and the
   lookup's notes: postcode centre, a different ward from the postcode
   service); div#figures; div#verdict, the verdict card from a new
   template tpl-verdict (the verdict line, To boundary, and the
   group's notes: near the boundary, the group's note), empty when
   there is no group; then p#sourceNote at the foot.
2. render/result.js gives renderWard(el, ward) and renderVerdict(el,
   verdict), verdict null clearing it; renderMessage writes to #ward
   (prompts, "Looking up...", errors), and a message clears #figures
   and #verdict. verdictText stays as it is; tpl-result goes.
3. The notes split by what they are about: postcode centre and the
   postcode service's different ward go with the ward; near the
   boundary and the group's note go with the verdict. The postcode
   centre note shows whenever the location is a postcode and the
   near-boundary note does not.
4. The legend is a Leaflet control in the map's bottom-right corner,
   made in render/map.js, which gives main.js its element through the
   view (legendElement()); render/legend.js fills it as now. The
   control is hidden while it is empty.
5. Explore is aside#explore after aside#find (the old #panel). It
   holds two sections, Data first, Groups second. Data: the colour
   picker and the boundary date. Groups: select#group, labelled
   "Group", and div#groupDetails (the group's organisation and its
   ward count, from the index entry; empty for all of Wales), filled
   by renderGroupDetails in render/groups.js through textContent. The
   "Boundary checker" label is removed.
6. Each section of Explore has a header button that collapses it,
   with aria-expanded and aria-controls; a collapsed section shows its
   header only.
7. Each column has a header with its title and a collapse button
   (aria-expanded, aria-controls). Collapsed, a column is a 2.5rem
   strip with only a button to reopen it. #app's grid columns follow
   classes on #app (find-collapsed, explore-open, explore-collapsed),
   set by main.js; CSS does the rest. After any change of columns,
   main.js calls the view's resize() (Leaflet's invalidateSize, in
   render/map.js) so the map fills its new width.
8. Explore starts closed, as its 2.5rem strip, and the strip's open
   control is always shown, so the data controls and the group
   drop-down are one click away even on a blank page. Explore opens
   only when the user asks, and stays as the user leaves it; a
   lookup, a map click or `?group=` never opens or closes it.
9. Nothing about columns or sections is saved or put in the URL.
10. Under 760 px the columns stack under the map, Find then Explore,
    as the panel does now; the collapse controls still work. Small
    screens get their own design later.

## Tasks

0000  Split the result into a ward card and a verdict card, in Find's order
0001  Put the legend on the map, as a control
0002  Split the panel into Find and a collapsible Explore column

## Dropped
