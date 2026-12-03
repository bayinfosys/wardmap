# Tabular ETL container for wardmap: Python's standard library and
# nothing else, no pip packages. The Makefile mounts what each command
# needs under /work, at the same relative paths as in the repository:
# `make test` mounts etl/tabular and tests/tabular read-only. Modules in
# etl/tabular import each other, and tests import them, by bare name.
FROM python:3.12-slim

WORKDIR /work

# The mounts are read-only, so no bytecode is written.
ENV PYTHONPATH=/work/etl/tabular \
    PYTHONDONTWRITEBYTECODE=1
