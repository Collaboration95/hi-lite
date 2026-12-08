#!/usr/bin/env bash
# Fails if anything key-shaped is in the build output, tracked files, or git history.
# Prints only file names / commit ids, never the matched value.
set -u
cd "$(dirname "$0")/.."
PAT='(^|[^A-Za-z0-9-])(sk-[A-Za-z0-9_-]{20,}|sk_[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|xi-api-key[^\n]{0,4}[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}))'
fail=0
if [ -d dist ]; then
  hits=$(grep -rlE "$PAT" dist 2>/dev/null || true)
  [ -n "$hits" ] && { echo "KEY PATTERN IN dist:"; echo "$hits"; fail=1; }
fi
hits=$(git grep -lE "$PAT" -- . ':!scripts/check-secrets.sh' 2>/dev/null || true)
[ -n "$hits" ] && { echo "KEY PATTERN IN TRACKED FILES:"; echo "$hits"; fail=1; }
hits=$(git log --all -p --format='commit %h' -- . ':!scripts/check-secrets.sh' | grep -E "^commit |$PAT" | grep -B1 -E "$PAT" | grep '^commit' || true)
[ -n "$hits" ] && { echo "KEY PATTERN IN GIT HISTORY:"; echo "$hits"; fail=1; }
if git ls-files | grep -qE '(^|/)\.env($|\.)' ; then
  git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example$' && { echo "ENV FILE TRACKED"; fail=1; }
fi
# literal values from .env.local, if present (compare without printing)
if [ -f .env.local ]; then
  while IFS='=' read -r k v; do
    [ -z "${v:-}" ] && continue
    v="${v%\"}"; v="${v#\"}"
    if git log --all -p | grep -qF -- "$v"; then echo "VALUE OF $k FOUND IN GIT HISTORY"; fail=1; fi
    if [ -d dist ] && grep -rqF -- "$v" dist; then echo "VALUE OF $k FOUND IN dist"; fail=1; fi
    for d in media shots docs; do [ -d "$d" ] && grep -rqF -- "$v" "$d" && { echo "VALUE OF $k FOUND IN $d"; fail=1; }; done
  done < <(grep -E '^[A-Z_]+=' .env.local)
fi
[ $fail -eq 0 ] && echo "secrets check: clean"
exit $fail
