# Put the legend on the map, as a control

The legend moves from the panel, under the colour picker, onto the
map as a Leaflet control in the bottom-right corner, per decision 4,
so the colours keep their key when the panel's columns are collapsed.
The view also gains resize(), for 0002.

Effects:

- render/map.js adds a control in the bottom-right corner and returns
  its element from the view's legendElement(); the control is hidden
  while it is empty
- render/legend.js fills that element as it filled #legend; choosing
  "None" empties it and the control disappears
- site/index.html no longer has div#legend; the legend's styles in
  site/assets/style.css suit a map control (a card with a border, on
  the map's surface)
- the view has resize(), which calls Leaflet's invalidateSize
- README.md's "How it works" says the legend is on the map

Depends: 0000
Change: feat
Audience: users
