# Split build/ into etl/ and docker/

The data pipeline and the Leaflet copy move from build/ to etl/; the
Dockerfile moves to docker/etl.Dockerfile. build/ is gone.

Effects:

- etl/run.sh (entry point: `boundaries <vintage>`, `vendor`),
  etl/boundaries.sh, etl/manifest.mjs, etl/vendor.sh,
  etl/package.json and etl/package-lock.json
- docker/etl.Dockerfile, built with etl/ as its context; it copies the
  scripts and package files from there, as build/Dockerfile did
- Makefile: `etl-image` builds it; `data` and `vendor` depend on
  `etl-image`; the image is named wardmap-etl
- .gitignore ignores etl/node_modules/ in place of build/node_modules/
- comments and messages in the scripts name etl/ and their new file
  names
- README.md's Layout and Building the data sections describe etl/ and
  docker/

Depends: 0000
Change: refactor
Audience: developers
Breaking: `make image` is now `make etl-image`
