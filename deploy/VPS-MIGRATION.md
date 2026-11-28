# GOLD GAMING — migration from Render to VPS

RC80 is the verified baseline. Keep Neon as the initial database; do not change the database and app hosting simultaneously. Production has a snapshot plus a separately restored branch; this is not yet an independent off-provider backup. Use a direct Neon connection for pg_dump, with TLS.

## Before provisioning
Confirm the quoted VPS plan, sustained CPU, network/fair-use limits, Ubuntu LTS, public IP, SSH access, and renewal price. Do not send database passwords, admin passwords or SSH private keys in chat. Create a domain/subdomain and DNS A record. Use SSH keys; restrict SSH to trusted IPs and allow TCP 80/443, with no public database or Node.js port. Install Docker Engine and Compose v2 from the vendor's official instructions.

## Stage first
1. Clone the private repository via an appropriately scoped deploy key. Check out a verified commit.
2. Copy .env.vps.example to .env.vps and chmod 600. Enter the domain and the restored/test Neon branch connection, not production. Use a new administrator secret. Copy relevant gameplay configuration from Render securely; do not assume default flags match production.
3. Run: docker compose --env-file .env.vps -f compose.vps.yaml config --quiet
4. Run: docker compose --env-file .env.vps -f compose.vps.yaml up -d --build
5. Run `node deploy/smoke-vps.js https://YOUR_DOMAIN` from a machine outside the VPS with Node 22. This verifies HTTPS certificate/health, database readiness, and an anonymous Socket.IO WebSocket handshake without joining or changing game data. Then test login, movement, inventory, reconnect and browser FPS. A successful probe does not prove gameplay, latency under load, or account persistence. Ensure only the proxy has publicly mapped ports. The test branch must never receive production users.
6. Run bash deploy/backup-vps.sh with direct connection settings; retain encrypted off-VPS copies and test restore on a separate PostgreSQL 16 instance. Archive list verification is not a full restore test.

## Cutover
Keep Render stopped, take a fresh production dump and verify it, stop the staging game, switch private .env.vps to production Neon and the correct event flags, then recreate the game service (do not run two writers). Check /health, pilot counts, inventory and actual gameplay. Keep old hosting configuration until cutover acceptance. Never restore over production merely to verify a backup. Do not publish private database dumps or credentials.

## Rollback
Stop the VPS game before starting any previous version. Repoint DNS only after verifying the prior hosting is available; Render is currently suspended, so rollback requires a second functioning host or a verified earlier container on the VPS. Do not roll back database schema without compatibility checks. Keep Neon intact during the first migration.

## Subsequent performance work
Measure VPS tick time, memory, latency, state transfer and browser frame pacing in representative combats. Move PostgreSQL closer to the game server only after profiling and a separate restore rehearsal. Upgrade WebGL rendering in a separate branch; keep Canvas 2D fallback. No original MOD artwork is bundled in the VPS image.
