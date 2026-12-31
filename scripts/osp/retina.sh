#!/bin/bash
# retina.sh <out dir>: gives this Mac a virtual Retina display as its main one, then reads normal browsers and ours on it.
# CHROME, FFSTOCK, OURS, FFOURS = the four programs; SIZES = "<pixels wide>x<high>x<ppi> ..."
set +e; set +m
O=$1; mkdir -p "$O"; T=$RUNNER_TEMP; X=scripts/osp
clang -fobjc-arc -framework Cocoa -framework CoreGraphics -o "$T/vdisp" $X/vdisp.m > "$O/clang.txt" 2>&1 || { echo "clang failed"; head -20 "$O/clang.txt"; exit 1; }
limit() { perl -e 'alarm shift; exec @ARGV' "$@"; }
mkdir -p "$T/fp/windows" "$T/fp/macos"; for n in windows macos; do unzip -q -o "$T/packs-served/aliasmode-fonts-$n-3.zip" -d "$T/fp/$n"; done
export WINFONTS="$T/fp/windows" MACFONTS="$T/fp/macos" GOOGLE_API_KEY=no GOOGLE_DEFAULT_CLIENT_ID=no GOOGLE_DEFAULT_CLIENT_SECRET=no
flags() { local l; F=(); while IFS= read -r l || [ -n "$l" ]; do F+=("$l"); done; }
shot() { sleep 4; screencapture -x -t png "$1" 2>> "$O/shot.err"; }
for size in ${SIZES:-3024x1964x254 3840x2160x163}; do
  IFS=x read -r W H PPI <<< "$size"; D=$O/$W; mkdir -p "$D"; w=$((W/2)); h=$((H/2))
  "$T/vdisp" $W $H $PPI 1 > "$D/vdisp.txt" 2>&1 & V=$!
  for i in $(seq 60); do grep -q "^ready\|^failed" "$D/vdisp.txt" && break; kill -0 $V 2>/dev/null || break; sleep 0.5; done
  tail -1 "$D/vdisp.txt"; if ! grep -q "^ready" "$D/vdisp.txt"; then kill -9 $V 2>/dev/null; echo "no Retina display $size"; continue; fi
  export ALIASMODE_HOST_SCALE=2 ALIASMODE_HOST_SCREEN=${W}x${H} ALIASMODE_HOST_AVAIL=${W}x$((H-190)) OWN=macos
  for o in macos windows linux; do bun $X/appargs.ts "$PWD" "$OURS" $o 701 0 2> "$D/flags-$o.err" | sed -E 's/^--fingerprint-noise=.*/--fingerprint-noise=2,fonts=0,text=0,emoji=0,curves=0,gradients=0,webgl=0/' > "$D/flags-$o.txt"; done
  grep -h -- "screen-\|ratio\|scale\|window-" "$D"/flags-*.txt | tr '\n' ' '; echo
  WIN=$(grep -h -- '^--window-size' "$D/flags-macos.txt")
  # Chromium: what a page reads
  for n in stock macos windows linux; do if [ $n = stock ]; then P=$CHROME; F=("$WIN" --test-type); else P=$OURS; flags < "$D/flags-$n.txt"; fi
    for p in scr ratio; do LIMIT=60 limit 80 node $X/pf.mjs $X/$p.js "$D/cr-$n.$p.json" "$P" chromium --use-mock-keychain "${F[@]}" > "$D/cr-$n.$p.log" 2>&1; done
    # a picture of the real window with letters, lines and a drawing
    rm -rf "$T/sh"; "$P" "${F[@]}" --user-data-dir="$T/sh" --no-first-run --no-default-browser-check --use-mock-keychain "file://$PWD/$X/text.html" > /dev/null 2>&1 & B=$!; shot "$D/cr-$n.png"; kill $B; sleep 1; kill -9 $B 2>/dev/null; done
  # Chromium: windows. A normal Chrome, then each claim on a screen that is larger than this display
  export OUT="$D" MORE=--use-mock-keychain; unset SCALE NOSIZE
  limit 130 bun $X/wmgeo.ts crgeo-stock chromium "$CHROME" none $w $h > "$D/crgeo-stock.txt" 2>&1
  for c in macos windows linux; do limit 130 bun $X/wmgeo.ts crgeo-$c chromium "$OURS" $c 1920 1080 > "$D/crgeo-$c.txt" 2>&1; done
  limit 130 bun $X/wmgeo.ts crgeo-fit chromium "$OURS" windows $w $h > "$D/crgeo-fit.txt" 2>&1
  export NOSIZE=1; limit 90 bun $X/pip.ts crpip-stock "$CHROME" none $w $h > "$D/crpip-stock.txt" 2>&1
  for c in macos windows linux; do limit 90 bun $X/pip.ts crpip-$c "$OURS" $c 1920 1080 > "$D/crpip-$c.txt" 2>&1; done; unset NOSIZE
  # Firefox
  for n in none macos windows linux; do [ $n = none ] && P=$FFSTOCK s="$w $h" || P=$FFOURS s="1920 1080"
    limit 130 bun $X/wmgeo.ts ffgeo-$n firefox "$P" $n $s > "$D/ffgeo-$n.txt" 2>&1; limit 130 bun $X/ffpip.ts ffpip-$n "$P" $n $s > "$D/ffpip-$n.log" 2>&1; done
  for who in stock macos windows linux; do [ $who = stock ] && P=$FFSTOCK || P=$FFOURS
    NOCANVAS=1 START=0 LATE=60000 PROBES=scr,ratio limit 150 bun scripts/fflook/fflook.ts "$D/ff-$who.json" "$P" $who > "$D/ff-$who.log" 2>&1; done
  pkill -9 -f "Contents/MacOS/aliasmode" ; pkill -9 -f "Contents/MacOS/firefox"; pkill -9 -f "Contents/MacOS/Chromium"; pkill -9 -f "for Testing"
  kill -9 $V; sleep 3; echo "$size done: $(ls "$D" | wc -l) files"
done
# Does Apple's class take another transfer function (HDR)? Only the names stand in the sealed result
cat > "$T/names.m" <<'EOF'
#import <Cocoa/Cocoa.h>
#import <objc/runtime.h>
int main(void) { for (NSString* n in @[@"CGVirtualDisplayMode", @"CGVirtualDisplaySettings", @"CGVirtualDisplayDescriptor"]) { Class c = NSClassFromString(n); unsigned k; Method* m = class_copyMethodList(c, &k); printf("%s\n", n.UTF8String); for (unsigned i = 0; i < k; i++) printf("  %s %s\n", sel_getName(method_getName(m[i])), method_getTypeEncoding(m[i])); } }
EOF
clang -fobjc-arc -framework Cocoa -o "$T/names" "$T/names.m" && "$T/names" > "$O/names.txt" 2>&1
exit 0
