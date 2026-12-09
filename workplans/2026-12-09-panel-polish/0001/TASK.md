# Open Explore over the map, without moving or narrowing it

Explore opens over the map's left edge instead of taking width from
it, per decisions 2 and 3. Fitting a group and centring a found place
allow for the part Explore covers while it is open.

Effects:

- #app's grid keeps Explore's track at 2.5rem; open, aside#explore is
  20rem wide and lies over the map, above Leaflet's panes and
  controls, with a border on its right edge
- opening or closing Explore neither resizes nor pans the map, and
  does not call view.resize(); opening or collapsing Find still resizes
  the map
- view.fitBbox(bbox, coverLeft) and view.focus(lat, lng, zoom,
  coverLeft) in render/map.js take the width in pixels that Explore
  covers; fitBbox adds it to the left padding, and focus centres the
  point in the uncovered part
- main.js measures that width (0 when Explore is collapsed or the
  page is under 760 px) and passes it at every fit and focus
- under 760 px Explore stacks under the map as before, at full width
- README.md's "How it works" says Explore opens over the map and Find
  beside it

Depends: 0000
Change: feat
Audience: users
