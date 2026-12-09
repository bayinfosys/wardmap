# Let the page browse all of Wales when no group is chosen

The page no longer needs a group, per decision 6. Without `?group=` it
shows all of Wales on the newest ward vintage, and a lookup gives the
ward, its authority, the figures and the postcode notes, with no
inside/outside verdict and no distance to a boundary. The default
group goes from the group definitions, the ETL and the page. With
`?group=` the page behaves as before.

Effects:

- without `?group=`, the panel heading reads "Wales", the page title
  is "Ward Map", no outline is drawn, and the map fits the bboxes of
  the newest ward vintage's authorities
- lookups and datasets use the selected group's vintage, or the
  newest ward vintage when there is no group, through one function in
  main.js
- a lookup with no group shows the ward, authority, how it was
  located, the notes and the figures; the verdict and "To boundary"
  rows are not shown, and there is no near-boundary note
- the verdict text comes from verdictText(inside, groupName) in
  render/result.js, which returns null when there is no group;
  tests/render/result.test.mjs tests it
- wardmap_view is logged with group null, and wardmap_check with
  inside null, when there is no group
- etl/definitions/groups.json and site/assets/data/groups.json have no
  "default"; etl/groups.mjs no longer requires one; etl/check.mjs takes
  its example ward from the first group by id, and reports none when
  there are no groups
- `?group=hawarden-ancient-parish` opens Hawarden as before, and an
  unknown group still shows an error naming it
- README.md says the page opens on all of Wales, and a group is chosen
  with `?group=`

Depends: none
Change: feat
Audience: users
Breaking: the page no longer opens on the Ancient Parish of Hawarden without ?group=hawarden-ancient-parish
