cd "F:/CodeStep/factorio-LayoutGenerator/fab"
for k in 0 1 2 3; do npx vite-node lab/tmp-cmp.ts high 0 6 $k/4 lab/out/q/diff-0-search-$k.json search; done
