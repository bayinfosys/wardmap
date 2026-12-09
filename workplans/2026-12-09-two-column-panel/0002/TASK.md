# Split the panel into Find and a collapsible Explore column

The panel becomes two columns beside the map, per decisions 5 to 10.
Find (the old panel, now aside#find) keeps the search, the ward card,
the figures, the verdict and the boundary sources. Explore
(aside#explore) holds a Data section (colour picker and boundary date)
above a Groups section (the group drop-down and the group's details),
each collapsible. Either column collapses to a strip. Explore starts
closed, as a strip whose open control is always shown.

Effects:

- main#app holds aside#find, aside#explore and div#map; each column
  has a header with its title and a collapse button with aria-expanded
  and aria-controls; a collapsed column is a 2.5rem strip with a
  button to reopen it
- Explore has section Data (colour wards by, boundary date) and
  section Groups (select#group and div#groupDetails), each with a
  header button that collapses it
- div#groupDetails shows the group's organisation and ward count from
  the index, through textContent, and is empty for all of Wales
- Explore starts closed, as its strip, with the open control always
  shown, on a blank page and with `?group=` alike; it opens only when
  the user asks, and a lookup, map click or group choice never opens
  or closes it
- after any column opens or closes, the map is resized to fill its
  width
- nothing about the columns or sections is saved or put in the URL
- under 760 px the columns stack under the map, Find then Explore,
  and the controls still work
- README.md (How it works, Status, "Adding a group") and
  site/about.html describe the Find and Explore columns

Depends: 0001
Change: feat
Audience: users
