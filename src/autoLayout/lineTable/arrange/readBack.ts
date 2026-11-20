/**
 * 다시 읽기 — 놓기 파일만 보고 줄마다 child · parent 를 되읽는다(관측 전용 · 지어 낸 코드를 쓰지 않는다 — 계획서 Step 1 의 불변).
 *
 * 벨트는 놓인 방향으로 다음 칸에 넘긴다. 아무 벨트도 넘겨주지 않는 벨트가 줄의 시작이고, 넘겨받을 벨트가 없는 곳이 끝이다.
 * 인서터는 서쪽에서 집어 동쪽에 놓는다(`dir: "W"`). 머신에서 집어 벨트에 놓으면 그 벨트 칸의 줄에 싣는 머신(child), 벨트에서 집어 머신에 넣으면 받는 머신(To)이다.
 * 머신 번호는 쪽마다 위에서부터 센다 — 무한 상자에서 재료를 받는 머신이 자식, 무한 상자에 내는 머신이 부모다(레시피 이름으로 가른다).
 * 그래서 읽는 것은 *벨트가 머신들을 어느 차례로 지나나* 뿐이고, 짓는 쪽이 정한 행 · 열은 다시 쓰지 않는다.
 */
import type { PlaceEntry } from "./emit";
import { RECIPE } from "./emit";

export interface ReadLine { child: number[]; parent: number[] }
export interface ReadBack {
  lines: ReadLine[];
  /** 한 줄이 다른 줄로 흘러들거나 갈라지는 곳 · 줄에 닿지 않는 인서터 — 없어야 한다 */
  problems: string[];
}

const STEP = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const;

export function readBack(place: readonly PlaceEntry[]): ReadBack {
  const problems: string[] = [];
  const key = (x: number, y: number) => `${x},${y}`;
  const belts = new Map<string, PlaceEntry>();
  for (const p of place) if (p.name === "belt") belts.set(key(p.x, p.y), p);
  // 머신 칸 → (쪽, 번호)
  const plants = place.filter((p) => p.name === "plant").sort((a, b) => a.y - b.y);
  const machineAt = new Map<string, { side: "child" | "parent"; machine: number }>();
  const counter = { child: 0, parent: 0 };
  for (const p of plants) {
    const side = p.recipe === RECIPE.child ? "child" : "parent";
    const machine = ++counter[side];
    for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 3; dy++) machineAt.set(key(p.x + dx, p.y + dy), { side, machine });
  }
  // 벨트가 넘기는 곳 · 넘겨받는 수
  const next = (b: PlaceEntry) => { const [dx, dy] = STEP[b.dir!]; return belts.get(key(b.x + dx, b.y + dy)); };
  const feeds = new Map<string, number>();
  for (const b of belts.values()) {
    const n = next(b);
    if (n) feeds.set(key(n.x, n.y), (feeds.get(key(n.x, n.y)) ?? 0) + 1);
  }
  for (const [k, n] of feeds) if (n > 1) problems.push(`(${k}) 칸에 벨트 ${n} 개가 흘러든다 — 줄이 합쳐진다`);
  // 벨트 칸마다 싣는 · 받는 머신. 싣는 팔이 놓는 레인 — 팔은 서쪽에서 동쪽으로 놓는다. 벨트가 남 · 북으로 흐르면 먼 레인(동쪽 — 남이면 왼쪽 · 북이면 오른쪽),
  // 벨트가 동쪽(팔에서 멀어지는 쪽)으로 흐르면 진행 방향의 오른쪽 레인(docs/factorio/belt-lane-semantics.md §2 · 2026-10-25 사용자 확인).
  // 벨트가 팔 쪽(서쪽)으로 흘러오는 꼴은 그 확인에 없다. 칸마다 유입이 하나뿐이면 레인은 줄 끝까지 그대로라(같은 문서 ⑤ · ⑥) 칸마다의 레인을 견줘도 된다
  const loads = new Map<string, number>(), unloads = new Map<string, number>();
  const laneAt = new Map<string, "왼쪽" | "오른쪽" | "모름">();
  for (const a of place.filter((p) => p.name === "inserter")) {
    const src = key(a.x - 1, a.y), dst = key(a.x + 1, a.y);
    const sm = machineAt.get(src), dm = machineAt.get(dst);
    if (sm?.side === "child" && belts.has(dst)) {
      loads.set(dst, sm.machine);
      const d = belts.get(dst)!.dir;
      laneAt.set(dst, d === "S" ? "왼쪽" : d === "N" || d === "E" ? "오른쪽" : "모름");
    }
    else if (dm?.side === "parent" && belts.has(src)) unloads.set(src, dm.machine);
    else if (sm || dm) {
      if (!(sm?.side === "parent" || dm?.side === "child")) problems.push(`(${a.x}, ${a.y}) 인서터가 벨트에 닿지 않는다`);
    }
  }
  // 줄의 시작부터 따라간다
  const lines: ReadLine[] = [];
  const visited = new Set<string>();
  for (const b of belts.values()) {
    if (feeds.has(key(b.x, b.y))) continue;
    const ln: ReadLine = { child: [], parent: [] };
    const lanes = new Map<string, number[]>();
    for (let cur: PlaceEntry | undefined = b; cur; cur = next(cur)) {
      const k = key(cur.x, cur.y);
      if (visited.has(k)) { problems.push(`(${k}) 칸을 두 줄이 지난다`); break; }
      visited.add(k);
      const f = loads.get(k), t = unloads.get(k);
      if (f !== undefined && ln.child[ln.child.length - 1] !== f) ln.child.push(f);
      if (f !== undefined) { const l = laneAt.get(k)!; lanes.set(l, [...(lanes.get(l) ?? []), f]); }
      if (t !== undefined && ln.parent[ln.parent.length - 1] !== t) ln.parent.push(t);
    }
    if (lanes.size > 1 || lanes.has("모름")) {
      problems.push(`싣는 팔이 한 레인에 놓지 않는다 — ${[...lanes].map(([l, ms]) => `${l}: 자식 ${ms.join(" · ")}`).join(" / ")}`);
    }
    lines.push(ln);
  }
  if (visited.size !== belts.size) problems.push(`어느 줄에도 들지 않는 벨트 ${belts.size - visited.size} 칸 — 고리가 있다`);
  lines.sort((p, q) => (p.child[0] ?? 0) - (q.child[0] ?? 0) || (p.parent[0] ?? 0) - (q.parent[0] ?? 0));
  return { lines, problems };
}
