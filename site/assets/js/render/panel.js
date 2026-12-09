// The panel's two columns, Find and Explore, and the sections inside
// Explore: showing them open or collapsed. The classes on main#app set
// the grid's columns (style.css); nothing here is saved or put in the URL.

const OPEN = '\u2039';   // a chevron pointing left: press to collapse
const CLOSED = '\u203a'; // a chevron pointing right: press to open

// app: main#app; button: a column's header, button.column__head, whose
// data-column is "find" or "explore" and whose text is the column's title
// (its name for screen readers, with aria-expanded); open: true to open
// the column.
export function showColumn(app, button, open) {
  const name = button.dataset.column;
  app.classList.toggle(name === 'find' ? 'find-collapsed' : 'explore-open', name === 'find' ? !open : open);
  button.setAttribute('aria-expanded', String(open));
  button.querySelector('.column__chevron').textContent = open ? OPEN : CLOSED;
  document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  button.closest('.column').classList.toggle('column--collapsed', !open);
}

// button: a section's .section__toggle; open: true to show its body.
export function showSection(button, open) {
  button.setAttribute('aria-expanded', String(open));
  document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
}
