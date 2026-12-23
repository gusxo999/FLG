#!/bin/bash
# 무작위 일감 시험 한 판 — 갈래로 나눠 돌리고 합을 낸다: fuzz.sh <처음> <끝> [자세히] [크기]
bash lab/par.sh lab/fuzz.ts $1 $2 ${K:-11} ${3:-0} ${4:-6} > /tmp/fuzz$$.txt; grep -v '^@' /tmp/fuzz$$.txt | sort -t' ' -k2 -n; echo "합: $(grep '^@' /tmp/fuzz$$.txt | sort | uniq -c | tr '\n' ' ')"; rm /tmp/fuzz$$.txt
