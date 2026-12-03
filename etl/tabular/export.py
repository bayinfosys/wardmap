"""Writes every dataset in reference.datasets from gold.dataset_values
to the site, as the files the page loads:

    <site>/<dataset>/<census>/<vintage>.json
    <site>/manifest.json

A dataset file holds the dataset's id, title, source, licence,
census_day and vintage; its measures (id, label, unit, aggregation),
in census-measures.csv order, leaving out the exclude role; the ward
codes, sorted; one array of values per measure, in codes order, null
where gold has no value; and the count of wards expected and of wards
with a value for every measure. The manifest lists each dataset's id,
title, census, vintage and file.

The JSON is ASCII, two-space indented at the top level, with each
array on one line and a final newline, so a rerun on the same inputs
writes the same bytes. Each file is written beside its final name,
then moved into place.

A dataset with no value for any ward is refused with a PipelineError,
and nothing is written: the census downloads are probably missing, and
a file of nulls would replace the published figures.

Python standard library only.
"""
import json
import os

import runner


def _inline(value):
    return json.dumps(value, ensure_ascii=True, separators=(", ", ": "))


def _dataset_text(doc):
    lines = []
    for key, value in doc.items():
        if key == "values":
            inner = [f'    {_inline(k)}: {_inline(v)}' for k, v in value.items()]
            lines.append(f'  {_inline(key)}: {{\n' + ",\n".join(inner) + "\n  }")
        else:
            lines.append(f'  {_inline(key)}: {_inline(value)}')
    return "{\n" + ",\n".join(lines) + "\n}\n"


def _manifest_text(entries):
    if not entries:
        return '{\n  "datasets": []\n}\n'
    inner = [f"    {_inline(e)}" for e in entries]
    return '{\n  "datasets": [\n' + ",\n".join(inner) + "\n  ]\n}\n"


def _rows(conn, sql, params=()):
    cur = conn.execute(sql, params)
    names = [c[0] for c in cur.description]
    return [dict(zip(names, row)) for row in cur.fetchall()]


def _measures(conn, dataset):
    """The dataset's measures in census-measures.csv order, each once,
    with the label and unit of its first row."""
    seen = {}
    for row in _rows(conn, "SELECT measure, label, unit, role FROM reference.census_measures "
                           "WHERE dataset = ? ORDER BY rowid", (dataset,)):
        if row["role"] != "exclude" and row["measure"] not in seen:
            seen[row["measure"]] = {"id": row["measure"], "label": row["label"],
                                    "unit": row["unit"], "aggregation": "sum"}
    return list(seen.values())


def dataset_document(conn, meta):
    """The dataset file's content, as an ordered dict, for one row of
    reference.datasets."""
    measures = _measures(conn, meta["dataset"])
    found = {}
    for row in _rows(conn, "SELECT code, measure, value FROM gold.dataset_values "
                           "WHERE dataset = ? AND vintage = ?", (meta["dataset"], meta["vintage"])):
        found[(row["code"], row["measure"])] = None if row["value"] is None else int(row["value"])
    codes = sorted({code for code, _ in found})
    values = {m["id"]: [found.get((code, m["id"])) for code in codes] for m in measures}
    with_values = sum(1 for i in range(len(codes))
                      if all(values[m["id"]][i] is not None for m in measures))
    return {
        "id": meta["dataset"],
        "title": meta["title"],
        "source": meta["source"],
        "licence": meta["licence"],
        "census_day": meta["census_day"],
        "vintage": meta["vintage"],
        "measures": measures,
        "codes": codes,
        "values": values,
        "wards": {"expected": len(codes), "with_values": with_values},
    }


def _write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    partial = path + ".partial"
    with open(partial, "w", encoding="ascii", newline="\n") as f:
        f.write(text)
    os.replace(partial, path)


def export(conn, site):
    """Write every dataset and the manifest under site; return the
    manifest entries, each with its ward counts."""
    datasets = _rows(conn, "SELECT * FROM reference.datasets ORDER BY dataset, census, vintage")
    docs = []
    for meta in datasets:
        doc = dataset_document(conn, meta)
        if doc["wards"]["with_values"] == 0:
            raise runner.PipelineError(
                f"{meta['dataset']} {meta['census']} {meta['vintage']}: no ward has a value "
                f"(expected {doc['wards']['expected']}); are its census downloads in the source "
                f"folder? Nothing was written")
        docs.append((meta, doc))
    entries = []
    for meta, doc in docs:
        file = f"{meta['dataset']}/{meta['census']}/{meta['vintage']}.json"
        _write(os.path.join(site, file), _dataset_text(doc))
        entries.append({"id": meta["dataset"], "title": meta["title"], "census": meta["census"],
                        "vintage": meta["vintage"], "file": file})
    _write(os.path.join(site, "manifest.json"), _manifest_text(entries))
    return [dict(e, wards=doc["wards"]) for e, (_, doc) in zip(entries, docs)]
