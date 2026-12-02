# Test container for wardmap: Node's built-in test runner and nothing
# else, no npm packages. `make test` mounts site/assets/js and tests/
# read-only under /work, at the same relative paths as in the
# repository, so tests import the modules as ../../site/assets/js/...
FROM node:22-slim

WORKDIR /work

# A run that finds no test files fails, so a missing mount cannot pass.
ENTRYPOINT ["sh", "-c", "if [ -z \"$(find tests -name '*.test.mjs' 2>/dev/null)\" ]; then echo 'no tests found under tests/' >&2; exit 1; fi; exec node --test 'tests/**/*.test.mjs'"]
