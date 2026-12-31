#!/bin/bash
# pops.sh <percent or 100> <out dir>: the size of a page's pop-ups in normal browsers and in ours, at this display scale
set +e; set +m; PC=$1; O=$2; mkdir -p "$O"; X=scripts/osp; T="${RUNNER_TEMP//\\//}"; export OUT="$O" GOOGLE_API_KEY=no GOOGLE_DEFAULT_CLIENT_ID=no GOOGLE_DEFAULT_CLIENT_SECRET=no
export POPS="420x310 500x600 300x300 640x480 333x222"; W=1920; H=1080
if [ "$RUNNER_OS" = Windows ]; then
  powershell -NoProfile -Command "if (Get-Command Set-DisplayResolution -ErrorAction SilentlyContinue) { Set-DisplayResolution -Width 1920 -Height 1080 -Force }"
  [ "$PC" = 100 ] || powershell -NoProfile -ExecutionPolicy Bypass -File $X/dpi.ps1 $PC 2>&1 | tr -d '\r' | tee "$O/dpi.txt" | head -5
else export MORE=--use-mock-keychain; fi; M=$MORE
s=$(python -c "print('%g' % ($PC/100))" 2>/dev/null || python3 -c "print('%g' % ($PC/100))"); page() { (python -c "print(round(1920/$1), round(1080/$1))" 2>/dev/null || python3 -c "print(round(1920/$1), round(1080/$1))") | tr -d '\r'; }
geo() { local n=$1; shift; bun $X/wmgeo.ts "$n" "$@" > "$O/$n.txt" 2>&1; echo "== $n"; grep -E "^[0-9]+x|^stopped|TIME" "$O/$n.txt" | cut -c1-90 | tr '\n' '|'; echo; }
export NOSIZE=1; unset SCALE
# ONLYFF: is the first pop-up of Firefox another one beside a maximized window?
if [ "$ONLYFF" = log ]; then export POPS="420x310 420x310" MOZ_LOG="Widget:5,sync,timestamp"; for n in stock windows; do e=$FFSTOCK; [ $n = stock ] || e=$FFOURS; for f in maximized normal; do export FIRST=$f MOZ_LOG_FILE="$O/moz-$n-$f"; geo log-$n-$f firefox "$e" $([ $n = stock ] && echo none || echo $n) $(page $s); done; done; ls -la "$O" | awk '{print $5,$NF}'; exit 0; fi
if [ -n "$ONLYFF" ]; then for r in 1 2; do geo ff-stock-$r firefox "$FFSTOCK" none $(page $s); FIRST=maximized geo ff-stock-max-$r firefox "$FFSTOCK" none $(page $s); geo ff-windows-$r firefox "$FFOURS" windows $(page $s); FIRST=normal geo ff-windows-normal-$r firefox "$FFOURS" windows $(page $s); done; exit 0; fi
geo cr-stock chromium "$CHROME" none $(page $s)
for r in 1 1.25 1.5 1.75; do [ "$RUNNER_OS" = Windows ] || [ $r = 1 ] || continue; export SCALE=$r; geo cr-windows-$r chromium "$OURS" windows $(page $r); done
export SCALE=1; geo cr-macos-1 chromium "$OURS" macos $W $H; geo cr-linux-1 chromium "$OURS" linux $W $H
[ "$PC" = 100 ] || { export SCALE=$s; geo cr-linux-$s chromium "$OURS" linux $(page $s); }
if [ "$RUNNER_OS" = Windows ]; then export SCALE=2; geo cr-macos-2 chromium "$OURS" macos 960 540; geo cr-windows-2 chromium "$OURS" windows 960 540
else unset SCALE; for r in 1.25 1.5 1.75 2; do export MORE="$M --fingerprint-pixel-ratio=$r"; geo cr-windows-$r chromium "$OURS" windows $(page $r); done; geo cr-linux-1.5 chromium "$OURS" linux $(page 1.5); export MORE=$M; fi
unset SCALE; export FFSCALE=2; unset FFSCALE
geo ff-stock firefox "$FFSTOCK" none $(page $s); export AT=128,40,884,592; geo ff-stock-at firefox "$FFSTOCK" none $(page $s); unset AT
geo ff-windows firefox "$FFOURS" windows $(page $s); geo ff-linux firefox "$FFOURS" linux $(page $s); export FFSCALE=1; geo ff-macos-1 firefox "$FFOURS" macos $W $H
exit 0
