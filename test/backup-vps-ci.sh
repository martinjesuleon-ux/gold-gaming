#!/usr/bin/env bash
set -euo pipefail
# Isolated CI fixture only. Does not read production credentials or contact production.
test "${GITHUB_ACTIONS:-}" = true
root="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
export COMPOSE_PROJECT_NAME="ggbackupci${GITHUB_RUN_ID:?}${GITHUB_RUN_ATTEMPT:?}"
pg="${COMPOSE_PROJECT_NAME}-postgres"
cd "$work"
mkdir deploy
cp "$root/compose.vps.yaml" .
cp "$root/deploy/backup-vps.sh" "$root/deploy/Caddyfile" deploy/
cat > .env.vps <<EOF
GG_DOMAIN=game.example.invalid
DATABASE_URL=postgresql://gg_test:gg_ci_only@$pg:5432/gg_test
GG_BACKUP_DATABASE_URL=
ADMIN_PASSWORD=ci-only
EOF
compose=(docker compose --env-file .env.vps -f compose.vps.yaml --profile maintenance)
cleanup(){
 docker rm -f "$pg" >/dev/null 2>&1 || true
 "${compose[@]}" down --remove-orphans --volumes >/dev/null 2>&1 || true
 cd /
 rm -rf "$work"
}
trap cleanup EXIT
# Create the project's default network without starting game or proxy.
"${compose[@]}" run --rm -T dbtools true
docker run -d --name "$pg" --network "${COMPOSE_PROJECT_NAME}_default" \
 -e POSTGRES_USER=gg_test -e POSTGRES_PASSWORD=gg_ci_only -e POSTGRES_DB=gg_test postgres:16-bookworm >/dev/null
for i in $(seq 1 60); do
 if docker exec "$pg" pg_isready -h 127.0.0.1 -U gg_test -d gg_test >/dev/null 2>&1; then break; fi
 sleep 1
done
docker exec "$pg" pg_isready -h 127.0.0.1 -U gg_test -d gg_test
docker exec -i "$pg" psql -U gg_test -d gg_test -v ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE accounts(id uuid PRIMARY KEY, username text UNIQUE NOT NULL);
CREATE TABLE player_progress(account_id uuid PRIMARY KEY REFERENCES accounts(id), credits bigint NOT NULL, config jsonb NOT NULL);
INSERT INTO accounts VALUES ('11111111-1111-4111-8111-111111111111','CI Pilot');
INSERT INTO player_progress VALUES ('11111111-1111-4111-8111-111111111111',9876543210,'{"ship":"goliath","ammo":12000}');
CREATE DATABASE gg_restore OWNER gg_test;
SQL
bash deploy/backup-vps.sh
shopt -s nullglob
archives=(backups/*.dump)
test "${#archives[@]}" -eq 1
archive="${archives[0]}"
sha256sum -c "$archive.sha256"
test "$(stat -c '%a' "$archive")" = 600
"${compose[@]}" run --rm -T dbtools pg_restore --exit-on-error --no-owner --no-acl \
 -d "postgresql://gg_test:gg_ci_only@$pg:5432/gg_restore" < "$archive"
sql="SELECT a.username||'|'||p.credits||'|'||(p.config->>'ship')||'|'||(p.config->>'ammo') FROM accounts a JOIN player_progress p ON p.account_id=a.id"
for database in gg_test gg_restore; do
 result="$(docker exec "$pg" psql -U gg_test -d "$database" -At -v ON_ERROR_STOP=1 -c "$sql")"
 test "$result" = 'CI Pilot|9876543210|goliath|12000'
done
# Check the restored foreign key remains present and rejects orphan rows.
if docker exec "$pg" psql -U gg_test -d gg_restore -v ON_ERROR_STOP=1 -c "INSERT INTO player_progress VALUES ('22222222-2222-4222-8222-222222222222',0,'{}')" >/dev/null 2>&1; then
 echo 'Restored foreign key did not reject orphan row' >&2
 exit 1
fi
printf 'PASS: disposable VPS backup restored; SHA256, private permissions, data and foreign key verified.\n'
