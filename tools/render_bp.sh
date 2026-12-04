#!/bin/sh
# Render the blueprint pair from tools/bp_scene.html (serve the repo on 127.0.0.1:8765 first) and save img/bp-*.jpg.
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
PY="${PY:-$LOCALAPPDATA/Programs/Python/Python312/python.exe}"
for mode in draw real; do
  "$CHROME" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --hide-scrollbars \
    --window-size=2000,1300 --virtual-time-budget=15000 --screenshot="$(cygpath -w "$PWD")\_bp-$mode.png" \
    "http://127.0.0.1:8765/tools/bp_scene.html?mode=$mode&n=$RANDOM" >/dev/null 2>&1
done
"$PY" - <<'PYEOF'
from PIL import Image
for m in ("draw", "real"):
    im = Image.open(f"_bp-{m}.png").convert("RGB").crop((0, 0, 2000, 1125))
    im.save(f"img/bp-{m}.jpg", quality=86, optimize=True, progressive=True)
    im.resize((1000, 563 if m == "real" else 562), Image.LANCZOS).save(f"img/bp-{m}-1000.jpg", quality=84, optimize=True, progressive=True)
print("saved")
PYEOF
rm -f _bp-draw.png _bp-real.png
