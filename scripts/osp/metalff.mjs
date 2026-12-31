// metalff.mjs <firefox> <out.json>: is a compiled Metal shader of one Firefox profile ready in another, and does a folder of its own (environment) close it
import { createRequire } from "node:module"; import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs"; import { join, resolve } from "node:path"; import { execSync } from "node:child_process";
const require = createRequire(resolve("package.json")); const { firefox } = require("playwright-core");
const [,, exe, out] = process.argv; const root = mkdtempSync(join(process.env.RUNNER_TEMP ?? "/tmp", "metalff-")); const probe = readFileSync("scripts/osp/shc.js", "utf8");
const page0 = "data:text/html,<body style='background:linear-gradient(red,blue)'><h1 style='filter:blur(1px)'>x</h1><canvas></canvas>";
const sh = (c) => { try { return execSync(c, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } };
const U = sh("getconf DARWIN_USER_DIR"), R = join(U, ".."); const res = { exe, system: sh("sw_vers -productVersion"), runs: [] };
const texts = () => { const c = document.createElement("canvas").getContext("2d"); let h = 0; const w = []; for (const f of ["system-ui", "Helvetica", "PingFang SC", "Menlo", "Zapfino", "serif", "Apple Color Emoji", "Hiragino Sans"]) { c.font = `20px "${f}", ${f}`; w.push(c.measureText("The quick 直骨 あア 😀 fox").width); c.fillText("The quick 直骨 あア 😀 fox", 0, 30); } for (const v of c.getImageData(0, 0, 300, 60).data) h = (Math.imul(h, 31) + v) | 0; return [w.map((x) => x.toFixed(2)).join(), h]; };
async function run(name, dir, key, own) {
  const suffix = own && `aliasmode-${own}`; if (own) for (const d of ["0", "C", "T"]) mkdirSync(join(R, d, suffix), { recursive: true });
  const at = performance.now(); const env = { ...process.env, ...(own ? { DIRHELPER_USER_DIR_SUFFIX: suffix } : {}) };
  const c = await firefox.launchPersistentContext(join(root, dir), { executablePath: exe, headless: false, env, viewport: null, firefoxUserPrefs: {} });
  const row = { name };
  try {
    const page = c.pages()[0] ?? await c.newPage(); await page.goto(page0); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); row.drawn = Math.round(performance.now() - at);
    row.gl = Math.round(await page.evaluate(() => { const t = performance.now(); const g = document.createElement("canvas").getContext("webgl"); if (!g) return -1; g.clear(g.COLOR_BUFFER_BIT); const b = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return performance.now() - t; }));
    if (key) { row.text = await page.evaluate(texts); row.shader = await page.evaluate(probe.replace("7102", key)); }
    if (!res.processes) res.processes = sh("ps -axww -o command | grep -i 'aliasmode' | grep -v 'grep\\|metalff' | sed 's/ -.*//' | sed 's/.*Contents/Contents/' | sort | uniq -c").split("\n");
  } catch (e) { row.error = String(e).slice(0, 300); }
  await c.close(); res.runs.push(row); console.log(JSON.stringify(row).slice(0, 400));
}
await run("warm up", "w", 0);
await run("cache shared, profile A writes", "a", "7201"); await run("cache shared, profile B reads", "b", "7201");
await run("own folder, profile A writes", "c", "7301", "one"); await run("own folder, profile B reads", "d", "7301", "two"); await run("own folder, profile A again", "c", "7301", "one");
for (let i = 0; i < 4; i++) { await run("start, cache shared", "s1", 0); await run("start, own folder", "s2", 0, "three"); if (i < 3) { await run("new profile, cache shared", "n" + i, 0); await run("new profile, own folder", "m" + i, 0, "new" + i); } }
const tree = (d) => existsSync(d) ? sh(`cd "${d}"; find . -maxdepth 4 | head -60; du -sk .`).split("\n") : "missing";
for (const d of ["0", "C", "T"]) res[d] = tree(join(R, d, "aliasmode-one")); res.shared = sh(`ls "${R}/C" | head -40; ls "${R}/T" | head -30`).split("\n");
writeFileSync(out, JSON.stringify(res, null, 1)); rmSync(root, { recursive: true, force: true });
