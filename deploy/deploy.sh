#!/usr/bin/env bash
# Build and release a git ref from GitHub on the Lightsail box.
#   deploy/deploy.sh <git-ref> [--refresh-env]
# <git-ref>: a branch (main, v2), tag, or commit SHA that is pushed to GitHub.
# --refresh-env: re-copy the OPENAI_API_KEY line even if the server already has one.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
. "$DIR/lib.sh"
REF="${1:-}"; [ -n "$REF" ] || die "usage: deploy/deploy.sh <git-ref> [--refresh-env]"
[[ "$REF" =~ ^[A-Za-z0-9._/-]+$ ]] || die "bad ref '$REF'"
REFRESH_ENV=0; [ "${2:-}" = --refresh-env ] && REFRESH_ENV=1
[ -f "$SSH_KEY" ] || die "missing $SSH_KEY (run deploy/provision.sh)"

IP="${HOST_IP:-$(static_ip)}"
DOMAIN=$(domain_for "$IP")

# Server-side key: copy ONLY the OPENAI_API_KEY line, never echo it.
if [ "$REFRESH_ENV" = 1 ] || ! rssh "$IP" 'sudo test -s /opt/hi-lite/shared/.env.local'; then
  [ -f "$ENV_SRC" ] || die "missing $ENV_SRC"
  grep -q '^OPENAI_API_KEY=' "$ENV_SRC" || die "no OPENAI_API_KEY line in $ENV_SRC"
  log "uploading OPENAI_API_KEY line to server .env.local"
  grep '^OPENAI_API_KEY=' "$ENV_SRC" | head -n1 | rssh "$IP" \
    "sudo -u hilite sh -c 'umask 077; cat > /opt/hi-lite/shared/.env.local' && sudo chmod 600 /opt/hi-lite/shared/.env.local"
fi

log "deploying '$REF' to $IP"
rssh "$IP" "sudo bash -s -- '$REF'" < "$DIR/remote-deploy.sh"

log "checking https://$DOMAIN/"
code=""
for _ in $(seq 30); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/" || true)
  [ "$code" = 200 ] && break
  sleep 2
done
[ "$code" = 200 ] || die "https://$DOMAIN/ returned '$code'"
api=$(curl -s -o /dev/null -w '%{http_code}' -X POST "https://$DOMAIN/api/llm" -H 'content-type: application/json' -d '{}' || true)
log "live: https://$DOMAIN/  (GET / -> 200, POST /api/llm {} -> $api)"
