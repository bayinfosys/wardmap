#!/usr/bin/env bash
# Turns one vintage of raw DataMapWales downloads into the files the site
# loads: one GeoJSON file of wards per local authority, a simplified
# authorities overview, and an updated site/assets/data/boundaries/manifest.json.
#
# Input  (not committed, see source/README.md):
#   source/<vintage>/electoral-wards.json     British National Grid (EPSG:27700)
#   source/<vintage>/local-authorities.json   British National Grid (EPSG:27700)
# Output (committed, served by GitHub Pages):
#   site/assets/data/boundaries/wards/<vintage>/<LA code>.json
#   site/assets/data/boundaries/authorities/<vintage>/wales.json
#   site/assets/data/boundaries/manifest.json
set -euo pipefail

VINTAGE="${1:?usage: boundaries.sh <vintage, e.g. 2022-05>}"
TOOLS="${TOOLS:-$(cd "$(dirname "$0")" && pwd)}"
SRC="source/$VINTAGE"
OUT="site/assets/data/boundaries"
WARDS_IN="$SRC/electoral-wards.json"
LA_IN="$SRC/local-authorities.json"

for f in "$WARDS_IN" "$LA_IN"; do
  [ -f "$f" ] || { echo "missing $f - see source/README.md" >&2; exit 1; }
done

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== authorities: overview layer"
mkdir -p "$OUT/authorities/$VINTAGE"
mapshaper -i "$LA_IN" \
  -proj init=EPSG:27700 \
  -each 'code = census_cod; name = name_en.trim(); name_cy = name_cy.trim()' \
  -filter-fields code,name,name_cy \
  -simplify interval=50 keep-shapes \
  -proj wgs84 \
  -o "$OUT/authorities/$VINTAGE/wales.json" format=geojson precision=0.00001

echo "== wards: simplify, reproject"
# - Each ward's authority comes from the name in the source data; a
#   spatial join (inner point in authority) is kept only as a cross-check.
#   The ward file runs to low water but the authority file stops at high
#   water, so some estuary wards have their inner point offshore and get
#   no join - that is expected, a disagreement is not.
# - Simplification runs while units are metres, so interval=1 means no
#   vertex moves more than 1 m. Shared edges are simplified once, so
#   neighbouring wards stay flush (no gaps, no overlaps).
mapshaper -i "$WARDS_IN" \
  -proj init=EPSG:27700 \
  -join "$LA_IN" point-method fields=census_cod \
  -each 'code = census_code; name = name.replace(/ ED(?= \(|$)/, ""); source_la = local_authority; join_la = census_cod' \
  -filter-fields code,name,source_la,join_la \
  -simplify interval=1 keep-shapes \
  -proj wgs84 \
  -o "$TMP/wards.json" format=geojson precision=0.000001

echo "== split by authority, check, write manifest"
# Ward codes are recoded to ONS codes from the hand-written mappings file.
node "$TOOLS/manifest.mjs" "$TMP/wards.json" "$OUT" "$VINTAGE" "$OUT/authorities/$VINTAGE/wales.json" \
  etl/definitions/ward-mappings.csv
