# Breakdown

1. In site/assets/style.css, keep #app's columns at (24rem or 2.5rem)
   2.5rem 1fr in every state; give #explore width 2.5rem, and 20rem
   with #app.explore-open, so the open column overflows its track;
   give it position: relative and a z-index above Leaflet's (1000);
   under 760 px reset its width and z-index.
2. In render/map.js, add the coverLeft argument to fitBbox
   (paddingTopLeft [20 + coverLeft, 20], paddingBottomRight [20, 20])
   and to focus (project the point at the zoom, shift it left by
   coverLeft / 2, unproject, setView).
3. In main.js, add exploreCover(): the part of aside#explore's width
   beyond its 2.5rem strip, 0 when collapsed or when the page is under
   760 px (read with matchMedia). Pass it to every fitBbox and focus
   call. Call view.resize() only after Find's header is used.
4. Update README.md.
