# ext2.py <out dir> <times> <name>=<program>[;<flag>;<flag>…] …: how often the content script of an extension runs in the first page of a start, and after a reload of that page
import json, os, re, secrets, shutil, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
out, times, who = sys.argv[1], int(sys.argv[2]), [a.split("=", 1) for a in sys.argv[3:]]; got = {}
FIRST = b"""<!doctype html><title>x</title><body>x<script>
const say = (t) => fetch("/result" + location.search, {method: "POST", body: t}); const again = sessionStorage.again;
setTimeout(() => { const ran = document.documentElement.dataset.ran === "1"; say((again ? "SECOND " : "FIRST ") + ran); if (!ran && !again) { sessionStorage.again = 1; location.reload(); } }, 1500);
</script>"""
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        t = self.path.split("token=")[-1]
        if "token=" in self.path: got.setdefault(t, []).append((time.time(), "GET"))
        self.send_response(200); self.send_header("content-type", "text/html"); self.send_header("cache-control", "no-store"); self.end_headers(); self.wfile.write(FIRST)
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("content-length") or 0)).decode(); got.setdefault(self.path.split("token=")[-1], []).append((time.time(), body)); self.send_response(200); self.end_headers()
server = ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=server.serve_forever, daemon=True).start(); origin = f"http://127.0.0.1:{server.server_port}"
def run(exe, flags):
    folder = tempfile.mkdtemp(prefix="ext-"); data = tempfile.mkdtemp(prefix="extdata-")
    open(folder + "/background.js", "w").write("chrome.runtime.onMessage.addListener((m, s, answer) => { answer(1); return true; });"); open(folder + "/page.js", "w").write("document.documentElement.dataset.ran = '1';")
    json.dump({"manifest_version": 3, "name": "x", "version": "1.0", "background": {"service_worker": "background.js"}, "content_scripts": [{"matches": ["http://127.0.0.1/*"], "js": ["page.js"], "run_at": "document_start"}]}, open(folder + "/manifest.json", "w"))
    token = secrets.token_hex(6); start = time.time()
    p = subprocess.Popen([exe, f"--user-data-dir={data}", "--no-first-run", "--no-default-browser-check", "--use-mock-keychain", *(["--no-sandbox"] if sys.platform.startswith("linux") else []), f"--load-extension={folder}", *flags, f"{origin}/x?token={token}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    done = lambda: any(b.startswith(("SECOND", "FIRST true")) for _, b in got.get(token, []))
    while time.time() - start < 25 and not done(): time.sleep(0.1)
    p.terminate()
    try: p.wait(15)
    except subprocess.TimeoutExpired: p.kill()
    shutil.rmtree(folder, True); shutil.rmtree(data, True); said = got.get(token, [])
    if any(b == "FIRST true" for _, b in said): return "."
    if any(b == "SECOND true" for _, b in said): return "r"   # only after a reload
    return "N" if any(b.startswith("SECOND") for _, b in said) else "?"  # N: never, ?: no page
all_ = {n: "" for n, _ in who}
for i in range(times):
    for name, spec in who:
        exe, *flags = spec.split(";"); all_[name] += run(exe, flags)
for name, line in all_.items(): print(f"{name:24} {line}   first page {line.count('.')}/{len(line)}, after a reload {line.count('r')}, never {line.count('N')}, no page {line.count('?')}", flush=True)
json.dump(all_, open(f"{out}/ext2.json", "w"))
