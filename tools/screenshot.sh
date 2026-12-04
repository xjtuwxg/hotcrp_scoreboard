#!/bin/sh
# Render store/screenshot.html (demo data only) to a 1280x800 PNG for the
# Chrome Web Store listing. Requires Google Chrome.
set -eu
cd "$(dirname "$0")/.."
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
out="store/screenshot-1280x800.png"
"$chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,800 \
  --virtual-time-budget=3000 \
  --screenshot="$PWD/$out" "file://$PWD/store/screenshot.html" >/dev/null 2>&1
echo "wrote $out"
