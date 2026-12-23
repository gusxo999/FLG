/**
 * 값 표에서 줄 표가 맡는 것 — 값 표의 수가 줄 표의 어디에 쓰이나(*줄 표에서*) · 줄 표가 그 수로 안에서 셈하는 값(줄 표가 셈한 행) ·
 * split belt 후보의 부등식의 끝 수가 어디서 왔나(사용자 2026-11-08 — *합친 표에 나와 있는 수들이 줄 표에 어떻게 적용되는지 전부 보고 싶다*).
 *
 * 값 표의 행은 `gamedata/valueTable.ts` 가 위저드 입력에서 낸다. 여기서는 그 행을 받아 줄 표의 뜻을 더할 뿐 셈을 새로 짓지 않는다 —
 * 가장 적은 줄 수는 [minLineCount], 머신 칸은 수직선 위의 칸(부모 i 는 [(i − 1)·d, i·d], 자식 c 는 덜 낸 몫만큼 당겨진
 * [(c − 1)·p, c·p]) — 옛 수직선 꼴의 셈이 쓰던 칸이고, 지금 두 범위 표의 셈([rangesOf](./make/amount.ts))은 칸을 쓰지 않아 끝 수의 설명에만 남았다(2026-11-20), 자식이 모자라나는 [baseOf](./base.ts) 의 판정과 같은 식이다. 판정이 쓰는 수와 화면의 수가 하나여야 사람이 화면으로 같은
 * 판정을 다시 낸다(계획서 목표 1).
 *
 * 줄 상한 · 받는 합 · 자식 한 대의 양은 split belt 후보 목록이 무엇인가를 정하는 수다 — 요구가 아니라 너무 당연해 이름을 따로 달지 않는다(사용자 2026-11-11).
 * 글은 조각([Piece])으로 낸다 — 수마다 어느 값의 수인가를 들어 화면이 그 값의 색으로 칠하고 설명을 띄운다.
 */
import { fmt, minLineCount } from "./query";
import type { LinkSpec, NumberInfo, Piece, ValueRow, ValueStage } from "./types";

/** 규칙 속 상수 — 식에 나오는 수도 제 설명을 가진다(사용자 2026-11-08 — 수 전부) */
export const CONSTANTS: Record<string, NumberInfo> = {
  "c-zero": {
    id: "c-zero", name: "0 — 규칙 속 상수", constant: true,
    how: "품목 누적 양은 0 에서 시작한다 · 줄의 양은 0 보다 크다 · 덜 낸 몫은 0 보다 작지 않다",
    use: "줄 1 의 시작 · 줄의 양 · 덜 낸 몫의 아래 끝",
  },
  "c-half": {
    id: "c-half", name: "2(반) — 규칙 속 상수", constant: true,
    how: "작은 몫은 걸친 머신이 두 줄과 주고받는 양 가운데 반보다 적은 쪽이다",
    use: "부모 · 자식 작은 몫의 기준",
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
 * 단계는 읽는 행 가운데 가장 늦은 단계이고([stagesOf]), 같은 단계 안에서는 읽히는 행이 먼저 만들어지기 때문이다.
 */
export function byStage(rows: readonly ValueRow[]): ValueRow[] {
  const stage = stagesOf(rows);
  return rows.map((r, i) => [r, i] as const).sort((a, b) => stage.get(a[0].id)! - stage.get(b[0].id)! || a[1] - b[1]).map(([r]) => r);
}

/**
 * 값마다 정해지는 위저드 단계 — 위저드에서 정한 값은 그 단계, 게임 데이터는 1, 셈한 값은 읽는 행 가운데 가장 늦은 단계(아직이어도 정해질 단계).
 * 값 표의 Field 가 아니다 — 출처와 읽는 행에서 쿼리로 나와 두지 않는다(2026-11-17). `rows` 에 없는 행을 읽으면 1 로 센다.
 */
export function stagesOf(rows: readonly ValueRow[]): Map<string, ValueStage> {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const out = new Map<string, ValueStage>();
  const of = (r: ValueRow): ValueStage => {
    const known = out.get(r.id);
    if (known) return known;
    const stage: ValueStage = r.source.kind === "wizard" ? r.source.stage
      : r.source.kind === "data" ? 1
        : (Math.max(1, ...r.reads.map((id) => { const x = byId.get(id); return x ? of(x) : 1; })) as ValueStage);
    out.set(r.id, stage);
    return stage;
  };
  for (const r of rows) of(r);
  return out;
}

/** 품목 줄 하나에서 줄 표가 바로 읽는 행 — id 의 꼴은 행을 낸 쪽(`gamedata/valueTable.ts`)이 안다 */
export interface SeedIds {
  parentCount: string; parentRate: string; parentTotal: string;
  childCount: string; childRate: string;
  lineCap: string;
}

/** 줄 표가 셈한 행의 id */
export const DERIVED = {
  childTotal: "lt:childTotal", slack: "lt:slack", shift: "lt:shift", parentCells: "lt:parentCells", parentHalf: "lt:parentHalf",
  childCells: "lt:childCells", childHalf: "lt:childHalf", minLines: "lt:minLines",
} as const;

/**
 * 품목 줄 하나의 값 표에 줄 표의 뜻을 더한다 — 줄 표가 바로 읽는 행에 *줄 표에서*, 그리고 줄 표가 그 수로 안에서 셈하는 값을 행으로 덧붙인다.
 * `ids` 가 null 이면(모듈을 안 골랐다 — 모듈 밖의 행만 있다) 줄 상한의 *줄 표에서* 만 적는다.
 */
export function lineTableRows(rows: readonly ValueRow[], ids: SeedIds | null): ValueRow[] {
  const byId = new Map(rows.map((r) => [r.id, { ...r }]));
  const out = [...byId.values()];
  const get = (id: string) => byId.get(id);
  const num = (id: string) => { const r = get(id); return r && r.waiting === null ? r.num : null; };
  /** 다른 행의 수 — 아직이면 `?` */
  const n = (id: string, unit = ""): Piece => {
    const v = num(id);
    return v === null ? "?" : { ref: id, text: `${fmt(v)}${unit}` };
  };
  const setUse = (id: string, use: Piece[]) => {
    const r = get(id);
    if (r) r.use = use;
  };
  const capId = ids?.lineCap ?? "lineCap";
  setUse(capId, [{ strong: "줄 상한" }, " — 줄마다 양 ≤ ", n(capId), " · 가장 적은 줄 수"]);
  if (!ids) return out;

  const { parentCount: N, parentRate: d, parentTotal: T, childCount: M, childRate: p } = ids;
  setUse(N, [{ strong: "부모 머신 칸의 수" }, " — parent attribute 의 번호가 부모 1 ~ ", n(N), " · 부모 받는 합"]);
  setUse(d, [{ strong: "부모 머신 칸의 폭" }, " · 부모 받는 합 · 작은 몫의 기준"]);
  setUse(T, [{ strong: "받는 합" }, " — 줄 양의 합 · 마지막 줄의 Cumulative · 남는 몫 · 가장 적은 줄 수"]);
  setUse(M, [{ strong: "자식 머신 칸의 수" }, " — child attribute 의 번호가 자식 1 ~ ", n(M), " · 자식이 낼 수 있는 합"]);
  setUse(p, [{ strong: "자식 머신 칸의 폭" }, " — 자식 한 대가 이보다 많이 싣지 않는다 · 작은 몫의 기준"]);

  /** 줄 표가 셈한 행 하나 — 읽는 행이 다 정해졌을 때만 `calc` 를 부른다 */
  const derive = (
    base: { id: string; name: string; reads: string[]; rule?: string },
    calc: () => { num: number | null; text: string; formula: Piece[]; use: Piece[] },
    useWaiting: Piece[],
  ) => {
    const reads = base.reads.map((id) => get(id));
    const pending = reads.find((r) => !r || r.waiting !== null);
    const common = {
      id: base.id, moduleKey: null, name: base.name, rule: base.rule ?? null, source: { kind: "calc" } as const, reads: base.reads,
      unknown: !!pending?.unknown, parts: [], derived: true,
    };
    const row: ValueRow = pending
      ? { ...common, num: null, text: null, formula: null, waiting: pending.waiting ?? "앞 값이 정해지면", use: useWaiting }
      : (() => {
        const v = calc();
        return { ...common, num: v.num, text: [{ ref: base.id, text: v.text, key: true }], formula: v.formula, waiting: null, use: v.use };
      })();
    byId.set(row.id, row);
    out.push(row);
  };
  const T0 = () => num(N)! * num(d)!;
  const P0 = () => num(M)! * num(p)!;

  derive({ id: DERIVED.childTotal, name: "자식이 낼 수 있는 합", reads: [M, p] }, () => ({
    num: P0(), text: `${fmt(P0())}/s`, formula: [n(M), "대 × ", n(p, "/s")],
    // baseOf 의 *자식이 모자란다* 와 같은 비교
    use: [{ strong: "자식이 모자라나" }, " — 부모 받는 합 ", n(T), " 보다 적으면 줄 표가 서지 않는다",
      P0() < T0() - 1e-9 ? " — 적다" : " — 모자라지 않다"],
  }), [{ strong: "자식이 모자라나" }]);
  derive({ id: DERIVED.slack, name: "남는 몫", reads: [DERIVED.childTotal, T] }, () => {
    const s = P0() - T0();
    return {
      num: s, text: `${fmt(s)}/s`, formula: [n(DERIVED.childTotal), " − ", n(T)],
      use: s < -1e-9
        ? [{ strong: "자식이 모자란다" }, " — 0 보다 작아 줄 표가 서지 않는다"]
        : [{ strong: "자식마다 덜 내는 몫의 위 끝" }, " — 어느 자식이든 합쳐 이만큼 덜 실어도 된다"],
    };
  }, [{ strong: "자식마다 덜 내는 몫의 위 끝" }]);
  // 행이 여럿인 값(머신 칸 · 자식마다 덜 낸 몫)은 식과 칸의 수 · 범위만 적는다(그 행을 늘어놓던 표는 2026-11-11 걷었다). 이름 *자식마다 덜 낸 몫* 은 임시다
  derive({ id: DERIVED.shift, name: "자식마다 덜 낸 몫", reads: [DERIVED.slack], rule: "[개발용 — 완성 뒤 삭제: 이름은 임시다]" }, () => {
    const s = Math.max(0, num(DERIVED.slack)!);
    return {
      num: null, text: s > 1e-9 ? `자식마다 0 ~ ${fmt(s)} · 합 ${fmt(s)}` : "모두 0",
      formula: [{ ref: "c-zero", text: "0" }, " ≤ 앞 자식들이 덜 낸 몫의 합 ≤ ", n(DERIVED.slack)],
      use: s > 1e-9
        ? [{ strong: "자식 머신 칸을 당긴다" }, " — 덜 낸 만큼 칸이 당겨져 줄의 양이 범위가 된다"]
        : [{ strong: "자식 머신 칸을 당긴다" }, " — 남는 몫이 ", n(DERIVED.slack), " 이라 자식 칸이 고정된다"],
    };
  }, [{ strong: "자식 머신 칸을 당긴다" }]);
  derive({ id: DERIVED.parentCells, name: "부모 머신 칸", reads: [N, d] }, () => ({
    num: null, text: `부모 ${fmt(num(N)!)} 칸 · 한 칸 ${fmt(num(d)!)}`,
    formula: ["부모 i = [(i − 1) × ", n(d), ", i × ", n(d), "], i = 1 ~ ", n(N)],
    use: [{ strong: "parent attribute · 부모 쪽 작은 몫" }, " — 줄이 나뉘는 누적 양이 어느 칸에 떨어지나"],
  }), [{ strong: "parent attribute · 부모 쪽 작은 몫" }]);
  derive({ id: DERIVED.parentHalf, name: "부모 작은 몫의 기준", reads: [d] }, () => ({
    num: num(d)! / 2, text: `${fmt(num(d)! / 2)}/s`, formula: [n(d), " ÷ ", { ref: "c-half", text: "2" }],
    use: [{ strong: "작은 몫" }, " — 걸친 부모가 한 줄과 이보다 적게 주고받으면 그 줄의 작은 몫"],
  }), [{ strong: "작은 몫" }]);
  derive({ id: DERIVED.childCells, name: "자식 머신 칸", reads: [M, p, DERIVED.shift] }, () => ({
    num: null, text: `자식 ${fmt(num(M)!)} 칸 · 한 칸 ${fmt(num(p)!)}`,
    formula: ["자식 c = [(c − 1) × ", n(p), " − 앞 자식들이 덜 낸 몫의 합, c × ", n(p), " − 자식 c 까지 덜 낸 몫의 합], c = 1 ~ ", n(M),
      " · 덜 낸 몫은 ", { ref: DERIVED.shift, text: "자식마다 덜 낸 몫" }],
    use: [{ strong: "child attribute · 자식 쪽 작은 몫" }, " — 표에 적는 자식 머신 칸은 덜 낸 몫이 0 일 때다"],
  }), [{ strong: "child attribute · 자식 쪽 작은 몫" }]);
  derive({ id: DERIVED.childHalf, name: "자식 작은 몫의 기준", reads: [p] }, () => ({
    num: num(p)! / 2, text: `${fmt(num(p)! / 2)}/s`, formula: [n(p), " ÷ ", { ref: "c-half", text: "2" }],
    use: [{ strong: "작은 몫" }, " — 걸친 자식이 한 줄과 이보다 적게 주고받으면 그 줄의 작은 몫"],
  }), [{ strong: "작은 몫" }]);
  derive({ id: DERIVED.minLines, name: "가장 적은 줄 수", reads: [T, capId] }, () => {
    const spec: LinkSpec = { parentCount: num(N)!, parentRate: num(d)!, childCount: num(M) ?? 1, childRate: num(p) ?? 0, lineCap: num(capId)! };
    const min = minLineCount(spec);
    return {
      num: min, text: String(min), formula: ["올림(", n(T), " ÷ ", n(capId), ")"],
      use: [{ strong: "줄 수의 시작" }, ...(min > 1 ? [" — 이보다 적은 줄로는 줄 상한을 넘는다 · 여기부터 줄 수마다 펼쳐 셈한다(펼친 줄 수에 split belt 후보가 없을 수도 있다)"] : [" — 줄 하나로 다 나른다 · 여기부터 줄 수마다 펼쳐 셈한다"])],
    };
  }, [{ strong: "줄 수의 시작" }]);
  return out;
}

// ── 부등식의 끝 수 — 어디서 왔나 ──────────────────────────────────────────────────

const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

/** 수 하나가 누적 축의 어떤 자리인가 — 머신 칸의 경계 · 가운데 · 줄 상한에서 */
function placeOf(spec: LinkSpec, v: number): string[] {
  const { parentRate: d, childRate: p, lineCap: cap } = spec;
  const T = spec.parentCount * d, out: string[] = [];
  if (v > 1e-9 && v < T - 1e-9) {
    if (isInt(v / d)) out.push(`부모 ${Math.round(v / d)} 과 부모 ${Math.round(v / d) + 1} 의 칸 경계(${Math.round(v / d)} × ${fmt(d)})`);
    if (isInt(v / p)) out.push(`자식 ${Math.round(v / p)} 과 자식 ${Math.round(v / p) + 1} 의 칸 경계(${Math.round(v / p)} × ${fmt(p)})`);
    if (isInt(v / d - 0.5)) { const m = Math.round(v / d + 0.5); out.push(`부모 ${m} 칸(${fmt((m - 1) * d)} ~ ${fmt(m * d)})의 가운데 — 걸친 부모 ${m} 의 작은 몫이 넘어가는 자리`); }
    if (isInt(v / p - 0.5)) { const c = Math.round(v / p + 0.5); out.push(`자식 ${c} 칸(${fmt((c - 1) * p)} ~ ${fmt(c * p)})의 가운데 — 걸친 자식 ${c} 의 작은 몫이 넘어가는 자리`); }
    for (let k = 1; k * cap < T + 1e-9; k++) {
      if (Math.abs(v - k * cap) < 1e-9) out.push(`줄 ${k} 개가 줄 상한까지(${k} × ${fmt(cap)})`);
      if (Math.abs(v - (T - k * cap)) < 1e-9) out.push(`뒤의 줄 ${k} 개가 줄 상한까지 실어도 남는 양(받는 합 ${fmt(T)} − ${k} × ${fmt(cap)})`);
    }
  }
  return out;
}

/**
 * 부등식의 끝 수의 조각 — 받는 합 · 줄 상한 · 0 은 값 표의 그 행, 나머지는 그 수 하나의 설명(`lt:b:수`)을 가리킨다(같은 수는 같은 색).
 * 설명은 [boundInfos] 가 낸다.
 */
export function boundPiece(spec: LinkSpec, v: number, ids: SeedIds | null): Piece {
  const T = spec.parentCount * spec.parentRate, text = fmt(v);
  if (Math.abs(v) < 1e-9) return { ref: "c-zero", text };
  if (ids && Math.abs(v - T) < 1e-9) return { ref: ids.parentTotal, text };
  if (Math.abs(v - spec.lineCap) < 1e-9) return { ref: ids?.lineCap ?? "lineCap", text };
  return { ref: `lt:b:${text}`, text };
}

/**
 * 부등식의 끝에 나올 수 있는 수 — 머신 칸의 경계 · 가운데 · 줄 상한의 배수와, 받는 합에서 그것을 뺀 것(작은 것부터).
 * 화면이 split belt 후보를 펼치기 전에 장부에 올려 같은 수가 어느 후보에서든 같은 색이 되게 한다. 여기에 없는 수가 나오면 그 후보가 더한다.
 */
export function boundNumbers(spec: LinkSpec): number[] {
  const { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap } = spec;
  const T = N * d, raw: number[] = [];
  for (let i = 1; i < 2 * N; i++) raw.push((i * d) / 2);
  for (let c = 1; c < 2 * M && (c * p) / 2 < T; c++) raw.push((c * p) / 2);
  for (let k = 1; k * cap < T; k++) raw.push(k * cap);
  const all = [...raw, ...raw.map((v) => T - v)].filter((v) => v > 1e-9 && v < T - 1e-9);
  const seen = new Set<string>();
  return all.sort((a, b) => a - b).filter((v) => !seen.has(fmt(v)) && !!seen.add(fmt(v)));
}

/** 부등식의 끝 수들의 설명 — 누적 축의 어떤 자리인가 · 받는 합에서 뺀 것인가 */
export function boundInfos(spec: LinkSpec, values: readonly number[]): NumberInfo[] {
  const T = spec.parentCount * spec.parentRate, seen = new Set<string>(), out: NumberInfo[] = [];
  for (const v of values) {
    const text = fmt(v), id = `lt:b:${text}`;
    if (seen.has(id) || Math.abs(v) < 1e-9 || Math.abs(v - T) < 1e-9 || Math.abs(v - spec.lineCap) < 1e-9) continue;
    seen.add(id);
    const here = placeOf(spec, v), rest = placeOf(spec, T - v);
    const how = here.length > 0 ? here.join(" · ")
      : rest.length > 0 ? `받는 합 ${fmt(T)} − ${fmt(T - v)} — ${fmt(T - v)} 은 ${rest.join(" · ")}`
        : "셈 — 다른 attribute 의 끝에서";
    out.push({ id, name: `${text} — 부등식의 끝`, how, use: "Cumulative · 양 attribute 의 부등식 — 이 수에서 child · parent 나 차례(작은 몫이 넘어가는 자리)가 바뀐다" });
  }
  return out;
}
