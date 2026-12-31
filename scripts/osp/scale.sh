#!/bin/bash
# scale.sh <percent> <out dir>: a Windows computer whose display has this scale: windows, frames, ratio and small windows in normal browsers and in ours with several pinned scales
set +e; set +m; PC=$1; O=$2; mkdir -p "$O"; X=scripts/osp; T="${RUNNER_TEMP//\\//}"
powershell -NoProfile -Command "if (Get-Command Set-DisplayResolution -ErrorAction SilentlyContinue) { Set-DisplayResolution -Width 1920 -Height 1080 -Force }"
powershell -NoProfile -ExecutionPolicy Bypass -File $X/dpi.ps1 $PC 2>&1 | tr -d '\r' | tee "$O/dpi.txt" | head -5
s=$(python -c "print(('%g' % ($PC/100)))"); page() { python -c "import math; r=float('$1'); print(round(1920/r), round(1080/r))"; }
native() { cygpath -w "$1"; }; export GOOGLE_API_KEY=no GOOGLE_DEFAULT_CLIENT_ID=no GOOGLE_DEFAULT_CLIENT_SECRET=no OUT="$O"
for n in windows macos; do mkdir -p "$T/fp/$n"; 7z x -y "-o$(native "$T/fp/$n")" "$(native "$T/packs-served/aliasmode-fonts-$n-3.zip")" > /dev/null; done
export WINFONTS="$(native "$T/fp/windows")" MACFONTS="$(native "$T/fp/macos")"
geo() { local n=$1; shift; timeout 130 bun $X/wmgeo.ts "$n" "$@" > "$O/$n.txt" 2>&1; echo "$n: $(grep -c outer "$O/$n.txt") lines"; }
# normal Chrome without and with a forced scale, then our Windows profile with each pinned scale and our Mac and Linux profiles
unset SCALE; geo cr-stock chromium "$CHROME" none $(page $s); export SCALE=$s; geo cr-stock-forced chromium "$CHROME" none $(page $s)
for r in 1 1.25 1.5 2; do export SCALE=$r; geo cr-windows-$r chromium "$OURS" windows $(page $r); done
for r in 1 2; do export SCALE=$r; geo cr-macos-$r chromium "$OURS" macos 1920 1080; done; export SCALE=$s; geo cr-linux-$s chromium "$OURS" linux $(page $s); unset SCALE
export NOSIZE=1; timeout 90 bun $X/pip.ts crpip-stock "$CHROME" none $(page $s) > "$O/crpip-stock.txt" 2>&1
for r in 1 1.25 1.5; do export SCALE=$r; timeout 90 bun $X/pip.ts crpip-windows-$r "$OURS" windows $(page $r) > "$O/crpip-windows-$r.txt" 2>&1; done; export SCALE=1; timeout 90 bun $X/pip.ts crpip-macos-1 "$OURS" macos 1920 1080 > "$O/crpip-macos-1.txt" 2>&1; unset SCALE NOSIZE
# what a page can measure of the ratio, with the switches of the app: a new profile made on this computer
export ALIASMODE_HOST_SCALE=$s ALIASMODE_HOST_SCREEN=1920x1080 ALIASMODE_HOST_AVAIL=1920x1032 OWN=windows
flags() { local l; F=(); while IFS= read -r l || [ -n "$l" ]; do F+=("$l"); done; }
for o in windows macos linux; do bun $X/appargs.ts "$PWD" "$OURS" $o 701 1 2> "$O/flags-$o.err" | tr -d '\r' | sed -E 's/^--fingerprint-noise=.*/--fingerprint-noise=2,fonts=0,text=0,emoji=0,curves=0,gradients=0,webgl=0/' > "$O/flags-$o.txt"; done
grep -h -- "screen-\|ratio\|scale\|window-" "$O"/flags-*.txt | tr '\n' ' '; echo; WIN=$(grep -h -- '^--window-size' "$O/flags-windows.txt")
for p in scrw ratio; do LIMIT=60 timeout 80 node $X/pf.mjs $X/$p.js "$O/crp-stock.$p.json" "$CHROME" chromium --remote-debugging-port=0 --test-type "$WIN" > "$O/crp-stock.$p.log" 2>&1
  for o in windows macos linux; do flags < "$O/flags-$o.txt"; LIMIT=60 timeout 80 node $X/pf.mjs $X/$p.js "$O/crp-$o.$p.json" "$OURS" chromium --remote-debugging-port=0 "${F[@]}" > "$O/crp-$o.$p.log" 2>&1; done; done
# Firefox: windows, small windows, and the app's own start (a Mac profile gets the ratio of a Mac)
if [ "$2" != - ] && [ -n "$FFOURS" ] && [ -z "$NOFF" ]; then
  geo ff-stock firefox "$FFSTOCK" none $(page $s); geo ff-windows firefox "$FFOURS" windows $(page $s); geo ff-linux firefox "$FFOURS" linux $(page $s); export FFSCALE=1; geo ff-macos-1 firefox "$FFOURS" macos 1920 1080; export FFSCALE=2; geo ff-macos-2 firefox "$FFOURS" macos 960 540; unset FFSCALE
  for n in none windows macos; do [ $n = none ] && P=$FFSTOCK || P=$FFOURS; [ $n = macos ] && { export SCALE=1; w="1920 1080"; } || w="$(page $s)"; timeout 130 bun $X/ffpip.ts ffpip-$n "$P" $n $w > "$O/ffpip-$n.log" 2>&1; unset SCALE; done
  for who in stock windows macos linux; do [ $who = stock ] && P=$FFSTOCK || P=$FFOURS; NOCANVAS=1 START=0 LATE=60000 PROBES=scrw,ratio timeout 150 bun scripts/fflook/fflook.ts "$O/ffp-$who.json" "$P" $who > "$O/ffp-$who.log" 2>&1; echo "ffp-$who $(stat -c %s "$O/ffp-$who.json" 2>/dev/null)"; done
fi; exit 0
