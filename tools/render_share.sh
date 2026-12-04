#!/bin/sh
# Render share.jpg and img/icon-192.png, img/icon-512.png from tools/share.html (serve the repo on 127.0.0.1:8765 first).
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
PY="${PY:-$LOCALAPPDATA/Programs/Python/Python312/python.exe}"
W="$(cygpath -w "$PWD")"
shot() { out="$W/$1"; "$CHROME" --headless=new --hide-scrollbars "--window-size=$2" --virtual-time-budget=4000 "--screenshot=$out" "http://127.0.0.1:8765/tools/share.html$3" >/dev/null 2>&1; }
shot _share.png 1200,800 "?n=$RANDOM"; shot _i192.png 600,600 "?icon=192&n=$RANDOM"; shot _i512.png 600,700 "?icon=512&n=$RANDOM"
"$PY" - <<'PYEOF'
from PIL import Image
Image.open("_share.png").convert("RGB").crop((0, 0, 1200, 630)).save("share.jpg", quality=86, optimize=True, progressive=True)
for s in (192, 512): Image.open(f"_i{s}.png").convert("RGB").crop((0, 0, s, s)).save(f"img/icon-{s}.png", optimize=True)
print("saved")
PYEOF
rm -f _share.png _i192.png _i512.png
