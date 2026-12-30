#!/bin/bash
# HTML の中の <svg> だけを、同じ名前の PNG（2倍の解像度）にする。Chrome の場所は CHROME で変えられる。
set -euo pipefail
[ $# -eq 1 ] || { echo "使い方: render.sh <図の HTML>" >&2; exit 64; }
html=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); png="${html%.html}.png"
chrome=${CHROME:-}
for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome chromium chromium-browser; do
  [ -n "$chrome" ] || chrome=$(command -v "$c" || true)
done
[ -n "$chrome" ] || { echo "Chrome が見つからない。CHROME に場所を指定する" >&2; exit 1; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
size=$(python3 -I - "$html" "$tmp/page.html" <<'EOF'
import re, sys
source = open(sys.argv[1], encoding='utf8').read()
svg = re.search(r'<svg.*?</svg>', source, re.S)[0]
if re.search(r'<script|<foreignObject|<image', svg, re.I):
    sys.exit('script、foreignObject、外部画像は使わない')
width, height = re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups()
font = re.search(r'<link href="https://fonts[^>]*>', source)
style = f'*{{margin:0}}svg{{width:{width}px;height:{height}px;display:block}}'
with open(sys.argv[2], 'w', encoding='utf8') as f:
    f.write(f'<!DOCTYPE html><meta charset="utf-8">{font[0] if font else ""}<style>{style}</style>{svg}')
print(f'{width},{height}')
EOF
)
"$chrome" --headless=new --disable-gpu --user-data-dir="$tmp/profile" --hide-scrollbars --force-device-scale-factor=2 \
  --window-size="$size" --virtual-time-budget=8000 --screenshot="$tmp/out.png" "file://$tmp/page.html" > "$tmp/log" 2>&1 || { cat "$tmp/log" >&2; exit 1; }
[ -s "$tmp/out.png" ] || { cat "$tmp/log" >&2; exit 1; }
mv "$tmp/out.png" "$png"; echo "$png"
