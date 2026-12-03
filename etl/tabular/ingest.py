"""Reads Nomis web-query CSV downloads into long ingest tables.

A Nomis download holds a title line ("TS054 - Tenure"), a copyright
line, metadata lines ("Population :", "Units :", "Date :"), a header row
whose second cell is "mnemonic" and whose first names the geography
("2022 ward"), a blank line, one row per area (name, code, one count per
category), and a footer of notes whose first cell is empty.

Each file becomes one row of ingest.nomis_files and one row of
ingest.nomis_cells per area and category. A file that does not fit the
layout is still recorded: its problems are err_ columns, never
exceptions. Values stay as the text in the file.

Two more inputs, written by people or by the geometry ETL rather than
downloaded: ingest_reference() loads the hand-written tables in
etl/definitions/*.csv into the reference layer, and ingest_register()
reads every ward's code, name and authority from the committed
boundary files into ingest.ward_register, without their geometry.

Python standard library only.
"""
import csv
import json
import os
import re

import runner

TITLE = re.compile(r"^\s*([A-Z]{2}\d+[A-Z]*)\s+-\s+(.+?)\s*$")
METADATA = ("population", "units", "date")

FILE_COLUMNS = ["file", "census", "table_id", "title", "population", "units",
                "date", "geography", "areas", "categories", "cells",
                "err_no_title", "err_no_header", "err_bad_rows"]
CELL_COLUMNS = ["file", "census", "table_id", "geography", "area_name",
                "area_code", "category", "value"]
REGISTER_COLUMNS = ["vintage", "code", "name", "la_code"]


def _blank(row):
    return all(not cell.strip() for cell in row)


def read_nomis(path):
    """One Nomis file: a dict of its metadata and problem counts, with
    its cells as (area_name, area_code, category, value) tuples under
    "cells"."""
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.reader(f))

    meta = {"table_id": None, "title": None, "population": None,
            "units": None, "date": None, "geography": None}
    header = None
    position = 0
    for position, row in enumerate(rows):
        if len(row) > 1 and row[1].strip() == "mnemonic":
            header = row
            break
        cells = [c for c in row if c.strip()]
        if meta["table_id"] is None and len(cells) == 1:
            m = TITLE.match(cells[0])
            if m:
                meta["table_id"], meta["title"] = m.group(1), m.group(2)
                continue
        if len(row) >= 2 and row[0].strip().endswith(":"):
            key = row[0].strip().rstrip(":").strip().lower()
            if key in METADATA:
                meta[key] = row[1].strip()

    cells, areas, bad = [], 0, 0
    categories = []
    if header is not None:
        meta["geography"] = header[0].strip()
        categories = header[2:]
        in_footer = False
        for row in rows[position + 1:]:
            if not row or _blank(row):
                continue
            is_data = len(row) == len(header) and row[1].strip() != ""
            if is_data and not in_footer:
                areas += 1
                for category, value in zip(categories, row[2:]):
                    cells.append((row[0], row[1], category, value))
            elif not row[0].strip() and areas:
                in_footer = True
            else:
                bad += 1

    return dict(meta,
                areas=areas,
                categories=len(categories),
                cells=cells,
                err_no_title=int(meta["table_id"] is None),
                err_no_header=int(header is None),
                err_bad_rows=bad)


def census_files(root):
    """Every <root>/<census>/*.csv as (census, path relative to root),
    sorted by path."""
    found = []
    if not os.path.isdir(root):
        return found
    for census in sorted(os.listdir(root)):
        folder = os.path.join(root, census)
        if not os.path.isdir(folder):
            continue
        for name in sorted(os.listdir(folder)):
            if name.endswith(".csv") and os.path.isfile(os.path.join(folder, name)):
                found.append((census, f"{census}/{name}"))
    return found


def ingest_census(conn, root):
    """Load every census download under root into ingest.nomis_files and
    ingest.nomis_cells. Both tables are made even when there are no
    files, so later layers can refer to them. Returns the files' rows."""
    file_rows, cell_rows = [], []
    for census, rel in census_files(root):
        parsed = read_nomis(os.path.join(root, rel))
        file_rows.append([rel, census, parsed["table_id"], parsed["title"],
                          parsed["population"], parsed["units"], parsed["date"],
                          parsed["geography"], parsed["areas"],
                          parsed["categories"], len(parsed["cells"]),
                          parsed["err_no_title"], parsed["err_no_header"],
                          parsed["err_bad_rows"]])
        for area_name, area_code, category, value in parsed["cells"]:
            cell_rows.append([rel, census, parsed["table_id"], parsed["geography"],
                              area_name, area_code, category, value])
    runner.load(conn, "ingest.nomis_files", FILE_COLUMNS, file_rows)
    runner.load(conn, "ingest.nomis_cells", CELL_COLUMNS, cell_rows)
    return file_rows


def ingest_reference(conn, folder):
    """Load every <folder>/*.csv into reference.<name>, hyphens in the
    file name written as underscores: the header row names the columns,
    every value is text. A missing folder loads nothing. A row with the
    wrong number of fields is a broken input, not data: it raises
    PipelineError naming the file and line. Returns the tables made."""
    made = []
    if not os.path.isdir(folder):
        return made
    for filename in sorted(os.listdir(folder)):
        path = os.path.join(folder, filename)
        if not filename.endswith(".csv") or not os.path.isfile(path):
            continue
        with open(path, encoding="utf-8-sig", newline="") as f:
            rows = list(csv.reader(f))
        if not rows:
            raise runner.PipelineError(f"{path}: empty, no header row")
        header, records = rows[0], []
        for line, row in enumerate(rows[1:], start=2):
            if not row or _blank(row):
                continue
            if len(row) != len(header):
                raise runner.PipelineError(
                    f"{path} line {line}: {len(row)} fields, header has {len(header)}")
            records.append(row)
        table = "reference." + filename[:-4].replace("-", "_")
        runner.load(conn, table, header, records)
        made.append(table)
    return made


def ingest_register(conn, boundaries):
    """Load ingest.ward_register (vintage, code, name, la_code) from the
    ward files listed in <boundaries>/manifest.json, properties only,
    sorted by vintage and code. With no manifest the table is made empty,
    so later layers can still refer to it."""
    rows = []
    manifest_path = os.path.join(boundaries, "manifest.json")
    if os.path.isfile(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            manifest = json.load(f)
        wards = manifest.get("layers", {}).get("wards", {}).get("vintages", {})
        for vintage, entry in wards.items():
            for info in entry.get("authorities", {}).values():
                with open(os.path.join(boundaries, info["file"]), encoding="utf-8") as f:
                    features = json.load(f)["features"]
                for feature in features:
                    p = feature["properties"]
                    rows.append([vintage, p["code"], p["name"], p["la_code"]])
    rows.sort(key=lambda r: (r[0], r[1]))
    runner.load(conn, "ingest.ward_register", REGISTER_COLUMNS, rows)
    return rows
