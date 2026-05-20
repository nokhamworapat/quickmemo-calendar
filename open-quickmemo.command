#!/bin/zsh

set -e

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
  echo "Node.js is required to run QuickMemo Calendar."
  echo "Opening the Node.js download page..."
  open "https://nodejs.org/en/download"
  read "reply?Install Node.js LTS, then press Enter to close this window."
  exit 1
fi

NODE_DIR="$(dirname "$NODE_BIN")"
export PATH="$NODE_DIR:$PATH"

PNPM="$PWD/.tools/package/bin/pnpm.mjs"

if [ ! -f "$PNPM" ]; then
  echo "Project-local pnpm was not found."
  echo "Please run this in Terminal after installing Node.js:"
  echo "  cd $PWD"
  echo "  npm install"
  read "reply?Press Enter to close this window."
  exit 1
fi

if [ ! -d "$PWD/node_modules" ]; then
  echo "Installing dependencies..."
  "$NODE_BIN" "$PNPM" install
fi

repair_native_binary() {
  local file="$1"

  if [ -f "$file" ]; then
    xattr -d com.apple.quarantine "$file" >/dev/null 2>&1 || true
    codesign --force --sign - "$file" >/dev/null 2>&1 || true
  fi
}

echo "Repairing local macOS native binaries if needed..."
repair_native_binary "$PWD/node_modules/.pnpm/@next+swc-darwin-arm64@15.5.18/node_modules/@next/swc-darwin-arm64/next-swc.darwin-arm64.node"
repair_native_binary "$PWD/node_modules/.pnpm/@prisma+engines@6.19.2/node_modules/@prisma/engines/libquery_engine-darwin-arm64.dylib.node"
repair_native_binary "$PWD/node_modules/.pnpm/@prisma+client@6.19.2_prisma@6.19.2_typescript@5.9.3__typescript@5.9.3/node_modules/.prisma/client/libquery_engine-darwin-arm64.dylib.node"

WASM_DIR="$PWD/node_modules/@next/swc-wasm-nodejs"
if [ -d "$WASM_DIR" ]; then
  export NEXT_TEST_WASM=1
  export NEXT_TEST_WASM_DIR="$WASM_DIR"
  echo "Using local Next SWC WASM fallback."
else
  echo "Next SWC WASM fallback is missing. Reinstalling dependencies..."
  "$NODE_BIN" "$PNPM" install
  if [ -d "$WASM_DIR" ]; then
    export NEXT_TEST_WASM=1
    export NEXT_TEST_WASM_DIR="$WASM_DIR"
    echo "Using local Next SWC WASM fallback."
  fi
fi

QUERY_ENGINE="$PWD/node_modules/.pnpm/@prisma+engines@6.19.2/node_modules/@prisma/engines/libquery_engine-darwin-arm64.dylib.node"
if [ -f "$QUERY_ENGINE" ]; then
  export PRISMA_QUERY_ENGINE_LIBRARY="$QUERY_ENGINE"
fi

echo "Preparing database..."
"$NODE_BIN" "$PNPM" exec prisma generate
"$NODE_BIN" "$PNPM" exec prisma migrate dev

echo ""
echo "Starting QuickMemo Calendar..."
echo "Open http://localhost:3000 in your browser."
LAN_IP="$(ifconfig 2>/dev/null | awk '/inet / && $2 !~ /^127\\./ {print $2; exit}')"
if [ -n "$LAN_IP" ]; then
  echo "Android APK on the same Wi-Fi can open: http://$LAN_IP:3000"
  echo "Phone browser on the same Wi-Fi can open: http://$LAN_IP:3000"
  echo "For phone PWA install, deploy to an HTTPS URL such as Vercel first."
fi
echo ""

( sleep 2; open "http://localhost:3000" >/dev/null 2>&1 || true ) &
"$NODE_BIN" "$PNPM" exec next dev --hostname 0.0.0.0 --port 3000
