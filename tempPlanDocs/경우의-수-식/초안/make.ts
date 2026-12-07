/**
 * 경우의 수 식 초안 — 생성 스크립트. 프로그램(make/formula.ts 의 formulaSteps)이 지은 식을 그대로 데이터로 넣는다. 손으로 고친 수는 없다.
 * 넣는 값은 보기마다 미리 정해 둔 수다(사용자 2026-12-01 *"초안입력은 미리 정해둔값으로 해주셔도 괜찮습니다"*). The Interim Rule 은 늘 건다(2026-12-07 — 끈 꼴은 걷었다).
 * 흐름은 계산 차례대로 — 넣는 값 → 줄 수(받은 값만 읽는 두 The Rule — 이 둘은 식 정의가 아직 없어 앱의 최소 줄 수 셈 `minLineCount` 로 판정한다)
 *   → 처음 식 → The Rule 을 `Apply Order` 대로(`ruleTable`) → 끝. 줄 수는 바닥에서 시작해 남는 경우가 처음 생기는 수다(사용자 2026-12-01).
 * 셈과 대조 — 같은 입력에서 보는 Unit 넓히기(시험 전용 잣대 ruler/machine.ts 의 widen)에 식이 있는 The Rule 들만 켜고 센 수. widen 은 number 라 2^53 을 넘으면 근사로 견준다.
 * 조합 그림 — The Belt Line 둘 · The child 3 대 이하일 때만, 줄마다 Visit Sequence 와 지나가는 머신을 넣는다(그림용 잣대 — 식은 늘어놓지 않는다).
 *
 * 돌리기:  npx vite-node tempPlanDocs/경우의-수-식/초안/make.ts <내보낼 html 경로>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { formulaSteps, formulaValue, makeCase, passingMask, valueOf, type Expr, type FormulaStep } from "../../../src/autoLayout/lineTable/make/formula";
import { widen, type MachineRules } from "../../../src/autoLayout/lineTable/ruler/machine";
import { ruleTable } from "../../../src/autoLayout/lineTable/make/rules";
import { visitSequences } from "../../../src/autoLayout/lineTable/make/visit";
import { minLineCount } from "../../../src/autoLayout/lineTable/query";
import type { LinkSpec } from "../../../src/autoLayout/lineTable/types";

type Arm = { reach: number; rate: number };

const out = process.argv[2];
if (!out) throw new Error("내보낼 html 경로를 주세요");
const here = dirname(fileURLToPath(import.meta.url));
const rulesOf = (): MachineRules => ({ contiguous: true, lastChild: true, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false });

// 팔 길이마다 운반량 — 받은 값으로만 보인다(식이 있는 규칙은 읽지 않는다 · 짓는 중인 받는 머신 100% 조건이 읽는다). 앞 보기 일곱은 한 대의 양보다 빠르게 둔다
const FAST: Arm[] = [{ reach: 1, rate: 20 }, { reach: 2, rate: 15 }];
const PRESETS: { id: string; title: string; note: string; spec: LinkSpec; arms: Arm[] }[] = [
  { id: "edu", title: "교육 보기", note: "앞 초안들과 같은 판입니다. 머신이 둘씩이라 Visit Sequence 가 모두 번호가 이어져, 이어진 번호가 아무것도 지우지 않습니다.", spec: { childCount: 2, childRate: 12, parentCount: 2, parentRate: 10, lineCap: 15 }, arms: FAST },
  { id: "orig", title: "원본 보기", note: "The child 가 셋이라 번호를 건너뛰는 Visit Sequence 가 생깁니다.", spec: { childCount: 3, childRate: 12, parentCount: 2, parentRate: 16, lineCap: 15 }, arms: FAST },
  { id: "grid", title: "조합 그림이 큰 판", note: "줄이 둘이라 아래에 만드는 쪽 줄 조합을 그림으로 그립니다.", spec: { childCount: 3, childRate: 12, parentCount: 3, parentRate: 10, lineCap: 15 }, arms: FAST },
  { id: "cap", title: "줄 상한이 작은 판", note: "원본 보기에서 줄 하나가 나르는 양만 반으로 줄였습니다. 줄 수의 바닥이 올라갑니다.", spec: { childCount: 3, childRate: 12, parentCount: 2, parentRate: 16, lineCap: 7.5 }, arms: FAST },
  { id: "six", title: "The child 6 대", note: "머신이 많아 Visit Sequence 가 많습니다.", spec: { childCount: 6, childRate: 12, parentCount: 3, parentRate: 15, lineCap: 15 }, arms: FAST },
  { id: "app", title: "앱의 기본 크기", note: "한 끝에 머신 12 대 · 줄 다섯. 경우를 늘어놓지 않고 식을 짓습니다.", spec: { childCount: 12, childRate: 6, parentCount: 12, parentRate: 6, lineCap: 15 }, arms: FAST },
  { id: "ga", title: "판 가", note: "The Small Share Rule 1 이 지우는데 게임에서는 받는 머신이 모두 100% 인 판 가 와 같은 머신입니다. 자식이 낼 수 있는 합과 부모가 받는 합이 같습니다(남는 몫 0). 두 팔 길이가 다 한 대의 양보다 빠릅니다.", spec: { childCount: 3, childRate: 8, parentCount: 2, parentRate: 12, lineCap: 15 }, arms: [{ reach: 1, rate: 12 }, { reach: 2, rate: 10 }] },
  { id: "gaSlow", title: "판 가 · 긴팔이 느리다", note: "판 가 에서 팔 길이 2 칸의 운반량만 5/s 로 줄였습니다. 어느 팔 길이가 어느 줄을 맡나는 배열이 정하므로 줄 표는 모릅니다.", spec: { childCount: 3, childRate: 8, parentCount: 2, parentRate: 12, lineCap: 15 }, arms: [{ reach: 1, rate: 12 }, { reach: 2, rate: 5 }] },
  { id: "short", title: "자식이 모자란 판", note: "The child 가 다 내도 The parent 가 받을 양에 모자랍니다.", spec: { childCount: 2, childRate: 8, parentCount: 2, parentRate: 10, lineCap: 15 }, arms: FAST },
];

const records: unknown[] = [], recIndex = new Map<string, number>();
const recOf = (r: unknown) => {
  const key = JSON.stringify(r);
  let i = recIndex.get(key);
  if (i === undefined) { i = records.length; records.push(r); recIndex.set(key, i); }
  return i;
};
const seqText = (seq: number[]) => `[${seq.join(", ")}]`;

const combos: Record<string, unknown> = {};
for (const p of PRESETS) {
  const c = 1, contiguous = true, spec = p.spec;
  const parentSum = spec.parentCount * spec.parentRate, childSum = spec.childCount * spec.childRate;
  const given = { parentSum, childSum, minLines: minLineCount(spec), childEnough: childSum + 1e-9 >= parentSum };
  const rules = ruleTable().map((r) => ({ id: r.id, rule: r.rule, reads: r.reads, interim: r.interim, enabled: r.enabled, applyOrder: r.applyOrder }));
  const visits = (n: number) => (n <= 3 ? visitSequences(n).map((v) => seqText(v.seq)) : null);
  const base = { id: p.id, c, spec, arms: p.arms, given, rules, visits: { child: visits(spec.childCount), parent: visits(spec.parentCount) } };
  if (!given.childEnough) { combos[`${p.id}-${c}`] = { ...base, steps: null }; continue; }

  // 줄 수 — ② 의 바닥에서 시작해, 식이 있는 The Rule 을 다 지나 남는 경우가 처음 생기는 수(③-나 — 목표가 줄 수가 적은 것)까지(바닥 + 3 까지만 본다).
  // 줄 수마다 걸음별 남은 경우를 함께 든다 — 규칙 탭의 *줄 수마다 남은 경우* 줄
  const tried: { L: number; values: string[] }[] = [];
  let L = given.minLines, steps = formulaSteps(spec, L);
  for (;;) {
    const values = steps.map((s) => formulaValue(s.formula).toString());
    tried.push({ L, values });
    if (BigInt(values[values.length - 1]) > 0n || L >= given.minLines + 3) break;
    L++;
    steps = formulaSteps(spec, L);
  }
  const last = steps[steps.length - 1].formula;
  const nums: Record<string, number> = {};
  for (const [id, n] of last.numbers) nums[id] = recOf({ id, name: n.name, sym: n.sym, value: n.value.toString(), from: n.from, how: n.how, def: n.def });
  const value = formulaValue(last);
  let counted: unknown = null;
  const t = performance.now();
  try {
    const w = widen(spec, L, rulesOf(), 1e8, { until: performance.now() + 60000, limitMs: 60000 });
    const exact = Number.isSafeInteger(w.total);
    const same = exact ? BigInt(w.total) === value : Math.abs(w.total - Number(value)) <= 1e-12 * Number(value);
    counted = { value: exact ? String(w.total) : w.total.toExponential(15), exact, same, ms: Math.round(performance.now() - t) };
  } catch (e) {
    counted = { error: (e as Error).message };
  }
  // The Small Share Rule 1 의 *왜 지우나* 보기 — 지운 보기는 식의 지운 보기와 같은 Visit Sequence 를 두 줄에(formula.ts 의 passing),
  // 남는 보기는 두 줄이 다 지나가되 지나가는 머신이 겹치지 않는 첫 짝
  let why: unknown = null;
  if (L >= 2) {
    const V = visitSequences(spec.childCount).filter((v) => !contiguous || v.contiguous), multi = V.filter((v) => v.seq.length >= 2);
    const passing = multi[0];
    let kept: number[][] | null = null;
    for (const a of multi) { const b = multi.find((x) => (passingMask(a) & passingMask(x)) === 0); if (b) { kept = [a.seq, b.seq]; break; } }
    if (passing) why = { removed: [passing.seq, passing.seq], kept };
  }
  let grid: unknown = null;
  if (L === 2 && spec.childCount <= 3) {
    const V = visitSequences(spec.childCount).filter((v) => !contiguous || v.contiguous);
    grid = { seqs: V.map((v) => seqText(v.seq)), pass: V.map((v) => passingMask(v)) };
  }
  // 만드는 법의 보기 — 항이 있으면 항마다 첫 번호, 없으면 번호 0 과 마지막 번호. 쓰는 쪽은 번호 0
  const examples = (s: FormulaStep) => {
    const pv = valueOf(s.formula.parent, s.formula.numbers), total = formulaValue(s.formula);
    if (s.making.childTerms) return s.making.childTerms.filter((t) => t.count > 0n).map((t) => ({ label: t.label, index: (t.start * pv).toString(), lines: makeCase(s, t.start * pv) }));
    return [{ label: "첫 경우", index: "0", lines: makeCase(s, 0n) }, { label: "마지막 경우", index: (total - 1n).toString(), lines: makeCase(s, total - 1n) }];
  };
  // 만드는 법의 고를 거리 — 앞 걸음의 같은 고르기와 견주어 지운 것을 함께 넣는다(고를 거리가 길면 앞의 24 개만)
  const LIMIT = 24;
  const choiceData = (s: FormulaStep, prev: FormulaStep | undefined) => s.making.choices.map((ch) => {
    const before = prev?.making.choices.find((x) => x.what === ch.what);
    const now = new Set(ch.options), removed = before ? before.options.filter((o) => !now.has(o)) : null;
    return { what: ch.what, options: ch.options.slice(0, LIMIT), total: ch.options.length, removed: removed ? removed.slice(0, LIMIT) : null, removedTotal: removed ? removed.length : null };
  });
  combos[`${p.id}-${c}`] = {
    ...base, L, tried, nums, counted, grid, why,
    made: makeCase(steps[steps.length - 1], 0n),
    steps: steps.map((s, i) => ({
      rule: s.rule, reads: s.reads, place: s.place, form: s.form, removed: s.removed, text: s.text,
      child: s.formula.child as Expr, parent: s.formula.parent as Expr, regrouped: s.regrouped ? (s.regrouped.child as Expr) : null,
      value: formulaValue(s.formula).toString(),
      making: { text: s.making.text, choices: choiceData(s, steps[i - 1]), examples: examples(s) },
    })),
  };
}

const data = { made: "2026-12-07", presets: PRESETS.map(({ id, title, note }) => ({ id, title, note })), records, combos };
const html = readFileSync(join(here, "template.html"), "utf8").replace("__DATA__", () => JSON.stringify(data));
writeFileSync(out, html);
console.log(`${Object.keys(combos).length} 판 · 수 ${records.length} 개 · ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB → ${out}`);
const bad = Object.entries(combos).filter(([, v]) => { const x = v as { steps: unknown; counted: { same?: boolean } }; return x.steps && (!x.counted || x.counted.same === false); });
console.log(bad.length ? `셈과 다르거나 못 센 판: ${bad.map(([k]) => k).join(" ")}` : "식이 있는 모든 판이 셈과 같다");
