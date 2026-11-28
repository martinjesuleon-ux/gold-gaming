#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
tmp="$(mktemp backups/.gold-XXXXXX)"
trap 'rm -f "$tmp"' EXIT
compose=(docker compose --env-file .env.vps -f compose.vps.yaml --profile maintenance)
"${compose[@]}" run --rm -T dbtools sh -ec 'exec pg_dump --format=custom --no-owner --no-acl "${GG_BACKUP_DATABASE_URL:-$DATABASE_URL}"' > "$tmp"
test -s "$tmp"
"${compose[@]}" run --rm -T dbtools pg_restore --list < "$tmp" > /dev/null
out="backups/gold-gaming-$stamp.dump"
mv "$tmp" "$out"
sha256sum "$out" > "$out.sha256"
printf 'Backup verified (archive list): %s\n' "$out"
