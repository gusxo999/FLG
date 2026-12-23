cd "F:/CodeStep/factorio-LayoutGenerator/fab"
while pgrep -f tmp-cmp >/dev/null 2>&1 || powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -like '*tmp-cmp*' }) { exit 0 } else { exit 1 }"; do sleep 5; done
for k in 0 1 2 3; do npx vite-node lab/tmp-adj.ts lab/out/q/d1.json 1 12 $k 4; done
for k in 0 1; do npx vite-node lab/tmp-adj.ts lab/out/q/d2.json 2 25 $k 2; done
