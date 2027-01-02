import dgram from "node:dgram"; import net from "node:net"; import fs from "node:fs";
const [, , out, upstream, own] = process.argv, TYPES = { 1: "A", 28: "AAAA", 33: "SRV", 65: "HTTPS", 5: "CNAME", 6: "SOA", 2: "NS", 12: "PTR", 16: "TXT", 15: "MX", 255: "ANY" };
const say = (o) => fs.appendFileSync(out, JSON.stringify({ at: new Date().toISOString().slice(11, 23), ...o }) + "\n");
const nameBytes = (n) => Buffer.concat([...n.split(".").filter(Boolean).map((l) => Buffer.concat([Buffer.from([l.length]), Buffer.from(l, "latin1")])), Buffer.from([0])]);
function question(m) { let p = 12; const l = []; while (p < m.length && m[p]) { l.push(m.subarray(p + 1, p + 1 + m[p]).toString("latin1")); p += m[p] + 1; } return { name: l.join("."), type: m.readUInt16BE(p + 1), end: p + 5 }; }
const rr = (name, type, data) => { const h = Buffer.alloc(10); h.writeUInt16BE(type, 0); h.writeUInt16BE(1, 2); h.writeUInt32BE(5, 4); h.writeUInt16BE(data.length, 8); return Buffer.concat([nameBytes(name), h, data]); };
const ip = (t) => Buffer.from(t.split(".").map(Number));
function answer(m) {
  const q = question(m), test = /(^|\.)example\.(com|net|org)$/i.test(q.name); say({ q: q.name, type: TYPES[q.type] ?? q.type, ...(test ? { test } : {}) }); if (!test) return null;
  const an = [], srv = /^_(kerberos|kerberos-master|kpasswd|ldap|gc)\./i.exec(q.name), realm = q.name.toLowerCase().replace(/^.*?_msdcs\.|^(_[a-z-]+\.)+/, ""), add = [];
  if (srv && q.type === 33) { const d = Buffer.alloc(6); d.writeUInt16BE(0, 0); d.writeUInt16BE(100, 2); d.writeUInt16BE(/ldap|gc/i.test(srv[1]) ? 389 : /kpasswd/i.test(srv[1]) ? 464 : 88, 4); an.push(rr(q.name, 33, Buffer.concat([d, nameBytes(`kdc.${realm}`)]))); add.push(rr(`kdc.${realm}`, 1, ip(own))); }
  else if (q.type === 1 && !srv) an.push(rr(q.name, 1, ip(/^kdc\./i.test(q.name) ? own : "127.0.0.1")));
  const h = Buffer.alloc(12); m.copy(h, 0, 0, 2); h.writeUInt16BE(0x8580, 2); h.writeUInt16BE(1, 4); h.writeUInt16BE(an.length, 6); h.writeUInt16BE(add.length, 10); return Buffer.concat([h, m.subarray(12, q.end), ...an, ...add]);
}
const udp = dgram.createSocket("udp4");
udp.on("message", (m, r) => { let a; try { a = answer(m); } catch (e) { say({ error: String(e) }); return; } if (a) { udp.send(a, r.port, r.address); return; }
  const up = dgram.createSocket("udp4"); const t = setTimeout(() => up.close(), 6000); up.on("message", (x) => { clearTimeout(t); udp.send(x, r.port, r.address); up.close(); }).on("error", () => 0); up.send(m, 53, upstream); });
udp.on("error", (e) => say({ error: `dns ${e}` })).bind(53, "127.0.0.1", () => say({ up: "dns" }));
net.createServer((c) => { let b = Buffer.alloc(0); c.on("error", () => 0).on("data", (d) => { b = Buffer.concat([b, d]); while (b.length > 2 && b.length >= 2 + b.readUInt16BE(0)) { const m = b.subarray(2, 2 + b.readUInt16BE(0)); b = b.subarray(2 + m.length); const a = answer(m), put = (x) => { const l = Buffer.alloc(2); l.writeUInt16BE(x.length); c.write(Buffer.concat([l, x])); }; if (a) put(a); else { const u = net.connect(53, upstream, () => { const l = Buffer.alloc(2); l.writeUInt16BE(m.length); u.write(Buffer.concat([l, m])); }); u.on("data", (x) => c.write(x)).on("error", () => 0); } } }); }).on("error", (e) => say({ error: `dns tcp ${e}` })).listen(53, "127.0.0.1");
for (const p of [88, 389, 464]) {
  net.createServer((c) => { say({ tcp: p, from: c.remoteAddress === own ? "own" : "other" }); c.on("data", (d) => { say({ tcp: p, bytes: d.length, text: [...d.toString("latin1").matchAll(/[\x20-\x7e]{4,}/g)].map((x) => x[0]).slice(0, 8) }); setTimeout(() => c.destroy(), 300); }).on("error", () => 0); }).on("error", (e) => say({ error: `tcp ${p} ${e}` })).listen(p, "0.0.0.0", () => say({ up: `tcp ${p}` }));
  const u = dgram.createSocket("udp4"); u.on("message", (d) => say({ udp: p, bytes: d.length, text: [...d.toString("latin1").matchAll(/[\x20-\x7e]{4,}/g)].map((x) => x[0]).slice(0, 8) })).on("error", (e) => say({ error: `udp ${p} ${e}` })).bind(p, "0.0.0.0");
}
