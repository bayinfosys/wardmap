#!/usr/bin/env bash
# Copies the pinned Leaflet build into site/assets/vendor/leaflet, and the
# pinned Bootstrap stylesheet into site/assets/vendor/bootstrap, so the site
# loads both from its own origin, with no CDN and no bundler. A request to a
# CDN can carry and set cookies; a file from the site's own origin cannot
# add any (workplans/PRINCIPLES.md).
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

BS_SRC="$TOOLS/node_modules/bootstrap"
BS_DEST="site/assets/vendor/bootstrap"
rm -rf "$BS_DEST"
mkdir -p "$BS_DEST"
cp "$BS_SRC/dist/css/bootstrap.min.css" "$BS_SRC/LICENSE" "$BS_DEST/"
echo "Bootstrap $(node -p "require('$BS_SRC/package.json').version") -> $BS_DEST"
