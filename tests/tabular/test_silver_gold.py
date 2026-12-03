"""Tests for the silver and gold layers in etl/tabular/layers/, over
ingest and reference tables each test loads by hand: three register
wards, one dataset of three measures, and the cells each case needs."""
import os
import unittest

import ingest
import run
import runner

DATASETS = [["population", "TS001", "2021", "2022-05", "Usual residents", "ONS", "OGL", "2021-03-21"]]
MEASURES = [
    ["population", "Total", "residents", "Usual residents", "people", "total"],
    ["population", "Household", "in_households", "In households", "people", "part"],
    ["population", "Communal: hall", "in_communal", "In communal establishments", "people", "part"],
    ["population", "Communal: other", "in_communal", "In communal establishments", "people", "part"],
    ["population", "Total, again", "residents_copy", "A regrouping", "people", "exclude"],
]
REGISTER = [["2022-05", "W05000001", "One", "W06000001"],
            ["2022-05", "W05000002", "Two", "W06000001"],
            ["2022-05", "W05000003", "Three", "W06000002"]]


def ward_cells(code, total="100", household="90", hall="6", other="4", file="2021/ts001.csv"):
    """The five categories of one ward, as ingest writes them."""
    return [[file, "2021", "TS001", "2022 ward", "Ward " + code, code, category, value]
            for category, value in [("Total", total), ("Household", household),
                                    ("Communal: hall", hall), ("Communal: other", other),
                                    ("Total, again", total)]]


def build(cells, register=REGISTER):
    conn = runner.connect(run.LAYERS)
    runner.load(conn, "ingest.nomis_cells", ingest.CELL_COLUMNS, cells)
    runner.load(conn, "ingest.ward_register", ingest.REGISTER_COLUMNS, register)
    runner.load(conn, "reference.datasets",
                ["dataset", "table_id", "census", "vintage", "title", "source", "licence", "census_day"],
                DATASETS)
    runner.load(conn, "reference.census_measures",
                ["dataset", "category", "measure", "label", "unit", "role"], MEASURES)
    for layer in run.SQL_LAYERS:
        runner.run_layer(conn, os.path.join(run.LAYERS_ROOT, layer), layer)
    return conn


def errors(conn, table):
    return {e["table"]: e for e in runner.report(conn)}[table]["errors"]


def gold(conn, code):
    return dict(conn.execute(
        "SELECT measure, value FROM gold.dataset_values WHERE code = ?", (code,)).fetchall())


class CleanTest(unittest.TestCase):

    def setUp(self):
        self.conn = build(ward_cells("W05000001") + ward_cells("W05000002") +
                          ward_cells("W05000003", total="50", household="50", hall="0", other="0"))

    def test_every_ward_has_every_measure(self):
        entry = {e["table"]: e for e in runner.report(self.conn)}["gold.dataset_values"]
        self.assertEqual(entry["rows"], 9)
        self.assertEqual(entry["errors"], {"err_missing": 0})

    def test_categories_sum_into_their_measure_and_exclude_is_left_out(self):
        self.assertEqual(gold(self.conn, "W05000001"),
                         {"residents": 100, "in_households": 90, "in_communal": 10})

    def test_no_classifier_fires(self):
        self.assertEqual(errors(self.conn, "silver.census_cells"), {
            "err_unknown_category": 0, "err_duplicate": 0,
            "err_not_in_register": 0, "err_value": 0})

    def test_other_geographies_and_england_are_not_selected(self):
        extra = [["2021/la.csv", "2021", "TS001", "local authority", "Somewhere", "W06000001", "Total", "200"],
                 ["2021/ts001.csv", "2021", "TS001", "2022 ward", "English", "E05000001", "Total", "70"]]
        conn = build(ward_cells("W05000001") + extra)
        codes = {r[0] for r in conn.execute("SELECT area_code FROM silver.census_cells")}
        self.assertEqual(codes, {"W05000001"})


class ErrorsTest(unittest.TestCase):

    def test_unknown_category(self):
        cells = ward_cells("W05000001") + [
            ["2021/ts001.csv", "2021", "TS001", "2022 ward", "One", "W05000001", "2021", "100"]]
        conn = build(cells)
        self.assertEqual(errors(conn, "silver.census_cells")["err_unknown_category"], 1)
        self.assertEqual(gold(conn, "W05000001")["residents"], 100)

    def test_duplicate_file_leaves_the_ward_missing(self):
        conn = build(ward_cells("W05000001") + ward_cells("W05000001", file="2021/ts001-again.csv") +
                     ward_cells("W05000002") + ward_cells("W05000003"))
        self.assertEqual(errors(conn, "silver.census_cells")["err_duplicate"], 10)
        self.assertEqual(gold(conn, "W05000001"),
                         {"residents": None, "in_households": None, "in_communal": None})
        self.assertEqual(errors(conn, "gold.dataset_values")["err_missing"], 3)

    def test_ward_not_in_register(self):
        conn = build(ward_cells("W05000001") + ward_cells("W05000009"))
        self.assertEqual(errors(conn, "silver.census_cells")["err_not_in_register"], 5)
        codes = {r[0] for r in conn.execute("SELECT code FROM gold.dataset_values")}
        self.assertNotIn("W05000009", codes)

    def test_missing_ward_is_null_in_gold(self):
        conn = build(ward_cells("W05000001") + ward_cells("W05000002"))
        self.assertEqual(gold(conn, "W05000003"),
                         {"residents": None, "in_households": None, "in_communal": None})
        self.assertEqual(errors(conn, "gold.dataset_values")["err_missing"], 3)

    def test_bad_value_leaves_only_its_measure_missing(self):
        conn = build(ward_cells("W05000001", household="x") + ward_cells("W05000002") +
                     ward_cells("W05000003"))
        self.assertEqual(errors(conn, "silver.census_cells")["err_value"], 1)
        self.assertEqual(gold(conn, "W05000001"),
                         {"residents": 100, "in_households": None, "in_communal": 10})
        self.assertEqual(errors(conn, "gold.dataset_values")["err_missing"], 1)

    def test_bad_value_in_one_category_is_not_a_part_sum(self):
        conn = build(ward_cells("W05000001", hall="-6") + ward_cells("W05000002") +
                     ward_cells("W05000003"))
        self.assertEqual(errors(conn, "silver.census_cells")["err_value"], 1)
        self.assertEqual(gold(conn, "W05000001"),
                         {"residents": 100, "in_households": 90, "in_communal": None})


if __name__ == "__main__":
    unittest.main()
