"""Tests for etl/tabular/layers/bronze/census_cells.sql and
etl/tabular/run.py, over the fixtures in tests/tabular/fixtures/."""
import io
import os
import re
import sqlite3
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest import mock

import ingest
import run
import runner

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "fixtures", "census")
BRONZE = os.path.join(run.LAYERS_ROOT, "bronze")
# Copies of the two definitions silver needs, and no boundaries: these
# tests are about bronze, and must not depend on the folder they are run
# from, nor on etl/definitions, which the test container does not mount.
DEFINITIONS = os.path.join(HERE, "fixtures", "definitions")
NOWHERE = os.path.join(HERE, "fixtures", "no-such-folder")


def build():
    return run.build(ROOT, definitions=DEFINITIONS, boundaries=NOWHERE)


def bronze_over(cells):
    """Bronze built over ingest.nomis_cells rows given as (category, value)."""
    conn = runner.connect(["ingest", "bronze"])
    rows = [["f.csv", "2021", "TS000", "2022 ward", "A", "W05000001", c, v] for c, v in cells]
    runner.load(conn, "ingest.nomis_cells", ingest.CELL_COLUMNS, rows)
    runner.run_layer(conn, BRONZE, "bronze")
    return conn


class BronzeOverFixturesTest(unittest.TestCase):

    def setUp(self):
        self.conn = build()

    def test_one_row_per_ingested_cell(self):
        counts = {e["table"]: e["rows"] for e in runner.report(self.conn)}
        self.assertEqual(counts["bronze.census_cells"], counts["ingest.nomis_cells"])

    def test_ts066_labels_use_colon_space_only(self):
        labels = [r[0] for r in self.conn.execute(
            "SELECT DISTINCT category FROM bronze.census_cells WHERE table_id = 'TS066'")]
        self.assertEqual(len(labels), 5)
        for label in labels:
            self.assertIsNone(re.search(r":(?! )", label), label)
        self.assertIn("Economically active (excluding full-time students): In employment", labels)

    def test_values_are_integers(self):
        rows = self.conn.execute(
            "SELECT value, typeof(value), err_not_integer, err_negative FROM bronze.census_cells "
            "WHERE table_id = 'TS054' AND area_code = 'W05001592' AND category = 'Owned'").fetchall()
        self.assertEqual(rows, [(1476, "integer", 0, 0)])

    def test_fixtures_have_no_value_errors(self):
        entry = {e["table"]: e for e in runner.report(self.conn)}["bronze.census_cells"]
        self.assertEqual(entry["errors"], {"err_not_integer": 0, "err_negative": 0})


class BronzeValuesTest(unittest.TestCase):

    def test_bad_values(self):
        conn = bronze_over([("A", "12"), ("A", "-3"), ("A", "x"), ("A", ""),
                            ("A", "1.5"), ("A", "--4"), ("A", "-"), ("A", None)])
        rows = conn.execute("SELECT value, err_not_integer, err_negative "
                            "FROM bronze.census_cells ORDER BY rowid").fetchall()
        self.assertEqual(rows, [
            (12, 0, 0),
            (-3, 0, 1),
            (None, 1, 0),
            (None, 1, 0),
            (None, 1, 0),
            (None, 1, 0),
            (None, 1, 0),
            (None, 1, 0),
        ])
        entry = {e["table"]: e for e in runner.report(conn)}["bronze.census_cells"]
        self.assertEqual(entry["errors"], {"err_not_integer": 6, "err_negative": 1})

    def test_labels(self):
        conn = bronze_over([("A:B", "1"), ("A: B", "1"), (" A : B ", "1"), ("A:B: C", "1")])
        labels = [r[0] for r in conn.execute("SELECT category FROM bronze.census_cells ORDER BY rowid")]
        self.assertEqual(labels, ["A: B", "A: B", "A : B", "A: B: C"])


class RunTest(unittest.TestCase):

    def run_main(self, *argv):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = run.main(list(argv) + ["--definitions", DEFINITIONS, "--boundaries", NOWHERE])
        return code, out.getvalue(), err.getvalue()

    def test_report_is_printed(self):
        code, out, _ = self.run_main("--source", ROOT)
        self.assertEqual(code, 0)
        self.assertIn("bronze.census_cells", out)
        self.assertIn("err_not_integer 0", out)

    def test_each_layer_saved_and_replaced(self):
        with tempfile.TemporaryDirectory() as tmp:
            for _ in range(2):
                code, out, _ = self.run_main("--source", ROOT, "--out", tmp)
                self.assertEqual(code, 0)
            self.assertEqual(sorted(os.listdir(tmp)), [
                "bronze.sqlite", "gold.sqlite", "ingest.sqlite", "reference.sqlite", "silver.sqlite"])
            db = sqlite3.connect(os.path.join(tmp, "bronze.sqlite"))
            try:
                saved = db.execute("SELECT COUNT(*) FROM census_cells").fetchone()[0]
            finally:
                db.close()
        cells = build().execute("SELECT COUNT(*) FROM ingest.nomis_cells").fetchone()[0]
        self.assertEqual(saved, cells)

    def test_pipeline_error_exits_non_zero(self):
        broken = mock.patch.object(run.runner, "run_layer",
                                   side_effect=runner.PipelineError("bronze/x.sql: broken"))
        with broken:
            code, out, err = self.run_main("--source", ROOT)
        self.assertEqual(code, 1)
        self.assertIn("bronze/x.sql: broken", err)
        self.assertEqual(out, "")


if __name__ == "__main__":
    unittest.main()
