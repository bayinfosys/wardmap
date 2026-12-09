#!/usr/bin/env bash
# Entry point for the ETL container.
#   run.sh boundaries <vintage>   e.g. boundaries 2022-05
#   run.sh groups                 check groups/, publish site/assets/data/groups/
#   run.sh check                  read back site/assets/data, check, report
#   run.sh vendor                 copy Leaflet and Bootstrap into site/assets/vendor/
set -euo pipefail
TOOLS="${TOOLS:-$(cd "$(dirname "$0")" && pwd)}"

case "${1:-}" in
  boundaries) shift; exec "$TOOLS/boundaries.sh" "$@" ;;
  groups)     shift; exec node "$TOOLS/groups.mjs" "$@" ;;
  check)      shift; exec node "$TOOLS/check.mjs" "$@" ;;
  vendor)     shift; exec "$TOOLS/vendor.sh" "$@" ;;
  *) echo "usage: run.sh boundaries <vintage> | groups | check | vendor" >&2; exit 2 ;;
esac
