#!/bin/bash
# 갈래로 나눠 돌리고 합을 낸다: all.sh <단계들> <깊이들> <깊이마다 기계 수> [기록할 파일] — K 갈래, 갈래마다 T 초까지
f=$(mktemp); bash lab/par.sh lab/all.ts 0 0 ${K:-11} "$@" > $f; grep -v '^@' $f; echo "$1 $2 합: $(grep '^@' $f | sort | uniq -c | tr '\n' ' ')"; rm $f
