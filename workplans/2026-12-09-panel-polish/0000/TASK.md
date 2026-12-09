# Open and collapse a column from anywhere on its header or strip

Each column's header becomes one full-width button, per decision 1,
so a click anywhere on it opens or collapses the column, and anywhere
on the strip when it is collapsed.

Effects:

- in site/index.html each column's h2 holds one button.column__head
  with data-column, aria-controls and aria-expanded, containing
  span.column__title and span.column__chevron (aria-hidden); the
  separate chevron button goes
- render/panel.js showColumn sets the chevron through
  span.column__chevron and no longer sets an aria-label
- clicking the title, the chevron or the space between them toggles
  the column; collapsed, the button fills the whole strip, from top to
  bottom
- the header looks as before: the small grey title at the left, the
  chevron at the right, and in a strip the chevron above the title
  written downwards
- README.md's "How it works" says a column opens or collapses from
  its header or its strip

Depends: none
Change: feat
Audience: users
