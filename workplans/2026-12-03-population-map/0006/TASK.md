# Check the data and the tests when a patch is applied

`make check` builds the data, runs the tests, and fails when the data
rebuilt from the code under test differs from the git index; workplan
runs it after `wp patch apply` and before `wp merge`, so a failing
patch stops before it is committed.

Effects:

- Makefile: `check` runs `make data`, then `make test`, then fails if
  anything under site/assets/data differs from the index or is
  untracked, listing it with `git status --short` and saying to review
  it, `git add` it and run `make check` again; `check` is in .PHONY and
  the header comment
- workplans/config.toml: `post-patch-apply = "make check"` and
  `pre-merge = "make check"`, in place of `pre-merge = "make test"`
- README.md, Testing: what `make check` does, the two hooks, that a
  hook's output shows only when it fails, the loop (add and show,
  apply, accept), what to do when the check fails on tests or on
  changed data, and that it needs the raw downloads in source/

Depends: 0003
Change: chore
Audience: developers
