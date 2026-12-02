# Run the tests before every merge

`wp merge` runs `make test` first, and the work this workplan left out
is raised in the backlog.

Effects:

- workplans/config.toml: `pre-merge = "make test"` is set under
  `[hooks]`, no longer a comment
- workplans/BACKLOG.md gains a "Browser tests" item: the render modules
  and the map tested in a headless browser in a container, as
  WORKPLAN.md decision 5 leaves for later
- workplans/BACKLOG.md gains a "Distance at 1 km" item: formatDistance
  shows "1000 m" for 999.5 m up to 1 km, where "1.0 km" is meant
- workplans/PRINCIPLES.md's project list says tests live in tests/,
  never under site/, and run with `make test` in a container
- README.md's Testing section says `wp merge` runs `make test`

Depends: 0002
Change: chore
Audience: developers
