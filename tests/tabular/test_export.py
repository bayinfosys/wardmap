"""Tests for etl/tabular/export.py and run.py --site, over the small
gold table test_silver_gold builds: three register wards, one dataset
of three measures."""
import io
import os
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout

import export
import run
import runner
from test_silver_gold import build, ward_cells

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join("population", "2021", "2022-05.json")

EXPECTED = """{
  "id": "population",
  "title": "Usual residents",
  "source": "ONS",
  "licence": "OGL",
  "census_day": "2021-03-21",
  "vintage": "2022-05",
  "measures": [{"id": "residents", "label": "Usual residents", "unit": "people", "aggregation": "sum"}, \
{"id": "in_households", "label": "In households", "unit": "people", "aggregation": "sum"}, \
{"id": "in_communal", "label": "In communal establishments", "unit": "people", "aggregation": "sum"}],
  "codes": ["W05000001", "W05000002", "W05000003"],
  "values": {
    "residents": [100, 120, 50],
    "in_households": [90, 110, 50],
    "in_communal": [10, 10, 0]
  },
  "wards": {"expected": 3, "with_values": 3}
}
"""

MANIFEST = """{
  "datasets": [
    {"id": "population", "title": "Usual residents", "census": "2021", "vintage": "2022-05", \
"file": "population/2021/2022-05.json"}
  ]
}
"""


def read(path):
    with open(path, "rb") as f:
        return f.read()


def clean():
    # Given out of order, to show the codes are sorted.
    return build(ward_cells("W05000003", total="50", household="50", hall="0", other="0") +
                 ward_cells("W05000001") +
                 ward_cells("W05000002", total="120", household="110"))


class ExportTest(unittest.TestCase):

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.site = self.tmp.name

    def test_dataset_file_bytes(self):
        export.export(clean(), self.site)
        self.assertEqual(read(os.path.join(self.site, FILE)).decode("ascii"), EXPECTED)

    def test_manifest_bytes(self):
        entries = export.export(clean(), self.site)
        self.assertEqual(read(os.path.join(self.site, "manifest.json")).decode("ascii"), MANIFEST)
        self.assertEqual(entries[0]["wards"], {"expected": 3, "with_values": 3})

    def test_rerun_writes_the_same_bytes(self):
        export.export(clean(), self.site)
        first = [read(os.path.join(self.site, FILE)), read(os.path.join(self.site, "manifest.json"))]
        export.export(clean(), self.site)
        again = [read(os.path.join(self.site, FILE)), read(os.path.join(self.site, "manifest.json"))]
        self.assertEqual(first, again)
        self.assertEqual(sorted(os.listdir(os.path.dirname(os.path.join(self.site, FILE)))),
                         ["2022-05.json"])

    def test_missing_ward_is_null(self):
        conn = build(ward_cells("W05000001") + ward_cells("W05000003"))
        doc = export.dataset_document(conn, {
            "dataset": "population", "vintage": "2022-05", "title": "t", "source": "s",
            "licence": "l", "census_day": "d"})
        self.assertEqual(doc["codes"], ["W05000001", "W05000002", "W05000003"])
        self.assertEqual(doc["values"]["residents"], [100, None, 100])
        self.assertEqual(doc["wards"], {"expected": 3, "with_values": 2})

    def test_one_missing_measure_is_not_a_ward_with_values(self):
        conn = build(ward_cells("W05000001", hall="x") + ward_cells("W05000002") +
                     ward_cells("W05000003"))
        export.export(conn, self.site)
        text = read(os.path.join(self.site, FILE)).decode("ascii")
        self.assertIn('"in_communal": [null, 10, 10]', text)
        self.assertIn('"wards": {"expected": 3, "with_values": 2}', text)

    def test_no_values_at_all_is_refused_and_nothing_written(self):
        with self.assertRaises(runner.PipelineError) as caught:
            export.export(build([]), self.site)
        self.assertIn("no ward has a value", str(caught.exception))
        self.assertEqual(os.listdir(self.site), [])


class RunSiteTest(unittest.TestCase):

    def test_site_with_no_census_downloads_fails_and_writes_nothing(self):
        definitions = os.path.join(HERE, "fixtures", "definitions")
        nowhere = os.path.join(HERE, "fixtures", "no-such-folder")
        with tempfile.TemporaryDirectory() as site:
            err = io.StringIO()
            with redirect_stdout(io.StringIO()), redirect_stderr(err):
                code = run.main(["--source", nowhere, "--definitions", definitions,
                                 "--boundaries", nowhere, "--site", site])
            self.assertEqual(code, 1)
            self.assertIn("export refused", err.getvalue())
            self.assertEqual(os.listdir(site), [])


if __name__ == "__main__":
    unittest.main()
