cd "F:/CodeStep/factorio-LayoutGenerator/fab"
for how in rule search; do for k in 0 1 2 3; do ONLY=lab/out/q/d1.json npx vite-node lab/tmp-cmp.ts high 1 12 $k/4 lab/out/q/diff-1-$how-$k.json $how; done; done
for k in 0 1 2 3; do npx vite-node lab/tmp-cmp.ts high 0 6 $k/4 lab/out/q/diff-0-search-$k.json search; done
for how in rule search; do for k in 0 1; do ONLY=lab/out/q/d2.json npx vite-node lab/tmp-cmp.ts high 2 25 $k/2 lab/out/q/diff-2-$how-$k.json $how; done; done
