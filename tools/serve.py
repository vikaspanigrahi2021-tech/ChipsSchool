"""Serve the repo like Vercel does: the security headers from vercel.json (so CSP slips show up locally).
Run from the repo root:  python tools/serve.py [port]   (default 8765)"""
import http.server, json, sys
HDR = [(h["key"], h["value"]) for r in json.load(open("vercel.json", encoding="utf-8"))["headers"] if r["source"] == "/(.*)" for h in r["headers"] if h["key"] != "Strict-Transport-Security"]
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        for k, v in HDR: self.send_header(k, v)
        super().end_headers()
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()
