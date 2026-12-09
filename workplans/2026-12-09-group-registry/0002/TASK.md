# Move groups into a registry of files named by their ids

Groups move from etl/definitions/groups.json into groups/<id>.json at
the repository root, per decisions 1, 4, 5 and 7. etl/groups.mjs
checks every file, using core/groupid.js for the ids and aliases, and
writes site/assets/data/groups/index.json and one file per group. The
page loads the index and the `?group=` group (by id or alias) from
them, and core/groups.js works on a group's set of codes. The page
looks and behaves as before.

Effects:

- groups/7912772636b78bb425b7650581da84e5.json holds the Ancient
  Parish of Hawarden: name, organisation "Community Foundation
  Wales", the note it has now, vintage 2022-05, aliases
  ["ancient_parish_of_hawarden", "hawarden-ancient-parish"], and its
  nine ward codes
- etl/definitions/groups.json and site/assets/data/groups.json are
  gone
- `make data` writes site/assets/data/groups/index.json and
  site/assets/data/groups/7912772636b78bb425b7650581da84e5.json as
  decision 5 describes, and removes any other file there; a rerun
  writes the same bytes
- etl/groups.mjs refuses each case decision 5 lists, naming the file
  and writing nothing
- etl/check.mjs takes its example ward from the first group in
  site/assets/data/groups/index.json and that group's file
- the page with `?group=hawarden-ancient-parish`,
  `?group=ancient_parish_of_hawarden` and
  `?group=7912772636b78bb425b7650581da84e5` opens Hawarden as before;
  without `?group=` it shows Wales; an unknown value shows an error
  naming it
- tests/core/groups.test.mjs and tests/load/groups.test.mjs test the
  new shapes: groupContains and missingWards on a set of codes,
  loadGroupIndex and loadGroup fetching
  assets/data/groups/index.json and assets/data/groups/<id>.json, and
  a pure findGroup(index, value) in core/groups.js that matches an id
  or an alias and returns null otherwise
- groups/README.md describes the file, the id recipe and review;
  README.md's layout and "Adding a group" describe groups/ and the
  published files

Depends: 0000, 0001
Change: feat
Audience: developers
Breaking: etl/definitions/groups.json and site/assets/data/groups.json are replaced by groups/ and site/assets/data/groups/
