# Breakdown

1. Write etl/definitions/ward-mappings.csv; check each pair's name
   against the current W06000024.json and W06000019.json.
2. Add the CSV reader and the recode step to etl/manifest.mjs, with
   its problems joining the existing list.
3. Pass the file from etl/boundaries.sh; add the from_code check to
   etl/check.mjs.
4. Run `make data`; check `git diff --stat` lists only the two
   authority files, and that the diff changes codes only.
5. Update README.md and source/README.md.
