/**
 * 줄 표를 **날 표에서 절을 하나씩 걸어 가며** 셈한다 — 사람이 줄 표가 바뀌는 과정을 하나씩 보게(사용자 2026-11-02).
 *
 * 날 표(FROM)는 모든 줄 수를 담고 양은 0 보다 크다뿐이다 — 머신 대수도 읽지 않는다. 줄 1 부터 보는 것은 날 표의 꼴이 아니라 목표 *줄 수가 적은 것*
 * (SQL 의 ORDER BY · 첫 무리만)이다(사용자 2026-11-08 — 2026-11-02 의 *날 표의 줄 수는 1 부터* 를 고쳐 적었다 · [sqlOf](./sql.ts)).
 * 아래의 *줄 수를 1 부터 올려 처음 서는 줄 수* 가 그 목표를 내는 짓는 길이다. 절(요구)은 **값이 정해지는 차례** 로 건다 —
 * 위저드 2 단계(조립기계)에서 머신 한 대의 양이 정해지면 부모는 다 받는다 · 자식 한 대는 낼 수 있는 양까지 · 줄마다 작은 몫 하나 ·
 * 머신마다 줄 둘, 4 단계(벨트)에서 줄 상한이 정해지면 줄 하나는 줄 상한까지.
 * 이 차례는 *차례가 중요한 절이 있는지 확인하지 못해서* 고른 것이다(사용자 2026-11-02). 빼기만 하는 절끼리는 끝 결과가 차례와 상관없고,
 * 차례가 바꾸는 것은 중간 표뿐이다.
 *
 * 절 하나를 걸 때마다 줄 수를 1 부터 다시 올린다 — 남는 split belt 후보가 처음 나오는 줄 수(목표의 첫째 · 줄은 적을수록 좋다).
 * 줄 수가 오를 때마다 그 줄 수를 **막은 절** 을 적는다 — 그 절 하나만 빼면 그 줄 수에 남는 후보가 생기는 절(사용자 2026-11-03 *일단 좋습니다*).
 * 마지막에 건 절로 적지 않는 까닭 — 둘이 함께 막을 때 차례에 따라 이름이 바뀐다(보기 1 의 줄 셋은 벨트와 작은 몫이 함께 막는다).
 * 부모는 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 막은 절로 따지지 않는다 — 이 둘이 머신 칸을 정해, 빼면 다른 절이 읽는 값이 없어진다.
 */
import type { ClauseId, LineTableResult, LinkSpec } from "./types";
import { ALL_CLAUSES, lineCountBounds, queryLineTable, standsAt } from "./query";

/** 위저드에서 지금까지 정해진 값 — 정해지지 않은 값은 null 이고, 그 값을 읽는 절은 아직 걸지 않는다 */
export interface LinkValues {
  /** 부모 머신 대수와 한 대가 받는 양 — 위저드 2 단계(조립기계)에서 머신을 고르면 */
  parent: { count: number; rate: number } | null;
  /** 자식 머신 대수와 한 대가 낼 수 있는 양 — 같은 때 */
  child: { count: number; rate: number } | null;
  /** 줄 하나가 나르는 양 — 위저드 4 단계(벨트)에서 벨트를 고르면(고른 가장 빠른 벨트의 운반량 ÷ 2) */
  lineCap: number | null;
}

export type StepId = "FROM" | ClauseId;

/** 절 하나의 자리 */
export interface StepMeta {
  id: StepId;
  /** `from` 날 표 · `amount` 양만 읽는다 — 후보의 부등식 영역을 좁힌다 · `machine` 줄마다 맡는 머신을 읽는다 — 후보를 뺀다 */
  kind: "from" | "amount" | "machine";
  /** 읽는 값이 정해지는 위저드 단계 — 화면의 번호(1 레시피 · 2 조립기계 · 4 벨트) */
  wizardStep: 1 | 2 | 4;
}

const META: Record<StepId, StepMeta> = {
  FROM: { id: "FROM", kind: "from", wizardStep: 1 },
  C1: { id: "C1", kind: "amount", wizardStep: 2 },
  U10: { id: "U10", kind: "amount", wizardStep: 2 },
  C4: { id: "C4", kind: "machine", wizardStep: 2 },
  R18: { id: "R18", kind: "machine", wizardStep: 2 },
  C2: { id: "C2", kind: "amount", wizardStep: 4 },
};

/** 날 표와 절 — 거는 차례로 */
export function stepsOf(): StepMeta[] {
  return (["FROM", ...ALL_CLAUSES] as StepId[]).map((id) => META[id]);
}

/** 그 절이 읽는 값이 다 정해졌나 */
export function isDecided(id: StepId, v: LinkValues): boolean {
  switch (id) {
    case "FROM": return true;
    case "C1": return v.parent !== null;
    case "U10": return v.child !== null;
    case "C2": return v.lineCap !== null;
    default: return v.parent !== null && v.child !== null; // 두 쪽 머신 칸을 다 읽는다
  }
}

/** 막은 절로 따지는 절 — 부모는 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 머신 칸을 정해 빼지 않는다 */
const REMOVABLE: readonly ClauseId[] = ["C4", "R18", "C2"];

/** 줄 수 하나와 그것을 막은 절. 비었으면 어떤 절 하나를 빼도 안 선다 — 둘 이상이 겹쳐 막는다 */
export interface LineCountBlock { lineCount: number; blockers: ClauseId[] }

/** 줄 수를 정하지 못하고 멈춘 까닭 */
export type StepStop =
  /** 자식이 낼 수 있는 합이 부모가 받는 합보다 적다 — 줄 수와 상관없이 안 선다 */
  | { kind: "children-short" }
  /** 머신 한 대의 양이 줄 상한보다 크다 — 이 셈이 아직 다루지 않는다 */
  | { kind: "machine-over-cap"; end: "parent" | "child" }
  /** 줄 하나로는 안 서는데 자식 쪽 값을 몰라 줄 둘부터 셈할 수 없다 */
  | { kind: "child-unknown" }
  /** 위 끝까지 올려도 남는 후보가 없다 */
  | { kind: "upper-bound"; max: number }
  /** 앞 절에서 이미 멈췄다 */
  | { kind: "blocked-before" };

export interface StepView {
  meta: StepMeta;
  /** 읽는 값이 정해졌나 — 안 정해졌으면 이 절은 걸지 않고 앞 절까지의 표가 그대로다 */
  decided: boolean;
  /** 사람이 끈 절이다 — 값은 정해졌어도 걸지 않고 앞 절까지의 표가 그대로다(규칙의 절만 끈다 — 위저드.md §3.4) */
  off: boolean;
  /** 이 절까지 건 절 — 정해진 것만 */
  applied: ClauseId[];
  /** 이 절까지 가운데 사람이 꺼서 안 건 절 — 정해진 것만. 켜면 `applied` 에 든다(끄는 바람에 돌아온 후보를 가르는 데 쓴다) */
  skipped: ClauseId[];
  /** 남는 후보가 처음 나오는 줄 수. null — 멈췄다(`stop`) */
  lineCount: number | null;
  /** 1 부터 줄 수마다 막은 절 — `lineCount` 바로 앞까지(멈췄으면 셈한 데까지) */
  history: LineCountBlock[];
  /**
   * 이 절까지의 표 — `lineCount` 에서. 위 끝까지 안 서면 가장 적은 줄 수의 표(무엇에 걸려 빠졌나).
   * 머신 값을 몰라 머신 칸을 셀 수 없으면 null — 화면은 날 줄 하나를 값 없이 적는다.
   */
  table: LineTableResult | null;
  stop: StepStop | null;
}

/** 사람이 끌 수 있는 절 — 규칙의 절. 값의 절은 위저드의 선택이 켜고 끈다(위저드.md §3.4) */
export const SWITCHABLE: readonly ClauseId[] = ["C4", "R18"];

/** 날 표에서 절을 하나씩 건 표들 — `stepsOf()` 차례로 하나씩. `off` — 사람이 끈 규칙의 절(걸지 않는다) */
export function lineTableSteps(values: LinkValues, off: readonly ClauseId[] = []): StepView[] {
  const spec: LinkSpec | null = values.parent && values.child
    ? {
      parentCount: values.parent.count, parentRate: values.parent.rate,
      childCount: values.child.count, childRate: values.child.rate, lineCap: values.lineCap ?? 0,
    }
    : null;
  const T = values.parent ? values.parent.count * values.parent.rate : 0;
  const cap = values.lineCap ?? 0;
  const views: StepView[] = [];
  const applied: ClauseId[] = [];
  const skipped: ClauseId[] = [];
  let stopped = false;
  for (const meta of stepsOf()) {
    const decided = isDecided(meta.id, values);
    const isOff = decided && meta.id !== "FROM" && SWITCHABLE.includes(meta.id) && off.includes(meta.id);
    if (!decided || isOff) {
      if (isOff) skipped.push(meta.id as ClauseId);
      const prev = views[views.length - 1];
      views.push({ ...prev, meta, decided, off: isOff, applied: [...applied], skipped: [...skipped] });
      continue;
    }
    if (meta.id !== "FROM") applied.push(meta.id);
    const cl = [...applied];
    if (stopped) {
      views.push({ meta, decided, off: false, applied: cl, skipped: [...skipped], lineCount: null, history: [], table: null, stop: { kind: "blocked-before" } });
      continue;
    }
    const v = viewOf(cl);
    if (v.stop) stopped = true;
    views.push({ meta, decided, off: false, applied: cl, skipped: [...skipped], ...v });
  }
  return views;

  /** 줄 하나 — 나뉘는 곳이 없어 머신 칸을 안 읽는다. 머신 값을 몰라도 판정한다 */
  function standsOne(cl: readonly ClauseId[]): boolean {
    const short = cl.includes("C1") && cl.includes("U10") && values.child !== null && values.child.count * values.child.rate < T - 1e-9;
    const over = cl.includes("C1") && cl.includes("C2") && T > cap + 1e-9;
    return !short && !over;
  }
  function standsWith(L: number, cl: readonly ClauseId[]): boolean {
    return L === 1 ? standsOne(cl) : standsAt(spec!, L, cl);
  }
  function blockersAt(L: number, cl: readonly ClauseId[]): ClauseId[] {
    return cl.filter((c) => REMOVABLE.includes(c) && standsWith(L, cl.filter((x) => x !== c)));
  }

  function viewOf(cl: ClauseId[]): Omit<StepView, "meta" | "decided" | "off" | "applied" | "skipped"> {
    const none = { lineCount: null, history: [], table: null };
    if (cl.includes("C1") && cl.includes("U10") && values.child!.count * values.child!.rate < T - 1e-9) {
      return { ...none, stop: { kind: "children-short" } };
    }
    // 이 셈의 범위 밖 — 머신 한 대가 줄 하나보다 많이 주고받는다(R17)
    if (cl.includes("C2")) {
      if (cl.includes("C1") && values.parent!.rate > cap + 1e-9) return { ...none, stop: { kind: "machine-over-cap", end: "parent" } };
      if (cl.includes("U10") && values.child!.rate > cap + 1e-9) return { ...none, stop: { kind: "machine-over-cap", end: "child" } };
    }
    if (standsOne(cl)) {
      return { lineCount: 1, history: [], table: spec ? queryLineTable(spec, 1, { clauses: cl }) : null, stop: null };
    }
    const history: LineCountBlock[] = [{ lineCount: 1, blockers: blockersAt(1, cl) }];
    if (!spec || !cl.includes("U10")) return { lineCount: null, history, table: null, stop: { kind: "child-unknown" } };
    const { min, max } = lineCountBounds(spec);
    for (let L = 2; L <= max; L++) {
      if (standsAt(spec, L, cl)) return { lineCount: L, history, table: queryLineTable(spec, L, { clauses: cl }), stop: null };
      history.push({ lineCount: L, blockers: blockersAt(L, cl) });
    }
    return { lineCount: null, history, table: queryLineTable(spec, min, { clauses: cl }), stop: { kind: "upper-bound", max } };
  }
}
