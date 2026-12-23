// The Rule 마다 판정이 무엇을 보나 · 규칙 사이의 종속관계 — 작은 판의 경우를 모두 늘어놓아 잰다(2026-12-20). 결과와 풀이는 규칙이-보는-것.md.
// 돌리기: npx vite-node tempPlanDocs/후보-집합으로-보이기/규칙이-보는-것.ts
//   본다   그것 하나만 다른 두 경우의 판정이 갈리면 그 규칙은 그것을 본다(갈리는 짝이 없으면 보지 않는다)
//   든다   B 를 지키면 늘 A 도 지킨다
//3 ~ 6 의 판정은 옛 문장의 것(옛-판정.ts — 2026-12-20 에 5 · 6 의 문장을 바꾸기 전 앱의 breaks), 7 ~ 9 는 규칙 문장 그대로, 10 ~ 12 는 양을 정할 수 있나(선형 계획 — make/amount.ts 와 같은 식), 13 은 amount.ts 의 sharesHold.
import { breaks } from "./옛-판정.ts";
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

// ── 무엇을 보나 — 그것 하나만 뺀 열쇠로 묶어, 한 묶음 안에서 판정이 갈리나 ──
const full = (c: Cell) => `${c.mask}${c.dir}`;
const DROP: Record<string, (ls: Line[]) => string> = {
  "child 칸": (ls) => ls.map((l) => full(l.p)).join("|"),
  "parent 칸": (ls) => ls.map((l) => full(l.c)).join("|"),
  "사이 머신": (ls) => ls.map((l) => `${l.c.lo}${l.c.hi}${l.c.dir},${l.p.lo}${l.p.hi}${l.p.dir}`).join("|"),
  "child 방향": (ls) => ls.map((l) => `${l.c.mask},${full(l.p)}`).join("|"),
  "parent 방향": (ls) => ls.map((l) => `${full(l.c)},${l.p.mask}`).join("|"),
  "줄 번호": (ls) => ls.map((l) => `${full(l.c)},${full(l.p)}`).sort().join("|"),
};
const looks = (cs: Case[], k: Key, key: (ls: Line[]) => string) => {
  const seen = new Map<string, boolean>();
  for (const c of cs) { const g = key(c.ls), v = seen.get(g); if (v === undefined) seen.set(g, c.ok[k]); else if (v !== c.ok[k]) return true; }
  return false;
};
/** 조각으로 나눠 판정해도 같나 — 남긴 경우의 조각만으로 된 경우가 모두 남나 */
const splits = (cs: Case[], k: Key, parts: (ls: Line[]) => string[]) => {
  const good = new Set<string>(); for (const c of cs) if (c.ok[k]) for (const x of parts(c.ls)) good.add(x);
  return cs.every((c) => c.ok[k] || !parts(c.ls).every((x) => good.has(x)));
};
const lineKey = (l: Line) => `${full(l.c)},${full(l.p)}`;
const PARTS: Record<string, (ls: Line[]) => string[]> = {
  "줄 하나씩": (ls) => ls.map(lineKey),
  "끝마다 따로": (ls) => [`c${ls.map((l) => full(l.c)).join("|")}`, `p${ls.map((l) => full(l.p)).join("|")}`],
};

/** 3 ~ 9 — 두 줄만 떼어 놓고 같은 규칙으로 판정한 것을 모두 모으면 전체의 판정과 같나(줄 셋 이상인 판에서만 뜻이 있다) */
const judge = (k: Key, ls: Line[], S: LinkSpec) => k === "3" ? !breaks("contiguous", ls) : k === "4" ? !breaks("noOverlap", ls) : k === "5" ? !breaks("noCross", ls) : k === "6" ? !breaks("lineNumber", ls)
  : k === "7" ? adjacent(ls, S) : k === "8" ? last(ls, "c", S.childCount) : last(ls, "p", S.parentCount);
const byPairs = (cs: Case[], k: Key, S: LinkSpec) => {
  const memo = new Map<string, boolean>();
  const two = (a: Line, b: Line) => { const g = `${lineKey(a)}/${lineKey(b)}`; let v = memo.get(g); if (v === undefined) memo.set(g, (v = judge(k, [a, b], S))); return v; };
  return cs.every((c) => c.ok[k] === c.ls.every((a, i) => c.ls.slice(i + 1).every((b) => two(a, b))));
};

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
const all: [string, LinkSpec, number, Case[]][] = boards.map(([n, S, L]) => [n, S, L, board(S, L)]);
const some = (f: (cs: Case[]) => boolean) => all.some(([, , , cs]) => f(cs)), every = (f: (cs: Case[]) => boolean) => all.every(([, , , cs]) => f(cs));
const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - [...s].reduce((a, ch) => a + (/[ㄱ-힣]/.test(ch) ? 2 : 1), 0)));
const prefix = (k: Key): Key[] => ({ "10+11": ["10"], "10+12": ["10"], "11+12": [], "10+11+12": ["10+11"] } as Partial<Record<Key, Key[]>>)[k] ?? ORDER.slice(0, ORDER.indexOf(k));
const before = (k: Key): Key[] => (k.startsWith("1") ? ["3", "4", "5", "6", "7", "8", "9", ...prefix(k).filter((x) => x.startsWith("1"))] : prefix(k));

console.log("판", all.map(([n, , , cs]) => `${n}: ${cs.length}`).join(" / "));
for (const [title, ctx] of [["혼자 걸면(만드는 법이 만든 경우 전부에서)", false], ["앞 규칙을 다 건 뒤(남은 것에서)", true]] as const) {
  console.log(`\n[무엇을 보나 — ${title}]`);
  console.log(pad("규칙", 12) + [...Object.keys(DROP), ...Object.keys(PARTS)].map((x) => pad(x, 13)).join(""));
  for (const k of R) {
    const sub = (cs: Case[]) => (ctx ? cs.filter((c) => before(k).every((b) => c.ok[b])) : cs);
    console.log(pad(k, 12) + Object.values(DROP).map((d) => pad(some((cs) => looks(sub(cs), k, d)) ? "본다" : "·", 13)).join("") + Object.values(PARTS).map((p) => pad(every((cs) => splits(sub(cs), k, p)) ? "된다" : "·", 13)).join(""));
  }
}
console.log("\n[두 줄씩 떼어 판정해도 같나 — 줄 셋인 판]", (["3", "4", "5", "6", "7", "8", "9"] as Key[]).map((k) => `${k} ${all.filter(([, , L]) => L > 2).every(([, S, , cs]) => byPairs(cs, k, S)) ? "같다" : "다르다"}`).join(" · "));
const orderable = (c: Case) => (["c", "p"] as const).every((e) => c.ls.every((a, i) => c.ls.slice(i + 1).every((b) => a[e].hi <= b[e].lo || b[e].hi <= a[e].lo)));
console.log("[4 = 끝마다 모든 두 줄을 어느 쪽으로든 위아래로 놓을 수 있다 — 가장 위 · 가장 아래만 보고]", "3 뒤", every((cs) => cs.filter((c) => c.ok["3"]).every((c) => c.ok["4"] === orderable(c))), "· 3 없이", every((cs) => cs.every((c) => c.ok["4"] === orderable(c))));
console.log("[3 ~ 7 을 건 것 = 3 과 6 만 건 것]", every((cs) => cs.every((c) => (c.ok["3"] && c.ok["6"]) === ["3", "4", "5", "6", "7"].every((k) => c.ok[k as Key]))));
console.log("[6 을 지키면 7 의 두 구절을 다 지킨다]", all.map(([, S, , cs]) => { const six = cs.filter((c) => c.ok["6"]); return `${six.filter((c) => adjacent(c.ls, S) && adjacentTwo(c.ls, S)).length}/${six.length}`; }).join(" "));
console.log("\n[든다 — 행을 지키면 열도 지키나. ● 늘 · 3 이어진 번호 뒤에서만 늘 · . 아니다]");
console.log(pad("", 12) + R.map((x) => pad(x, 10)).join(""));
for (const a of R) console.log(pad(a, 12) + R.map((b) => pad(a === b ? "-" : every((cs) => cs.every((c) => !c.ok[a] || c.ok[b])) ? "●" : every((cs) => b !== "3" && cs.every((c) => !c.ok["3"] || !c.ok[a] || c.ok[b])) ? "3" : ".", 10)).join(""));

console.log("\n[차례대로 걸면 지운 수]");
console.log(pad("판", 42) + ORDER.map((x) => pad(x, 10)).join("") + "남음");
for (const [n, , , cs] of all) {
  let rest = cs; const cut = ORDER.map((k) => { const nx = rest.filter((c) => c.ok[k]); const d = rest.length - nx.length; rest = nx; return d; });
  console.log(pad(n, 42) + cut.map((x) => pad(String(x), 10)).join("") + rest.length);
}
console.log("\n[1 · 2 는 양을 읽는 규칙에서 따라 나오나]");
for (const [n, S, L, cs] of all) console.log(pad(n, 42), "1 지킴", L * S.lineCap >= S.parentCount * S.parentRate, "· 10+12 를 지키는 경우", cs.filter((c) => c.ok["10+12"]).length, "| 2 지킴", S.childCount * S.childRate >= S.parentCount * S.parentRate, "· 10+11 을 지키는 경우", cs.filter((c) => c.ok["10+11"]).length);
console.log("\n[10 ~ 12 는 따로 판정할 수 있나]");
const joint = all.flatMap(([n, , , cs]) => cs.filter((c) => ["3", "4", "5", "6"].every((k) => c.ok[k as Key]) && c.ok["10+11"] && c.ok["10+12"] && c.ok["11+12"] && !c.ok["10+11+12"]).map((c) => [n, c] as const));
console.log("둘씩은 되는데 셋은 안 되는 경우(3 ~ 6 뒤)", joint.length, joint.slice(0, 2).map(([n, c]) => `${n}: ${c.ls.map((l) => `[${l.child}]-[${l.parent}]`).join(" · ")}`));
console.log("10 없이 11+12 가 지운 경우", all.map(([, , , cs]) => cs.filter((c) => !c.ok["11+12"]).length).join(" "));
console.log("\n[8 · 9 와 10 ~ 12 는 서로 상관이 없나 — 3 ~ 7 뒤, 방향만 다른 묶음마다 (8 · 9 를 지킨 수) 와 (10 ~ 12 의 판정)이 따로 노나]");
console.log(every((cs) => { const g = new Map<string, Set<boolean>>(); for (const c of cs) { const k = c.ls.map((l) => `${l.c.mask},${l.p.mask}`).join("|"); (g.get(k) ?? g.set(k, new Set()).get(k)!).add(c.ok["10+11+12"]); } return [...g.values()].every((s) => s.size === 1); }) ? "10 ~ 12 의 판정은 방향이 바뀌어도 같다" : "다르다");
const viol = all.flatMap(([n, , , cs]) => cs.filter((c) => ["3", "4", "5", "6"].every((k) => c.ok[k as Key]) && !c.ok["8"]).map((c) => [n, c] as const));
console.log("\n[3 ~ 6 뒤 8 이 지우는 꼴] 수", viol.length, "· 나눈 머신의 위 줄이 ↑ 이고 아래 줄이 ↓ 인 짝이 있나 — 모두", viol.every(([, c]) => c.ls.some((a, i) => c.ls.slice(i + 1).some((b) => a.c.hi === b.c.lo && a.c.dir === "↑" && b.c.dir === "↓"))),
  "· 거꾸로(그런 짝이 있으면 늘 지우나)", every((cs) => cs.filter((c) => ["3", "4", "5", "6"].every((k) => c.ok[k as Key])).every((c) => c.ok["8"] !== c.ls.some((a, i) => c.ls.slice(i + 1).some((b) => a.c.hi === b.c.lo && a.c.dir === "↑" && b.c.dir === "↓")))));
