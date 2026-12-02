# Breakdown

1. Write tests/fixtures/authority.json and check it by eye: every ring
   closed, B's west edge the reverse of A's east edge.
2. Add a small helper in the tests that reads the fixture with
   `node:fs` and prepares it, and a manifest-shaped object with two
   vintages and overlapping authority boxes.
3. Extend tests/core/geometry.test.mjs; write lookup.test.mjs and
   groups.test.mjs.
4. Run `make test`.
