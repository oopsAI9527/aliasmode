#!/bin/bash
# zoomrun.sh <out folder>: what a page reads when a person zooms it (zoom.js) and how long a click counts (activation.js), in the normal browsers of this runner and in ours
O=$1; mkdir -p "$O"; H=scripts/osp; PY=python3; command -v python3 >/dev/null || PY=python; LIMIT() { if command -v timeout >/dev/null; then timeout 150 "$@"; else perl -e 'alarm shift; exec @ARGV' 150 "$@"; fi; }
run() { n=$1; shift; for t in 1 2; do LIMIT $PY $H/hand.py "$O/$n.json" "$@"; $PY -c "import json,sys; sys.exit(0 if not json.load(open(sys.argv[1], encoding='utf-8')).get('problem') else 1)" "$O/$n.json" && break; done; }
base="--fingerprint=1008532409 --fingerprint-noise=2,fonts=0,text=0,emoji=0,curves=0,gradients=0,webgl=0 --fingerprint-media-catalogue=2 --fingerprint-gpu-catalogue=2 --fingerprint-timezone=America/Chicago --fingerprint-locale=en-US --allow-browser-signin=false --force-prefers-no-reduced-motion --force-device-scale-factor=1 --disable-features=DeviceBoundSessions,EnableBoundSessionCredentials,FilterInstalledAppsWinMatching"
own=windows; [ "$RUNNER_OS" = macOS ] && own=macos
more=; [ "$RUNNER_OS" = Windows ] && { more=--remote-debugging-port=0; export NETLOG=1; }
export PROBE=$H/zoom.js
run stock chromium "$CHROME" - --test-type --disable-field-trial-config --force-device-scale-factor=1 $more
for c in windows macos linux; do run cr-$c chromium "$OURS" - $base --fingerprint-platform=$c; done
run ffstock firefox "$FFSTOCK"
bun $H/handcfg.ts $own "$O/cfg-$own.json"; run ff-$own firefox "$FFOURS" "$O/cfg-$own.json"
export PROBE=$H/activation.js
run act-stock chromium "$CHROME" - --test-type --disable-field-trial-config $more
run act-own chromium "$OURS" - $base --fingerprint-platform=$own
run act-ffstock firefox "$FFSTOCK"; run act-ffown firefox "$FFOURS" "$O/cfg-$own.json"
for f in act-stock act-own act-ffstock act-ffown; do echo "$f $($PY -c "import json,sys; print(json.dumps((json.load(open(sys.argv[1],encoding='utf-8')).get('light') or {}).get('out')))" "$O/$f.json")"; done
