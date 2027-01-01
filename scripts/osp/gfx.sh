#!/bin/bash
# gfx.sh <out dir>: which 3D contexts an own profile and normal Firefox have, and what Firefox stored about the graphics features
set +e; set +m; D=$1; mkdir -p "$D"; export START=0 PROBELIMIT=60000 KEEP=1; T="${RUNNER_TEMP//\\//}"
keep() { # the graphics lines of the newest kept folder
  n=$1; d=$(ls -dt "$T"/fflook-*/ | grep -v runtimes | head -1); { echo "folder $d"; find "$d" -name prefs.js -o -name user.js | while read -r f; do echo "== ${f#$d}"; grep -aE 'gfx|webgl|layers|media.hardware|mozilla.widget|angle|d3d' "$f" | tr -d '\r' | cut -c1-260; done; } > "$D/$n.prefs.txt" 2>&1; }
one() { n=$1; w=$2; x=$3; LATE=120000 PROBES=ctx bun scripts/fflook/fflook.ts "$D/$n.json" "$x" $w > "$D/$n.log" 2>&1; keep $n; }
one stock stock "$FFSTOCK"; one win windows "$FFOURS"; one mac macos "$FFOURS"; one lin linux "$FFOURS"
# one folder opened three times: 90 seconds, then twice again
cat > "$T/twice.mjs" <<'JS'
import { spawn, spawnSync } from "node:child_process"; import { createServer } from "node:http"; import { mkdirSync, writeFileSync, readFileSync } from "node:fs"; import { join } from "node:path";
const [out, exe, dir, probe, rest] = process.argv.slice(2), waits = rest.split(",").map(Number), js = readFileSync(probe, "utf8"), all = []; let got;
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "user.js"), ['"browser.shell.checkDefaultBrowser", false', '"browser.aboutwelcome.enabled", false', '"datareporting.policy.dataSubmissionEnabled", false', '"termsofuse.bypassNotification", true', '"browser.preonboarding.enabled", false', '"trailhead.firstrun.didSeeAboutWelcome", true', '"browser.startup.homepage_override.mstone", "ignore"', '"app.update.enabled", false'].map((x) => `user_pref(${x});`).join("\n"));
const server = createServer((q, s) => { let b = ""; q.on("data", (c) => { b += c; }); q.on("end", () => { if (q.url === "/r") { got?.(JSON.parse(b)); s.end("ok"); return; } s.setHeader("content-type", "text/html"); s.end(`<!doctype html><body><script>addEventListener("load", async () => { let r; try { r = await (${js}); } catch (e) { r = String(e); } await fetch("/r", { method: "POST", body: JSON.stringify(r) }); });</script>`); }); });
await new Promise((r) => server.listen(0, "127.0.0.1", r)); const url = `http://127.0.0.1:${server.address().port}/`;
for (const w of waits) { const answer = new Promise((r) => { got = r; setTimeout(() => r("no answer"), 90000); }); const c = spawn(exe, ["-profile", dir, "-no-remote", "-wait-for-browser", url], { stdio: "ignore" }); all.push(await answer); await new Promise((r) => setTimeout(r, w * 1000));
  const p = (() => { try { return readFileSync(join(dir, "prefs.js"), "utf8").split(/\r?\n/).filter((l) => /gfx|webgl|layers/.test(l)); } catch (e) { return [String(e)]; } })(); all.push(p);
  spawnSync("taskkill", ["/T", "/PID", String(c.pid)]); await new Promise((r) => setTimeout(r, 5000)); spawnSync("taskkill", ["/F", "/T", "/PID", String(c.pid)]); await new Promise((r) => setTimeout(r, 2000)); writeFileSync(out, JSON.stringify(all, null, 1)); }
process.exit(0);
JS
node "$T/twice.mjs" "$D/twice-stock.json" "$FFSTOCK" "$T/prof-stock" scripts/fflook/ctx.js 90,20,5 > "$D/twice-stock.log" 2>&1
# our engine without the app: no settings at all
node "$T/twice.mjs" "$D/twice-bare.json" "$FFOURS" "$T/prof-bare" scripts/fflook/ctx.js 30,5 > "$D/twice-bare.log" 2>&1
ls "$D"
