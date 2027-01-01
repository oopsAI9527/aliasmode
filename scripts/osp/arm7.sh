#!/bin/bash
# arm7.sh <out dir>: how long each step of the worker page takes, and whether the page is visible then
set +e; set +m; D=$1; mkdir -p "$D"; export START=0 PROBELIMIT=400000; T="${RUNNER_TEMP//\\//}"
curl -fsSL --retry 5 -o "$T/ff64.exe" "https://ftp.mozilla.org/pub/firefox/releases/163.0b7/win64/en-US/Firefox%20Setup%20163.0b7.exe"; 7z x "$T/ff64.exe" "-o$T/stock64" -y > /dev/null; rm -f "$T/stock64/core/updater.exe"
A="$(dirname "$FFOURS")"; P="$T/f/pre"; cp -r "$A" "$P"
python - "$P/dependentlibs.list" <<'PY'
import sys
p=sys.argv[1]; b=open(p,'rb').read(); nl=b'\r\n' if b'\r\n' in b else b'\n'; l=[x for x in b.split(nl)]
i=next(k for k,x in enumerate(l) if x.strip().lower().startswith(b'xul.dll')); l[i:i]=[b'mozavutil.dll',b'mozavcodec.dll']; open(p,'wb').write(nl.join(l))
PY
one() { n=$1; p=$2; w=$3; L=$4; x="$FFOURS"; case $n in x64*) x="$T/stock64/core/firefox.exe";; pre*) x="$P/$(basename "$FFOURS")";; arm*) x="$FFSTOCK";; esac; a=$(date +%s); { LATE=$L PROBES=$p bun scripts/fflook/fflook.ts "$D/$n.json" "$x" $w 2>&1; echo "end"; } | while IFS= read -r l; do echo "$(( $(date +%s) - a )) $l"; done > "$D/$n.log"; }
one x64warm a_subtle stock 120000; one prewarm a_subtle windows 120000
one x64a d_wProg stock 400000; one prea d_wProg windows 200000; one ours d_wProg windows 400000; one preb d_wProg windows 200000; one arm d_wProg stock 200000
export MOREPREFS='["\"widget.windows.window_occlusion_tracking.enabled\", false", "\"dom.min_background_timeout_value\", 4", "\"dom.timeout.enable_budget_timer_throttling\", false"]'; one x64b d_wProg stock 400000
ls "$D" | wc -l
