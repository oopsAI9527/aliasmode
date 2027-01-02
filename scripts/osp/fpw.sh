#!/bin/bash
# fpw.sh <own system> <out dir>: the page in PAGE64 with normal Firefox and with our own profiles, fresh ones, three rounds
set +e; set +m; D=$2; mkdir -p "$D"; D="$(cygpath -m "$D")"
v() { echo "== $1 $(date -u +%T)"; bun scripts/osp/tsf.ts "$D/$1" "$PAGE64" "$2" "$3" 40 2>&1 | grep -v "Warning: ws"; }
for r in 1 2 3; do v stock-$r "$FFSTOCK" stock; v windows-$r "$FFOURS" windows:72$r; done; exit 0
