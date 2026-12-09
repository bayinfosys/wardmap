# Breakdown

1. In main.js, add lookupVintage(): the group's vintage, or
   vintagesOf(manifest, 'wards')[0].id. Use it in findWard, in the
   dataset choice at start-up and for appState.displayVintage, and
   use the layer 'wards' where the code reads g.layer.
2. In init, when `?group=` is absent, leave appState.group null: set
   the heading to "Wales" and the title to "Ward Map", skip the group's
   authorities, missing wards and outline (appState.outline stays
   []), and fit the map to the union of the vintage's authority bboxes
   from the manifest. When `?group=` is present, keep today's path.
3. In drawTimeLayer, draw the group's authorities only when there is
   a group; wards in view are drawn as now.
4. In checkLocation, when there is no group: inside is null, no
   distance is measured and no near-boundary note is added, and the
   group note is skipped.
5. In render/result.js, add verdictText(inside, groupName) ("Inside
   <name>", "Outside <name>", or null with no group); renderResult
   removes the verdict and the "To boundary" row when it is null, and
   sets no inside/outside class. Test verdictText in
   tests/render/result.test.mjs.
6. Remove "default" from etl/definitions/groups.json, the default
   check from etl/groups.mjs, and use the first group by id for
   etl/check.mjs's example. Run `make data` and commit
   site/assets/data/groups.json.
7. Update README.md's usage text.
