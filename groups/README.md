# Groups

A group is a named list of electoral wards on one boundary vintage, such
as the Ancient Parish of Hawarden. Each group is one file here, named by
its id. `make data` checks every file and publishes them to
`site/assets/data/groups/`, where the page loads them. Open a group with
`?group=<id or alias>`.

## A group file

`groups/<id>.json`:

```json
{
  "name": "Ancient Parish of Hawarden",
  "organisation": "Community Foundation Wales",
  "note": "Approximated from current electoral wards, ...",
  "vintage": "2022-05",
  "aliases": ["ancient_parish_of_hawarden", "hawarden-ancient-parish"],
  "wards": ["W05001573", "W05001579", "..."]
}
```

- `name`, `organisation`, `vintage` and `wards` are required; `note` is
  optional and is shown with every answer for the group.
- `vintage` is a ward vintage in the boundary manifest, such as
  `2022-05`.
- `wards` lists ward codes only. Names and authorities are looked up
  from the boundary files, so they are never repeated here.
- `aliases` must include the alias made from the name: the name in lower
  case, each run of characters other than a-z and 0-9 replaced by one
  `_`, with none at either end (`ancient_parish_of_hawarden`). Others
  may be added by hand, such as an older id that links still use. No
  two groups share an alias, and an alias is never 32 hex characters.

## The id

The id is the MD5, as 32 lower-case hex characters, of

```js
JSON.stringify({ wards: <codes sorted>, vintage: <vintage> })
```

with `wards` first, the codes sorted with JavaScript's default sort, and
no spaces. `site/assets/js/core/groupid.js` computes it, for the ETL and
the page alike. The name, organisation, note and aliases are not part
of the id, so correcting them never changes it, and a link to a group
keeps working. The same wards on the same vintage always have the same
id, so a group cannot be listed twice. A ward listed twice is refused.

`make data` refuses a file whose name is not its id, and says which id
it should have.

## Adding a group

New groups are reviewed before they are added, since a name and an
organisation are free text shown to everyone. Write the file without
worrying about its name, run `make data`, and rename the file to the id
the refusal gives; run `make data` again and commit the file with what
it writes under `site/assets/data/groups/`.
