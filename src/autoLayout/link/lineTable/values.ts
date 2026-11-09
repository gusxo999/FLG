/**
 * 값 표에서 줄 표가 맡는 것 — 값 표의 수가 줄 표의 어디에 쓰이나(*줄 표에서*) · 줄 표가 그 수로 안에서 셈하는 값(줄 표가 셈한 행) ·
 * 줄 표의 표 칸마다 어느 수에서 나왔나(사용자 2026-11-08 — *합친 표에 나와 있는 수들이 줄 표에 어떻게 적용되는지 전부 보고 싶다*).
 *
 * 값 표의 행은 `run/gamedata/lineValues.ts` 가 위저드 입력에서 낸다. 여기서는 그 행을 받아 줄 표의 뜻을 더할 뿐 셈을 새로 짓지 않는다 —
 * 줄 수의 아래 끝 · 위 끝은 [lineCountBounds] · [lineCountUpper], 머신 칸은 [amountsOf](./query.ts) 가 쓰는 칸(부모 i 는 [(i − 1)·d, i·d],
 * 자식 c 는 덜 낸 몫만큼 당겨진 [(c − 1)·p, c·p]), 자식이 모자라나 · 머신 한 대의 양이 줄 상한을 넘나는 [lineTableSteps](./steps.ts) 의 판정과
 * 같은 식이다. 판정이 쓰는 수와 화면의 수가 하나여야 사람이 화면으로 같은 판정을 다시 낸다(계획서 목표 1).
 *
 * 글은 조각([Piece])으로 낸다 — 수마다 어느 값의 수인가를 들어 화면이 그 값의 색으로 칠하고 설명을 띄운다.
 */
import { fmt, lineCountBounds, lineCountUpper } from "./query";
import { rangeText } from "./record";
import type {
  CandidateAmounts, CandidateRow, ClauseId, LineRow, LinkSpec, NumberInfo, Piece, Range, ValueRow, ValueStage,
} from "./types";

/** 규칙 속 상수 — 식에 나오는 수도 제 설명을 가진다(사용자 2026-11-08 — 수 전부) */
export const CONSTANTS: Record<string, NumberInfo> = {
  "c-zero": {
    id: "c-zero", name: "0 — 규칙 속 상수", constant: true,
    how: "품목 누적 양은 0 에서 시작한다 · 날 표의 양은 0 보다 크다 · 덜 낸 몫은 0 보다 작지 않다",
    use: "줄 1 의 시작 · 날 표 · 덜 낸 몫의 아래 끝",
  },
  "c-half": {
    id: "c-half", name: "2(반) — 규칙 속 상수", constant: true,
    how: "작은 몫은 걸친 머신이 두 줄과 주고받는 양 가운데 반보다 적은 쪽이다 — 인서터는 두 줄에서 반쯤씩 옮기려 해 반보다 적은 몫은 인서터가 정하지 못한다",
    use: "부모 · 자식 작은 몫의 기준",
  },
  "c-two": {
    id: "c-two", name: "2(머신마다 줄 둘) — 규칙 속 상수", constant: true,
    how: "요구 머신마다 줄은 둘까지 — 셋 이상에 걸치는 경우는 아직 따져 보지 않았다",
    use: "줄 수의 위 끝",
  },
  "c-lanes": {
    id: "c-lanes", name: "2(레인 둘) — 규칙 속 상수", constant: true,
    how: "벨트 한 줄에는 레인이 둘이고, 줄 하나는 레인 하나만 쓴다(게임 사실)",
    use: "줄 상한",
  },
};

/** 조각을 글로 — 시험 · 복사 · 설명에 */
export function piecesText(pieces: readonly Piece[] | null): string {
  return (pieces ?? []).map((p) => (typeof p === "string" ? p : "strong" in p ? p.strong : p.text)).join("");
}

/**
 * 값 표의 차례 — 위저드 단계로, 같은 단계 안에서는 만든 차례(트리를 걸은 차례). **어느 행이든 그 행이 읽는 행이 늘 그 행보다 앞에 온다** —
 * 단계는 읽는 행 가운데 가장 늦은 단계이고(`valueRowsOf` 의 `add` · 아래 `derive`), 같은 단계 안에서는 읽히는 행이 먼저 만들어지기 때문이다.
 * 그래서 화면은 단계로 묶어 놓기만 해도 *이 수는 왜 이 수인가* 를 위로 올라가며 읽는다(사용자 2026-11-08 — 값 표 · 선택 표를 합쳤다).
 */
export function byStage(rows: readonly ValueRow[]): ValueRow[] {
  return rows.map((r, i) => [r, i] as const).sort((a, b) => a[0].stage - b[0].stage || a[1] - b[1]).map(([r]) => r);
}

/** 품목 줄 하나에서 줄 표가 바로 읽는 행 — id 의 꼴은 행을 낸 쪽(`run/gamedata/lineValues.ts`)이 안다 */
export interface SeedIds {
  parentCount: string; parentRate: string; parentTotal: string;
  childCount: string; childRate: string;
  lineCap: string;
}

/** 줄 표가 셈한 행의 id — 줄 표의 표 칸 설명이 가리킨다 */
export const DERIVED = {
  childTotal: "lt:childTotal", slack: "lt:slack", shift: "lt:shift", parentCells: "lt:parentCells", parentHalf: "lt:parentHalf",
  childCells: "lt:childCells", childHalf: "lt:childHalf", maxLines: "lt:maxLines", rateVsCap: "lt:rateVsCap", minLines: "lt:minLines",
} as const;

/**
 * 품목 줄 하나의 값 표에 줄 표의 뜻을 더한다 — 줄 표가 바로 읽는 행에 *줄 표에서*, 그리고 줄 표가 그 수로 안에서 셈하는 값을 행으로 덧붙인다.
 * `ids` 가 null 이면(모듈을 안 골랐다 — 모듈 밖의 행만 있다) 줄 상한의 *줄 표에서* 만 적는다.
 */
export function lineTableRows(rows: readonly ValueRow[], ids: SeedIds | null): ValueRow[] {
  const byId = new Map(rows.map((r) => [r.id, { ...r }]));
  const out = [...byId.values()];
  const get = (id: string) => byId.get(id);
  const num = (id: string) => { const r = get(id); return r?.decided ? r.num : null; };
  /** 다른 행의 수 — 아직이면 `?` */
  const n = (id: string, unit = ""): Piece => {
    const v = num(id);
    return v === null ? "?" : { ref: id, text: `${fmt(v)}${unit}` };
  };
  const setUse = (id: string, use: Piece[], clauses: ClauseId[] = []) => {
    const r = get(id);
    if (r) { r.use = use; r.clauses = clauses; }
  };
  const capId = ids?.lineCap ?? "lineCap";
  setUse(capId, [{ strong: "요구 줄 하나는 줄 상한까지" }, " — 줄마다 양 ≤ ", n(capId), " · 가장 적은 줄 수 · 머신 한 대의 양과 줄 상한"], ["C2"]);
  if (!ids) return out;

  const { parentCount: N, parentRate: d, parentTotal: T, childCount: M, childRate: p } = ids;
  setUse(N, [{ strong: "부모 머신 칸의 수" }, " — To 칸의 번호가 부모 1 ~ ", n(N), " · 부모 받는 합 · 줄 수의 위 끝"], ["C1"]);
  setUse(d, [{ strong: "부모 머신 칸의 폭" }, " · 부모 받는 합 · 작은 몫의 기준 · 머신 한 대의 양과 줄 상한"], ["C1"]);
  setUse(T, [
    { strong: "요구 부모는 모두 다 받는다" }, " — 줄 양의 합(날 표의 줄 1 양 ", { ref: "c-zero", text: "0" }, " < 양 → ", n(T), ")",
    " · 자식이 내야 할 양 · 남는 몫 · 가장 적은 줄 수",
  ], ["C1"]);
  setUse(M, [{ strong: "자식 머신 칸의 수" }, " — From 칸의 번호가 자식 1 ~ ", n(M), " · 자식이 낼 수 있는 합 · 줄 수의 위 끝"], ["U10"]);
  setUse(p, [{ strong: "자식 머신 칸의 폭" }, " · 자식이 낼 수 있는 합 · 작은 몫의 기준 · 머신 한 대의 양과 줄 상한"], ["U10"]);

  /** 줄 표가 셈한 행 하나 — 읽는 행이 다 정해졌을 때만 `calc` 를 부른다. 단계는 읽는 행 가운데 가장 늦은 것 */
  const derive = (
    base: { id: string; name: string; reads: string[]; rule?: string },
    calc: () => { num: number | null; text: string; formula: Piece[]; use: Piece[] },
    useWaiting: Piece[],
  ) => {
    const reads = base.reads.map((id) => get(id));
    const pending = reads.find((r) => !r || !r.decided);
    const stage = Math.max(1, ...reads.map((r) => r?.stage ?? 1)) as ValueStage;
    const common = {
      id: base.id, moduleKey: null, name: base.name, rule: base.rule ?? null, source: { kind: "calc" } as const, reads: base.reads,
      stage, unknown: !!pending?.unknown, clauses: [] as ClauseId[], parts: [], derived: true,
    };
    const row: ValueRow = pending
      ? { ...common, decided: false, num: null, text: null, formula: null, waiting: pending.waiting ?? "앞 값이 정해지면", use: useWaiting }
      : (() => {
        const v = calc();
        return { ...common, decided: true, num: v.num, text: [{ ref: base.id, text: v.text, key: true }], formula: v.formula, waiting: null, use: v.use };
      })();
    byId.set(row.id, row);
    out.push(row);
  };
  const T0 = () => num(N)! * num(d)!;
  const P0 = () => num(M)! * num(p)!;

  derive({ id: DERIVED.childTotal, name: "자식이 낼 수 있는 합", reads: [M, p] }, () => ({
    num: P0(), text: `${fmt(P0())}/s`, formula: [n(M), "대 × ", n(p, "/s")],
    // lineTableSteps 의 *자식이 모자란다* 와 같은 비교
    use: [{ strong: "요구 자식 한 대는 낼 수 있는 양까지" }, " — 부모 받는 합 ", n(T), " 보다 적으면 줄 수와 상관없이 멈춘다(자식이 모자란다)",
      P0() < T0() - 1e-9 ? " — 적어서 멈춘다" : " — 모자라지 않다"],
  }), [{ strong: "요구 자식 한 대는 낼 수 있는 양까지" }]);
  derive({ id: DERIVED.slack, name: "남는 몫", reads: [DERIVED.childTotal, T] }, () => {
    const s = P0() - T0();
    return {
      num: s, text: `${fmt(s)}/s`, formula: [n(DERIVED.childTotal), " − ", n(T)],
      use: s < -1e-9
        ? [{ strong: "자식이 모자란다" }, " — 0 보다 작아 줄 표가 멈춘다"]
        : [{ strong: "자식마다 덜 내는 몫의 위 끝" }, " — 어느 자식이든 합쳐 이만큼 덜 실어도 된다"],
    };
  }, [{ strong: "자식마다 덜 내는 몫의 위 끝" }]);
  // 행이 여럿인 값(머신 칸 · 자식마다 덜 낸 몫)은 이 행에 식만 두고, 행은 *표들* 의 그 표가 든다(사용자 2026-11-09 — 모든 표를 화면에 · 값 표와
  // 겹치는 것을 판단). 수 칸은 그 표를 가리킨다 — 옛 글은 표를 칸 하나에 글로 접어 적었다. 이름 *자식마다 덜 낸 몫* 은 임시다(사용자 2026-11-09)
  derive({ id: DERIVED.shift, name: "자식마다 덜 낸 몫", reads: [DERIVED.slack], rule: "이름은 임시다" }, () => {
    const s = Math.max(0, num(DERIVED.slack)!);
    return {
      num: null, text: s > 1e-9 ? `표 — 끝없이 많다(자식마다 0 ~ ${fmt(s)} · 합 ${fmt(s)})` : "표 — 덜 내는 길 하나(모두 0)",
      formula: [{ ref: "c-zero", text: "0" }, " ≤ 앞 자식들이 덜 낸 몫의 합 ≤ ", n(DERIVED.slack)],
      use: s > 1e-9
        ? [{ strong: "자식 머신 칸을 당긴다" }, " — 덜 낸 만큼 칸이 당겨져 줄의 양이 범위가 된다(어느 자식이 덜 내나는 split belt 후보마다 범위로 남는다)"]
        : [{ strong: "자식 머신 칸을 당긴다" }, " — 남는 몫이 ", n(DERIVED.slack), " 이라 자식 칸이 고정되고 줄의 양이 범위가 아니라 수 하나가 된다"],
    };
  }, [{ strong: "자식 머신 칸을 당긴다" }]);
  derive({ id: DERIVED.parentCells, name: "부모 머신 칸", reads: [N, d] }, () => ({
    num: null, text: `표 — 부모 머신 ${fmt(num(N)!)} 행`,
    formula: ["부모 i = [(i − 1) × ", n(d), ", i × ", n(d), "], i = 1 ~ ", n(N)],
    use: [{ strong: "To 칸 · 부모 쪽 작은 몫" }, " — 줄이 나뉘는 누적 양이 어느 칸에 떨어지나"],
  }), [{ strong: "To 칸 · 부모 쪽 작은 몫" }]);
  derive({ id: DERIVED.parentHalf, name: "부모 작은 몫의 기준", reads: [d] }, () => ({
    num: num(d)! / 2, text: `${fmt(num(d)! / 2)}/s`, formula: [n(d), " ÷ ", { ref: "c-half", text: "2" }],
    use: [{ strong: "작은 몫" }, " — 걸친 부모가 한 줄과 이보다 적게 주고받으면 그 줄의 작은 몫(그 줄의 하류 끝에 서야 한다)"],
  }), [{ strong: "작은 몫" }]);
  derive({ id: DERIVED.childCells, name: "자식 머신 칸", reads: [M, p, DERIVED.shift] }, () => ({
    num: null, text: `표 — 자식 머신 ${fmt(num(M)!)} 행`,
    formula: ["자식 c = [(c − 1) × ", n(p), " − 앞 자식들이 덜 낸 몫의 합, c × ", n(p), " − 자식 c 까지 덜 낸 몫의 합], c = 1 ~ ", n(M),
      " · 덜 낸 몫은 ", { ref: DERIVED.shift, text: "자식마다 덜 낸 몫" }],
    use: [{ strong: "From 칸 · 자식 쪽 작은 몫" }, " — 표의 칸은 덜 낸 몫이 0 일 때다"],
  }), [{ strong: "From 칸 · 자식 쪽 작은 몫" }]);
  derive({ id: DERIVED.childHalf, name: "자식 작은 몫의 기준", reads: [p] }, () => ({
    num: num(p)! / 2, text: `${fmt(num(p)! / 2)}/s`, formula: [n(p), " ÷ ", { ref: "c-half", text: "2" }],
    use: [{ strong: "작은 몫" }, " — 걸친 자식이 한 줄과 이보다 적게 주고받으면 그 줄의 작은 몫"],
  }), [{ strong: "작은 몫" }]);
  derive({ id: DERIVED.maxLines, name: "줄 수의 위 끝", reads: [N, M] }, () => {
    const max = lineCountUpper(num(N)!, num(M)!);
    return {
      num: max, text: String(max), formula: [{ ref: "c-two", text: "2" }, " × 작은 쪽 대수(부모 ", n(N), " · 자식 ", n(M), ")"],
      use: [{ strong: "줄 수의 내력" }, " — 머신마다 줄은 둘까지라 이보다 많은 줄은 없다. ", { ref: DERIVED.maxLines, text: String(max) },
        " 까지 올려 남는 후보가 없으면 멈춘다"],
    };
  }, [{ strong: "줄 수의 내력" }]);
  derive({ id: DERIVED.rateVsCap, name: "머신 한 대의 양과 줄 상한", reads: [d, p, capId] }, () => {
    // lineTableSteps 의 *이 셈의 범위 밖* 과 같은 비교
    const over = (v: number) => v > num(capId)! + 1e-9;
    const pOver = over(num(d)!), cOver = over(num(p)!);
    return {
      num: null, text: pOver || cOver ? `밖이다 — ${pOver ? "부모" : "자식"}` : "안이다",
      formula: ["부모 ", n(d), pOver ? " > " : " ≤ ", n(capId), " · 자식 ", n(p), cOver ? " > " : " ≤ ", n(capId)],
      use: [{ strong: "셈의 범위" }, " — 머신 한 대가 줄 하나보다 많이 주고받으면 이 셈의 범위 밖이라 멈춘다"],
    };
  }, [{ strong: "셈의 범위" }]);
  derive({ id: DERIVED.minLines, name: "가장 적은 줄 수", reads: [T, capId] }, () => {
    const spec: LinkSpec = { parentCount: num(N)!, parentRate: num(d)!, childCount: num(M) ?? 1, childRate: num(p) ?? 0, lineCap: num(capId)! };
    const { min } = lineCountBounds(spec);
    return {
      num: min, text: String(min), formula: ["올림(", n(T), " ÷ ", n(capId), ")"],
      use: [{ strong: "줄 수의 내력" }, ...(min > 1 ? [" — 이보다 적은 줄 수는 ", { strong: "줄 하나는 줄 상한까지" }, " 가 막는다"] : [" — 줄 하나로 다 나른다"])],
    };
  }, [{ strong: "줄 수의 내력" }]);
  return out;
}

// ── 줄 표의 표 — 칸마다 어느 수에서 나왔나 ───────────────────────────────────────

/** 줄 하나의 칸 설명 — 칸의 값 아래 작은 글. 수는 다 ref */
export interface LineProvenance {
  /** 줄 k 까지의 누적 양 — `시작 → 끝` */
  cum: Piece[];
  cumNote: Piece[];
  toNote: Piece[];
  fromNote: Piece[];
  smallNote: Piece[];
  /** 줄의 양(key) */
  amount: Piece[];
  amountNote: Piece[];
}

/** split belt 후보 하나의 칸 설명 — 줄마다, 그리고 그 후보가 정한 수(누적 양 · 걸친 머신이 줄마다 주고받는 양 · 줄의 양)의 설명 */
export interface CandidateProvenance {
  lines: LineProvenance[];
  infos: NumberInfo[];
}

/**
 * 줄 표의 표 칸마다 어느 수에서 나왔나(사용자 2026-11-08). 칸 값(From · To · 작은 몫)은 [LineRow] 그대로이고, 여기서는 그 값이 나온 길을 적는다 —
 * 줄이 나뉘는 누적 양이 부모 칸 · 자식 칸의 경계에 떨어지나 안에 떨어지나, 안이면 걸친 머신이 두 줄과 얼마씩 주고받나, 그것이 반보다 적나.
 * 양은 [amountsOf] 의 범위다(남는 몫이 있으면 범위). `T` · 칸 · 반의 id 는 값 표의 행이다.
 */
export function candidateProvenance(
  spec: LinkSpec, cand: CandidateRow, lines: readonly LineRow[], amounts: CandidateAmounts,
  ids: { parentTotal: string; parentCells: string; childCells: string; parentHalf: string; childHalf: string },
): CandidateProvenance {
  const L = lines.length;
  const pre = `c${cand.id}:`;
  const xId = (k: number) => `${pre}x:${k}`;
  const amtId = (k: number) => `${pre}amt:${k}`;
  const shareId = (k: number, end: "parent" | "child", m: number) => `${pre}share:${k}:${end}:${m}`;
  const T = spec.parentCount * spec.parentRate;
  const role = (end: "parent" | "child") => (end === "parent" ? "부모" : "자식");
  const width = (end: "parent" | "child") => (end === "parent" ? spec.parentRate : spec.childRate);
  const cellOf = (end: "parent" | "child", m: number): Piece => ({
    ref: end === "parent" ? ids.parentCells : ids.childCells, text: `[${fmt((m - 1) * width(end))}, ${fmt(m * width(end))}]`,
  });
  const share = (k: number, end: "parent" | "child", m: number): Range | undefined => amounts.machines.get(`${k}:${end}:${m}`);
  const infos: NumberInfo[] = [];
  const start = (k: number): Piece => (k === 1 ? { ref: "c-zero", text: "0" } : { ref: xId(k - 1), text: rangeText(amounts.cumulative[k - 2]) });
  const end = (k: number, key = false): Piece => (k === L
    ? { ref: ids.parentTotal, text: fmt(T) }
    : key ? { ref: xId(k), text: rangeText(amounts.cumulative[k - 1]), key: true } : { ref: xId(k), text: rangeText(amounts.cumulative[k - 1]) });

  // 이 후보가 정한 수의 설명
  for (let k = 1; k < L; k++) {
    infos.push({
      id: xId(k), name: `줄 ${k} 까지의 누적 양 ${rangeText(amounts.cumulative[k - 1])} — 이 split belt 후보가 정한 수`,
      how: `줄 ${k} 의 끝 · 줄 ${k + 1} 의 시작인 품목 누적 양. 이 split belt 후보가 허락하는 부등식 영역에서 잰 범위다`,
      use: `To · From(어느 머신 칸에 떨어지나) · 줄 ${k} · ${k + 1} 의 양`,
    });
  }
  for (const ln of lines) {
    const k = ln.line;
    infos.push({
      id: amtId(k), name: `줄 ${k} 의 양 ${rangeText(amounts.lines[k - 1])}`,
      how: `${k === L ? `부모 받는 합 ${fmt(T)}` : `줄 ${k} 까지의 누적 양`} − ${k === 1 ? "0" : `줄 ${k - 1} 까지의 누적 양`}`,
      use: "줄 기록의 양 칸",
    });
    for (const end of ["parent", "child"] as const) {
      for (const c of end === "parent" ? ln.parent : ln.child) {
        if (c.lines.length < 2) continue;
        const r = share(k, end, c.machine);
        if (!r) continue;
        infos.push({
          id: shareId(k, end, c.machine), name: `${role(end)} ${c.machine} — 줄 ${k} 에서 주고받는 양 ${rangeText(r)}`,
          how: `${role(end)} ${c.machine} 칸을 줄이 나뉘는 곳이 가른 한쪽 — 이 머신은 줄 ${c.lines.join(" · ")} 에 걸쳤다`,
          use: c.small ? `반보다 적어 줄 ${k} 의 작은 몫 — ${role(end)} ${c.machine} 의 자리는 줄 ${k} 의 하류 끝이어야 한다` : "반보다 적지 않아 이 줄의 작은 몫이 아니다",
        });
      }
    }
  }

  /** 줄 k 의 끝에서 한 쪽 — 줄이 나뉘는 곳이 그쪽 칸의 경계인가 안인가 */
  const sideNote = (k: number, endSide: "parent" | "child"): Piece[] => {
    if (k === L) {
      const ms = (endSide === "parent" ? lines[k - 1].parent : lines[k - 1].child).map((c) => c.machine).sort((x, y) => x - y);
      return ["칸 ", ...ms.flatMap((m, i) => (i === 0 ? [cellOf(endSide, m)] : [" · ", cellOf(endSide, m)]))];
    }
    const side = cand.cuts[k - 1][endSide];
    const x = end(k);
    const shifted = endSide === "child" && spec.childCount * spec.childRate - T > 1e-9 ? " · 자식 칸은 덜 낸 몫만큼 당겨질 수 있다" : "";
    if (side.kind === "boundary") {
      return [x, ` — ${role(endSide)} 칸 `, cellOf(endSide, side.i), " · ", cellOf(endSide, side.i + 1), ` 의 경계라 걸치는 머신이 없다${shifted}`];
    }
    const m = side.i + 1;
    const a = share(k, endSide, m), b = share(k + 1, endSide, m);
    return [
      x, ` — ${role(endSide)} 칸 `, cellOf(endSide, m), `(${role(endSide)} ${m}) 안 — ${role(endSide)} ${m}: 줄 ${k} 에 `,
      a ? { ref: shareId(k, endSide, m), text: rangeText(a), key: true } : "?", ` · 줄 ${k + 1} 에 `,
      b ? { ref: shareId(k + 1, endSide, m), text: rangeText(b), key: true } : "?", shifted,
    ];
  };

  const out = lines.map((ln): LineProvenance => {
    const k = ln.line;
    const half = (e: "parent" | "child"): Piece => ({ ref: e === "parent" ? ids.parentHalf : ids.childHalf, text: fmt(width(e) / 2) });
    const straddlers = [...ln.parent.map((c) => ["parent", c] as const), ...ln.child.map((c) => ["child", c] as const)].filter(([, c]) => c.lines.length > 1);
    const blocked = cand.removed.find((r) => r.rule === "C4" && r.line === k);
    const smallNote: Piece[] = ln.smalls.length > 0
      ? [
        ...ln.smalls.flatMap((s, i) => {
          const r = share(k, s.end, s.machine);
          return [
            ...(i > 0 ? [" · "] : []),
            `${role(s.end)} ${s.machine} — 이 줄에 `, r ? { ref: shareId(k, s.end, s.machine), text: rangeText(r) } : "?", " < ", half(s.end),
          ];
        }),
        ...(blocked ? [" — ", { strong: "줄마다 작은 몫은 하나까지에 걸린다" }] : []),
      ]
      : straddlers.length === 0
        ? ["걸친 머신이 없다"]
        : straddlers.flatMap(([e, c], i) => [...(i > 0 ? [" · "] : []), `${role(e)} ${c.machine} 의 작은 몫은 줄 ${c.lines.find((l) => l !== k)} 쪽이다`]);
    return {
      cum: [start(k), " → ", end(k, true)],
      cumNote: [k === L ? "끝은 부모 받는 합" : "줄이 나뉘는 곳"],
      toNote: sideNote(k, "parent"),
      fromNote: sideNote(k, "child"),
      smallNote,
      amount: [{ ref: amtId(k), text: rangeText(amounts.lines[k - 1]), key: true }],
      amountNote: [end(k), " − ", start(k)],
    };
  });
  return { lines: out, infos };
}
