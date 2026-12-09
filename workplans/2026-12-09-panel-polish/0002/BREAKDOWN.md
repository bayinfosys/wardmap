# Breakdown

1. Add button.result__clear (type button, aria-label "Clear",
   &times;) to tpl-ward in site/index.html; style it in
   site/assets/style.css at the card's top-right corner, the card
   positioned relative to hold it.
2. In render/result.js, let renderWard take an onClear callback and
   wire the button to it.
3. In main.js, add clearPlace(): view.clearPin(), view.highlightWard(
   null), the prompt through showMessage, and the search box emptied.
   Pass it to renderWard; call it from a keydown listener on document
   for Escape when document.activeElement is not a select.
4. Update README.md.
