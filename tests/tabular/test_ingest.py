"""Tests for etl/tabular/ingest.py, on fixture files in
tests/tabular/fixtures/census/2021/ (see tests/tabular/fixtures/README.md)."""
import os
import shutil
import tempfile
import unittest

import ingest
import runner

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "fixtures", "census")


def fixture(name):
    return os.path.join(ROOT, "2021", name)


class ReadNomisTest(unittest.TestCase):

    def test_ward_file(self):
        f = ingest.read_nomis(fixture("ts054-wd22.csv"))
        self.assertEqual((f["table_id"], f["title"]), ("TS054", "Tenure"))
        self.assertEqual((f["population"], f["units"], f["date"]),
                         ("All households", "Households", "2021"))
        self.assertEqual(f["geography"], "2022 ward")
        self.assertEqual((f["areas"], f["categories"], len(f["cells"])), (3, 3, 9))
        self.assertEqual((f["err_no_title"], f["err_no_header"], f["err_bad_rows"]), (0, 0, 0))
        self.assertEqual(f["cells"][:3], [
            ("Hawarden: Aston", "W05001592", "Total: All households", "1807"),
            ("Hawarden: Aston", "W05001592", "Owned", "1476"),
            ("Hawarden: Aston", "W05001592", "Owned: Owns outright", "901"),
        ])

    def test_labels_are_kept_as_written(self):
        # Normalising ":" and ": " is bronze's job, not ingest's.
        f = ingest.read_nomis(fixture("ts066-wd22.csv"))
        labels = [c[2] for c in f["cells"] if c[1] == "W05001592"]
        self.assertIn("Economically active (excluding full-time students):In employment", labels)
        self.assertIn("Economically active (excluding full-time students): In employment: Employee: Part-time",
                      labels)
        self.assertEqual((f["areas"], f["categories"]), (2, 5))

    def test_local_authority_file(self):
        f = ingest.read_nomis(fixture("ts001-lad.csv"))
        self.assertEqual(f["table_id"], "TS001")
        self.assertEqual(f["geography"], "local authority: district / unitary (as of April 2023)")
        # This download has no "Date :" line; its one column is headed "2021".
        self.assertIsNone(f["date"])
        self.assertEqual(f["cells"], [
            ("Flintshire", "W06000005", "2021", "154965"),
            ("Merthyr Tydfil", "W06000024", "2021", "58839"),
        ])

    def test_bad_row_is_counted_not_loaded(self):
        f = ingest.read_nomis(fixture("ts052-wd22-bad-row.csv"))
        self.assertEqual(f["err_bad_rows"], 1)
        self.assertEqual(f["areas"], 2)
        self.assertEqual(sorted({c[1] for c in f["cells"]}), ["E05013038", "W05001592"])

    def test_no_header(self):
        f = ingest.read_nomis(fixture("ts044-wd22-no-header.csv"))
        self.assertEqual(f["err_no_header"], 1)
        self.assertEqual(f["table_id"], "TS044")
        self.assertEqual((f["areas"], f["cells"]), (0, []))

    def test_no_title(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "x.csv")
            with open(path, "w", encoding="utf-8") as out:
                out.write('"2022 ward","mnemonic","Total"\n\n"A","W05000001",1\n')
            f = ingest.read_nomis(path)
        self.assertEqual((f["err_no_title"], f["table_id"], f["areas"]), (1, None, 1))

    def test_byte_order_mark(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "bom.csv")
            with open(fixture("ts054-wd22.csv"), encoding="utf-8") as src:
                text = src.read()
            with open(path, "w", encoding="utf-8-sig") as out:
                out.write(text)
            with_bom = ingest.read_nomis(path)
        self.assertEqual(with_bom, ingest.read_nomis(fixture("ts054-wd22.csv")))


class IngestCensusTest(unittest.TestCase):

    def setUp(self):
        self.conn = runner.connect(["ingest"])
        ingest.ingest_census(self.conn, ROOT)

    def query(self, sql):
        return self.conn.execute(sql).fetchall()

    def test_one_row_per_file_sorted_by_path(self):
        self.assertEqual(self.query("SELECT file, census, table_id FROM ingest.nomis_files ORDER BY rowid"), [
            ("2021/ts001-lad.csv", "2021", "TS001"),
            ("2021/ts044-wd22-no-header.csv", "2021", "TS044"),
            ("2021/ts052-wd22-bad-row.csv", "2021", "TS052"),
            ("2021/ts054-wd22.csv", "2021", "TS054"),
            ("2021/ts066-wd22.csv", "2021", "TS066"),
        ])

    def test_counts_per_file(self):
        rows = self.query("SELECT file, areas, categories, cells FROM ingest.nomis_files "
                          "WHERE file = '2021/ts054-wd22.csv'")
        self.assertEqual(rows, [("2021/ts054-wd22.csv", "3", "3", "9")])

    def test_one_row_per_area_and_category(self):
        cells = self.query("SELECT COUNT(*) FROM ingest.nomis_cells")[0][0]
        listed = self.query("SELECT SUM(CAST(cells AS INTEGER)) FROM ingest.nomis_files")[0][0]
        self.assertEqual(cells, listed)
        self.assertEqual(self.query(
            "SELECT geography, area_code, category, value FROM ingest.nomis_cells "
            "WHERE file = '2021/ts001-lad.csv' AND area_code = 'W06000005'"),
            [("local authority: district / unitary (as of April 2023)", "W06000005", "2021", "154965")])

    def test_problems_appear_in_the_report(self):
        entry = {e["table"]: e for e in runner.report(self.conn)}["ingest.nomis_files"]
        self.assertEqual(entry["rows"], 5)
        self.assertEqual(entry["errors"], {"err_no_title": 0, "err_no_header": 1, "err_bad_rows": 1})

    def test_missing_root_gives_empty_tables(self):
        conn = runner.connect(["ingest"])
        ingest.ingest_census(conn, os.path.join(ROOT, "no-such-folder"))
        rows = {e["table"]: e["rows"] for e in runner.report(conn)}
        self.assertEqual(rows, {"ingest.nomis_cells": 0, "ingest.nomis_files": 0})

    def test_only_csv_files_in_census_folders(self):
        with tempfile.TemporaryDirectory() as tmp:
            os.makedirs(os.path.join(tmp, "2021"))
            shutil.copy(fixture("ts054-wd22.csv"), os.path.join(tmp, "2021", "ts054.csv"))
            for stray in ("notes.txt", "top-level.csv"):
                with open(os.path.join(tmp, stray if stray.endswith(".csv") else "2021/" + stray), "w") as f:
                    f.write("x\n")
            conn = runner.connect(["ingest"])
            ingest.ingest_census(conn, tmp)
            files = conn.execute("SELECT file FROM ingest.nomis_files").fetchall()
        self.assertEqual(files, [("2021/ts054.csv",)])


if __name__ == "__main__":
    unittest.main()
