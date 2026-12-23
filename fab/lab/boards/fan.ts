// Fan-Out — 자식 한 대의 생산량이 줄 하나가 나르는 양보다 많은 판. 받는 머신이 모두 100% 도는가를 싣는 방법마다 잰다.
//
// 저장소 루트에서 돌린다. 몫으로 나눠 한꺼번에 돌리면 묶음 하나에 1분쯤 걸린다.
//   npx vite-node fab/lab/boards/fan.ts run <판> <방법들> <몫 번호> <몫 수>     결과는 같은 폴더의 fan-<판>-<방법들>-<몫 번호>.jsonl
//   npx vite-node fab/lab/boards/fan.ts sum                                     나온 결과를 fan.json 하나로 모으고 보고서에 적은 수를 뽑는다
//   npx vite-node fab/lab/boards/fan.ts long <몫 번호> <몫 수>                  fan.json 의 cover 가운데 10분 안에 자리 잡지 않은 판을 1시간까지 다시 잰다
//
// 판: fan 은 자식 한 대가, big 은 부모 한 대가 줄 하나보다 많이 다룬다. less 는 whole.ts 의 378판이다(둘 다 줄 하나 안쪽).
// 방법: 짓는 코드(arrange)와 시간 계산기(simulateLayout)는 기존 저장소의 것을 그대로 부른다. 고치지 않는다.
//   first   지금 규칙 그대로 — 시험 전용 잣대(ruler)가 낸 첫 후보. 여러 줄에 싣는 자식이 그 줄을 다른 자식과 함께 써도 된다
//   first3  first 와 같되 꺼 둔 The Small Share Rule 3 을 켠다(그 머신을 마지막으로 들르지 않는 줄의 몫은 다른 줄의 몫보다 작지 않다)
//   strict  first3 의 *작지 않다* 를 *크다* 로 바꾼다. 그러면 정확히 반인 몫은 두 줄 모두에서 마지막으로 들러야 한다. 이 파일로는 다시 돌리지 못한다 —
//           기존 저장소를 고치지 않으려고, ruler 를 베껴 machine.ts 의 그 부등식 하나만 strict: true 로 바꾼 사본으로 쟀고 사본은 지웠다. 결과만 fan.json 에 있다
//   share   받는 쪽은 아래 넷과 똑같이 나누고, 싣는 쪽만 자식을 위에서부터 차례로 채운다. 자식의 양이 줄의 경계에 걸리면 줄을 다른 자식과 함께 쓴다
//   even    share 와 같되 자식마다 똑같이 낸다고 본다
//   own     여러 줄에 싣는 자식은 그 줄들을 혼자 쓴다. 받는 쪽은 한 줄에 작은 몫 하나(C4)이고 그 몫을 하류 끝에 둔다
//   cover   own 에 더해, 그 자식은 제 줄에서 받는 부모가 모두 제 줄에서만 받는다고 쳐도 모자라지 않게 낸다
//   keep    cover 와 같되 자식을 늘리지 않고 줄만 늘린다
//   one     자식은 무조건 한 줄에만 싣는다(Fan-Out 을 만들지 않는다). 받는 쪽은 같다
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { arrange } from "../../../src/autoLayout/lineTable/arrange/build";
import { minLineCount } from "../../../src/autoLayout/lineTable/query";
import { countItemLink } from "../../../src/autoLayout/lineTable/ruler/build";
import { ruleTable } from "../../../src/autoLayout/lineTable/ruler/rules";
import type { CandidateRow, LinkSpec } from "../../../src/autoLayout/lineTable/types";
import { simulateLayout } from "../../../src/analysis/flow/simulate";
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from "../../../src/layoutLink/codec";

const here = dirname(fileURLToPath(import.meta.url));
const kit = JSON.parse(readFileSync(resolve(here, "../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json"), "utf8")) as { entities: never[]; recipes: never[] };
/** 줄 하나가 나르는 양 · 3×3 머신 한 면의 인서터 칸(자식 하나가 쓸 수 있는 줄의 수) · 부모 한 대를 몇으로 나눈 자리에서 끊나 */
const CAP = 15, SLOTS = 3, Q = 12;
/** 자식 하나가 혼자 쓰는 줄들의 끊는 자리 — 판 하나 안에서만 다시 쓴다 */
const memo = new Map<string, { cost: number; cuts: number[] } | null>();

export function simulate(spec: LinkSpec, cand: CandidateRow, maxSeconds = 600) {
  const r = arrange(spec, cand);
  if (!r.ok) return { stuck: r.reason };
  const merged: LayoutLinkPayload = { v: 1, entities: kit.entities, recipes: [...kit.recipes, ...(r.file.recipes as never[])], modules: [], cells: [] };
  const lookup = prototypesOf(merged);
  const { cells } = cellsOfPlacements(r.file.place as Placement[], lookup.entityMap);
  const sim = simulateLayout(gridFromPayload({ ...merged, cells }), { ...lookup, inserterOverrides: r.file.inserterOverrides, interiorBbox: null }, { maxSeconds });
  const u = (side: string) => r.built.machines.filter((m) => m.side === side).map((m) => sim.machines.find((q) => q.x === m.x && q.y === m.y)?.u ?? NaN);
  return { parents: u("parent"), children: u("child"), settled: sim.settled, same: r.same };
}

/**
 * 나눔 하나를 바로 만든다. 자식은 위에서부터 묶음으로 나뉘고, 묶음은 둘 가운데 하나다 —
 * 자식 여럿이 줄 하나를 함께 쓰거나(그 자식들은 그 줄에만 싣는다), 자식 하나가 줄 여럿을 혼자 쓴다(`alone` 일 때만).
 * 받는 쪽은 부모 한 대를 1/12 로 나눈 자리에서 끊고, 한 줄의 두 끝에 작은 몫이 함께 오지 않게 한다. 없으면 null
 *
 * `cover` 면 줄 여럿을 혼자 쓰는 자식에게 하나를 더 요구한다. 두 자식의 줄에서 받는 부모는 어느 쪽에서 얼마를 가져갈지 시킬 수 없으므로,
 * 그 부모들이 모두 이 자식의 줄에서만 가져간다고 쳐도(줄마다 `CAP` 까지) 이 자식이 다 낼 수 있어야 한다. 그러면 어떻게 가져가든 줄이 모두 밀려서 모자라는 줄이 없다.
 */
export function divide({ parentCount: N, parentRate: d, childCount: M, childRate: p }: LinkSpec, L: number, alone: boolean, cover = false): (CandidateRow & { ends: number[] }) | null {
  if (L > M * (alone ? SLOTS : 1)) return null; // 줄마다 자식이 하나는 있어야 하고, 자식 하나는 칸 수만큼의 줄에만 싣는다
  const end = N * Q, unit = d / Q, no = Infinity;
  /** 부모 쪽 [a, b) 를 줄 하나가 맡을 때 — 놓을 수 없으면 무한. 차지 않은 줄 · 걸친 부모가 적은 것이 작다 */
  const line = (a: number, b: number, give: number) => {
    const amount = (b - a) * unit, cap = Math.min(CAP, give);
    if (b <= a || amount > cap + 1e-6) return no;
    const top = a % Q ? Math.min(Q - (a % Q), b - a) : 0, bottom = b % Q ? Math.min(b % Q, b - a) : 0;
    if (Math.floor(a / Q) !== Math.floor((b - 1) / Q) && top && bottom && top <= Q / 2 && bottom <= Q / 2) return no;
    return amount / cap + (b % Q ? 0.001 : 0);
  };
  /** 줄들(끊는 자리 `cuts`)에서 받는 부모가 모두 이 줄들에서만 받을 때 이 줄들이 나르는 양 — 부모와 줄이 위에서부터 차례로 놓여 있어서 위의 부모부터 채우면 가장 많다 */
  const drawn = (cuts: number[]) => {
    let all = 0, m = Math.floor(cuts[0] / Q), left = d;
    for (let i = 1; i < cuts.length; i++) {
      let room = CAP;
      for (const to = Math.ceil(cuts[i] / Q); m < to && room > 1e-9;) {
        const x = Math.min(room, left); room -= x; left -= x; all += x;
        if (left > 1e-9) break;
        m++; left = d;
      }
      // 이 줄에서 받는 부모를 다 채웠거나 줄이 찼다 — 다음 줄이 닿는 부모부터
      const next = Math.floor(cuts[i] / Q);
      if (m < next) { m = next; left = d; }
    }
    return all;
  };
  /** 자식 하나가 [a, b) 를 줄 k 개로 혼자 맡는 가장 좋은 끊는 자리 */
  const solo = (k: number, a: number, b: number): { cost: number; cuts: number[] } | null => {
    if (b - a < k || (b - a) * unit > Math.min(p, k * CAP) + 1e-6) return null;
    const id = `${k},${a},${b}`, had = memo.get(id);
    if (had !== undefined) return had;
    let best: { cost: number; cuts: number[] } | null = null;
    const go = (cuts: number[], cost: number) => {
      const from = cuts[cuts.length - 1], rest = k - cuts.length + 1;
      if (rest === 1) {
        const c = Math.max(cost, line(from, b, p)), all = [...cuts, b];
        if (c < (best?.cost ?? no) && (!cover || drawn(all) <= p + 1e-6)) best = { cost: c, cuts: all };
        return;
      }
      for (let c = Math.max(from + 1, b - Math.floor(((rest - 1) * CAP) / unit + 1e-6)); c <= b - rest + 1; c++) {
        const x = line(from, c, p);
        if (x === no) { if ((c - from) * unit > CAP) break; continue; }
        if (Math.max(cost, x) < (best?.cost ?? no)) go([...cuts, c], Math.max(cost, x));
      }
    };
    go([a], 0);
    memo.set(id, best);
    return best;
  };
  interface S { cost: number; from: S | null; kids: number; pos: number; m: number; k: number; start: number }
  const layers: Map<number, S>[] = Array.from({ length: L + 1 }, () => new Map());
  layers[0].set(0, { cost: 0, from: null, kids: 0, pos: 0, m: 0, k: 0, start: 0 });
  for (let l = 0; l < L; l++) for (const s of layers[l].values()) {
    const put = (m: number, k: number, to: number, cost: number) => {
      if (cost === no) return;
      const id = (s.kids + m) * 1000 + to, c = Math.max(s.cost, cost), old = layers[l + k].get(id);
      if (!old || c < old.cost) layers[l + k].set(id, { cost: c, from: s, kids: s.kids + m, pos: to, m, k, start: s.pos });
    };
    for (let to = s.pos + 1; to <= end; to++) {
      for (let m = 1; m <= M - s.kids; m++) put(m, 1, to, line(s.pos, to, m * p));
      if (alone && s.kids < M) for (let k = 2; k <= SLOTS && l + k <= L; k++) put(1, k, to, solo(k, s.pos, to)?.cost ?? no);
    }
  }
  const last = layers[L].get(M * 1000 + end);
  if (!last) return null;
  const lines: CandidateRow["lines"] = [], ends: number[] = [];
  for (let s: S | null = last; s?.from; s = s.from) {
    const cuts = s.k > 1 ? solo(s.k, s.start, s.pos)!.cuts : [s.start, s.pos];
    for (let i = cuts.length - 1; i > 0; i--) {
      const lo = cuts[i - 1], hi = cuts[i], a = Math.floor(lo / Q) + 1, b = Math.ceil(hi / Q);
      const parent = Array.from({ length: b - a + 1 }, (_, j) => a + j), top = lo % Q ? Q - (lo % Q) : 0;
      if (top && top <= Q / 2) parent.reverse(); // 걸친 부모의 작은 몫이 하류 끝에 오게
      ends.unshift(hi);
      lines.unshift({ line: 0, child: Array.from({ length: s.m }, (_, j) => s!.kids - s!.m + 1 + j), parent });
    }
  }
  return { id: 0, lineCount: L, lines: lines.map((x, i) => ({ ...x, line: i + 1 })), ends };
}

/** 받는 쪽은 `divide` 로 나누고, 싣는 쪽은 자식을 위에서부터 차례로 채운다. 자식마다 `each` 만큼 내고 나서 다음 자식으로 넘어간다 */
export function share(spec: LinkSpec, L: number, each: number): CandidateRow | null {
  const base = divide({ ...spec, childCount: L, childRate: CAP }, L, false);
  if (!base) return null;
  let m = 1, left = each;
  const lines = base.lines.map((l, i) => {
    const child: number[] = [];
    for (let rest = ((base.ends[i] - (base.ends[i - 1] ?? 0)) * spec.parentRate) / Q; rest > 1e-6;) {
      if (child[child.length - 1] !== m) child.push(m);
      const x = Math.min(rest, left); rest -= x; left -= x;
      if (left <= 1e-6 && m < spec.childCount) { m++; left = each; }
    }
    return { ...l, child };
  });
  return { id: 0, lineCount: L, lines };
}

/** 자식마다 싣는 줄의 수 */
const uses = (lines: { child: number[] }[]) => { const n = new Map<number, number>(); for (const l of lines) for (const m of l.child) n.set(m, (n.get(m) ?? 0) + 1); return n; };
/** 여러 줄에 싣는 자식이 다른 자식과 함께 쓰는 줄이 있나 */
const shared = (lines: { child: number[] }[]) => { const n = uses(lines); return lines.some((l) => l.child.length > 1 && l.child.some((m) => n.get(m)! > 1)); };

/** 더하는 것(자식 + 줄)이 가장 적은 나눔. 같으면 자식을 덜 늘리는 쪽. 자식은 `kids` 대까지만 늘린다 */
export function least(spec: LinkSpec, alone: boolean, cover = false, kids = Infinity): { spec: LinkSpec; cand: CandidateRow } | null {
  memo.clear();
  for (let more = 0; more <= 30; more++) for (let e = 0; e <= Math.min(more, kids); e++) {
    const s = { ...spec, childCount: spec.childCount + e }, cand = divide(s, minLineCount(spec) + more - e, alone, cover);
    if (cand) return { spec: s, cand };
  }
  return null;
}
function make(spec: LinkSpec, way: string): { spec: LinkSpec; cand: CandidateRow } | string {
  if (way === "first" || way === "first3") {
    try {
      const r = countItemLink({ itemLink: "x", childModule: "x", parentModule: "p", spec }, ruleTable({ shares: way === "first3" }), undefined, { timeLimitMs: 6_000 });
      return r.candidate ? { spec, cand: r.candidate } : String(r.stopped);
    } catch (e) { return (e as Error).message; }
  }
  if (way === "share" || way === "even") {
    // 줄은 받는 쪽을 나눌 수 있는 가장 적은 수
    for (let L = minLineCount(spec); L < 40; L++) {
      const cand = share(spec, L, way === "share" ? spec.childRate : (spec.parentCount * spec.parentRate) / spec.childCount);
      if (cand) return { spec, cand };
    }
    return "없음";
  }
  if (!["own", "cover", "keep", "one"].includes(way)) throw new Error(`모르는 방법: ${way}`);
  return least(spec, way !== "one", way === "cover" || way === "keep", way === "keep" ? 0 : Infinity) ?? "없음";
}

const low = [1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 9, 10, 12, 15], high = [16, 18, 20, 22.5, 24, 25, 30, 36, 40, 45];
const GRID = { fan: { N: 8, d: low, p: high, M: Infinity }, less: { N: 8, d: low, p: low, M: 8 }, big: { N: 5, d: high, p: [5, 7.5, 10, 15, 20, 30, 45], M: 12 } };
type Grid = keyof typeof GRID;
interface Got { M: number; L: number; lines: { child: number[]; parent: number[] }[]; shared: boolean; none?: string; stuck?: string; min?: number; settled?: boolean; same?: boolean; long?: number }
type Row = { grid: Grid; N: number; d: number; p: number; M: number; L: number } & Partial<Record<string, Got | number | string>>;
const [, , mode, ...args] = process.argv, all = join(here, "fan.json");

if (mode === "run") {
  const grid = args[0] as Grid, ways = args[1].split(","), part = Number(args[2]), of = Number(args[3]), g = GRID[grid], file = join(here, `fan-${grid}-${ways.join("-")}-${part}.jsonl`);
  writeFileSync(file, "");
  let i = -1;
  for (let N = 2; N <= g.N; N++) for (const d of g.d) for (const p of g.p) {
    const M = Math.ceil((N * d) / p - 1e-9);
    if (N * d <= CAP + 1e-9 || M > g.M || ++i % of !== part) continue;
    const spec: LinkSpec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: CAP }, row: Record<string, unknown> = { grid, N, d, p, M, L: minLineCount(spec) };
    for (const way of ways) {
      const c = make(spec, way);
      if (typeof c === "string") { row[way] = { none: c }; continue; }
      const s = simulate(c.spec, c.cand), lines = c.cand.lines.map((l) => ({ child: l.child, parent: l.parent }));
      row[way] = { M: c.spec.childCount, L: c.cand.lineCount, lines, shared: shared(lines), ...("stuck" in s ? { stuck: s.stuck } : { min: Math.min(...s.parents), settled: s.settled, same: s.same }) };
    }
    appendFileSync(file, JSON.stringify(row) + "\n");
  }
}

if (mode === "long") {
  const part = Number(args[0]), of = Number(args[1]), file = join(here, `fan-long-${part}.jsonl`);
  writeFileSync(file, "");
  for (const [i, r] of (JSON.parse(readFileSync(all, "utf8")) as Row[]).filter((x) => (x.cover as Got)?.settled === false).entries()) {
    if (i % of !== part) continue;
    const c = r.cover as Got, s = simulate({ parentCount: r.N, parentRate: r.d, childCount: c.M, childRate: r.p, lineCap: CAP }, { id: 0, lineCount: c.L, lines: c.lines.map((l, k) => ({ ...l, line: k + 1 })) }, 3600);
    appendFileSync(file, JSON.stringify({ grid: r.grid, N: r.N, d: r.d, p: r.p, long: "stuck" in s ? 0 : Math.min(...s.parents) }) + "\n");
  }
}

if (mode === "sum") {
  const by = new Map<string, Row>(), add = (r: Row) => { const k = `${r.grid} ${r.N} ${r.d} ${r.p}`; by.set(k, { ...by.get(k), ...r }); };
  if (existsSync(all)) (JSON.parse(readFileSync(all, "utf8")) as Row[]).forEach(add);
  for (const f of readdirSync(here).filter((x) => /^fan-.*\.jsonl$/.test(x))) for (const l of readFileSync(join(here, f), "utf8").split("\n").filter(Boolean)) add(JSON.parse(l) as Row);
  writeFileSync(all, JSON.stringify([...by.values()]));
  const rows = [...by.values()], got = (r: Row, w: string) => r[w] as Got, ok = (r: Row, w: string) => (got(r, w)?.min ?? 0) >= 0.99, added = (r: Row, w: string, k: "M" | "L") => got(r, w)[k] - r[k];
  const plus = (l: Row[], w: string, k: "M" | "L") => { const a = l.reduce((s, r) => s + r[k], 0), b = l.reduce((s, r) => s + added(r, w, k), 0); return `${a} + ${b} (${((100 * b) / a).toFixed(1)}%)`; };
  const part = (l: Row[], w: string, name: string, is: (g: Got) => boolean) => { const m = l.filter((r) => is(got(r, w))); return `${name} ${m.filter((r) => ok(r, w)).length}/${m.length}`; };
  const many = (g: Got) => Math.max(...uses(g.lines).values()) > 1;
  /** 방법 하나의 한 줄 — 나눔을 낸 판만 센다 */
  const say = (title: string, l: Row[], w: string) => {
    const m = l.filter((r) => got(r, w)?.lines), free = m.filter((r) => !added(r, w, "M") && !added(r, w, "L")).length;
    console.log(`${title.padEnd(30)} ${w.padEnd(6)} 99% 이상 ${m.filter((r) => ok(r, w)).length}/${m.length} · 못 지음 ${m.filter((r) => got(r, w).stuck).length} · 자식 ${plus(m, w, "M")} · 줄 ${plus(m, w, "L")} · 안 늘어난 판 ${free} · ${part(m, w, "여러 줄에 싣는 자식이 있는 판", many)} · ${part(m, w, "그 줄을 함께 쓰는 판", (g) => g.shared)}${l.length > m.length ? ` · 나눔을 못 낸 판 ${l.length - m.length}` : ""}`);
  };
  const fan = rows.filter((r) => r.grid === "fan"), less = rows.filter((r) => r.grid === "less"), RULES = ["first", "first3", "strict"];
  for (const w of ["share", "even", "own", "cover", "keep", "one", ...RULES]) say("fan", fan, w);
  for (const w of ["cover", "keep", ...RULES]) say("less", less, w);
  say("big", rows.filter((r) => r.grid === "big"), "cover");
  // 규칙 셋은 6초 안에 못 끝낸 판이 있어서, 견줄 때는 넷이 모두 나눔을 낸 판만 센다
  for (const [name, l] of [["fan", fan], ["less", less]] as const) { const same = l.filter((r) => [...RULES, "cover"].every((w) => got(r, w)?.lines)); console.log(""); for (const w of [...RULES, "cover"]) say(`${name} · 넷이 모두 낸 판`, same, w); }
  // 머신마다 맡는 줄은 같고 들르는 차례만 다른 짝
  const set = (l: number[]) => [...l].sort((a, b) => a - b).join(), key = (g: Got, by: (l: number[]) => string) => g.lines.map((l) => `${by(l.child)}/${by(l.parent)}`).join(" ");
  const pair = rows.filter((r) => got(r, "first3")?.lines && got(r, "strict")?.lines && key(got(r, "first3"), set) === key(got(r, "strict"), set) && key(got(r, "first3"), String) !== key(got(r, "strict"), String));
  console.log(`\nfirst3 와 strict 가 들르는 차례만 다른 판 ${pair.length} · first3 만 됨 ${pair.filter((r) => ok(r, "first3") && !ok(r, "strict")).length} · strict 만 됨 ${pair.filter((r) => !ok(r, "first3") && ok(r, "strict")).length}`);
  console.log(`fan 가운데 자식을 늘리지 않으면 여러 줄에 싣는 자식이 꼭 있어야 하는 판 ${fan.filter((r) => r.M * CAP < r.N * r.d - 1e-9).length}/${fan.length}`);
  // cover 의 두 조건은 안전한 쪽이라 되는 나눔도 지운다 — 덜 늘리고도 도는 나눔이 나온 판
  const sum = (r: Row, w: string) => added(r, w, "M") + added(r, w, "L"), cheap = fan.filter((r) => ["share", "even", ...RULES].some((w) => got(r, w)?.lines && ok(r, w) && sum(r, w) < sum(r, "cover")));
  console.log(`fan · cover 가 자식이나 줄을 늘린 판 ${fan.filter((r) => sum(r, "cover") > 0).length} · 그보다 덜 늘리고도 도는 나눔이 나온 판 ${cheap.length}`);
  const long = rows.filter((r) => r.long !== undefined), still = rows.filter((r) => got(r, "cover")?.settled === false);
  console.log(`cover 가운데 10분 안에 자리 잡지 않은 판 ${still.length} · 1시간까지 다시 잰 판 ${long.length} · 가장 낮은 것 ${(100 * Math.min(...long.map((r) => r.long as number))).toFixed(1)}%`);
  const tell = (r: Row, w: string) => console.log(`${w}: ${r.grid} 부모 ${r.N}×${r.d} 자식 ${got(r, w).M}×${r.p} 줄 ${got(r, w).L} ${got(r, w).stuck ? "못 지음" : (100 * got(r, w).min!).toFixed(1) + "%"} ${got(r, w).lines.map((l) => `[${l.child}]→[${l.parent}]`).join(" ")}`);
  for (const r of rows) if (got(r, "strict")?.lines && !ok(r, "strict")) tell(r, "strict");
  for (const r of rows) if (got(r, "cover")?.lines && (got(r, "cover").min ?? 0) < 0.995) tell(r, "cover");
}
