#!/bin/bash
# 가장 좋은 배치를 찾지 않고 낼 수 있나 — 보고서 5.7절의 수. 열 갈래로 나누어 함께 돌린다(3분쯤): bash lab/best.sh <결과를 둘 빈 폴더>
D="$1"; mkdir -p "$D"
for i in 0 1 2 3 4 5 6 7 8 9; do (
  for t in low mid high; do npx vite-node lab/three.ts forms $t 4,8,16 $i 10 > "$D/forms-$t-$i.jsonl"; done
  npx vite-node lab/order-best.ts all 20 $i 10 > "$D/order-$i.jsonl"
) & done; wait
node lab/best.cjs "$D"; npx vite-node lab/three.ts exits | grep -E "모두|비"; npx vite-node lab/order-best.ts check
