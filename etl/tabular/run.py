"""Runs the tabular ETL: ingest the census downloads, build the SQL
layers, print the report, save each layer for inspection, and write
the datasets to the site.

    python3 etl/tabular/run.py [--source source/census] [--out build/tabular]
        [--definitions etl/definitions] [--boundaries site/assets/data/boundaries]
        [--site site/assets/data/datasets]

Before the SQL layers it loads the census downloads, the hand-written
tables in etl/definitions/ (the reference layer) and the ward register
from the committed boundary files.

With --out, each layer is written to <out>/<layer>.sqlite, replacing
the file from any earlier run. Open one with sqlite3, or several
together:

    sqlite3 build/tabular/bronze.sqlite
    sqlite> ATTACH 'build/tabular/ingest.sqlite' AS ingest;

With --site, every dataset in etl/definitions/datasets.csv is written
from gold.dataset_values by export.py, with a manifest.

Data errors are counted in the report and never stop the run; the exit
code is non-zero only when the pipeline itself is broken, or when
export.py refuses a dataset that has no values at all.

Python standard library only.
"""
import argparse
import os
import sys

import export
import ingest
import runner

HERE = os.path.dirname(os.path.abspath(__file__))
LAYERS_ROOT = os.path.join(HERE, "layers")
SQL_LAYERS = ["bronze", "silver", "gold"]
LAYERS = ["ingest", "reference"] + SQL_LAYERS
DEFINITIONS = "etl/definitions"
BOUNDARIES = "site/assets/data/boundaries"


def build(source, layers_root=LAYERS_ROOT, definitions=DEFINITIONS, boundaries=BOUNDARIES):
    """Ingest, reference, register and every SQL layer; returns the
    connection. A layer with no folder, or no .sql files, stays empty."""
    conn = runner.connect(LAYERS)
    ingest.ingest_census(conn, source)
    ingest.ingest_reference(conn, definitions)
    ingest.ingest_register(conn, boundaries)
    for layer in SQL_LAYERS:
        folder = os.path.join(layers_root, layer)
        if os.path.isdir(folder):
            runner.run_layer(conn, folder, layer)
    return conn


def save(conn, out):
    """Write each layer to <out>/<layer>.sqlite, replacing earlier files.
    Each is written beside its final name, then moved into place."""
    os.makedirs(out, exist_ok=True)
    for layer in runner.layers(conn):
        final = os.path.join(out, f"{layer}.sqlite")
        partial = final + ".partial"
        if os.path.exists(partial):
            os.remove(partial)
        conn.execute(f'VACUUM "{layer}" INTO ?', (partial,))
        os.replace(partial, final)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Run the tabular ETL.")
    parser.add_argument("--source", default="source/census",
                        help="folder of census downloads, one subfolder per census")
    parser.add_argument("--out", default=None,
                        help="folder to save each layer to as <layer>.sqlite")
    parser.add_argument("--definitions", default=DEFINITIONS,
                        help="folder of hand-written tables, each <name>.csv")
    parser.add_argument("--boundaries", default=BOUNDARIES,
                        help="folder holding the boundary manifest.json")
    parser.add_argument("--site", default=None,
                        help="folder to write each dataset and its manifest to")
    args = parser.parse_args(argv)
    try:
        conn = build(args.source, definitions=args.definitions, boundaries=args.boundaries)
    except runner.PipelineError as e:
        print(f"pipeline error: {e}", file=sys.stderr)
        return 1
    print(runner.format_report(runner.report(conn)))
    if args.out:
        save(conn, args.out)
        print(f"saved {', '.join(runner.layers(conn))} to {args.out}/")
    if args.site:
        try:
            entries = export.export(conn, args.site)
        except runner.PipelineError as e:
            print(f"export refused: {e}", file=sys.stderr)
            return 1
        for e in entries:
            print(f"wrote {args.site}/{e['file']}: {e['wards']['with_values']} of "
                  f"{e['wards']['expected']} wards with values")
        print(f"wrote {args.site}/manifest.json: {len(entries)} dataset(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
