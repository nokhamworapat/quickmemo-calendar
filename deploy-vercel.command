#!/bin/zsh

set -euo pipefail

cd "$(dirname "$0")"

find_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi

  for candidate in \
    "/opt/homebrew/bin/node" \
    "/usr/local/bin/node" \
    "/Applications/Codex.app/Contents/Resources/node"; do
    if [ -x "$candidate" ]; then
      echo "$candidate"
      return 0
    fi
  done

  return 1
}

NODE_BIN="$(find_node || true)"

if [ -z "$NODE_BIN" ]; then
  echo "Node.js is required."
  open "https://nodejs.org/en/download"
  read "reply?Install Node.js LTS, then press Enter to close this window."
  exit 1
fi

NODE_DIR="$(dirname "$NODE_BIN")"
export PATH="$NODE_DIR:$PATH"

PNPM="$PWD/.tools/package/bin/pnpm.mjs"

if [ ! -f "$PNPM" ]; then
  echo "Project-local pnpm was not found."
  echo "Install Node.js, then run: npm install"
  read "reply?Press Enter to close."
  exit 1
fi

if [ ! -d "$PWD/node_modules" ]; then
  "$NODE_BIN" "$PNPM" install
fi

SECRET="$("$NODE_BIN" -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")"

echo ""
echo "QuickMemo HTTPS PWA deploy helper"
echo "---------------------------------"
echo ""
echo "This app now needs a managed Postgres database before production deploy."
echo "Recommended: create Prisma Postgres from the Vercel Marketplace."
echo ""
echo "1) Open Vercel Marketplace and create/connect Prisma Postgres:"
echo "   https://vercel.com/marketplace/prisma/prisma-postgres"
echo ""
echo "2) Copy the DATABASE_URL connection string from the database."
echo ""
echo "3) In Vercel Project Settings -> Environment Variables, add:"
echo ""
echo "   DATABASE_URL=<your Postgres connection string>"
echo "   NEXTAUTH_SECRET=$SECRET"
echo "   DEFAULT_TIMEZONE=Asia/Bangkok"
echo ""
echo "4) After Vercel gives you the final HTTPS domain, add:"
echo ""
echo "   NEXTAUTH_URL=https://your-vercel-domain.vercel.app"
echo ""
echo "5) Optional but recommended for private personal use:"
echo ""
echo "   GOOGLE_CLIENT_ID=<your Google OAuth client id>"
echo "   GOOGLE_CLIENT_SECRET=<your Google OAuth client secret>"
echo ""
echo "   Google OAuth redirect URI:"
echo "   https://your-vercel-domain.vercel.app/api/auth/callback/google"
echo ""
echo "Opening Vercel deploy flow now..."
echo "If prompted, log in to Vercel in the browser, then come back to this Terminal."
echo ""

"$NODE_BIN" "$PNPM" dlx vercel@latest --prod
