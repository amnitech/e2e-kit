#!/usr/bin/env bash
# install.sh — make the /deploy-e2e skill available to Claude Code by symlinking it into a
# skills directory. The symlink keeps THIS repo the single source of truth (edits here, used there).
#
# Usage:
#   ./install.sh                 # global: ~/.claude/skills/deploy-e2e
#   ./install.sh <target-repo>   # project: <target-repo>/.claude/skills/deploy-e2e
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$HERE/deploy-e2e"
[ -d "$SRC" ] || { echo "ERROR: $SRC not found — run from the e2e-kit repo root." >&2; exit 1; }

if [ $# -ge 1 ]; then
	DEST_DIR="$1/.claude/skills"
else
	DEST_DIR="$HOME/.claude/skills"
fi
DEST="$DEST_DIR/deploy-e2e"

mkdir -p "$DEST_DIR"
if [ -e "$DEST" ] && [ ! -L "$DEST" ]; then
	echo "ERROR: $DEST exists and is not a symlink — refusing to overwrite a real directory." >&2
	echo "       Move it aside, then re-run." >&2
	exit 1
fi
ln -sfn "$SRC" "$DEST"
echo "Linked: $DEST -> $SRC"
echo "Invoke it inside a target repo (or an audit repo for a blackbox site) with: /deploy-e2e"
