# Split the result into a ward card and a verdict card, in Find's order

The single result card becomes two, per decisions 1 to 3: the ward
card, the same with or without a group, right under the search form;
then the ward's figures; then the verdict card, only when a group is
selected. The notes go with the card they are about. The "Boundary
checker" label over the group drop-down is removed, and the drop-down
is labelled "Group". The group drop-down stays at the top of the panel
until 0002 moves it.

Effects:

- site/index.html runs: group drop-down labelled "Group"; the search
  form; div#ward; div#figures; div#verdict; the colour and date rows;
  p#sourceNote; templates tpl-ward and tpl-verdict replace tpl-result
- renderWard and renderVerdict in render/result.js fill them through
  textContent; renderVerdict(el, null) empties the verdict;
  renderMessage writes to #ward
- a lookup with no group shows the ward card and the figures, and no
  verdict card; with a group, the verdict card follows the figures
  with the verdict line, To boundary, and its notes
- the postcode centre note and the different-ward note show in the
  ward card; the near-boundary note and the group's note in the
  verdict card
- a prompt, "Looking up..." or an error shows in #ward and empties
  #figures and #verdict
- README.md's "How it works" says the verdict follows the figures,
  and only when a group is selected

Depends: none
Change: feat
Audience: users
