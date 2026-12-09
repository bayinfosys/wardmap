# Breakdown

1. Create groups/7912772636b78bb425b7650581da84e5.json from the
   Hawarden entry in etl/definitions/groups.json, in the decision 1
   shape, with the aliases and organisation above; delete
   etl/definitions/groups.json.
2. Rewrite etl/groups.mjs: arguments groups dir (groups), boundaries
   dir and output dir (site/assets/data/groups). Import groupId and
   aliasOf from path.resolve('site/assets/js/core/groupid.js') with a
   file URL. Read the ward codes of each vintage, with their
   authorities, from the manifest and the authority files. Check every
   file as decision 5 lists, collect every problem, and on any problem
   print them all and exit 1 before writing.
3. Write index.json and one file per group: keys in a fixed order,
   ASCII, arrays on one line, a final newline; groups sorted by name
   then id; authorities sorted. Delete files in the output dir that
   were not written, and delete site/assets/data/groups.json.
4. Update etl/run.sh's usage line and the Makefile comment for the
   groups step, and etl/check.mjs's example ward.
5. In site/assets/js/load/groups.js, replace loadGroups with
   loadGroupIndex() and loadGroup(id), cached like load/datasets.js,
   each throwing with the path and status on failure.
6. In site/assets/js/core/groups.js, add findGroup(index, value); make
   groupContains and missingWards take a group with `codes`, a Set,
   and missingWards return the missing codes.
7. In main.js init: load the index; when `?group=` is present, find it
   with findGroup, show the error naming the value when it is null,
   load the group's file, turn its wards into `codes`, and load the
   authorities from its `authorities`. Keep the no-group path from
   0001 and everything else as it is.
8. Update tests/core/groups.test.mjs and tests/load/groups.test.mjs for
   the new shapes and functions.
9. Run `make data`, commit the files it writes, and write
   groups/README.md and the README.md changes.
