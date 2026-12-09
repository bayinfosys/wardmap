# Breakdown

1. In site/index.html, replace each div.column__head with an
   h2.column__heading holding button.column__head (type button,
   data-column, aria-controls, aria-expanded) with
   span.column__title and span.column__chevron aria-hidden="true".
2. In render/panel.js, take the button.column__head, set the
   chevron's text on its span, keep aria-expanded, drop aria-label,
   and update the header comment.
3. In main.js, wire the clicks on .column__head.
4. In site/assets/style.css, restyle .column__head as a full-width
   button with the old layout; in a collapsed column make the heading
   and button fill the column's height; keep the under-760 px rules.
5. Update README.md.
