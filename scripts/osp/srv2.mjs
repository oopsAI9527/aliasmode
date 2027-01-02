import http from "node:http"; import https from "node:https"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
const AV = (id, text) => { const b = Buffer.from(text, "utf16le"), h = Buffer.alloc(4); h.writeUInt16LE(id, 0); h.writeUInt16LE(b.length, 2); return Buffer.concat([h, b]); };
export const KINDS = {
  all: [0xe2898215, 2, "utf16le", 1], base: [0xa2898205, 2, "utf16le", 1], notime: [0xe2898215, 1, "utf16le", 1], nosign: [0xa2890205, 1, "utf16le", 1], noess: [0xa2810205, 1, "utf16le", 1],
  old: [0x00008201, 0, "utf16le", 0], oem: [0x00008202, 0, "latin1", 0], seal: [0xe2898235, 2, "utf16le", 1], no56: [0x62898215, 2, "utf16le", 1], server: [0xe28a8215, 2, "utf16le", 1], keyonly: [0xe2898205, 2, "utf16le", 1], signonly: [0xa2898215, 2, "utf16le", 1], nov: [0xe0898215, 2, "utf16le", 0],
};
function type2(kind) {
  const [flags, info, enc, version] = KINDS[kind], name = Buffer.from("SITE", enc), now = Buffer.alloc(12); now.writeUInt16LE(7, 0); now.writeUInt16LE(8, 2); now.writeBigUInt64LE((BigInt(Date.now()) + 11644473600000n) * 10000n, 4);
  const pairs = info ? Buffer.concat([AV(2, "SITE"), AV(1, "SERVER"), AV(4, "site.test"), AV(3, "server.site.test"), ...(info === 2 ? [now] : []), Buffer.alloc(4)]) : Buffer.alloc(0), size = version ? 56 : 48;
  const h = Buffer.alloc(size); h.write("NTLMSSP\0", 0, "latin1"); h.writeUInt32LE(2, 8); h.writeUInt16LE(name.length, 12); h.writeUInt16LE(name.length, 14); h.writeUInt32LE(size, 16);
  h.writeUInt32LE(flags >>> 0, 20); Buffer.from("0123456789abcdef", "hex").copy(h, 24); h.writeUInt16LE(pairs.length, 40); h.writeUInt16LE(pairs.length, 42); h.writeUInt32LE(pairs.length ? size + name.length : 0, 44);
  if (version) Buffer.from([10, 0, 0x7c, 0x4f, 0, 0, 0, 15]).copy(h, 48); return Buffer.concat([h, name, pairs]);
}
const rows = [], by = {}; let told, done;
const answer = (req, res) => {
  const u = new URL(req.url, "http://x"), [scheme, tok] = (req.headers.authorization || "").split(" ");
  if (u.pathname === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(`<title>t</title>page<script>(async () => { const told = []; for (const s of ["ntlm", "negotiate"]) for (const k of ${JSON.stringify(Object.keys(KINDS))}) for (const user of ["user", "AREA\\\\user"]) { if (user !== "user" && k !== "all") continue; await new Promise((ok) => { const t = performance.now(), x = new XMLHttpRequest(); x.open("GET", "/" + s + "?" + k + "&" + encodeURIComponent(user), true, user, "pass"); x.timeout = 24000; x.onloadend = () => { told.push([s, k, user, x.status, Math.round(performance.now() - t)]); ok(); }; x.send(); }); } await fetch("/done", { method: "POST", body: JSON.stringify(told) }); })()</script>`); }
  if (u.pathname === "/done") { let b = ""; req.on("data", (d) => (b += d)).on("end", () => { told = JSON.parse(b); done = true; res.end("ok"); }); return; }
  if (!["/ntlm", "/negotiate"].includes(u.pathname)) { res.writeHead(404); return res.end(); }
  const kind = u.search.slice(1).split("&")[0], ask = (v) => { res.writeHead(401, { "www-authenticate": v, "content-type": "text/plain", "cache-control": "no-store" }); res.end("who"); }, raw = tok ? Buffer.from(tok, "base64") : null;
  if (!raw) return ask(u.pathname === "/ntlm" ? "NTLM" : "Negotiate");
  const at = raw.indexOf("NTLMSSP\0", 0, "latin1"), t = at < 0 ? 0 : raw.readUInt32LE(at + 8), row = { url: req.url, scheme, t, raw: raw.toString("hex") }; rows.push(row);
  if (t === 1) { const c = type2(kind); by[req.url] = row.challenge = c.toString("hex"); return ask(`${scheme} ${c.toString("base64")}`); }
  row.challenge = by[req.url]; res.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" }); res.end("in");
};
const [, , out, program, key, cert, flags] = process.argv, server = http.createServer(answer), t = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, answer), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
t.on("tlsClientError", () => 0); server.on("connect", (q, c) => { c.on("error", () => 0); if (!/example\.com:443$/.test(q.url)) return c.end("HTTP/1.1 502 Bad Gateway\r\n\r\n"); c.write("HTTP/1.1 200 OK\r\n\r\n"); t.emit("connection", c); });
await new Promise((r) => server.listen(0, "127.0.0.1", r)); const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hm-")), given = flags && flags !== "-" ? fs.readFileSync(flags, "utf8").split(/\r?\n/).filter(Boolean) : [];
const p = spawn(program, ["--no-first-run", "--no-default-browser-check", "--use-mock-keychain", ...(process.platform === "linux" ? ["--no-sandbox", "--headless=new"] : []), "--remote-debugging-port=0", "--ignore-certificate-errors", "--test-type", `--user-data-dir=${dir}`, ...given, `--proxy-server=http://127.0.0.1:${server.address().port}`, "https://a.example.com/"], { stdio: "ignore" }), start = Date.now();
while (!done && Date.now() < start + 200000) await sleep(200);
fs.writeFileSync(out, JSON.stringify({ done: !!done, host: os.hostname(), release: os.release(), cert: fs.readFileSync(cert, "utf8"), told, rows }, null, 1));
await sleep(500); if (process.platform === "win32") spawn("taskkill", ["/F", "/T", "/PID", String(p.pid)], { stdio: "ignore" }); else p.kill("SIGKILL"); await sleep(1500); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {} process.exit(0);
