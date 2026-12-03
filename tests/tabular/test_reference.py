"""Tests for ingest_reference and ingest_register in
etl/tabular/ingest.py, and for run.build loading both. Each test writes
the small folders it needs in a temporary directory."""
import json
import os
import tempfile
import unittest

import ingest
import run
import runner

HERE = os.path.dirname(os.path.abspath(__file__))
CENSUS = os.path.join(HERE, "fixtures", "census")


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def write_boundaries(root):
    """A manifest naming two authorities of one vintage, three wards."""
    wards = {
        "W06000001": [("W05000002", "Beta"), ("W05000001", "Alpha")],
        "W06000002": [("W05000003", "Gamma, the third")],
    }
    authorities = {}
    for la, rows in wards.items():
        rel = f"wards/2022-05/{la}.json"
        features = [{"type": "Feature",
                     "properties": {"code": code, "name": name, "la_code": la},
                     "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}}
                    for code, name in rows]
        write(os.path.join(root, rel), json.dumps({"type": "FeatureCollection", "features": features}))
        authorities[la] = {"name": la, "file": rel, "bbox": [0, 0, 1, 1], "wards": len(rows), "bytes": 0}
    manifest = {"layers": {"wards": {"label": "Electoral wards", "vintages": {
        "2022-05": {"label": "May 2022", "source": "test", "authorities": authorities}}}}}
    write(os.path.join(root, "manifest.json"), json.dumps(manifest))


class ReferenceTest(unittest.TestCase):

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder = os.path.join(self.tmp.name, "definitions")
        self.conn = runner.connect(["reference"])

    def test_hyphens_become_underscores_and_quoted_commas_stay(self):
        write(os.path.join(self.folder, "census-measures.csv"),
              'dataset,label\npopulation,"Living in households, all"\n\npopulation,Plain\n')
        write(os.path.join(self.folder, "notes.txt"), "not a table\n")
        made = ingest.ingest_reference(self.conn, self.folder)
        self.assertEqual(made, ["reference.census_measures"])
        rows = self.conn.execute(
            "SELECT dataset, label FROM reference.census_measures ORDER BY rowid").fetchall()
        self.assertEqual(rows, [("population", "Living in households, all"), ("population", "Plain")])

    def test_values_are_text(self):
        write(os.path.join(self.folder, "datasets.csv"), "dataset,census\npopulation,2021\n")
        ingest.ingest_reference(self.conn, self.folder)
        self.assertEqual(self.conn.execute(
            "SELECT census, typeof(census) FROM reference.datasets").fetchall(), [("2021", "text")])

    def test_a_short_row_names_the_file_and_line(self):
        write(os.path.join(self.folder, "datasets.csv"), "dataset,census\npopulation,2021\nbroken\n")
        with self.assertRaises(runner.PipelineError) as e:
            ingest.ingest_reference(self.conn, self.folder)
        self.assertIn("datasets.csv line 3", str(e.exception))

    def test_a_header_that_is_not_a_plain_name(self):
        write(os.path.join(self.folder, "datasets.csv"), "data set,census\npopulation,2021\n")
        with self.assertRaises(runner.PipelineError):
            ingest.ingest_reference(self.conn, self.folder)

    def test_missing_folder_loads_nothing(self):
        self.assertEqual(ingest.ingest_reference(self.conn, os.path.join(self.tmp.name, "none")), [])
        self.assertEqual(runner.report(self.conn), [])


class RegisterTest(unittest.TestCase):

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.conn = runner.connect(["ingest"])

    def test_every_ward_sorted_by_vintage_and_code(self):
        root = os.path.join(self.tmp.name, "boundaries")
        write_boundaries(root)
        ingest.ingest_register(self.conn, root)
        self.assertEqual(self.conn.execute("SELECT * FROM ingest.ward_register ORDER BY rowid").fetchall(), [
            ("2022-05", "W05000001", "Alpha", "W06000001"),
            ("2022-05", "W05000002", "Beta", "W06000001"),
            ("2022-05", "W05000003", "Gamma, the third", "W06000002"),
        ])

    def test_no_manifest_gives_an_empty_table(self):
        ingest.ingest_register(self.conn, os.path.join(self.tmp.name, "none"))
        self.assertEqual({e["table"]: e["rows"] for e in runner.report(self.conn)},
                         {"ingest.ward_register": 0})


class BuildTest(unittest.TestCase):

    def test_build_loads_reference_and_register_before_the_layers(self):
        with tempfile.TemporaryDirectory() as tmp:
            definitions = os.path.join(tmp, "definitions")
            boundaries = os.path.join(tmp, "boundaries")
            write(os.path.join(definitions, "datasets.csv"),
                  "dataset,table_id,census,vintage\npopulation,TS001,2021,2022-05\n")
            write(os.path.join(definitions, "census-measures.csv"),
                  "dataset,category,measure,role\npopulation,A,a,total\n")
            write_boundaries(boundaries)
            conn = run.build(CENSUS, definitions=definitions, boundaries=boundaries)
        rows = {e["table"]: e["rows"] for e in runner.report(conn)}
        self.assertEqual(rows["reference.census_measures"], 1)
        self.assertEqual(rows["ingest.ward_register"], 3)
        self.assertIn("bronze.census_cells", rows)
        self.assertEqual(rows["gold.dataset_values"], 3)
        self.assertEqual(runner.layers(conn), ["ingest", "reference", "bronze", "silver", "gold"])


if __name__ == "__main__":
    unittest.main()
