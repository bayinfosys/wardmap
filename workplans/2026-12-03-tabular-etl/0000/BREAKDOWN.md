# Breakdown

1. Write docker/tabular.Dockerfile and the `tabular-image` target;
   build it.
2. Write etl/tabular/runner.py: `connect`, `load`, the reference
   scan and ordering, `run_layer`, `report`, `format_report`.
3. Write tests/tabular/test_runner.py with small layer folders made
   in a temporary directory by each test.
4. Extend the `test` target to run the unittest discovery in the
   tabular image; run `make test` and see both suites pass; break one
   test and see `make test` fail.
5. Add the target to the Makefile header comment.
