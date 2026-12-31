#!/bin/sh
# Looks for secret-shaped strings with gitleaks and fails on a finding.
#   scripts/secrets-scan.sh            every tracked file, as it is on disk
#   scripts/secrets-scan.sh <range>    the commits of a git revision range (used by .githooks/pre-push)
# Never prints a value. Fails when gitleaks is missing, so a push is not waved through unchecked.
set -eu

gitleaks=$(command -v gitleaks 2>/dev/null || true)
for candidate in "$HOME/.local/bin/gitleaks" /opt/homebrew/bin/gitleaks /usr/local/bin/gitleaks; do
  [ -n "$gitleaks" ] && break
  [ -x "$candidate" ] && gitleaks=$candidate
done
if [ -z "$gitleaks" ]; then
  echo "secrets scan: gitleaks is not installed. See https://github.com/gitleaks/gitleaks#installing" >&2
  exit 2
fi

cd "$(git rev-parse --show-toplevel)"
if [ $# -gt 0 ]; then
  exec "$gitleaks" git --redact --no-banner --log-opts="$*" .
fi

copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
git ls-files -z | tar --null -T - -cf - 2>/dev/null | tar -xf - -C "$copy"
"$gitleaks" dir "$copy" --redact --no-banner
