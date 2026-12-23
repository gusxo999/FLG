// 규칙 열둘의 종속관계 — 지금 문장의 5 · 6 과 바꾼 문장의 5 · 6 을 견준다(2026-12-20). 결과와 풀이는 규칙이-보는-것.md §5.
// 돌리기: npx vite-node tempPlanDocs/후보-집합으로-보이기/규칙-종속관계.ts
//   판정 · 판은 규칙이-보는-것.ts 의 것이다. 번호는 지금 앱의 것 — 7 · 8 The Small Share Rule 1 · 2, 9 ~ 11 양을 읽는 셋, 12 The Small Share Rule 3(꺼 둠).
import { breaks } from "./옛-판정.ts";
import { breaks as now } from "../../src/autoLayout/lineTable/make/endState.ts";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount.ts";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit.ts";
import { lpMax } from "../../src/autoLayout/lineTable/lp.ts";
import type { LinkSpec } from "../../src/autoLayout/lineTable/types.ts";

type Cell = { seq: number[]; mask: number; lo: number; hi: number; dir: string };
type Line = { child: number[]; parent: number[]; c: Cell; p: Cell };
const cells = (n: number): Cell[] => visitSequences(n).map((s) => ({ seq: s.seq, mask: s.mask, lo: s.min, hi: s.max, dir: s.seq.length === 1 ? "·" : s.seq[0] < s.seq[1] ? "↓" : "↑" }));

// ── 판정 ──
/** 7 의 둘째 구절(문장에는 없고 잣대가 함께 걸던 것 — The-State.md §3.1) — 위아래 이웃한 두 머신을 둘 다 들르는 줄은 많아야 하나 */
const adjacentTwo = (ls: Line[], S: LinkSpec) => (["c", "p"] as const).every((e) => {
  for (let m = 1; m < (e === "c" ? S.childCount : S.parentCount); m++) if (ls.filter((l) => l[e].mask & (1 << (m - 1)) && l[e].mask & (1 << m)).length > 1) return false;
  return true;
});
/** 7 — 머신마다, 그 머신을 들르는 줄의 번호가 이어진다 */
const adjacent = (ls: Line[], S: LinkSpec) => (["c", "p"] as const).every((e) => {
  for (let m = 1; m <= (e === "c" ? S.childCount : S.parentCount); m++) {
    const ks = ls.flatMap((l, k) => (l[e].mask & (1 << (m - 1)) ? [k] : []));
    if (ks.length && ks[ks.length - 1] - ks[0] + 1 !== ks.length) return false;
  }
  return true;
});
/** 8 · 9 — 머신마다, 그 머신을 마지막으로 들르지 않는 줄이 많아야 하나(줄 하나만 들르면 볼 것이 없다) */
const last = (ls: Line[], e: "c" | "p", n: number) => {
  for (let m = 1; m <= n; m++) if (ls.filter((l) => l[e].mask & (1 << (m - 1)) && l[e].seq[l[e].seq.length - 1] !== m).length > 1) return false;
  return true;
};
/** 10 ~ 12 가운데 고른 것을 함께 지키는 양이 있나 — 줄은 실은 만큼 내주고(게임 사실) 들르는 머신은 0 보다 많이 주고받는다(정의) */
function amounts(ls: Line[], S: LinkSpec, r10: boolean, r11: boolean, r12: boolean): boolean {
  let nv = 0; const v = new Map<string, number>(), rows: [[number, number][], number][] = [];
  ls.forEach((l, k) => { for (const m of l.child) v.set(`${k}c${m}`, nv++); for (const m of l.parent) v.set(`${k}p${m}`, nv++); });
  const eq = (xs: [number, number][], b: number) => rows.push([xs, b], [xs.map(([j, a]) => [j, -a]), -b]);
  for (let j = 0; j < nv; j++) rows.push([[[j, -1]], -1e-6]);
  const at = (e: "c" | "p", m: number) => ls.flatMap((_, k): [number, number][] => (v.has(`${k}${e}${m}`) ? [[v.get(`${k}${e}${m}`)!, 1]] : []));
  ls.forEach((l, k) => {
    const ps = l.parent.map((m): [number, number] => [v.get(`${k}p${m}`)!, 1]);
    eq([...l.child.map((m): [number, number] => [v.get(`${k}c${m}`)!, -1]), ...ps], 0);
    if (r12) rows.push([ps, S.lineCap]);
  });
  if (r10) for (let m = 1; m <= S.parentCount; m++) { const xs = at("p", m); if (!xs.length) return false; eq(xs, S.parentRate); }
  if (r11) for (let m = 1; m <= S.childCount; m++) { const xs = at("c", m); if (xs.length) rows.push([xs, S.childRate]); }
  const A = rows.map(([xs]) => { const r = new Array<number>(nv).fill(0); for (const [j, a] of xs) r[j] += a; return r; });
  return lpMax(A, rows.map((r) => r[1]), new Array<number>(nv).fill(0)) > -Infinity;
}

// ── 경우 ──
const R = ["3", "4", "5", "6", "7", "8", "9", "10", "10+11", "10+12", "11+12", "10+11+12", "10~13"] as const;
type Key = (typeof R)[number];
type Case = { ls: Line[]; ok: Record<Key, boolean> };
function board(S: LinkSpec, L: number): Case[] {
  const C = cells(S.childCount), P = cells(S.parentCount), one = C.flatMap((c) => P.map((p): Line => ({ child: c.seq, parent: p.seq, c, p })));
  const memo = new Map<string, Record<string, boolean>>(), out: Case[] = [];
  const walk = (ls: Line[]) => {
    if (ls.length < L) { for (const x of one) walk([...ls, x]); return; }
    const mk = ls.map((l) => `${l.c.mask},${l.p.mask}`).sort().join("|"); // 양의 식은 줄 × 들르는 머신만 쓴다 — 방향 · 줄 번호는 식에 없다
    let a = memo.get(mk);
    if (!a) { const t = (x: boolean, y: boolean, z: boolean) => amounts(ls, S, x, y, z); a = { "10": t(true, false, false), "10+11": t(true, true, false), "10+12": t(true, false, true), "11+12": t(false, true, true), "10+11+12": t(true, true, true) }; memo.set(mk, a); }
    out.push({ ls, ok: {
      "3": !breaks("contiguous", ls), "4": !breaks("noOverlap", ls), "5": !breaks("noCross", ls), "6": !breaks("lineNumber", ls), "7": adjacent(ls, S), "8": last(ls, "c", S.childCount), "9": last(ls, "p", S.parentCount),
      ...(a as Record<"10" | "10+11" | "10+12" | "11+12" | "10+11+12", boolean>), "10~13": a["10+11+12"] && sharesHold(S, ls),
    } });
  };
  walk([]);
  return out;
}

// ── 판 ──
const spec = (childCount: number, childRate: number, parentCount: number, parentRate: number, lineCap: number): LinkSpec => ({ childCount, childRate, parentCount, parentRate, lineCap });
const boards: [string, LinkSpec, number][] = [
  ["교육 보기 · 줄 2", spec(2, 12, 2, 10, 15), 2], ["교육 보기 · 줄 3", spec(2, 12, 2, 10, 15), 3],
  ["원본 보기 · 줄 2(1 을 어긴다)", spec(3, 12, 2, 16, 15), 2], ["원본 보기 · 줄 3", spec(3, 12, 2, 16, 15), 3],
  ["child 3 · parent 3 · 줄 2", spec(3, 10, 3, 8, 15), 2], ["child 4 · parent 3 · 줄 2", spec(4, 8, 3, 9, 15), 2],
  ["child 2 · parent 2 · 줄 3(2 를 어긴다)", spec(2, 12, 2, 16, 15), 3],
  ["child 3 · parent 3 · 줄 2 · Cap 넉넉", spec(3, 10, 3, 8, 24), 2], ["child 3 · parent 3 · 줄 2 · Cap 빠듯", spec(3, 10, 3, 8, 13), 2],
];
const ORDER: Key[] = ["3", "4", "5", "6", "7", "8", "9", "10", "10+11", "10+11+12", "10~13"];
// child 머신이 남는 판 — 쓰지 않는 머신이 있어도 되는 판이라야 3 이 하는 일이 드러난다
boards.push(["child 3(남는다) · parent 2 · 줄 2", spec(3, 20, 2, 10, 15), 2], ["child 3(남는다) · parent 2 · 줄 3", spec(3, 20, 2, 10, 15), 3]);
const all: [string, LinkSpec, number, Case[]][] = boards.map(([n, S, L]) => [n, S, L, board(S, L)]);

// ── 바꾼 문장 ──
/** 위 — 가장 위 · 가장 아래 머신이 둘 다 더 아래가 아니고 하나는 더 위다(겹치는 두 줄에도 뜻이 선다) */
const up = (a: Cell, b: Cell) => a.lo <= b.lo && a.hi <= b.hi && (a.lo < b.lo || a.hi < b.hi);
/** 5 — 한 끝에서 위인 줄이 다른 끝에서 아래이지 않다 */
const cross2 = (ls: Line[]) => ls.every((x, i) => ls.slice(i + 1).every((y) => !((up(x.c, y.c) && up(y.p, x.p)) || (up(y.c, x.c) && up(x.p, y.p)))));
/** 6 — 줄 번호만 바꾸면 같아지는 후보 가운데 하나(줄을 머신 번호 차례로 늘어놓은 것)만 남긴다 */
const cmp = (a: Line, b: Line) => a.c.lo - b.c.lo || a.c.hi - b.c.hi || a.p.lo - b.p.lo || a.p.hi - b.p.hi || String(a.child).localeCompare(String(b.child)) || String(a.parent).localeCompare(String(b.parent));
const one2 = (ls: Line[]) => ls.every((x, i) => !i || cmp(ls[i - 1], x) <= 0);

type N = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
const NS: N[] = [3, 4, 5, 6, 7, 8, 9, 10, 11];
const OLD: Partial<Record<N, Key>> = { 3: "3", 4: "4", 5: "5", 6: "6", 7: "8", 8: "9" };
type Row = { shape: Record<number, boolean>; amt: (off?: number) => boolean; shares: boolean; perm: string; solo: Record<number, boolean> };
for (const mode of ["지금 문장", "바꾼 문장"] as const) {
  const data = all.map(([name, S, L, cs]) => ({ name, S, L, rows: cs.map((c): Row => {
    const shape: Record<number, boolean> = {};
    for (const n of [3, 4, 5, 6, 7, 8] as N[]) shape[n] = c.ok[OLD[n]!];
    if (mode === "바꾼 문장") { shape[5] = cross2(c.ls); shape[6] = one2(c.ls); }
    const amt = (off?: number) => c.ok[off === 9 ? "11+12" : off === 10 ? "10+12" : off === 11 ? "10+11" : "10+11+12"];
    return { shape, amt, shares: c.ok["10~13"], perm: c.ls.map((l) => `${l.child}-${l.parent}`).sort().join("|"), solo: {} };
  }) }));
  const keep = (r: Row, off?: number) => ([3, 4, 5, 6, 7, 8] as N[]).every((n) => n === off || r.shape[n]) && r.amt(off);
  console.log(`\n══ ${mode} ══`);
  console.log("[하나만 빼면 남는 수 — 모든 판의 합 · 1 과 2 는 줄 수 · 판을 통째로 지우므로 남는 것이 있는 판이 어겼나로 본다]");
  const base = data.reduce((t, b) => t + b.rows.filter((r) => keep(r)).length, 0);
  console.log("다 걸면", base, NS.map((n) => `${n}뺌 ${data.reduce((t, b) => t + b.rows.filter((r) => keep(r, n)).length, 0)}`).join(" · "));
  console.log("1 · 2 를 어긴 판에서 나머지가 남긴 수", data.filter(({ S, L }) => L * S.lineCap < S.parentCount * S.parentRate || S.childCount * S.childRate < S.parentCount * S.parentRate).map((b) => `${b.name}: ${b.rows.filter((r) => keep(r)).length}`).join(" / "));
  for (const b of data) console.log("   ", b.name, "· 다", b.rows.filter((r) => keep(r)).length, "·", NS.map((n) => `${n}뺌 ${b.rows.filter((r) => keep(r, n)).length}`).join(" · "));
  const A = [3, 4, 5, 6, 7, 8] as N[];
  console.log("[행을 지키면 열도 늘 지키나 — 3 ~ 8]"); console.log("     " + A.join("  "));
  for (const a of A) console.log(`  ${a}  ` + A.map((b) => (a === b ? "-" : data.every((x) => x.rows.every((r) => !r.shape[a] || r.shape[b])) ? "●" : b !== 3 && data.every((x) => x.rows.every((r) => !r.shape[3] || !r.shape[a] || r.shape[b])) ? "3" : ".")).join("  "));
  // 줄 번호만 바꿔도 판정이 같은가
  console.log("[줄 번호만 바꾸면 판정이 바뀌는 규칙]", A.filter((n) => data.some((x) => { const m = new Map<string, boolean>(); return x.rows.some((r) => { const v = m.get(r.perm); if (v === undefined) { m.set(r.perm, r.shape[n]); return false; } return v !== r.shape[n]; }); })).join(" · ") || "없음");
  // 6 은 무엇도 잃지 않나 — 나머지를 다 지킨 묶음(번호만 다른 것)마다 남는 것이 하나 있나
  for (const [t, f] of [["나머지(3 ~ 5 · 7 ~ 11)를 다 건 뒤", (r: Row) => keep(r, 6)], ["만드는 법 바로 뒤(아무것도 안 건 채)", () => true]] as const) {
    let groups = 0, lost = 0, many = 0;
    for (const x of data) { const g = new Map<string, number>(); for (const r of x.rows) if (f(r)) g.set(r.perm, (g.get(r.perm) ?? 0) + (r.shape[6] ? 1 : 0)); for (const v of g.values()) { groups++; if (!v) lost++; if (v > 1) many++; } }
    console.log(`[6 — ${t}] 번호만 다른 묶음 ${groups} · 통째로 지운 묶음 ${lost} · 둘 이상 남은 묶음 ${many}`);
  }
  if (mode === "바꾼 문장") console.log("12 를 지키면 7 · 8 도", data.every((x) => x.rows.every((r) => !r.shares || (r.shape[7] && r.shape[8]))));
}
const same = all.every(([, , , cs]) => cs.every((c) => (c.ok["3"] && c.ok["4"] && c.ok["5"] && c.ok["6"]) === (c.ok["3"] && c.ok["4"] && cross2(c.ls) && one2(c.ls))));
console.log("\n[3 ~ 6 을 다 건 뒤 남는 후보가 두 문장에서 같나]", same, "· 경우", all.reduce((t, x) => t + x[3].length, 0));
console.log("[앱의 판정(2026-12-20 에 바꾼 뒤)이 바꾼 문장과 같나 — 다른 규칙 없이 모든 경우에서] 5", all.every(([, , , cs]) => cs.every((c) => !now("noCross", c.ls) === cross2(c.ls))), "· 6 이 번호만 다른 묶음마다 꼭 하나", all.every(([, , , cs]) => { const g = new Map<string, number>(); for (const c of cs) { const k = c.ls.map((l) => `${l.child}-${l.parent}`).sort().join("|"); g.set(k, (g.get(k) ?? 0) + (now("lineNumber", c.ls) ? 0 : 1)); } return [...g.values()].every((n) => n === 1); }));
console.log("[4 를 건 뒤 5 · 4 와 5 를 건 뒤 6 의 판정이 옛 문장과 같나]", all.every(([, , , cs]) => cs.every((c) => !c.ok["3"] || !c.ok["4"] || (!now("noCross", c.ls) === c.ok["5"] && (!c.ok["5"] || !now("lineNumber", c.ls) === c.ok["6"])))));
