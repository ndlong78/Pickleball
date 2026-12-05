#!/usr/bin/env bash
# Capacity report for the Supabase Free plan (plan G6, docs/ACCOUNT_OPERATIONS.md §5). Read-only, aggregates only.
# Input: CAPACITY_DB_URL (a Postgres URI). Uses Docker postgres:17 for psql like backup_db.sh; CAPACITY_PG_DOCKER=0
# uses the local psql. Writes the report to stdout and, on GitHub Actions, to the job summary with ::warning::.
# CAPACITY_PUBLIC=1 (set in the workflows; their logs are public): usage bands only, no counts or sizes.
set -euo pipefail
: "${CAPACITY_DB_URL:?CAPACITY_DB_URL missing}"
here="$(cd "$(dirname "$0")" && pwd)"
if [ "${CAPACITY_PG_DOCKER:-1}" = 0 ]; then
  out="$(psql "$CAPACITY_DB_URL" -X -At -F '|' -v ON_ERROR_STOP=1 -f "$here/db_capacity.sql")"
else
  out="$(docker run --rm --network host -e CAPACITY_DB_URL -v "$here:/s:ro" postgres:17 sh -c 'psql "$CAPACITY_DB_URL" -X -At -F "|" -v ON_ERROR_STOP=1 -f /s/db_capacity.sql')"
fi
args=(); [ "${CAPACITY_PUBLIC:-0}" = 1 ] && args+=(--public)
printf '%s\n' "$out" | node "$here/db-capacity.cjs" "${args[@]}"
