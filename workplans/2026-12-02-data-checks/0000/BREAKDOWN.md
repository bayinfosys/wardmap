# Breakdown

1. Write etl/check.mjs: load the manifest, then for each ward vintage
   load each authority file and run the checks, collecting failures.
2. Check the overview file against the manifest.
3. Print the report, then the failures, and set the exit code.
4. Wire `check` into etl/run.sh, the Dockerfile's COPY line and the
   `data` target.
5. Run it on the real data; then corrupt a copy (a coordinate in metres,
   a wrong byte count, a duplicated ward) and see each one fail.
6. Update README.md.
