import http from "node:http"; import https from "node:https"; import os from "node:os"; import fs from "node:fs";
const AV = (id, text) => { const b = Buffer.from(text, "utf16le"), h = Buffer.alloc(4); h.writeUInt16LE(id, 0); h.writeUInt16LE(b.length, 2); return Buffer.concat([h, b]); };
function type2(target) {
  const name = Buffer.from(target, "utf16le"), now = Buffer.alloc(12); now.writeUInt16LE(7, 0); now.writeUInt16LE(8, 2); now.writeBigUInt64LE((BigInt(Date.now()) + 11644473600000n) * 10000n, 4);
  const info = Buffer.concat([AV(2, target), AV(1, "SERVER"), AV(4, "site.test"), AV(3, "server.site.test"), now, Buffer.alloc(4)]);
  const h = Buffer.alloc(56); h.write("NTLMSSP\0", 0, "latin1"); h.writeUInt32LE(2, 8); h.writeUInt16LE(name.length, 12); h.writeUInt16LE(name.length, 14); h.writeUInt32LE(56, 16);
  h.writeUInt32LE(0xa2898205, 20); Buffer.from("0123456789abcdef", "hex").copy(h, 24); h.writeUInt16LE(info.length, 40); h.writeUInt16LE(info.length, 42); h.writeUInt32LE(56 + name.length, 44);
  Buffer.from([10, 0, 0x7c, 0x4f, 0, 0, 0, 15]).copy(h, 48); return Buffer.concat([h, name, info]).toString("base64");
}
export function decode(b) {
  const at = b.indexOf("NTLMSSP\0", 0, "latin1"); if (at < 0) return { raw: b.toString("hex").slice(0, 400) }; b = b.subarray(at);
  const t = b.readUInt32LE(8), f = (o) => { const n = b.readUInt16LE(o), off = b.readUInt32LE(o + 4); return [n, off, b.subarray(off, off + n)]; };
  if (t === 1) { const fl = b.readUInt32LE(12); return { type: 1, len: b.length, flags: fl.toString(16), domain: b.length > 24 ? f(16).slice(0, 2) : null, host: b.length > 24 ? f(24).slice(0, 2) : null, version: b.length >= 40 ? b.subarray(32, 40).toString("hex") : "", hex: b.toString("hex") }; }
  const fl = b.readUInt32LE(60), uni = fl & 1, s = (o) => { const [n, off, x] = f(o); return [n, off, x.toString(uni ? "utf16le" : "latin1")]; };
  const nt = f(20), av = []; if (nt[0] > 44) { let p = 44, x = nt[2]; while (p + 4 <= x.length) { const id = x.readUInt16LE(p), n = x.readUInt16LE(p + 2); av.push([id, n, id === 7 || id === 6 || id === 8 || id === 10 ? x.subarray(p + 4, p + 4 + n).toString("hex") : x.subarray(p + 4, p + 4 + n).toString("utf16le")]); p += 4 + n; if (!id) break; } }
  return { type: 3, len: b.length, flags: fl.toString(16), lm: [f(12)[0], f(12)[1], f(12)[2].toString("hex")], nt: nt.slice(0, 2), ntHead: nt[2].subarray(16, 44).toString("hex"), av, domain: s(28), user: s(36), host: s(44), key: [f(52)[0], f(52)[1]], version: b.subarray(64, 72).toString("hex"), mic: b.subarray(72, 88).toString("hex") };
}
export const seen = [];
const answer = (req, res) => {
  const u = new URL(req.url, "http://x"), a = req.headers.authorization || "", [scheme, tok] = a.split(" ");
  if (u.pathname === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<title>t</title>page" + (u.search.startsWith("?auto") ? `<script>(async () => { const told = []; for (const user of ${JSON.stringify((u.searchParams.get("user") || "user").split("|"))}) for (const s of ["ntlm", "negotiate"]) await new Promise((ok) => { const t = performance.now(), x = new XMLHttpRequest(); x.open("GET", "/" + s + "?" + s + "," + encodeURIComponent(user), true, user, "pass"); x.timeout = 24000; x.onloadend = () => { told.push([s, user, x.status, Math.round(performance.now() - t)]); ok(); }; x.send(); }); await fetch("/done", { method: "POST", body: JSON.stringify(told) }); })()</script>` : "")); }
  if (u.pathname === "/done") { let b = ""; req.on("data", (d) => (b += d)).on("end", () => { try { seen.told = JSON.parse(b); } catch {} seen.done = true; res.end("ok"); }); return; }
  if (!["/ntlm", "/negotiate", "/digest", "/basic"].includes(u.pathname)) { res.writeHead(404); return res.end(); }
  const want = u.pathname.slice(1), raw = tok ? Buffer.from(tok, "base64") : null, m = raw && /ntlm|negotiate/i.test(scheme) ? decode(raw) : a ? { text: a.slice(0, 300) } : null;
  if (m) { m.via = scheme; seen.push([u.search, m]); }
  const ask = (v) => { res.writeHead(401, { "www-authenticate": v, "content-type": "text/plain", "cache-control": "no-store" }); res.end("who"); };
  if (!m) return ask(want === "ntlm" ? "NTLM" : want === "negotiate" ? "Negotiate" : want === "digest" ? 'Digest realm="r", nonce="abc", qop="auth", algorithm=SHA-256' : 'Basic realm="r"');
  if (m.type === 1) return ask(`${scheme} ${type2("SITE")}`);
  res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(m));
};
export const server = http.createServer(answer);
/** The same pages over TLS, for a browser that uses this server as its proxy. */
export function secure(key, cert) { const t = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, answer); t.on("tlsClientError", () => 0); server.on("connect", (q, c) => { c.on("error", () => 0); if (!/example\.com:443$/.test(q.url)) return c.end("HTTP/1.1 502 Bad Gateway\r\n\r\n"); c.write("HTTP/1.1 200 OK\r\n\r\n"); t.emit("connection", c); }); }
if (process.argv[1].endsWith("srv.mjs")) server.listen(Number(process.argv[2] || 0), "127.0.0.1", () => console.log(server.address().port, os.hostname().length));
