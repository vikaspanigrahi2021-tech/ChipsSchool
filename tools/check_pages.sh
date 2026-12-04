#!/bin/sh
# Open every built page in headless Chrome and fail if any script throws (a syntax slip in one file can stop
# a whole page while the Python tests still pass). Serve the repo first:  python tools/serve.py  (sends the CSP, so violations fail too)
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
BASE="${BASE:-http://127.0.0.1:8765}"
fail=0
for f in *.html; do
  out=$("$CHROME" --headless=new --enable-logging=stderr --v=0 --virtual-time-budget=4000 --dump-dom "$BASE/$f" 2>&1 >/dev/null | grep -E "Uncaught|SyntaxError|ReferenceError|TypeError|Content Security Policy|Refused to" | grep -v "extensions")
  if [ -n "$out" ]; then echo "FAIL $f"; echo "$out" | sed 's/^/    /' | head -5; fail=1; else echo "ok   $f"; fi
done
exit $fail
