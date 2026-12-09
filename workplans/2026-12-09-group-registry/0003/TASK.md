# Pick any group from a drop-down in the panel

The panel's group heading becomes a drop-down of every group in the
registry, per decisions 8 to 10, after an "All of Wales" option.
Choosing a group selects it without reloading the page, and the URL
becomes `?group=<id>`; choosing "All of Wales" returns to the no-group
view and removes `?group=`. The principles and the README say what a
link may hold.

Effects:

- site/index.html has a labelled select, #group, where #groupName was:
  "All of Wales" with an empty value, then one option per group in the
  index's order, value the id, text the name, set through
  textContent; the current group's option, or "All of Wales", is
  chosen on load
- choosing another group clears the pin, the highlight and the
  result, draws the new group's outline and fits the map to it,
  redraws the wards so the new group is highlighted, sets the page
  title, replaces the URL with `?group=<id>` through
  history.replaceState, and logs wardmap_view with the id
- choosing "All of Wales" clears the pin, highlight, result and
  outline, fits the map to Wales, and removes `?group=` from the URL
- the group and no-group set-up come from one function used at
  start-up and on change, so start-up behaves as before
- workplans/PRINCIPLES.md says the page URL holds only public
  identifiers (group ids and aliases, ward codes, dataset and measure
  ids), each under its own key
- README.md's "Share and keep" goal says a link names a group or a
  ward and nothing is saved in the browser; its usage text says groups
  are picked from the drop-down or with `?group=`
- site/about.html says groups are picked from a list

Depends: 0002
Change: feat
Audience: users
