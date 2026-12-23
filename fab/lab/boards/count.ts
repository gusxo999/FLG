/**
 * 기존 앱의 줄 표 셈(`makeItemLink`)에 모드 레시피의 값을 넣어 본다 — 기존 앱의 코드는 읽기만 한다.
 * 먼저 `OUT=lab/out/pairs.json npx vite-node lab/table.ts 0 0 1 high` 로 쌍을 적고, `npx vite-node lab/boards/count.ts <처음> <간격> <부모 대수 상한>`
 */
import { readFileSync } from "node:fs";
import { makeItemLink } from "../../../src/autoLayout/lineTable/make/build";
const [from, by, lim] = process.argv.slice(2).map(Number);
const pairs = JSON.parse(readFileSync("lab/out/pairs.json", "utf8")) as { d: number; p: number; cap: number; n: number }[];
const seen = new Set<string>(), t0 = performance.now(), n = { all: 0, ok: 0, none: 0, stopped: 0, error: 0, big: 0 };
let most = 0;
for (let i = from; i < pairs.length && performance.now() - t0 < 50000; i += by) {
  const x = pairs[i];
  if (x.n < 1) { n.big++; continue; }
  const N = Math.min(x.n, lim), M = Math.max(1, Math.ceil((N * x.d) / x.p - 1e-9)), key = [N, M, x.d, x.p, x.cap].map((v) => v.toFixed(6)).join();
  if (seen.has(key)) continue;
  seen.add(key); n.all++;
  try {
    const r = makeItemLink({ itemLink: "x", childModule: "c", parentModule: "p", spec: { parentCount: N, parentRate: x.d, childCount: M, childRate: x.p, lineCap: x.cap } });
    most = Math.max(most, r.lines.min);
    if (r.stopped) n.stopped++; else if (r.made) n.ok++; else n.none++;
  } catch (e) { n.error++; if (n.error < 3) console.log(key, String((e as Error).message).slice(0, 160)); }
}
console.log(JSON.stringify({ ...n, most, sec: Math.round((performance.now() - t0) / 1000) }));
