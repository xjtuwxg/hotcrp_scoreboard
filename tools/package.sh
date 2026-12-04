#!/bin/sh
# Build the zip to upload to the Chrome Web Store.
# manifest.json must sit at the root of the archive.
set -eu
cd "$(dirname "$0")/.."
version=$(python3 -c "import json; print(json.load(open('extension/manifest.json'))['version'])")
out="dist/scoreboard-for-hotcrp-$version.zip"
mkdir -p dist
rm -f "$out"
(cd extension && zip -q -r -X "../$out" . -x '.*' -x '*/.*')
echo "wrote $out"
unzip -l "$out"
