# macguards.py <firefox repo> <program> <out dir> <part> <parts> [test,test…]: the patch tests one after the other, with a time limit; exit codes in out/summary-<part>.txt
import os, signal, subprocess, sys, time
repo, exe, out, part, parts = sys.argv[1:6]; part, parts = int(part), int(parts); only = [x for x in (sys.argv[6] if len(sys.argv) > 6 else "").split(",") if x]
sys.path.insert(0, repo)
from ci.run_patch_guards import GROUPS
names = only or sorted({name for group in GROUPS.values() for name in group})
end, good, seen = time.time() + 68 * 60, 0, 0
with open(f"{out}/summary-{part}.txt", "w") as summary:
    for name in names[part::parts]:
        if time.time() > end: print(name, "no time left", file=summary, flush=True); continue
        start = time.time(); path = f"{out}/{name}.log"
        with open(path, "w") as log:
            p = subprocess.Popen([sys.executable, f"{repo}/browser/tests/playwright/patches/{name}.py", "--binary", exe], stdout=log, stderr=subprocess.STDOUT, cwd=repo, start_new_session=True)
            try: code = p.wait(300)
            except subprocess.TimeoutExpired:
                os.killpg(p.pid, signal.SIGKILL); code = "TIME OUT"
        subprocess.run(["pkill", "-9", "-f", "AliasMode.app/Contents"], capture_output=True)
        text = open(path, errors="replace").read()
        if len(text) > 60000: open(path, "w").write(text[:20000] + "\n…\n" + text[-40000:])
        seen += 1; good += code == 0; print(name, code, f"{time.time() - start:.0f}s", file=summary, flush=True)
print(f"{good} of {seen} pass")
