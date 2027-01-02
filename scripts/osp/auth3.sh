#!/bin/bash
set +e; set +m; OWN=$1; D=$2; mkdir -p "$D"; O=scripts/osp; T="${RUNNER_TEMP//\\//}"; export GOOGLE_API_KEY=no GOOGLE_DEFAULT_CLIENT_ID=no GOOGLE_DEFAULT_CLIENT_SECRET=no
for n in windows macos; do mkdir -p "$T/fp/$n"; if [ "$OWN" = windows ]; then 7z x -y "-o$T/fp/$n" "$T/packs-served/aliasmode-fonts-$n-3.zip" > /dev/null; else unzip -q -o "$T/packs-served/aliasmode-fonts-$n-3.zip" -d "$T/fp/$n"; fi; done
export WINFONTS="$T/fp/windows" MACFONTS="$T/fp/macos"; X=macos; [ "$OWN" = macos ] && X=windows
for o in $OWN $X; do OWN=$OWN bun $O/appargs.ts "$PWD" "$OURS" $o 701 0 2> "$D/$o.err" | tr -d '\r' > "$D/$o.flags"; echo --force-device-scale-factor=1 >> "$D/$o.flags"; done
export KEY="$T/k.pem" CERT="$T/c.pem"; openssl req -x509 -newkey rsa:2048 -nodes -days 2 -keyout "$KEY" -out "$CERT" -subj "//CN=example.com" > /dev/null 2>&1; [ -s "$CERT" ] || openssl req -x509 -newkey rsa:2048 -nodes -days 2 -keyout "$KEY" -out "$CERT" -subj "/CN=example.com" > /dev/null 2>&1
if [ "$OWN" = windows ]; then
  MSYS_NO_PATHCONV=1 net stop http /y > "$D/http.txt" 2>&1
  UP=$(powershell -Command "(Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object ServerAddresses | Select-Object -First 1).ServerAddresses[0]" | tr -d '\r'); LAN=$(powershell -Command "(Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Select-Object -First 1).IPv4Address.IPAddress" | tr -d '\r')
  REAL="C:/Program Files/Google/Chrome/Application/chrome.exe"; node $O/dnsd.mjs "$D/dns.txt" "$UP" "$LAN" > "$D/dnsd.log" 2>&1 & DNSD=$!
  node $O/catch.mjs "$D/caught.txt" "$KEY" "$CERT" > "$D/catch.log" 2>&1 & CATCH=$!
  sleep 3; if nslookup www.example.com 127.0.0.1 2>&1 | grep -q 127.0.0.1 && nslookup github.com 127.0.0.1 2>&1 | grep -q -i "name:.*github"; then powershell -Command "Get-NetAdapter | Where-Object Status -eq 'Up' | Set-DnsClientServerAddress -ServerAddresses 127.0.0.1; Clear-DnsClientCache"; echo "own name server" > "$D/state.txt"; else nslookup github.com 127.0.0.1 > "$D/state.txt" 2>&1; fi
  MSYS_NO_PATHCONV=1 wevtutil sl Microsoft-Windows-DNS-Client/Operational /e:true /ms:104857600; S=$(powershell -Command "(Get-Date).ToString('o')" | tr -d '\r')
  printf '"Microsoft-Windows-Kernel-Network" 0x30 0x4\r\n"Microsoft-Windows-Kernel-Process" 0x10 0x4\r\n' > "$T/prov.txt"; MSYS_NO_PATHCONV=1 logman start own -pf "$(cygpath -w "$T/prov.txt")" -o "$(cygpath -w "$T/net.etl")" -ets -nb 64 256 -bs 256 -max 900 > "$D/logman.txt" 2>&1
  export SHOT="powershell -ExecutionPolicy Bypass -File $(cygpath -w "$PWD/$O/shot.ps1")"
else
  UP=$(scutil --dns | awk '/nameserver\[0\]/{print $3; exit}'); LAN=$(ipconfig getifaddr en0); N=$(command -v node)
  (sudo "$N" $O/dnsd.mjs "$D/dns.txt" "$UP" "$LAN" > "$D/dnsd.log" 2>&1 &); (sudo "$N" $O/catch.mjs "$D/caught.txt" "$KEY" "$CERT" > "$D/catch.log" 2>&1 &)
  sleep 3; if dig +short +time=3 @127.0.0.1 www.example.com | grep -q 127.0.0.1 && [ -n "$(dig +short +time=5 @127.0.0.1 github.com)" ]; then networksetup -listallnetworkservices | tail -n +2 | while read -r s; do sudo networksetup -setdnsservers "$s" 127.0.0.1; done; sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder; echo "own name server" > "$D/state.txt"; else echo no > "$D/state.txt"; fi
  REAL="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; (sudo tcpdump -i pktap,all -k NP -n -l 'not host 127.0.0.1 and not host ::1 and (udp or (tcp[tcpflags] & 2 != 0) or ip6)' > "$T/net.txt" 2> "$D/tcpdump.err" &)
  export SHOT="screencapture -x"
fi
sleep 2; say() { echo "$1 $(date -u +%H:%M:%S)" >> "$D/times.txt"; }
say a-stock; node $O/auth3.mjs "$D/a-stock.json" c "$REAL" - cstock > "$D/a-stock.log" 2>&1
say a-own; node $O/auth3.mjs "$D/a-own.json" c "$OURS" "$D/$OWN.flags" cown > "$D/a-own.log" 2>&1
say a-x; node $O/auth3.mjs "$D/a-x.json" c "$OURS" "$D/$X.flags" cx > "$D/a-x.log" 2>&1
say a-pub; node $O/auth3.mjs "$D/a-pub.json" c "$PUB" "$D/$OWN.flags" cpub > "$D/a-pub.log" 2>&1
say a-set; STATE=1 node $O/auth3.mjs "$D/a-set.json" c "$PUB" "$D/$OWN.flags" cset > "$D/a-set.log" 2>&1
say k-stock; node $O/srv2.mjs "$D/k-stock.json" "$REAL" "$KEY" "$CERT" > "$D/k-stock.log" 2>&1
say k-own; node $O/srv2.mjs "$D/k-own.json" "$OURS" "$KEY" "$CERT" "$D/$OWN.flags" > "$D/k-own.log" 2>&1
say k-x; node $O/srv2.mjs "$D/k-x.json" "$OURS" "$KEY" "$CERT" "$D/$X.flags" > "$D/k-x.log" 2>&1
say end; sleep 4
if [ "$OWN" = windows ]; then
  logman stop own -ets > /dev/null; powershell -ExecutionPolicy Bypass -File $O/net2.ps1 "$(cygpath -w "$T/net.etl")" "$S" "$(cygpath -w "$D/net.json")" > "$D/net.log" 2>&1
  powershell -Command "Get-NetAdapter | Where-Object Status -eq 'Up' | Set-DnsClientServerAddress -ResetServerAddresses; Clear-DnsClientCache"; kill $CATCH $DNSD
else sudo pkill tcpdump; networksetup -listallnetworkservices | tail -n +2 | while read -r s; do sudo networksetup -setdnsservers "$s" empty; done; sleep 2; head -c 6000000 "$T/net.txt" > "$D/net.txt"; sudo chown -R "$(id -un)" "$D"; fi
ls -la "$D" | cut -c20-; exit 0
