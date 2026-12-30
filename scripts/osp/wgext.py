"""wgext.py <ours> <stock> <firefox repo> <out.txt>: calls of WebGL extensions, each in a browser of its own; on a crash the report of macOS"""
import glob, http.server, json, os, subprocess, sys, tempfile, threading, time
from pathlib import Path
ours, stock, repo, outfile = sys.argv[1:5]
os.environ["CAMOUFOX_EXECUTABLE_PATH"] = ours
sys.path[:0] = [repo + "/browser/tests/playwright/patches", repo + "/python/src"]
OUT = open(outfile, "w", encoding="utf-8")
def say(*a):
    print(*a, file=OUT, flush=True)
EXT = ["EXT_clip_control", "EXT_polygon_offset_clamp", "OES_draw_buffers_indexed", "WEBGL_provoking_vertex"]
PAGE = r"""<!doctype html><body><script>
(async () => {
const q = new URLSearchParams(location.search), kind = q.get('kind'), step = q.get('step');
const post = d => fetch('/', { method: 'POST', body: JSON.stringify(d) });
const gl = document.createElement('canvas').getContext(kind);
if (!gl) return post({ end: 'no context' });
const info = gl.getExtension('WEBGL_debug_renderer_info');
const names = gl.getSupportedExtensions();
const e = n => gl.getExtension(n);
const pixel = new Uint8Array(4), read = () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return [...pixel]; };
const draw = mode => {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, `flat out float v;
      void main() { v = float(gl_VertexID); gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`],
      [gl.FRAGMENT_SHADER, `precision highp float; flat in float v; out vec4 c; void main() { c = vec4(v / 255.0); }`]]) {
    const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + source); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program); gl.useProgram(program);
  if (mode) e('WEBGL_provoking_vertex').provokingVertexWEBGL(mode);
  gl.drawArrays(gl.TRIANGLES, 0, 3); return read();
};
const I = 'OES_draw_buffers_indexed', P = 'WEBGL_provoking_vertex';
const steps = {
  clear: () => { gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return read(); },
  clip: () => { const x = e('EXT_clip_control'); if (!x) return 'none'; x.clipControlEXT(x.LOWER_LEFT_EXT, x.ZERO_TO_ONE_EXT); return read(); },
  offset: () => { const x = e('EXT_polygon_offset_clamp'); if (!x) return 'none'; x.polygonOffsetClampEXT(1, 1, 1); return read(); },
  enablei: () => { const x = e(I); if (!x) return 'none'; x.enableiOES(gl.BLEND, 0); return read(); },
  equationi: () => { const x = e(I); if (!x) return 'none'; x.blendEquationiOES(0, gl.FUNC_ADD); return read(); },
  funci: () => { const x = e(I); if (!x) return 'none'; x.blendFunciOES(0, gl.ONE, gl.ZERO); return read(); },
  maski: () => { const x = e(I); if (!x) return 'none'; x.colorMaskiOES(0, true, true, true, true); return read(); },
  maskclear: () => { const x = e(I); if (!x) return 'none'; x.colorMaskiOES(0, true, true, true, true); gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return read(); },
  vertex: () => { const x = e(P); if (!x) return 'none'; x.provokingVertexWEBGL(x.FIRST_VERTEX_CONVENTION_WEBGL); return read(); },
  flat: () => kind === 'webgl2' ? draw(0) : 'webgl 2 only',
  flatfirst: () => kind === 'webgl2' && e(P) ? draw(e(P).FIRST_VERTEX_CONVENTION_WEBGL) : 'none',
  flatlast: () => kind === 'webgl2' && e(P) ? draw(e(P).LAST_VERTEX_CONVENTION_WEBGL) : 'none',
};
await post({ card: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', version: gl.getParameter(gl.VERSION), has: names.filter(n => /clip_control|offset_clamp|buffers_indexed|provoking/.test(n)) });
const r = steps[step](); await post({ end: r, error: gl.getError(), lost: gl.isContextLost() });
})();
</script>"""
STEPS = ["clear", "clip", "offset", "enablei", "equationi", "funci", "maski", "maskclear", "vertex", "flat", "flatfirst", "flatlast"]
got, ready = [], threading.Event()
class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        body = PAGE.encode() if self.path.startswith("/?") else b""
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_POST(self):
        d = json.loads(self.rfile.read(int(self.headers["Content-Length"]))); got.append(d)
        self.send_response(204); self.end_headers()
        if "end" in d: ready.set()
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler); threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = {"browser.shell.checkDefaultBrowser": False, "browser.aboutwelcome.enabled": False, "datareporting.policy.dataSubmissionEnabled": False, "toolkit.telemetry.reportingpolicy.firstRun": False, "app.update.enabled": False, "webgl.force-enabled": True}
def config(names):
    from camoufox.utils import launch_options
    from helpers import launch_kwargs
    c = {f"{k}:supportedExtensions": names for k in ("webGl", "webGl2")} if names else {}
    o = launch_options(**launch_kwargs(os="windows", config=c, canvas_noise=False, i_know_what_im_doing=True))
    return {k: str(v) for k, v in o["env"].items() if k.startswith("CAMOU")}, o.get("firefox_user_prefs") or {}
def report(since):
    for _ in range(20):
        files = [f for f in glob.glob(os.path.expanduser("~/Library/Logs/DiagnosticReports/*.ips")) + glob.glob("/Library/Logs/DiagnosticReports/*.ips") if os.path.getmtime(f) >= since]
        if files: break
        time.sleep(0.5)
    for f in sorted(files, key=os.path.getmtime)[:2]:
        try:
            text = open(f, encoding="utf-8").read(); d = json.loads(text[text.index("\n") + 1:]); im = d.get("usedImages", [])
            say("   REPORT", d.get("procName"), json.dumps(d.get("exception")), json.dumps(d.get("termination"))[:300], json.dumps(d.get("asi"))[:300])
            for t in d.get("threads", []):
                if t.get("triggered"):
                    say("   THREAD", t.get("name") or t.get("queue"))
                    for fr in t["frames"][:22]: say("     ", (im[fr["imageIndex"]].get("name") if fr.get("imageIndex", 99999) < len(im) else "?"), fr.get("symbol") or hex(fr.get("imageOffset", 0)), fr.get("symbolLocation", ""))
        except Exception as x: say("   report not read:", repr(x)[:200])
def one(name, program, env_more, prefs, kind, step):
    folder = Path(tempfile.mkdtemp(prefix="wgext-")); (folder / "user.js").write_text("".join(f"user_pref({json.dumps(k)}, {json.dumps(v)});\n" for k, v in {**BASE, **prefs}.items()), encoding="utf-8")
    env = {k: v for k, v in os.environ.items() if not k.startswith("CAMOU")}; env.update(env_more, MOZ_CRASHREPORTER_DISABLE="1")
    got.clear(); ready.clear(); t = time.time(); m = time.monotonic()
    p = subprocess.Popen([program, "-headless", "-no-remote", "-profile", str(folder), f"http://127.0.0.1:{server.server_address[1]}/?kind={kind}&step={step}"], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    while not ready.is_set() and p.poll() is None and time.monotonic() - m < 40: ready.wait(0.2)
    time.sleep(0.5); ended = p.poll()
    say(f"{name} {kind} {step}: {got[-1] if got else 'nothing'}{'' if ended is None else f'  *** BROWSER ENDED with {ended}'}{'' if ready.is_set() or ended is not None else '  *** NO ANSWER'}")
    if ended is not None: report(t)
    else: p.terminate()
    try: p.wait(15)
    except subprocess.TimeoutExpired: p.kill(); p.wait()
    return got[0] if got else {}
full, prefs = config(EXT)
def app(kind): return full, prefs
say("cards:", {k: one("stock", stock, {}, {}, k, "clear") for k in ("webgl", "webgl2")})
say("ours :", {k: one("ours", ours, full, prefs, k, "clear") for k in ("webgl", "webgl2")})
for kind in ("webgl2", "webgl"):
    for step in STEPS[1:]:
        one("stock", stock, {}, {}, kind, step)
        one("ours ", ours, full, prefs, kind, step)
