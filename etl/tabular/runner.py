"""Runs layers of plain SQL in SQLite and reports on what they built.

A layer is a folder of .sql files. Each file holds one SELECT; the
folder is the layer and the file name the table, so bronze/cells.sql
becomes the table bronze.cells. Every layer is its own in-memory SQLite
schema, attached by connect(). Python code writes tables with load();
SQL layers are built by run_layer(); report() counts the rows of every
table and the rows marked by each err_<reason> column.

This module knows nothing about the data it runs over. Data errors are
columns, never exceptions: only a broken pipeline (a missing table, a
cycle, an SQL error, a file that is not one SELECT) raises
PipelineError.

Python standard library only.
"""
import os
import re
import sqlite3

NAME = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
REFERENCE = re.compile(r"\b([A-Za-z_][A-Za-z0-9_]*)\s*\.\s*([A-Za-z_][A-Za-z0-9_]*)\b")
ERR_PREFIX = "err_"


class PipelineError(Exception):
    """The pipeline cannot run: the message names the file or table."""


def _name(value, what):
    if not NAME.match(value):
        raise PipelineError(f"{what} {value!r} is not a plain SQL name")
    return value


def _split_table(table):
    parts = table.split(".")
    if len(parts) != 2:
        raise PipelineError(f"table {table!r} must be written <layer>.<name>")
    return _name(parts[0], "layer"), _name(parts[1], "table")


def layers(conn):
    """The attached layer names, in the order they were attached."""
    return [row[1] for row in conn.execute("PRAGMA database_list")
            if row[1] not in ("main", "temp")]


def tables(conn, layer):
    """The tables in one layer, by name."""
    return [row[0] for row in conn.execute(
        f'SELECT name FROM "{layer}".sqlite_master WHERE type = \'table\' ORDER BY name')]


def connect(layer_names):
    """An in-memory database with one attached in-memory schema per layer."""
    conn = sqlite3.connect(":memory:")
    for layer in layer_names:
        _name(layer, "layer")
        conn.execute(f"ATTACH DATABASE ':memory:' AS \"{layer}\"")
    return conn


def load(conn, table, columns, rows):
    """Create <layer>.<name> with the given columns, all TEXT, and insert
    the rows (sequences in column order). Numbers are stored as text."""
    layer, name = _split_table(table)
    if layer not in layers(conn):
        raise PipelineError(f"{table}: layer {layer!r} is not attached")
    if name in tables(conn, layer):
        raise PipelineError(f"{table} already exists")
    columns = [_name(c, "column") for c in columns]
    if not columns:
        raise PipelineError(f"{table}: no columns")
    cols = ", ".join(f'"{c}" TEXT' for c in columns)
    conn.execute(f'CREATE TABLE "{layer}"."{name}" ({cols})')
    marks = ", ".join("?" for _ in columns)
    conn.executemany(f'INSERT INTO "{layer}"."{name}" VALUES ({marks})',
                     (tuple(row) for row in rows))
    conn.commit()


def _scan(sql):
    """Two copies of the SQL: one with comments removed, to run, and one
    that also blanks string literals and quoted names, to search for
    references and statement ends. Quoted "layer"."table" references are
    therefore not seen; write references unquoted."""
    run, code, i, n = [], [], 0, len(sql)
    while i < n:
        c = sql[i]
        if c == "-" and sql.startswith("--", i):
            j = sql.find("\n", i)
            j = n if j < 0 else j
            run.append(" ")
            code.append(" ")
            i = j
        elif c == "/" and sql.startswith("/*", i):
            j = sql.find("*/", i + 2)
            j = n if j < 0 else j + 2
            run.append(" ")
            code.append(" ")
            i = j
        elif c in "'\"`[":
            close = "]" if c == "[" else c
            j = i + 1
            while j < n:
                if sql[j] == close:
                    if close != "]" and j + 1 < n and sql[j + 1] == close:
                        j += 2
                        continue
                    break
                j += 1
            j = min(j + 1, n)
            run.append(sql[i:j])
            code.append(" " * (j - i))
            i = j
        else:
            run.append(c)
            code.append(c)
            i += 1
    return "".join(run), "".join(code)


def _read_select(path):
    """The SELECT in a file, comments removed, a trailing semicolon
    dropped, and the text searched for references."""
    with open(path, encoding="utf-8") as f:
        run, code = _scan(f.read())
    run, code = run.strip(), code.strip()
    if code.endswith(";"):
        run, code = run[:-1].rstrip(), code[:-1].rstrip()
    if ";" in code:
        raise PipelineError(f"{path}: more than one statement")
    first = code.split(None, 1)[0].upper() if code else ""
    if first not in ("SELECT", "WITH"):
        raise PipelineError(f"{path}: not a SELECT")
    return run, code


def _order(names, depends, folder):
    """Names in dependency order; ties broken by name, so the order is
    the same on every run."""
    remaining = {name: set(depends[name]) for name in names}
    done = []
    while remaining:
        ready = sorted(name for name, deps in remaining.items() if not deps)
        if not ready:
            files = ", ".join(f"{name}.sql" for name in sorted(remaining))
            raise PipelineError(f"{folder}: a cycle among {files}")
        for name in ready:
            done.append(name)
            del remaining[name]
        for deps in remaining.values():
            deps.difference_update(ready)
    return done


def run_layer(conn, folder, layer):
    """Build <layer>.<name> from every <name>.sql in folder, in
    dependency order. Returns the names built, in the order built."""
    if layer not in layers(conn):
        raise PipelineError(f"{folder}: layer {layer!r} is not attached")
    files = sorted(f for f in os.listdir(folder) if f.endswith(".sql"))
    selects, depends = {}, {}
    for filename in files:
        name = _name(filename[:-4], "table")
        selects[name] = _read_select(os.path.join(folder, filename))
    attached = set(layers(conn))
    existing = {l: set(tables(conn, l)) for l in attached}
    for name, (_, code) in selects.items():
        deps = set()
        for ref_layer, ref_table in REFERENCE.findall(code):
            if ref_layer not in attached:
                continue
            if ref_layer == layer and ref_table in selects:
                deps.add(ref_table)
            elif ref_table not in existing[ref_layer]:
                raise PipelineError(
                    f"{os.path.join(folder, name + '.sql')}: {ref_layer}.{ref_table} "
                    f"is neither built earlier nor in {folder}")
        depends[name] = deps
    built = []
    for name in _order(list(selects), depends, folder):
        sql = selects[name][0]
        try:
            conn.execute(f'CREATE TABLE "{layer}"."{name}" AS {sql}')
        except sqlite3.Error as e:
            raise PipelineError(f"{os.path.join(folder, name + '.sql')}: {e}") from e
        built.append(name)
    conn.commit()
    return built


def report(conn):
    """For every table in every layer: its row count, and for each
    err_<reason> column the number of rows where it is set (not null,
    not zero). A list of {"table", "rows", "errors"}, errors keyed by
    column in table order."""
    entries = []
    for layer in layers(conn):
        for name in tables(conn, layer):
            columns = [row[1] for row in conn.execute(f'PRAGMA "{layer}".table_info("{name}")')]
            errs = [c for c in columns if c.startswith(ERR_PREFIX)]
            counts = ["COUNT(*)"] + [
                f'SUM(CASE WHEN COALESCE("{c}", 0) IN (0, \'0\') THEN 0 ELSE 1 END)'
                for c in errs]
            row = conn.execute(f'SELECT {", ".join(counts)} FROM "{layer}"."{name}"').fetchone()
            entries.append({
                "table": f"{layer}.{name}",
                "rows": row[0],
                "errors": {c: (row[i + 1] or 0) for i, c in enumerate(errs)},
            })
    return entries


def format_report(entries):
    """The report as text, one line per table, for printing."""
    width = max((len(e["table"]) for e in entries), default=0)
    lines = []
    for e in entries:
        line = f"{e['table']:<{width}}  {e['rows']:>10,} rows"
        for column, count in e["errors"].items():
            line += f"  {column} {count:,}"
        lines.append(line)
    return "\n".join(lines)
