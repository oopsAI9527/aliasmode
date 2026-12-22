import { mkdir, readFile } from "node:fs/promises"; import { join } from "node:path";
import { buildNewProfile } from "../create.ts"; import { Launcher } from "../launcher.ts"; import { ProfileStore } from "../store.ts"; import { applySourceRuntime } from "../source-runtime.ts";
const [binary, root, sha, src] = process.argv.slice(2) as string[]; await mkdir(root!, { recursive: true });
const runtime = JSON.parse(await readFile(join(src!, "browser-runtime.json"), "utf8")); applySourceRuntime(runtime);
const store = new ProfileStore(join(root!, "s.sqlite")); const deadline = Date.now() + 240_000; let fails = 0, n = 0;
const launcher = new Launcher({ store, dataRoot: join(root!, "d"), binaryPath: runtime.chromium.path, expectedBinarySha256: runtime.chromium.sha256, firefoxBinaryPath: binary, expectedFirefoxBinarySha256: sha, headless: true, portRange: { start: 20000, end: 20999 } });
while (Date.now() < deadline && n < 30) { n++;
  const make = (engine: string) => { const p = buildNewProfile({ engine, ...(engine === "chromium" ? { chromiumRuntime: "cloakbrowser" } : {}), name: `${engine} ${n}`, screen: "1440x900" } as any, (id) => store.getProfile(id) !== null); store.upsertProfile(p); return p.id; };
  const ids = [make("firefox"), make("firefox"), make("chromium")]; const t = Date.now();
  const r = await Promise.allSettled(ids.map((id) => launcher.start(id, [], { autoNavigate: false })));
  const bad = r.filter((x) => x.status === "rejected").length; fails += bad; console.log(`ROUND ${n} failed=${bad} ms=${Date.now() - t}`);
  await Promise.all(ids.map((id) => launcher.stop(id).catch(() => false))); }
console.log(`TOTAL rounds=${n} failedStarts=${fails}`); process.exit(0);
