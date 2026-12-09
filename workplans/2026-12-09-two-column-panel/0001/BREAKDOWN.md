# Breakdown

1. In render/map.js, create an L.control at 'bottomright' once, with an
   onAdd that returns a div.map-legend; expose legendElement() and
   resize() on the view. Leaflet's own click and scroll propagation
   are stopped on it (L.DomEvent.disableClickPropagation and
   disableScrollPropagation), so using the legend does not move the
   map or drop a pin.
2. Remove div#legend from site/index.html; in main.js take the legend
   element from view.legendElement().
3. Style .map-legend in site/assets/style.css: a small card, hidden
   when :empty, its text at the legend's current size.
4. Update README.md.
