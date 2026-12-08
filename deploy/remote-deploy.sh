#!/usr/bin/env bash
# Runs ON the server as root (piped by deploy.sh).
#   remote-deploy.sh <git-ref>
# Builds the ref into /opt/hi-lite/releases/<sha>, then atomically repoints
# /opt/hi-lite/current and restarts hi-lite.service. A failed build never touches
# the live release; a failed health check rolls back to the previous one.
set -euo pipefail
REF="${1:?git ref required}"
REPO_URL="https://github.com/Collaboration95/hi-lite.git"
BASE=/opt/hi-lite
KEEP=4
as() { sudo -u hilite -H "$@"; }

cd "$BASE"
[ -f repo/HEAD ] || as git clone --quiet --bare "$REPO_URL" repo
as git -C repo fetch --quiet --prune --force origin '+refs/heads/*:refs/heads/*' '+refs/tags/*:refs/tags/*'
SHA=$(as git -C repo rev-parse --verify --quiet "$REF^{commit}") || { echo "unknown ref '$REF' on GitHub" >&2; exit 1; }
R="$BASE/releases/$SHA"
echo "==> $REF = $SHA"

if [ ! -f "$R/.build-ok" ]; then
  rm -rf "$R"
  as mkdir -p "$R"
  as sh -c "git -C '$BASE/repo' archive '$SHA' | tar -x -C '$R'"
  as ln -sfn "$BASE/shared/.env.local" "$R/.env.local"
  cd "$R"
  echo "==> npm ci"
  as npm ci --no-audit --no-fund --loglevel=error
  echo "==> npm run build"
  as npm run build
  as touch .build-ok
  cd "$BASE"
else
  echo "==> release already built; reusing"
fi

PREV=$(readlink -f "$BASE/current" 2>/dev/null || true)
ln -sfn "$R" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
systemctl restart hi-lite.service

ok=0
for _ in $(seq 30); do
  if curl -fs -o /dev/null http://127.0.0.1:5181/; then ok=1; break; fi
  sleep 1
done
if [ "$ok" != 1 ]; then
  echo "health check failed for $SHA" >&2
  journalctl -u hi-lite.service -n 30 --no-pager >&2 || true
  if [ -n "$PREV" ] && [ "$PREV" != "$R" ] && [ -d "$PREV" ]; then
    echo "rolling back to $PREV" >&2
    ln -sfn "$PREV" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
    systemctl restart hi-lite.service
  fi
  exit 1
fi
echo "$(date -u +%FT%TZ) $REF $SHA" >> "$BASE/deploys.log"
echo "==> live: $SHA"

# Keep the newest $KEEP releases plus current and previous.
cd "$BASE/releases"
ls -1t | tail -n +$((KEEP + 1)) | while read -r old; do
  p="$BASE/releases/$old"
  [ "$p" = "$R" ] || [ "$p" = "$PREV" ] || rm -rf "$p"
done
