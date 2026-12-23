#!/bin/bash
# 설치된 게임과 모드에서 앱이 읽는 파일까지 한 번에: go.sh <게임 폴더> <unpack.py 로 푼 폴더> <mod-settings.dat 또는 -> <낼 이름>
# data/local/<이름>.json 은 게임의 원형 그대로이고, data/local/<이름>-export.json 은 앱의 「게임 데이터 → 파일」이 읽는 꼴이다.
cd "$(dirname "$0")/../.." && mkdir -p data/local && python -I -X utf8 data/mods/run.py "$1" "$2" "$3" "data/local/$4.json" | tail -2
en=(); ko=(); while IFS= read -r d; do case "$d" in */en) en+=("$d");; */ko) ko+=("$d");; esac; done < <(find "$2" -type d \( -path '*/locale/en' -o -path '*/locale/ko' \) | sort)
node data/mods/to-export.mjs "data/local/$4.json" "data/local/$4-export.json" "$1/data/base/locale/en" "${en[@]}" "$1/data/base/locale/ko" "${ko[@]}"
