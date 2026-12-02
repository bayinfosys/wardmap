#!/usr/bin/env bash
# Entry point for the build container.
#   run.sh boundaries <vintage>   e.g. boundaries 2022-05
#   run.sh vendor                 copy Leaflet into assets/vendor/
set -euo pipefail
TOOLS="${TOOLS:-$(cd "$(dirname "$0")" && pwd)}"

case "${1:-}" in
  boundaries) shift; exec "$TOOLS/build-boundaries.sh" "$@" ;;
  vendor)     shift; exec "$TOOLS/vendor.sh" "$@" ;;
  *) echo "usage: run.sh boundaries <vintage> | vendor" >&2; exit 2 ;;
esac
