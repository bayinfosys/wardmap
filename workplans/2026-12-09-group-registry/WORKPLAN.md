# Workplan 2026-12-09-group-registry: a registry of ward groups, picked from a drop-down

New data format, ETL step and page control: groups of wards move from
one hand-written file into a registry of one file per group, each
named by a hash of its wards, and the page picks any of them.

## Goal

A group is a named list of wards on one boundary vintage, kept as
groups/<id>.json at the repository root. Its id is the MD5 of its
wards and vintage, so a link names a group rather than describing it,
and the same wards can never be listed twice. The ETL checks every
group and publishes an index; the page lists every group by name in a
drop-down, opens the one named by `?group=<id or alias>`, and runs the
inside/outside check, outline, fit and highlight for it. The Ancient
Parish of Hawarden is the first group, and every link that opens it
today still does. There is no default group: without `?group=` the
page shows all of Wales, and a lookup gives the ward, its authority and
its figures, with no inside/outside verdict until a group is picked.

## Context

- etl/definitions/groups.json is the only group file today:
  `{"default": "hawarden-ancient-parish", "groups": {<id>: {name, note,
  layer, vintage, authorities, wards: [{code, name}]}}}`.
- etl/groups.mjs (run by `make data` as `$(RUN) groups`, through
  etl/run.sh) checks each group against the built boundary files: the
  layer and vintage are in the manifest, the authorities are in that
  vintage, every ward is in one of them under that name, none is
  listed twice. It then copies the file byte for byte to
  site/assets/data/groups.json. Any problem stops it and nothing is
  written.
- etl/check.mjs reads site/assets/data/groups.json for an example ward
  code from the default group, for its report.
- The ETL runs in the container from docker/etl.Dockerfile. The tools
  are copied to /tools, and the repository is mounted at /work as the
  working directory, so an ETL script can import a site module from
  /work/site/assets/js/core by path.
- The whole page assumes a group. main.js takes the boundary vintage
  for lookups and datasets from it (findWard, entriesFor), draws its
  authorities first (drawTimeLayer), fits the map to its outline, and
  renderResult in render/result.js always writes "Inside" or
  "Outside" with the group's name. core/lookup.js vintagesOf lists a
  layer's vintages newest first, and each authority in the manifest
  has a bbox.
- The page: load/groups.js fetches assets/data/groups.json;
  main.js reads `?group=` (else the default), throws if it is unknown,
  sets #groupName (an h1 under "Boundary checker" in the panel), loads
  the group's authorities, refuses wards missing from them
  (core/groups.js missingWards), builds the outline (groupOutline) and
  fits the map to it. isInGroup and checkLocation use groupContains,
  which reads group.wards as [{code, name}]. logEvent sends
  wardmap_view with the group id.
- state/state.js holds groupId, group, groupAuthorities and outline.
- Each ward's name and authority are in the boundary files
  (properties code, name, la_code), so a group needs only its codes.
- Tests: tests/core/groups.test.mjs and tests/load/groups.test.mjs,
  with tests/fixtures/authority.json; `make test` runs them in the
  test container, `make check` runs `make data` and `make test` and
  fails if site/assets/data differs from the index.
- README.md documents the layout (site/assets/data/groups.json,
  etl/definitions/groups.json) and "Adding a group"; its Goals include
  "Share and keep". site/about.html mentions named groups of wards.

## Findings

1. A group is described by one shared file, keyed by a hand-chosen
   id. Two people can define the same wards under different ids, and
   a contributed group means editing a file every group shares. One
   file per group, named by a hash of its contents, fixes both (0002).
2. Web Crypto (`crypto.subtle.digest`) offers SHA digests only, not
   MD5, so the page needs its own MD5. Written as a pure core module,
   it is also the ETL's, so the id is computed by one implementation
   (0000).
3. The page cannot open without a group, and it always opens on
   Hawarden when none is named. Each user's starting group belongs in
   their own bookmark, so the page must work with no group, and the
   default goes (0001).
4. Group files repeat what the boundary files already hold: each
   ward's name and the authorities. Codes alone are enough, and the
   ETL derives the rest for the page (0002).
5. The page shows one group, chosen only through the URL; there is no
   way to see which groups exist (0003).
6. Existing links use `?group=hawarden-ancient-parish`, and must keep
   working (0002, 0003).
7. The README's "Share and keep" goal says selections can be saved in
   the browser. The decision now is that links name public
   identifiers and nothing is saved in the browser, which the
   principles and the README should say (0003).

## Decisions

1. A group file is groups/<id>.json:
   `{"name", "organisation", "note" (optional), "vintage", "aliases",
   "wards"}`, with `wards` a list of ward codes only, such as
   `["W05001573", ...]`. Names and authorities are looked up from the
   boundary files. Every group is of wards, so there is no layer key.
2. The id is the MD5, as 32 lower-case hex characters, of
   `JSON.stringify({wards: <codes sorted>, vintage: <vintage>})`, the
   object built with `wards` first, sorted with the default string
   sort, and no spaces. A code listed twice is refused, never
   silently removed. The name, organisation, note and aliases are
   outside the hash, so correcting them never changes the id.
3. MD5 is its own module, site/assets/js/core/md5.js, exporting
   md5(string), written from RFC 1321. site/assets/js/core/groupid.js
   imports it and holds groupId(wards, vintage) and aliasOf(name).
   Both are pure: no DOM, no fetch. Tests use fixed vectors (the RFC
   1321 test suite, and Hawarden's id,
   7912772636b78bb425b7650581da84e5) and compare md5 with Node's
   crypto MD5 on generated strings.
4. aliasOf(name) is the name in lower case, with every run of
   characters other than a-z and 0-9 replaced by one `_`, and no `_`
   at either end: "Ancient Parish of Hawarden" gives
   `ancient_parish_of_hawarden`. Every group's aliases include
   aliasOf(its name); others may be added by hand. Hawarden's file
   also has `hawarden-ancient-parish`, its id until now. An alias is
   never 32 hex characters, so it cannot be mistaken for an id.
5. etl/groups.mjs reads every groups/*.json and refuses, naming the
   file: a name that is not its id; a missing or empty name,
   organisation, vintage or wards; a vintage not in the manifest; a
   ward not in that vintage; a code listed twice; aliases without
   aliasOf(name); an alias shared by two groups, or that looks like
   an id. It writes, sorted and in
   ASCII so a rerun writes the same bytes:
   - site/assets/data/groups/index.json:
     `{"groups": [{"id", "name", "organisation",
     "vintage", "aliases", "wards": <count>, "authorities": [codes]}]}`,
     sorted by name, then id
   - site/assets/data/groups/<id>.json: the group as published, with
     its id and authorities added
   It removes group files it did not write, so a deleted group goes.
   etl/definitions/groups.json and site/assets/data/groups.json are
   removed.
6. There is no default group. Without `?group=` the page shows all of
   Wales: the map fits the authorities of the newest ward vintage,
   lookups and datasets use that vintage, there is no outline, and a
   lookup shows the ward, its authority, the figures and the postcode
   notes, with no inside/outside verdict and no distance to a
   boundary. The panel heading reads "Wales". wardmap_view is logged
   with no group, and wardmap_check with inside null.
7. Hawarden's organisation is "Community Foundation Wales"; changing
   it does not change the id.
8. The page loads the index, then the selected group's file. At run
   time a group is `{id, name, organisation, note, vintage, aliases,
   authorities, codes: Set}`; groupContains and missingWards in
   core/groups.js take that shape.
9. The panel's #groupName heading becomes a select, #group: first "All of
   Wales" with an empty value, then one option per group, value the
   id, text the name, in the index's order. A
   change selects that group without reloading: the map redraws, any
   result is cleared, and the URL becomes `?group=<id>` through
   history.replaceState; choosing "All of Wales" removes `?group=`. On
   load `?group=` takes an id or an alias, and
   the URL is left as given. An unknown value shows an error naming it,
   as now.
10. The URL holds only public identifiers (group ids and aliases, ward
    codes, dataset and measure ids), each under its own key; this is
    added to workplans/PRINCIPLES.md. The README's "Share and keep"
    goal is rewritten to match: a link names a group or a ward, and
    nothing is saved in the browser.
11. groups/README.md says what a group file holds, how its id is
    computed, and that new groups are reviewed before they are added;
    README.md's "Adding a group" points to it.

## Tasks

0000  Compute group ids and aliases in core modules, with MD5 in its own
0001  Let the page browse all of Wales when no group is chosen
0002  Move groups into a registry of files named by their ids
0003  Pick any group from a drop-down in the panel

## Dropped
