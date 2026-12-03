# Run layers of SQL in SQLite with a row and error report

etl/tabular/runner.py runs a pipeline of SQL layers in SQLite and
reports on every table it built. It knows nothing about the census or
wards. It runs in its own container, and its tests run in `make test`.

Effects:

- etl/tabular/runner.py, Python standard library only:
  - `connect(layers)` opens an in-memory SQLite database and attaches
    one in-memory schema per name in `layers` (for example
    `["ingest", "bronze"]`), in that order
  - `load(conn, table, columns, rows)` creates `<layer>.<name>` with
    the given columns, all TEXT, and inserts the rows; it is how
    Python ingest writes its tables
  - `run_layer(conn, folder, layer)` runs every `<name>.sql` in the
    folder as `CREATE TABLE <layer>.<name> AS <select>`, one SELECT
    per file, a trailing semicolon allowed. Files run in dependency
    order, found by matching `<layer>.<table>` names (any attached
    layer) in the SQL with comments removed. A reference to a table
    that is neither built earlier nor in the same folder, or a cycle,
    raises an error naming the files; so does an SQL error, with the
    file name
  - `report(conn)` returns, for every table in every attached schema,
    its row count and, for each column named `err_<reason>`, the
    number of rows where it is non-zero; `format_report` prints it as
    one line per table
- data errors never stop a run; only the pipeline errors above do
- docker/tabular.Dockerfile: python:3.12-slim, nothing installed,
  working directory /work, PYTHONPATH /work/etl/tabular
- Makefile: `tabular-image` builds it as wardmap-tabular with docker/
  as the context; `test` also runs
  `python3 -m unittest discover -s tests/tabular -t tests/tabular`
  in it, after the JS tests, with etl/tabular and tests/tabular
  mounted read-only; the header comment lists the new target
- tests/tabular/test_runner.py covers: dependency order within a
  folder written out of order; a reference to a missing table; a
  cycle; err_ columns counted in the report; a table with no err_
  columns; a rerun on a new connection giving the same report

Depends: none
Change: feat
Audience: developers
