# Breakdown

1. Add the `check` target to the Makefile, after `test`.
2. Set the two hooks in workplans/config.toml.
3. Update README.md, Testing.
4. Run `make check` on a clean tree (passes), with an untracked file
   under site/assets/data (fails, lists it), and with it staged
   (passes).
