#!/bin/bash
# 씨앗을 번갈아 나눠 한꺼번에 돌린다: par.sh <스크립트> <처음> <끝> <몇 갈래> [나머지 인자]
# 갈래마다 처음 + i 부터 <몇 갈래> 씩 건너뛰며 맡는다. T 초가 지나면 끊고, 그때까지 낸 줄은 그대로 보인다
s=$1; a=$2; b=$3; k=$4; shift 4
d=$(mktemp -d)
for ((i=0;i<k;i++)); do (timeout ${T:-50} npx vite-node $s $((a+i)) $b $k "$@" > $d/$i.txt 2>&1 || echo "끊김: 갈래 $((a+i))" >> $d/$i.txt) & done
wait; cat $d/*.txt; rm -rf $d
