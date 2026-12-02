# Breakdown

1. Write docker/test.Dockerfile with a shell entry point that checks
   `find tests -name '*.test.mjs'` finds something, then execs
   `node --test "tests/**/*.test.mjs"`.
2. Add `test-image` and `test` to the Makefile, and to its header
   comment and `.PHONY`.
3. Write tests/core/geometry.test.mjs with the bbox tests, using
   `node:test` and `node:assert/strict`.
4. Run `make test`; then run it with tests/ empty and see it fail.
5. Add the Testing section and the Layout lines to README.md.
