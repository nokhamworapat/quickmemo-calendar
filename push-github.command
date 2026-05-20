#!/bin/zsh

set -euo pipefail

PROJECT_DIR="/Users/worapat.hno/Documents/Codex/2026-05-18/you-are-an-expert-full-stack"
CHECKOUT_DIR="/private/tmp/quickmemo-calendar-checkout"
REMOTE_URL="https://github.com/nokhamworapat/quickmemo-calendar.git"
BRANCH="main"

rm -rf "$CHECKOUT_DIR"

if git ls-remote --exit-code --heads "$REMOTE_URL" "$BRANCH" >/dev/null 2>&1; then
  git clone --branch "$BRANCH" "$REMOTE_URL" "$CHECKOUT_DIR"
else
  git clone "$REMOTE_URL" "$CHECKOUT_DIR"
  cd "$CHECKOUT_DIR"
  git checkout -B "$BRANCH"
fi

rsync -a --delete \
  --exclude=".git" \
  --exclude-from="$PROJECT_DIR/.gitignore" \
  "$PROJECT_DIR"/ "$CHECKOUT_DIR"/

cd "$CHECKOUT_DIR"

git config user.name "worapat"
git config user.email "nokhamworapat@users.noreply.github.com"
git add -A

if git diff --cached --quiet; then
  echo ""
  echo "No changes to push."
  exit 0
fi

git commit -m "Update QuickMemo Calendar app"
git push -u origin "$BRANCH"

echo ""
echo "Pushed to:"
echo "https://github.com/nokhamworapat/quickmemo-calendar"
