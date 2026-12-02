#!/usr/bin/env bash
# Entry point for the ETL container.
#   run.sh boundaries <vintage>   e.g. boundaries 2022-05
#   run.sh groups                 check etl/definitions/groups.json, copy it
#   run.sh vendor                 copy Leaflet into site/assets/vendor/
set -euo pipefail
TOOLS="${TOOLS:-$(cd "$(dirname "$0")" && pwd)}"

case "${1:-}" in
  boundaries) shift; exec "$TOOLS/boundaries.sh" "$@" ;;
  groups)     shift; exec node "$TOOLS/groups.mjs" "$@" ;;
  vendor)     shift; exec "$TOOLS/vendor.sh" "$@" ;;
  *) echo "usage: run.sh boundaries <vintage> | groups | vendor" >&2; exit 2 ;;
esac
