# Breakdown

1. `git mv build/run.sh build/vendor.sh build/package.json
   build/package-lock.json etl/`; `git mv build/build-boundaries.sh
   etl/boundaries.sh`; `git mv build/make-manifest.mjs
   etl/manifest.mjs`; `git mv build/Dockerfile docker/etl.Dockerfile`.
2. Update the file names inside run.sh, boundaries.sh and the
   Dockerfile's COPY line.
3. Update the Makefile: IMAGE, `etl-image` and its `docker build -f
   docker/etl.Dockerfile etl`, the targets that depend on it.
4. Update .gitignore and README.md.
5. Run etl/run.sh boundaries 2022-05 and vendor outside the container
   with the pinned tools, and check the output is unchanged.
