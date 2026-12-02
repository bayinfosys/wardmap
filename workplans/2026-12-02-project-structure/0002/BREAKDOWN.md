# Breakdown

1. `git mv site/assets/data/groups.json etl/definitions/groups.json`.
2. Write etl/groups.mjs: read the manifest and the named authority
   files, check, then write the output file.
3. Add `groups` to etl/run.sh and to the `data` target.
4. Run it on the real data; then break a ward code and see it refuse.
5. Update README.md.
