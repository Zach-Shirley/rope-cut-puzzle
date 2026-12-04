#!/bin/sh
# Runs the solver on all levels in 6 parallel workers, then merges results.
ids=$(node -e "const s=require('fs').readFileSync('src/levels.ts','utf8');console.log([...s.matchAll(/id: '(\d-\d)'/g)].map(m=>m[1]).join(' '))")
set -- $ids
i=0; for id in "$@"; do eval "g$((i % 6))=\"\$g$((i % 6)) $id\""; i=$((i+1)); done
for k in 0 1 2 3 4 5; do eval "list=\$g$k"; npx vite-node scripts/solve.ts -- $list $EXTRA > test-shots/solve-w$k.log 2>&1 & done
wait
npx vite-node scripts/solve.ts -- --merge
cat test-shots/solve-w*.log | sort | cut -c1-400
