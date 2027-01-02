// bun tsf.ts <out name without ending> <address in base64> <firefox program> <stock|windows|macos|linux[:seed]> [seconds]
// One page in Firefox as the app opens it (stock: by hand). After the wait: the length of the answer field (ours only) and a picture of the screen.
import { spawn, spawnSync } from "node:child_process"; import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs"; import { join, resolve } from "node:path"; import { tmpdir } from "node:os";
import { buildProfile } from "../engine-audit/auditx.ts"; import { sha256File } from "../../browser-install.ts"; import { ProfileStore } from "../../store.ts"; import { callFirefoxOwner } from "../../firefox-runtime.ts";
const [out, address, exe, name, seconds = "40"] = process.argv.slice(2) as [string, string, string, string, string?]; const [who, seed] = name.split(":") as [string, string?];
const url = Buffer.from(address, "base64").toString(), root = realpathSync(process.env.RUNNER_TEMP ?? tmpdir()), dir = mkdtempSync(join(root, "fflook-tsf-")), pidFile = join(dir, "pids.json"), id = `tsf-${who}${seed ?? ""}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)), r: Record<string, unknown> = { who: name };
let child;
if (who === "stock") {
  writeFileSync(join(dir, "user.js"), ['"browser.shell.checkDefaultBrowser", false', '"browser.aboutwelcome.enabled", false', '"datareporting.policy.dataSubmissionEnabled", false', '"termsofuse.bypassNotification", true', '"browser.preonboarding.enabled", false', '"trailhead.firstrun.didSeeAboutWelcome", true', '"browser.startup.homepage_override.mstone", "ignore"', '"app.update.enabled", false',
    ...(process.env.PX ? ['"network.proxy.type", 1', ...["http", "ssl"].flatMap((k) => [`"network.proxy.${k}", "127.0.0.1"`, `"network.proxy.${k}_port", ${process.env.PX}`])] : [])].map((p) => `user_pref(${p});\n`).join(""));
  child = spawn(exe, ["-profile", dir, "-no-remote", url], { stdio: "ignore", env: process.env });
} else {
  const runtimes = join(root, "fflook-runtimes"); mkdirSync(runtimes, { recursive: true });
  const profile = buildProfile("firefox", who, id, seed ? Number(seed) : undefined);
  if (process.env.PX) profile.proxy = { type: "http", host: "127.0.0.1", port: process.env.PX, user: "", pass: "" } as any;
  const spec = { label: who, mode: "app", profile, runtimes, chromium: "", baseArgs: [`--aliasmode-launcher-pid=${process.pid}`], pidFile, firefox: { path: resolve(exe), sha256: await sha256File(resolve(exe)) } };
  writeFileSync(join(dir, "spec.json"), JSON.stringify(spec));
  child = spawn(process.execPath, [new URL("../engine-audit/auditx.ts", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), "open", join(dir, "spec.json"), dir, url], { stdio: "inherit", env: process.env });
}
await sleep(Number(seconds) * 1000);
const keys = ["suspect_score", "tampering", "tampering_confidence", "tampering_ml_score", "anomaly_score", "anti_detect_browser", "virtual_machine", "virtual_machine_ml_score", "bot", "vpn", "proxy", "incognito", "privacy_settings", "developer_tools", "ip_blocklist", "datacenter_result", "high_activity"];
const shot = spawnSync("powershell", ["-NoProfile", "-STA", "-Command", "Add-Type -AssemblyName System.Windows.Forms; $w=New-Object -ComObject WScript.Shell; $p=Get-Process | Where-Object { $_.MainWindowTitle -match 'Firefox|AliasMode|ingerprint' } | Select-Object -First 1; [void]$w.AppActivate($p.Id); Start-Sleep -Milliseconds 700; [System.Windows.Forms.SendKeys]::SendWait('^a'); Start-Sleep -Milliseconds 700; [System.Windows.Forms.SendKeys]::SendWait('^c'); Start-Sleep -Milliseconds 1500; [Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw"], { encoding: "utf8" }).stdout ?? "";
r.letters = shot.length; for (const k of keys) { const m = shot.match(new RegExp(`"?${k}"?\\s*:\\s*"?([^"\\n\\r,{]+)`)); if (m) r[k] = m[1]!.trim(); }
writeFileSync(`${out}.json`, JSON.stringify(r)); console.log(name, r.letters);
if (who !== "stock") { writeFileSync(`${pidFile}.stop`, ""); await sleep(5000); } else if (process.platform === "win32") spawnSync("taskkill", ["/F", "/T", "/PID", String(child.pid)]); child.kill("SIGKILL"); await sleep(1500);
if (process.platform === "win32" && who === "stock") spawnSync("taskkill", ["/F", "/IM", "firefox.exe"]);
try { rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 400 }); } catch {}
process.exit(0);
