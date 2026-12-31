#!/bin/bash
# ffpipreal.sh <our release tag> <file name part, e.g. win.x86_64> <out folder>: what a page reads in the small windows of a normal Firefox 163.0b7 and of our Firefox with each claim
T=${RUNNER_TEMP//\\//}/b; O=$3; mkdir -p "$T/ff" "$T/our" "$O"; V=163.0b7; A=https://archive.mozilla.org/pub/firefox/releases/$V
curl -fsSL --retry 6 --retry-all-errors -o "$T/our.zip" "https://github.com/aliasmode/aliasmode-firefox/releases/download/$1/aliasmode-163.0b7-beta.43-$2.zip"
case $OSTYPE in
  darwin*) curl -fsSL --retry 6 --retry-all-errors -o "$T/ff.dmg" "$A/mac/en-US/Firefox%20$V.dmg"; hdiutil attach -quiet -nobrowse -mountpoint "$T/mnt" "$T/ff.dmg"; cp -R "$T"/mnt/Firefox*.app "$T/ff/"; hdiutil detach -quiet "$T/mnt"
    ditto -x -k "$T/our.zip" "$T/our"; xattr -cr "$T/our"; FF=$(ls -d "$T"/ff/*.app/Contents/MacOS/firefox); OUR="$T/our/AliasMode.app/Contents/MacOS/aliasmode"; own=macos
    read -r W H < <(system_profiler SPDisplaysDataType -json | grep -oE '_spdisplays_pixels" : "[0-9]+ x [0-9]+' | head -1 | grep -oE '[0-9]+ x [0-9]+' | tr -d x);;
  *) curl -fsSL --retry 6 --retry-all-errors -o "$T/ff.exe" "$A/win64/en-US/Firefox%20Setup%20$V.exe"; 7z x "$T/ff.exe" "-o$T/ff" -y > /dev/null; 7z x "$T/our.zip" "-o$T/our" -y > /dev/null; FF=$T/ff/core/firefox.exe; OUR=$(find "$T/our" -name aliasmode.exe | head -1); own=windows
    read -r W H < <(powershell -NoProfile -Command 'Add-Type -A System.Windows.Forms; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; "$($b.Width) $($b.Height)"' | tr -d '\r');;
esac
W=${W:-1024}; H=${H:-768}; echo "screen $W $H"; ls -la "$FF" "$OUR" | cut -c1-60; export OUT="$O"
for k in stock $own stock2 windows macos linux; do [ $k = "$own" ] && n=own || n=$k; case $k in stock*) P="$FF" c=none;; *) P="$OUR" c=$k;; esac
  echo "== $n"; bun scripts/osp/ffpip.ts "$n" "$P" $c "$W" "$H" > "$O/$n.log" 2>&1; echo "lines $(wc -l < "$O/$n.log")"; case $n in stock*) cat "$O/$n.log";; esac; done
