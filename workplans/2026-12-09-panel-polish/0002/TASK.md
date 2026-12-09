# Clear a found place with Escape or the ward card's clear button

A found place can be cleared, per decisions 4 and 5: Escape, or the
clear button on the ward card, removes the pin, the highlight and the
cards, and empties the search box. The group stays as it is.

Effects:

- tpl-ward in site/index.html has a button.result__clear in the
  card's top-right corner, showing an x (&times;), with aria-label
  "Clear"
- clicking it, or pressing Escape while focus is not in a select,
  removes the pin and the ward highlight, puts the prompt back in the
  ward card's place, empties the figures and the verdict, and empties
  the search box
- the selected group, the colouring and the columns are untouched
- the clear is one function in main.js, used by both
- README.md says how to clear a found place

Depends: 0001
Change: feat
Audience: users
