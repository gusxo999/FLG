// 2026-12-20 에 문장을 바꾸기 전 make/endState.ts 의 판정 — 조사 스크립트(규칙이-보는-것.ts · 규칙-종속관계.ts)가 옛 문장을 재려고 쓴다. 앱은 부르지 않는다.
import type { MadeLine } from "../../src/autoLayout/lineTable/make/formula.ts";
import type { EndCell, RuleId } from "../../src/autoLayout/lineTable/make/types.ts";

const lo = (q: readonly number[]) => Math.min(...q);
const hi = (q: readonly number[]) => Math.max(...q);
/** 한 끝에서 a 를 b 보다 위에 늘어놓을 수 있나 — a 의 가장 아래 머신 ≤ b 의 가장 위 머신 */
const above = (a: readonly number[], b: readonly number[]) => hi(a) <= lo(b);
/** 이어진 번호 — 들르는 머신의 번호가 빈 데 없이 이어진다 */
const runs = (q: readonly number[]) => hi(q) - lo(q) + 1 === q.length;
/** 한 끝에서 겹치지 않는다(두 줄) — 함께 들르는 머신은 많아야 하나이고, 그 머신은 두 줄 모두의 가장 위나 가장 아래 머신이다 */
function touchOnly(a: readonly number[], b: readonly number[]): boolean {
  const both = a.filter((m) => b.includes(m));
  if (both.length === 0) return true;
  if (both.length > 1) return false;
  const edge = (q: readonly number[]) => both[0] === lo(q) || both[0] === hi(q);
  return edge(a) && edge(b);
}

const ENDS = ["c", "p"] as const;
const seqs = (made: readonly MadeLine[], end: "c" | "p") => made.map((l) => (end === "c" ? l.child : l.parent));

/**
 * 경우 하나가 The Rule 하나를 어기나 — 어기면 그 The Rule 이 읽어 어긴 자리(줄 · 끝), 지키면 null.
 * 식이 있는 The Rule 만 판정한다(받은 값만 읽는 둘은 줄 수에서, 나머지는 식 정의가 아직 없다).
 */
export function breaks(rule: RuleId, made: readonly MadeLine[]): EndCell[] | null {
  const L = made.length;
  if (rule === "contiguous") {
    const bad = made.flatMap((l, line) => ENDS.filter((end) => !runs(seqs([l], end)[0])).map((end) => ({ line, end })));
    return bad.length ? bad : null;
  }
  if (rule === "noOverlap") {
    for (const end of ENDS) {
      const s = seqs(made, end);
      for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) if (!touchOnly(s[a], s[b])) return [{ line: a, end }, { line: b, end }];
    }
    return null;
  }
  if (rule === "noCross") {
    const cyc = crossCycle(made);
    return cyc ? cyc.flatMap((line) => ENDS.map((end) => ({ line, end }))) : null;
  }
  if (rule === "lineNumber") {
    for (let k = 0; k + 1 < L; k++) {
      const bad = ENDS.filter((end) => !above(seqs(made, end)[k], seqs(made, end)[k + 1]));
      if (bad.length) return [k, k + 1].flatMap((line) => bad.map((end) => ({ line, end })));
    }
    return null;
  }
  throw new Error(`끝 상태 — ${rule} 는 판정이 없다(식 정의가 있는 The Rule 만)`);
}

/**
 * 두 끝 사이에서 교차하지 않는다 — 두 끝에서 함께 위에서부터 늘어놓을 줄 차례가 있나. 없으면 그 까닭인 줄들.
 * 한 끝에서 두 줄은 한쪽 차례로만 늘어놓을 수 있으면 그 차례가 묶이고(둘 다 되면 묶이지 않는다), 두 끝의 묶임을 모아 돌아오는 고리가 있으면 차례가 없다.
 * 한 끝에서 어느 차례로도 못 늘어놓는 두 줄(겹침)도 차례가 없다 — 그 둘을 낸다.
 */
function crossCycle(made: readonly MadeLine[]): number[] | null {
  const L = made.length, next: number[][] = Array.from({ length: L }, () => []);
  for (const end of ENDS) {
    const s = seqs(made, end);
    for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) {
      const ab = above(s[a], s[b]), ba = above(s[b], s[a]);
      if (!ab && !ba) return [a, b];
      if (ab && !ba) next[a].push(b);
      if (ba && !ab) next[b].push(a);
    }
  }
  const state = new Array<0 | 1 | 2>(L).fill(0), path: number[] = [];
  const walk = (x: number): number[] | null => {
    state[x] = 1; path.push(x);
    for (const y of next[x]) {
      if (state[y] === 1) return path.slice(path.indexOf(y));
      if (state[y] === 0) { const c = walk(y); if (c) return c; }
    }
    state[x] = 2; path.pop();
    return null;
  };
  for (let x = 0; x < L; x++) if (state[x] === 0) { const c = walk(x); if (c) return c; }
  return null;
}
