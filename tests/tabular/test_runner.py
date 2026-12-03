"""Tests for etl/tabular/runner.py. Each test writes its own small layer
folder in a temporary directory."""
import os
import tempfile
import unittest

import runner


def write_layer(root, files):
    """Write {name: sql} as <root>/<name>.sql and return root."""
    os.makedirs(root, exist_ok=True)
    for name, sql in files.items():
        with open(os.path.join(root, name + ".sql"), "w", encoding="utf-8") as f:
            f.write(sql)
    return root


def source_rows():
    return [("a", "1", "0"), ("b", "2", "1"), ("c", "x", None)]


class RunnerTest(unittest.TestCase):

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def folder(self, files):
        return write_layer(os.path.join(self.tmp.name, "bronze"), files)

    def pipeline(self, files):
        conn = runner.connect(["ingest", "bronze"])
        runner.load(conn, "ingest.src", ["name", "value", "flag"], source_rows())
        built = runner.run_layer(conn, self.folder(files), "bronze")
        return conn, built

    def test_load_stores_text(self):
        conn = runner.connect(["ingest"])
        runner.load(conn, "ingest.t", ["n"], [(5,), (None,)])
        rows = conn.execute("SELECT n, typeof(n) FROM ingest.t ORDER BY rowid").fetchall()
        self.assertEqual(rows, [("5", "text"), (None, "null")])

    def test_files_written_out_of_order_run_in_dependency_order(self):
        # a.sql sorts first but reads the table b.sql builds
        conn, built = self.pipeline({
            "a": "SELECT name FROM bronze.b WHERE value > 1;\n",
            "b": "SELECT name, CAST(value AS INTEGER) AS value FROM ingest.src",
        })
        self.assertEqual(built, ["b", "a"])
        self.assertEqual(conn.execute("SELECT name FROM bronze.a").fetchall(), [("b",)])

    def test_reference_to_missing_table(self):
        with self.assertRaises(runner.PipelineError) as e:
            self.pipeline({"a": "SELECT * FROM ingest.nothing"})
        self.assertIn("a.sql", str(e.exception))
        self.assertIn("ingest.nothing", str(e.exception))

    def test_reference_in_a_comment_is_ignored(self):
        conn, built = self.pipeline({
            "a": "-- once read ingest.nothing\nSELECT * FROM ingest.src /* not bronze.z */",
        })
        self.assertEqual(built, ["a"])

    def test_cycle(self):
        with self.assertRaises(runner.PipelineError) as e:
            self.pipeline({
                "a": "SELECT * FROM bronze.b",
                "b": "SELECT * FROM bronze.a",
            })
        self.assertIn("cycle", str(e.exception))
        self.assertIn("a.sql", str(e.exception))
        self.assertIn("b.sql", str(e.exception))

    def test_sql_error_names_the_file(self):
        with self.assertRaises(runner.PipelineError) as e:
            self.pipeline({"broken": "SELECT no_such_column FROM ingest.src"})
        self.assertIn("broken.sql", str(e.exception))

    def test_more_than_one_statement(self):
        with self.assertRaises(runner.PipelineError):
            self.pipeline({"two": "SELECT 1; SELECT 2;"})

    def test_err_columns_counted_in_report(self):
        conn, _ = self.pipeline({
            "checked": """
                SELECT name,
                       CASE WHEN value GLOB '[0-9]*' THEN 0 ELSE 1 END AS err_not_number,
                       flag AS err_flagged
                FROM ingest.src
            """,
        })
        entries = {e["table"]: e for e in runner.report(conn)}
        self.assertEqual(entries["bronze.checked"]["rows"], 3)
        # err_not_number: only "x"; err_flagged: "1" set, "0" and null not
        self.assertEqual(entries["bronze.checked"]["errors"],
                         {"err_not_number": 1, "err_flagged": 1})

    def test_table_without_err_columns(self):
        conn, _ = self.pipeline({"plain": "SELECT name FROM ingest.src"})
        entries = {e["table"]: e for e in runner.report(conn)}
        self.assertEqual(entries["bronze.plain"], {"table": "bronze.plain", "rows": 3, "errors": {}})
        self.assertEqual(entries["ingest.src"]["rows"], 3)

    def test_rerun_on_a_new_connection_gives_the_same_report(self):
        files = {
            "a": "SELECT name, flag AS err_flagged FROM bronze.b",
            "b": "SELECT * FROM ingest.src",
        }
        first, _ = self.pipeline(files)
        second, _ = self.pipeline(files)
        self.assertEqual(runner.report(first), runner.report(second))
        self.assertEqual(runner.format_report(runner.report(first)),
                         runner.format_report(runner.report(second)))

    def test_format_report_one_line_per_table(self):
        conn, _ = self.pipeline({"a": "SELECT name, flag AS err_flagged FROM ingest.src"})
        lines = runner.format_report(runner.report(conn)).splitlines()
        self.assertEqual(len(lines), 2)
        self.assertTrue(lines[0].startswith("ingest.src"))
        self.assertIn("err_flagged 1", lines[1])


if __name__ == "__main__":
    unittest.main()
