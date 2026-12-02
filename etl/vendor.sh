#!/usr/bin/env bash
# Copies the pinned Leaflet build into site/assets/vendor/leaflet so the
# site loads it from its own origin as an ES module, with no CDN and no bundler.
set -euo pipefail
TOOLS="${TOOLS:-$(cd "$(dirname "$0")" && pwd)}"
SRC="$TOOLS/node_modules/leaflet/dist"
DEST="site/assets/vendor/leaflet"

rm -rf "$DEST"
mkdir -p "$DEST/images"
cp "$SRC/leaflet-src.esm.js" "$SRC/leaflet.css" "$DEST/"
cp "$SRC/images/"*.png "$DEST/images/"
cp "$TOOLS/node_modules/leaflet/LICENSE" "$DEST/LICENSE"
echo "Leaflet $(node -p "require('$TOOLS/node_modules/leaflet/package.json').version") -> $DEST"
