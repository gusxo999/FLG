/**
 * 줄 표의 다섯 걸음 — *경우의 수 식 초안 1* 의 화면을 앱으로 옮겼다(2026-12-07 사용자 결정 2 — *"초안화면을 거의 그대로 앱에서 볼수있게 만들어주세요"*).
 * 까닭: 초안과 앱 화면이 따로 있으면 AI 가 어느 쪽을 보고 판단할지 헷갈린다 — 화면은 이것 하나다. 옛 초안(생성 스크립트 · 틀)은 옮긴 뒤 지웠다(커밋 기록에 있다).
 *
 * 받는 것은 셈의 결과 [MakeResult] 하나와 팔 길이마다 운반량이다. 위저드의 줄 표와 보기 판(가상의 값 · [examples.ts](./examples.ts))이 이 화면을 함께 쓴다.
 * 화면은 결과를 읽기만 한다 — 식 · 만드는 법 · 줄 수는 `autoLayout/lineTable/make/` 가 worker 에서 셈한다.
 *
 *   계산 표                  셈이 가진 표를 날것으로(2026-12-09 — 가독성보다 계산 · 접는다). 가 모음의 갈래 · 나 걸음. 사람을 이해시키는 표는 이 표들에서 끌어온다
 *   걸음 1 받은 값           변수 — 받은 값마다 색 · 이름을 두고, 뒤 걸음에서 그 값을 쓰는 곳에 같은 색으로 놓는다(누르면 같은 변수가 다 밝아진다)
 *   걸음 2 줄 수             받은 값만 읽는 두 The Rule 을 줄 수마다 판정한 표 · 어디서 나오나 — 후보를 만들기 전에 줄 수를 정한다(2026-12-18 원점 뒤로 갔다가 같은 날 되돌렸다)
 *   걸음 3 원점              줄 수 걸음이 남긴 줄 수의 후보 모듈 표(줄 수 띠 · 틀 · 조건 목록 — 2026-12-18 · 틀은 만드는 법을 한 행으로 접는다) · 그 줄 수의 처음 식
 *   걸음 4 The Rule 을 차례로  `Apply Order` 3 부터 탭 하나씩 — 읽는 값과 지운 값(조건제시법 · 행의 글자를 접으면 그 글자를 둔 행 하나 — 이어진 번호는 입력 집합 · 출력 집합이고 글자는 top) → 왜 → 식(되풀이되는 인수는 거듭제곱으로 · 그래서 경우는 · 만드는 법 단락은 2026-12-16 사용자 요청으로 걷었다). 식 정의가 없는 The Rule 은 그렇다고만 보인다(미구현)
 *   걸음 5 끝                ③-가 · ③-나 · 남은 경우 · 만든 하나 · 아직 없는 것(미구현)
 *   출처 창                  식 속 수를 누르면 화면 위에 창(모달)이 열려 그 수의 풀이를 보인다 — 기호로 쓴 식 → 수를 넣은 식 → 안쪽부터 계산 → 값, 받은 값까지 내려간다.
 *                            창 안의 수를 누르면 그 수로 옮겨 가고, 본 차례를 기억해 이전 · 다음 페이지로 오간다([SourceModal] · srcHistory.ts · 2026-12-19 사용자 — 그 전에는 오른쪽 곁에 있었다)
 *                            무엇을 식에 바로 두고 무엇을 출처 창에 두나는 자리의 몫으로 가른다(2026-12-18 사용자가 정한 기준) — 그 걸음이 새로 두거나 바꾼 항은 식에,
 *                            앞 걸음 · 받은 값 · 칸 안에서 온 값의 풀이는 출처 창에. 길이로 가르지 않는다(판의 값에 따라 길이가 달라진다)
 * 판 표시 — 초록(이번 판에 바뀐 곳) · 빨강(다음 판에서 지울 곳)을 초안과 같은 꼴로 둔다(formulaView.css 의 `.fresh` · `.nd` · 2026-12-08 사용자 — 코드에 넣은 모습을 화면으로 보고 판단한다).
 * 2026-12-09 (7) 판은 빨간 곳 넷을 걷기만 해서 표시가 없었다. 2026-12-10 판은 두 끝에서 같은 차례를 뜻마다 나눈 세 탭이 초록이다(같은 날 끝마다 나눈 두 탭은 걷었다).
 *   12-07 에 옮길 때는 뺐다(바뀐 곳은 git diff 가 보인다고 봤다). 임시 표시라 판이 바뀌면 지난 표시를 걷는다.
 *   조건 목록              후보 모듈 표의 조건 목록 — 걸음마다 행만 늘며 되풀이되어 오른쪽 곁에 하나만 두고, 보는 걸음 · 탭의 행을 칠한다([EndConds] · 2026-12-18 사용자)
 * 화면이 넓으면 곁(조건 목록 · 남은 후보 · 지운 후보)이 오른쪽에 붙어 따라오고, 좁으면(위저드 옆 창) 아래에 붙는다 — 폭은 화면이 아니라 이 상자의 폭으로 본다(container query · formulaView.css).
 */
import { createContext, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, type HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import {
  valueOf, formulaValue, exprText, type Expr, type FormulaNumber, type FormulaStepData, type MadeLine, type RuleValues,
  type ChainValuesEnd, type StepCalcEnd, type RuleValuesEnd, type RuleValuesRow, runSets, type ChainItem, stretchItems, type OverlapEnd, type OverlapRow, type OverlapItem, overlapItems, type CrossRow, crossItems,
  type PairRelation, type PairShape, PAIR_KEPT, PAIR_SHAPES, isFreeShape, crossPairs, PAIR_FORMS, pairFormCount, pairFormItems, type PairFormId,
} from "../../../autoLayout/lineTable/make/formula";
import type { EndExample, EndStateLine, LinePick, MakeResult, RuleId, RuleRow } from "../../../autoLayout/lineTable/make/types";
import { visitSequences, type VisitSequence } from "../../../autoLayout/lineTable/make/visit";
import "./formulaView.css";
import { flash } from "../../foldReveal";
import { V, VTd, hv, bin, pw, fact, mul, add, sub, sgn, addGap, named, lab, useHoverValue, type D } from "./valueExpr";
import { close, move, NO_HISTORY, visit, type SrcPage } from "./srcHistory";
import DevOnly from "../DevOnly";
import TempFiveStagesBox from "./TempFiveStages"; // (임시) 물음 (가)의 다섯 단계 — (가)가 끝나면 이 줄과 아래 붙이는 자리를 걷는다

/** 팔 길이 하나의 운반량 — 고른 투입기 가운데 그 팔 길이에서 가장 빠른 것(값 표의 *투입기 — 팔 길이* 행) */
export interface Arm { reach: number; rate: number }

const big = (v: bigint | string) => BigInt(v).toLocaleString("en-US");
const num0 = (x: number) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 1000) / 1000));
/** [개발용 — 완성 뒤 삭제: 감싼 것은 사용자용이라 남기고 이 초록만 푼다] 판 표시(임시) — 초록: 이번 판(2026-12-10)에 바뀐 곳. 판이 바뀌면 지난 표시를 걷는다 */
const Fresh = ({ children }: { children: ReactNode }) => <div className="fresh">{children}</div>;
const FreshIf = ({ on, children }: { on: boolean; children: ReactNode }) => (on ? <Fresh>{children}</Fresh> : <>{children}</>);
const hueStyle = (h: number) => ({ "--h": h }) as CSSProperties;
/** 곁(조건 목록 · 후보)이 오른쪽에 붙는 폭 — formulaView.css 의 container query 와 같은 수 */
const WIDE = 860;

/** 탭 · 머리의 짧은 이름 — 내용을 풀어 쓴 문장은 [RuleRow.rule] */
const NAMES: Record<RuleId, string> = {
  linesCap: "줄 수가 받는 합을 나를 만큼", childSum: "자식이 받는 합만큼 낼 수 있나", contiguous: "이어진 번호",
  noOverlap: "한 끝에서 겹치지 않는다", noCross: "두 끝 사이에서 교차하지 않는다", lineNumber: "번호만 다른 것은 하나로",
  lastChild: "The Small Share Rule 1", lastParent: "The Small Share Rule 2",
  parentAll: "The parent 는 모두 다 받는다", childCap: "The child 한 대는 낼 수 있는 양까지", lineCap: "The Belt Line 하나는 Cap 까지", shares: "The Small Share Rule 3",
};
const FROM: Record<FormulaNumber["from"], string> = { value: "받은 값", option: "Option Table 을 셌다", made: "식이 만든 수", counted: "셌다 · 식이 없다", index: "식 속 차례", constant: "규칙 속 상수" };

/** 받은 값에서 오는 변수 — 이름 · 색. 팔 길이마다 운반량은 `t<팔 길이>` */
const VARS: Record<string, [string, number]> = {
  cc: ["The child 대수", 205], cr: ["The child 한 대가 내는 양", 175], pc: ["The parent 대수", 28], pr: ["The parent 한 대가 받는 양", 350],
  cap: ["The Belt Line Cap", 275], ps: ["The parent 가 받는 합", 318], cs: ["The child 가 낼 수 있는 합", 140], L: ["The Belt Line 수", 95],
};
/**
 * 받은 값 둘로 셈한 변수 — 풀이는 출처 창에 둔다(2026-12-18 사용자가 정한 기준: 그 걸음이 새로 두거나 바꾼 항은 식에, 받은 값에서 온 값의 풀이는 출처 창에).
 * 색 칩을 누르면 출처 창에 이 풀이가 뜬다 — [VarSource]
 */
const DERIVED: Partial<Record<string, [string, string]>> = { ps: ["pc", "pr"], cs: ["cc", "cr"] };
function varMeta(k: string): [string, number] {
  if (VARS[k]) return VARS[k];
  const reach = Number(k.slice(1));
  return [`팔 길이 ${reach} 칸의 운반량`, reach === 1 ? 60 : reach === 2 ? 232 : (reach * 97) % 360];
}

interface View {
  r: MakeResult;
  arms: Arm[];
  /** 식 속 수의 장부 — 마지막 걸음의 것(앞 걸음의 수를 다 든다) */
  nums: ReadonlyMap<string, FormulaNumber>;
  hue: (id: string) => number;
  /** 출처 창이 보이는 수 — 창이 열린 동안만. 화면에서 같은 수가 밝아진다 */
  sel: string | null;
  /** 식 속 수의 출처를 연다 — 창 안에서 누르면 그 수로 옮겨 간다 */
  pick: (id: string) => void;
  /** 밝힌 변수 — 누른 받은 값, 없으면 출처 창이 보이는 변수 */
  v: string | null;
  /** 받은 값이면 같은 변수를 밝히고(다시 누르면 끈다), 받은 값 둘로 셈한 변수([DERIVED])면 출처를 연다 */
  pickVar: (k: string) => void;
  varValue: (k: string) => string;
  mainRef: RefObject<HTMLElement | null>;
  /** 거듭제곱 꼴의 밑 — 걸음(The Rule id · 원점은 null)마다 두 끝의 줄 하나의 인수 */
  bases: ReadonlyMap<RuleId | null, Bases | null>;
  /** (임시) 이어진 번호의 k 표 — 지금 꼴 · 옛 꼴([TempKLookPick]) */
  kLook: KLook;
  setKLook: (x: KLook) => void;
  /** (임시) 번호만 다른 것은 하나로의 표 꼴([TempNumberPick]) */
  nLook: NLook;
  setNLook: (x: NLook) => void;
  /**
   * 줄 수를 고른다 — 띠의 칸을 누르면 그 줄 수, 띠의 「한 줄 추가하기」 는 한 줄 늘린 줄 수(`top` 도 늘린다). 고른 줄 수로 뒤 걸음을 모두 다시 센다(`r.lines.at`).
   * 2026-12-18 사용자 *"그 줄 5개가 추가됨과 동시에, 선택된 상태입니다. 그러면 이제 모든 이후 단계는 줄수 5개 기준으로 계산되는것입니다"*
   */
  pickLines: (L: number, grow?: boolean) => void;
  /** 고른 줄 수로 다시 세는 중 — 띠의 칸과 단추를 잠근다 */
  busy: boolean;
  /** 지금 보고 있는 자리 — 오른쪽 조건 목록이 어디까지 걸고 어느 행을 칠하나 */
  at: At;
  /** 상자가 좁은가(위저드 옆 창) — 곁이 아래에 붙어 본문을 가리므로 조건 목록을 처음엔 접어 둔다 */
  narrow: boolean;
}
const Ctx = createContext<View | null>(null);
const useView = () => useContext(Ctx)!;

const isConst = (n: FormulaNumber) => n.from === "constant" || n.from === "index";

/** 받은 값 하나 — 색 칩(누르면 같은 변수가 쓰인 곳이 모두 밝아진다 · 받은 값 둘로 셈한 변수면 출처 창이 열린다) */
function Var({ k }: { k: string }) {
  const c = useView();
  const [name, h] = varMeta(k);
  return <button type="button" data-k={k} className={`var${c.v === k ? " hit" : ""}`} style={hueStyle(h)} title={DERIVED[k] ? `${name} — 누르면 출처 창에 풀이` : name} onClick={() => c.pickVar(k)}>{c.varValue(k)}</button>;
}
function VName({ k }: { k: string }) {
  const c = useView();
  const [name, h] = varMeta(k);
  return <span className={`vname${c.v === k ? " hit" : ""}`} style={hueStyle(h)}>{name}</span>;
}

/** 식 속 수 — 같은 수는 같은 색. 누르면 출처 창에 풀이 */
function Num({ id }: { id: string }) {
  const c = useView();
  const n = c.nums.get(id);
  if (!n) return <span className="v">{id}</span>;
  return (
    <button type="button" data-id={id} className={`num${isConst(n) ? " c" : ""}${c.sel === id ? " hit" : ""}`} style={hueStyle(c.hue(id))} title={n.name} onClick={() => c.pick(id)}>
      {big(n.value)}
    </button>
  );
}
/** 식 속 수를 기호로 — 아래첨자는 `_` 뒤 */
function Sym({ id }: { id: string }) {
  const c = useView();
  const n = c.nums.get(id)!;
  const [b, sub] = n.sym.split("_");
  return (
    <button type="button" data-id={id} className={`num sym${isConst(n) ? " c" : ""}${c.sel === id ? " hit" : ""}`} style={hueStyle(c.hue(id))} title={`${n.name} = ${big(n.value)}`} onClick={() => c.pick(id)}>
      {b}{sub && <sub>{sub}</sub>}
    </button>
  );
}

/**
 * 지수의 출처(2026-12-17 사용자 *"계산 표와 값 표의 지수에도 출처를 달아 주세요"*) — 장부에 같은 값의 수가 있으면 그 칩(누르면 출처 창),
 * 없으면 맨 수에 출처 글(마우스를 올리면 뜬다). 계산 표의 걸음 행처럼 고른 줄 수와 다른 줄 수를 센 행은 장부의 L 과 값이 달라 출처 글로 둔다.
 */
function Src({ id, v, hint }: { id?: string; v: number | bigint; hint: string }) {
  const c = useView();
  if (id && c.nums.get(id)?.value === BigInt(v)) return <Num id={id} />;
  return <span className="lhint" data-hint={hint}>{String(v)}</span>;
}
/** 값 표의 식 조각으로 쓰는 [Src] */
const src = (v: number, hint: string, id?: string): D => named(<Src id={id} v={v} hint={hint} />, BigInt(v));
const srcL = (L: number) => src(L, "The Belt Line 수", "L");
const srcJ = (j: number) => src(j, "머신 둘 이상을 들르는 줄 수 j", `j.${j}`);
const srcLJ = (L: number, j: number) => src(L - j, `머신 하나만 들르는 줄 수 L − j = ${L} − ${j}`, `lmj.${j}`);
/** 짝 하나의 줄 둘 — 장부에 없는 규칙 속 수라 출처 글로 */
const TWO_LINES = () => src(2, "두 줄 — 짝은 줄 둘이라, 줄마다 그 끝에서 고르는 수를 두 번 곱한다");
/** 표 머리 · 접은 행의 글자 j — 행마다 값이 달라 장부의 수 하나가 아니다. 같은 표의 j 열이 그 값이라 출처 글로 */
const JLetter = () => <span className="lhint" data-hint="머신 둘 이상을 들르는 줄 수 — 이 표의 j 열(행마다 그 값)">j</span>;
/** 식 칸 · 표 머리의 글자 L — 장부의 The Belt Line 수 */
const LSym = ({ L }: { L: number }) => <Src id="L" v={L} hint="The Belt Line 수" />;

/** 위첨자 — 복사해도 ^ 가 남게 */
const Sup = ({ single, children }: { single: boolean; children: ReactNode }) => (
  <><span className="cp">{single ? "^" : "^("}</span><sup>{children}</sup>{!single && <span className="cp">)</span>}</>
);

/**
 * 식 그리기 — 수는 칩. 곱에서 잇달아 되풀이되는 같은 인수는 거듭제곱으로 묶는다(2026-12-16 사용자 —
 * *"(8,178 × 8,178 × 8,178 × 8,178) 를 8178^4 로 … 모든 반복에 대해서"* · 이어진 번호 · 한 끝에서 겹치지 않는다 탭에서 본 뒤 *"넓힌다"*). 그리는 꼴만 바뀌고 식(Expr)과 값은 그대로다.
 */
function ex(e: Expr): ReactNode {
  const w = (x: Expr, kinds: Expr["kind"][]) => (kinds.includes(x.kind) ? <>({ex(x)})</> : ex(x));
  switch (e.kind) {
    case "num": return <Num id={e.id} />;
    case "add": return <>{ex(e.first)}{e.rest.map((t, i) => <Fragment key={i}>{` ${t.sign < 0 ? "−" : "+"} `}{w(t.e, ["add"])}</Fragment>)}</>;
    case "mul": return <>{factorRuns(e.factors).map((r, i) => <Fragment key={i}>{i ? " × " : ""}{r.n > 1 ? <>{w(r.f, ["add", "mul", "pow"])}<Sup single>{r.n}</Sup></> : w(r.f, ["add"])}</Fragment>)}</>;
    case "pow": return <>{w(e.base, ["add", "mul", "pow"])}<Sup single={e.exp.kind === "num"}>{ex(e.exp)}</Sup></>;
    case "binom": return <>C({ex(e.top)}, {ex(e.bottom)})</>;
    case "fact": return <>{w(e.of, ["add", "mul", "pow"])}!</>;
  }
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** 곱의 인수를 잇달아 같은 것끼리 묶는다 — { 인수, 몇 번 } */
function factorRuns(fs: Expr[]): { f: Expr; n: number }[] {
  const out: { f: Expr; n: number }[] = [];
  for (const f of fs) { const last = out[out.length - 1]; if (last && same(last.f, f)) last.n++; else out.push({ f, n: 1 }); }
  return out;
}
/**
 * 다시 묶은 꼴과 견주어 바뀐 자리에 노란 바탕 — 같은 꼴의 더하기 · 곱이면 항 · 인수까지 내려가 바뀐 것만 칠한다
 * (2026-12-09 — 두 끝에서 같은 차례는 j 의 항마다 자리 인수 하나만 바꾼다).
 */
function diff(e: Expr, ref: Expr): ReactNode {
  if (same(e, ref)) return ex(e);
  if (e.kind === "add" && ref.kind === "add" && e.rest.length === ref.rest.length && e.rest.every((t, i) => t.sign === ref.rest[i].sign)) {
    const T = [e.first, ...e.rest.map((t) => t.e)], R = [ref.first, ...ref.rest.map((t) => t.e)], S = [1, ...e.rest.map((t) => t.sign)];
    return T.map((t, i) => <Fragment key={i}>{i ? ` ${S[i] < 0 ? "−" : "+"} ` : ""}{i && t.kind === "add" ? <>({diff(t, R[i])})</> : diff(t, R[i])}</Fragment>);
  }
  if (e.kind === "mul" && ref.kind === "mul" && e.factors.length === ref.factors.length) {
    // 두 식에서 함께 잇달아 같은 인수는 한 번만 그리고 거듭제곱으로 적는다
    const groups: { i: number; n: number }[] = [];
    e.factors.forEach((x, i) => { const g = groups[groups.length - 1]; if (g && same(x, e.factors[i - 1]) && same(ref.factors[i], ref.factors[i - 1])) g.n++; else groups.push({ i, n: 1 }); });
    return groups.map(({ i, n }, k) => {
      const x = e.factors[i], d = diff(x, ref.factors[i]);
      return <Fragment key={k}>{k ? " × " : ""}{n > 1 ? <>{x.kind === "add" || x.kind === "mul" || x.kind === "pow" ? <>({d})</> : d}<Sup single>{n}</Sup></> : x.kind === "add" ? <>({d})</> : d}</Fragment>;
    });
  }
  return <span className="term changed">{ex(e)}</span>;
}
/** 두 끝을 함께 센 식의 겹 — 이름으로(2026-12-10). `labels` 는 번호 붙인 꼴(교차하지 않는다)인가 번호를 뗀 꼴(번호만 다른 것은 하나로)인가 */
const jointShape = (labels: boolean) =>
  `Σ 줄 종류 [ ${labels ? "종류 × 차례" : "종류의 차례"} × 들르는 쪽 × Σ 칸 수 [ ${labels ? "점 줄을 칸에 나누기 T(s, u)" : "칸마다 점 줄 수"} × Σ 이웃 칸 쌍 [ 칸을 끼우는 자리 × Σ 같은 쌍 [ 같은 쌍 × The child 사슬 × The parent 사슬 ] ] ] ]`;
/**
 * 두 끝을 함께 센 식(2026-12-10) — 겹으로 묶은 꼴을 이름으로 보이고, 수를 넣은 식은 펼칠 때만 그린다(행이 많으면 길다).
 * `base` 가 있으면 같은 묶음의 받은 식과 견주어 바뀐 자리에 노란 바탕을 친다.
 */
function JointLine({ e, base, labels }: { e: Expr; base?: Expr; labels: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="eqlines">
      <span className="muted">{jointShape(labels)}</span>
      <span><button type="button" className="mini" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "수를 넣은 식 접기 ▴" : "수를 넣은 식 펼치기 ▾"}</button></span>
      {open && <span className="end" title="두 끝을 함께 센 식">{base ? diff(e, base) : ex(e)}</span>}
    </span>
  );
}
/** 두 끝의 인수의 곱 — 앞 걸음과 견주어 바뀐 끝에 노란 바탕. 다시 묶은 꼴이 있으면 그것과 견주어 바뀐 자리만. 두 끝을 함께 센 식이면 [JointLine] */
function FormulaLine({ s, prev }: { s: FormulaStepData; prev?: FormulaStepData }) {
  const f = s.formula;
  if (f.kind === "joint") return <JointLine e={f.joint} labels />;
  const rg = prev && s.regrouped?.kind === "ends" ? s.regrouped : null, pf = prev?.formula.kind === "ends" ? prev.formula : null;
  const ch = !!prev && !rg && !(pf && same(pf.child, f.child)), pa = !!prev && !rg && !(pf && same(pf.parent, f.parent));
  return (
    <>
      <span className={`end${ch ? " changed" : ""}`} title="만드는 쪽(The child) 인수">({rg ? diff(f.child, rg.child) : ex(f.child)})</span>
      {" × "}
      <span className={`end${pa ? " changed" : ""}`} title="쓰는 쪽(The parent) 인수">({rg ? diff(f.parent, rg.parent) : ex(f.parent)})</span>
    </>
  );
}

/** 걸음 하나 — 접고 펴는 상자. `at` 은 오른쪽 조건 목록이 지금 보는 걸음을 알아보는 표지([AtStep]) */
function StepBox({ eyebrow, title, at, children }: { eyebrow: string; title: string; at?: AtStep; children: ReactNode }) {
  return (
    <section className="box" data-at={at}>
      <details className="fold" open>
        <summary><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></summary>
        <div className="fold-body">{children}</div>
      </details>
    </section>
  );
}


function RuleHead({ r, extra }: { r: RuleRow; extra?: ReactNode }) {
  return (
    <div className="head">
      <span className="chip ord">Apply Order {r.applyOrder}</span>
      <h3>{NAMES[r.id]}</h3>
      {r.interim && <span className="chip tmp">The Interim Rule</span>}
      {extra}
    </div>
  );
}
const OkNo = ({ ok }: { ok: boolean }) => (ok ? <span className="chip ok">모두 남긴다</span> : <span className="chip no">모두 지운다</span>);

/** 판정한 것과 실제 값 — 이름 · 식 · 대입한 값을 두 칸에 */
const Vars = ({ children }: { children: ReactNode }) => <div className="vars">{children}</div>;

/** 걸음 1 — 받은 값 */
function StepInputs({ note }: { note?: ReactNode }) {
  const c = useView();
  const cell = (k: string, unit: string, extra = "") => {
    const [name, h] = varMeta(k);
    return (
      <div key={k} data-var={k} className={c.v === k ? "hit" : undefined} style={hueStyle(h)}>
        <span className="k">{name}{extra}</span>
        <span className="v"><Var k={k} /> <span className="unit">{unit}</span></span>
      </div>
    );
  };
  return (
    <StepBox eyebrow={STEP_NAME.inputs} title="무엇을 받아 계산하나" at="inputs">
      {note}
      <div className="inputs">
        <p className="legend full">받은 값은 보기마다 달라지는 <b>변수</b>입니다. 변수마다 색이 있고, 뒤 걸음에서 그 값을 쓰는 곳에 같은 색으로 놓았습니다. 색 칩을 누르면 같은 변수가 쓰인 곳이 모두 밝아집니다.</p>
        {cell("cc", "대")}{cell("cr", "/s")}{cell("pc", "대")}{cell("pr", "/s")}{cell("cap", "/s", " (줄 하나가 나르는 양)")}
        <div className="arms">
          <p className="legend full">팔 길이마다 운반량 — 고른 투입기 가운데 그 팔 길이에서 가장 빠른 것(값 표의 <i>투입기 — 팔 길이</i> 행과 같은 꼴). 어느 팔 길이가 어느 줄을 맡나는 배열이 정하므로 줄 표는 모릅니다.</p>
          {c.arms.length ? c.arms.map((a) => cell(`t${a.reach}`, "/s")) : <p className="muted full">투입기를 아직 고르지 않았습니다.</p>}
        </div>
      </div>
    </StepBox>
  );
}

/**
 * 걸음 2 — 줄 수(받은 값만 읽는 두 The Rule). 물음은 어느 줄 수로 후보를 만드나다 — 두 The Rule 은 받은 값만 읽어, 후보를 하나도 만들기 전에 줄 수 하나를 통째로 남기거나 지운다.
 * 2026-12-18 원점 뒤로 옮겼다가 같은 날 되돌렸다(사용자 *"되돌리기"*). 판정에 필요한 정보(받은 값)가 후보보다 먼저 다 갖춰지므로 그때 지운다 —
 *   만드는 코드는 줄 수를 입력으로 받으므로, 원점은 이 걸음이 남긴 줄 수부터 만든다(같은 날 사용자 *"걸음 3 줄수에서 계산된 최소 줄 수 부터시작해야된다고생각합니다"*).
 *   제목: 옛 *어느 줄 수의 경우를 세나* → 원점 뒤에 있을 때 *어느 줄 수의 후보가 남나* → 지금(후보를 만들기 전이다).
 * 후보 모듈 표는 두지 않는다 — 이 걸음 뒤의 끝 상태는 원점(걸음 3)이 보인다.
 */
function StepLines() {
  const c = useView();
  const { r } = c;
  const s = r.input.spec, g = r.lines, ps = s.parentCount * s.parentRate;
  const ruleOf = (id: RuleId) => r.rules.find((x) => x.id === id)!;
  const ruleTag = (id: RuleId) => <span><span className="chip ord">Apply Order {ruleOf(id).applyOrder}</span> {NAMES[id]}</span>;
  // 지운 경우를 판정하는 과정 — 표에 받은 값을 넣어 줄 수마다 판정한다
  const rows: ReactNode[] = [];
  let l = 1;
  for (; l <= 64; l++) {
    const cap = l * s.lineCap, ok = cap + 1e-9 >= ps;
    rows.push(
      <tr key={l}>
        <td className="n">{l}</td><td className="f">{l} × <Var k="cap" /> = {num0(cap)}</td>
        <td className="f">{num0(cap)} {ok ? "≥" : "<"} <Var k="ps" /></td><td><OkNo ok={ok} /> {ok ? "② 의 바닥" : "①"}</td>
      </tr>,
    );
    if (ok) break;
  }
  rows.push(<tr key="more" className="start"><td className="n">{l + 1} …</td><td>더 커진다</td><td className="f">≥ <Var k="ps" /></td><td><OkNo ok /> ②</td></tr>);
  const low = g.min - 1, e = low >= 1 ? low : 1, eSum = e * s.lineCap, eOk = eSum + 1e-9 >= ps;
  const r1 = ruleOf("linesCap"), r2 = ruleOf("childSum");
  return (
    <StepBox eyebrow={STEP_NAME.lines} title="받은 값만 보고, 어느 줄 수로 후보를 만드나" at="lines">
      <p className="legend">받은 값만 읽는 두 규칙(<code>Apply Order</code> 1 · 2)은 후보를 만들기 전에, 줄 수마다 그 줄 수의 후보를 <b>모두 지우거나 모두 남깁니다</b>.</p>
      <div className="stack">
        <article className="rule">
          <RuleHead r={r1} />
          <p className="sentence">{r1.rule}</p>
          <p className="reads"><b>읽는 것</b> 줄 수 · 줄 하나가 나르는 양 · The parent 가 받는 합</p>
          <div className="part removed">
            <h4>지운 경우</h4>
            <Vars>
              <span><VName k="cap" /></span><span className="f"><Var k="cap" /> <span className="muted">받은 값</span></span>
              <span><VName k="ps" /></span><span className="f"><Var k="ps" /> <span className="muted">받은 값 둘의 곱</span></span>
            </Vars>
            <div className="scroll">
              <table>
                <thead><tr><th className="n"><VName k="L" /></th><th><VName k="L" /> × <VName k="cap" /></th><th><VName k="ps" />과 견주면</th><th>그 줄 수의 경우</th></tr></thead>
                <tbody>{rows}</tbody>
              </table>
            </div>
          </div>
          <div className="part calc">
            <h4>어디서 나오나 <span className="muted thin">줄 {e} 개로 보기</span></h4>
            <Vars>
              {ruleTag("lineCap")}<span>줄 하나는 많아야 <Var k="cap" /> → 줄 {e} 개가 나르는 합은 많아야 {e} × <Var k="cap" /> = {num0(eSum)}</span>
              {ruleTag("parentAll")}<span>The parent 가 다 받는 합은 <Var k="ps" /></span>
              <span>그래서</span><span>{num0(eSum)} {eOk ? "≥" : "<"} <Var k="ps" /> → {eOk ? `줄 ${e} 개에서는 둘을 함께 지킬 수 있다` : `줄 ${e} 개의 어떤 경우도 둘을 함께 지키지 못한다`}</span>
            </Vars>
          </div>
        </article>
        <article className="rule">
          <RuleHead r={r2} />
          <p className="sentence">{r2.rule}</p>
          <p className="reads"><b>읽는 것</b> The child 가 낼 수 있는 합 · The parent 가 받는 합</p>
          <div className="part removed">
            <h4>지운 경우</h4>
            <Vars>
              <span><VName k="cs" /></span><span className="f"><Var k="cs" /> <span className="muted">받은 값 둘의 곱</span></span>
              <span><VName k="ps" /></span><span className="f"><Var k="ps" /> <span className="muted">위 덩이와 같은 값</span></span>
            </Vars>
            <div className="scroll">
              <table>
                <thead><tr><th><VName k="L" /></th><th><VName k="cs" />과 <VName k="ps" />을 견주면</th><th>그 줄 수의 경우</th></tr></thead>
                <tbody><tr><td>모든 줄 수 <span className="muted">(이 규칙은 줄 수를 읽지 않는다)</span></td><td className="f"><Var k="cs" /> {g.childEnough ? "≥" : "<"} <Var k="ps" /></td><td><OkNo ok={g.childEnough} /></td></tr></tbody>
              </table>
            </div>
          </div>
          <div className="part calc">
            <h4>어디서 나오나 <span className="muted thin">줄 수와 상관없이</span></h4>
            <Vars>
              {ruleTag("childCap")}<span>The child 한 대는 많아야 <Var k="cr" /> → <Var k="cc" /> 대가 내는 합은 많아야 <Var k="cc" /> × <Var k="cr" /> = <Var k="cs" /></span>
              {ruleTag("parentAll")}<span>The parent 가 다 받는 합은 <Var k="ps" /></span>
              <span>그래서</span><span><Var k="cs" /> {g.childEnough ? "≥" : "<"} <Var k="ps" /> → {g.childEnough ? "둘을 함께 지킬 수 있다" : "어떤 경우도 둘을 함께 지키지 못한다"}</span>
            </Vars>
          </div>
        </article>
        {!g.childEnough && <p className="stop">여기서 멈춥니다. 자식이 모자라 후보를 만들 줄 수가 없으므로, 뒤의 걸음은 세지 않습니다.</p>}
      </div>
    </StepBox>
  );
}

const seqT = (seq: number[]) => `[${seq.join(", ")}]`;
function LinesTable({ lines }: { lines: MadeLine[] }) {
  return (
    <div className="scroll">
      <table>
        <thead><tr><th className="n">줄</th><th>The child 쪽</th><th>The parent 쪽</th></tr></thead>
        <tbody>{lines.map((l, j) => <tr key={j}><td className="n">{j + 1}</td><td className="lines">{seqT(l.child)}</td><td className="lines">{seqT(l.parent)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/**
 * 걸음 3 — 원점. 줄 수 걸음이 남긴 줄 수마다 만든 후보 — 후보 모듈 표([EndStateTable] 의 `upTo` 2 · 띠는 남은 줄 수부터)와, 뒤 걸음이 셈하는 줄 수에서 처음 식.
 * 물음은 첫 The Rule 이 받는 후보가 무엇이고 어떻게 만드나다 — 원점은 The Rule 들의 입력이다(2026-12-16 사용자 *"규칙의 입력과 출력은 후보들"*).
 * 수는 그 물음을 돕는 값이지 물음이 아니다(2026-12-18 사용자 *"경우의 수를 세는게 우리 목표가 아닌데"* — 옛 제목 *경우가 몇 개인가* 를 바꿨다).
 * 식 줄은 거듭제곱 꼴로만 적고 풀어 쓴 긴 수를 붙이지 않는다(같은 날 사용자 *"(8,178^4) × (502^4) 로만 표현해주세요"*). 8,178 같은 칸 하나의 수가 어떻게 나왔나는 출처 창에 둔다(같은 날 사용자 — 지금처럼).
 * 2026-12-18 원점을 줄 수 걸음 앞으로 옮겼다가(규칙이 하나도 없는 상태로 읽었다) 같은 날 되돌렸다(사용자 *"되돌리기"* · 까닭은 [StepLines]). 원점은 후보를 읽는 The Rule 을 아직 걸지 않은 상태다.
 * 만드는 법은 틀을 한 행으로 접어 보인다(같은 날 사용자가 고름 — 방향 *"'경우의수를 만드는 일반화된 코드' 가 제가 말하는 '경우의 수를 만든 일반화 방식' 를 뜻한것이였고,
 *   '표현 방식을 일반화' 는 … '경우의 수들(여러개의 행)을 하나의 행으로 일반화' 를 뜻한것이였습니다"*). 견준 갈래 셋(지금 꼴 · 만드는 차례 · 식의 항마다)은 걷었다.
 * 옛 원점표(칸마다 형태 칩과 수 · 형태 행 · 칸 하나와 줄 L 개 행 · 보기 견주기)는 같은 날 걷었다 — 칸의 형태는 이어진 번호의 물음이라 규칙이 늘면 서지 않았다.
 */
function StepStart() {
  const { r } = useView();
  const s0 = r.steps[0];
  return (
    <StepBox eyebrow={STEP_NAME.origin} title="규칙이 거를 후보는 무엇이고, 어떻게 만드나" at="origin">
      {!r.lines.childEnough ? <p className="stop">걸음 2 에서 모든 줄 수가 지워져 만들 후보가 없습니다.</p> : <div className="stack">
        <EndStateTable upTo={2} />
        {s0 && r.lines.at !== null && <div className="formula"><span className="muted"><CountName /></span> <FormulaLine s={s0} /></div>}
      </div>}
    </StepBox>
  );
}
/** 식 줄의 이름 — 원점과 모든 규칙 탭이 함께 쓴다(2026-12-19 사용자 *"원점에서 변경된 사항이 모든 규칙에서 일괄적용될수있도록"*) */
const CountName = () => <>줄 <Var k="L" /> 개의 경우의 수</>;
/** 후보 모듈 표의 부분형태 — The Rule 이 후보의 어느 자리를 읽나(rules.ts 의 `reads` 를 틀의 자리로 읽었다) */
const PART: Partial<Record<RuleId, string>> = {
  linesCap: "줄 수 하나", childSum: "모든 줄 수", contiguous: "칸 하나", noOverlap: "한 열 · 함께 들르는 머신", noCross: "두 행 × 두 열", lineNumber: "행의 차례 × 두 열",
};
const ORIGIN_HINT = "칸마다 머신 1 … n 에서 고른 Visit Sequence 하나 — 후보를 읽는 규칙은 아직 걸지 않았다";

/** 조건 목록의 행 하나 — out · left 가 null 이면 모른다(식 정의가 없는 The Rule 과 그 뒤) */
type EndRow = { key: string; rule: RuleRow | null; out: bigint | null; left: bigint | null; ex: EndExample | null; searched: number };

/** 줄 수 하나에서 조건 목록의 행 — 만드는 법(원점) 한 행과 적용한 The Rule 마다 한 행 */
function endRows(e: EndStateLine, applied: readonly RuleRow[], childEnough: boolean): EndRow[] {
  const origin = e.steps[0];
  const whole = origin.kept ? { made: origin.kept, cells: [], at: "0" } : null;
  let left: bigint | null = BigInt(origin.count);
  const rows: EndRow[] = [{ key: "origin", rule: null, out: null, left, ex: whole, searched: 0 }];
  for (const r of applied) {
    if (left === null) { rows.push({ key: r.id, rule: r, out: null, left: null, ex: null, searched: 0 }); continue; }
    if (left === 0n) { rows.push({ key: r.id, rule: r, out: 0n, left: 0n, ex: null, searched: 0 }); continue; }
    if (r.id === "linesCap" || r.id === "childSum") {
      const keep = r.id === "linesCap" ? e.linesCap : childEnough;
      rows.push({ key: r.id, rule: r, out: keep ? 0n : left, left: keep ? left : 0n, ex: keep ? null : whole, searched: 0 });
      if (!keep) left = 0n;
      continue;
    }
    const s = e.steps.find((x) => x.rule === r.id);
    if (!s) { rows.push({ key: r.id, rule: r, out: null, left: null, ex: null, searched: 0 }); left = null; continue; }
    const after = BigInt(s.count);
    rows.push({ key: r.id, rule: r, out: left - after, left: after, ex: s.out, searched: s.searched });
    left = after;
  }
  return rows;
}

/**
 * 후보 모듈 표(2026-12-18 사용자가 받음) — 끝 상태는 적용한 The Rule 들을 건 뒤 남은 The Split Belt Candidate 들이고, 적용한 The Rule 이 없으면 원점과 같다
 * (2026-12-17 사용자 *"끝상태는 규칙이 하나도 적용되지않았을땐 첫 상태와 같습니다"* · *"Identical 합니다"*). 그래서 표는 하나이고 The Rule 은 입력(`upTo` — 이 Apply Order 까지 건다)이다.
 * 원점 걸음(걸음 3)은 `upTo` 2 이고 규칙 탭은 그 규칙의 Apply Order 다. **`upTo` 말고는 받는 것이 없다** — 원점 표와 규칙 탭의 표를 따로 그리는 길을 두지 않아,
 * 원점에서 고친 것이 모든 규칙 탭에 그대로 간다(2026-12-19 사용자 *"원점에서 변경된 사항이 모든 규칙에서 일괄적용될수있도록 … 상속개념"*). 규칙은 제가 붙이는 모듈만 낸다([RULE_PARTS]).
 * 같은 날 한때 원점이 `upTo` 0(규칙이 하나도 없는 상태)이었다 — 걸음 차례를 되돌리며 바꿨다([StepLines]).
 *   줄 수 띠   줄 수마다 남은 수 — 받은 값만 읽는 두 The Rule(Apply Order 1 · 2)은 줄 수 하나를 통째로 지운다. 누르면 그 줄 수로 아래를 본다
 *   틀         줄 1 … L × The child 쪽 · The parent 쪽 — 후보 하나의 꼴 그대로. 칸에 The Rule 의 물음(형태)을 적지 않는다
 *   조건 목록   만드는 법(원점) 한 행과 적용한 The Rule 마다 한 행 — 조건 · 부분형태 · Filtered Out · 남은 수. 걸음마다 행만 늘며 되풀이되어, 오른쪽에 하나만 두고 따라오게 했다
 *              ([EndConds] · 같은 날 사용자 *"이 표는 출처 창 처럼 오른쪽에 계속 따라다니게해주시고, (규칙마다 반복되서 등장하고있습니다.)"*)
 * 수는 식 하나에서 온다(make/endState.ts) — 칸마다의 수는 두지 않는다(줄 사이를 읽는 The Rule 부터 칸마다의 곱이 서지 않는다). Filtered Out 은 바로 위 행의 남은 수 − 이 행의 남은 수다.
 */
function EndStateTable(p: EndStateProps) {
  const { r } = useView();
  return r.endState?.length ? <EndStateBody {...p} /> : null;
}

/**
 * 줄 수마다 조건 목록의 행 · 띠에 두는 줄 수 · 고른 줄 수 — 걸음 안의 띠와 오른쪽 조건 목록이 같은 셈을 쓴다.
 * 띠는 줄 수 걸음이 남긴 줄 수부터다 — 지운 줄 수로는 후보를 만들지 않는다(2026-12-18 걸음 차례를 되돌린 까닭과 같다).
 */
function endTable(r: MakeResult, lines: readonly EndStateLine[], upTo: number) {
  const applied = r.rules.filter((x) => x.enabled && x.applyOrder <= upTo).sort((a, b) => a.applyOrder - b.applyOrder);
  const all = lines.map((e) => ({ e, rows: endRows(e, applied, r.lines.childEnough) }));
  const table = all.filter(({ e }) => e.linesCap && r.lines.childEnough);
  const w = r.lines.at ?? lines[lines.length - 1].L;
  const cur = table.find((t) => t.e.L === w) ?? table[table.length - 1];
  return { applied, table, cur };
}
/** 행의 남은 수를 낸 걸음 — 받은 값만 읽는 두 규칙은 원점의 식을 그대로 둔다 */
const stepOfRow = (x: EndRow): RuleId | null => (x.rule && x.rule.id !== "linesCap" && x.rule.id !== "childSum" ? x.rule.id : null);
/**
 * 남은 수 — 거듭제곱 꼴로만 적는다(2026-12-18 사용자 *"경우의 수도 거듭제곱 식으로 표현해주시고"* · 이어진 번호 탭은 같은 날 *"보이는 모든 경우의수 들을 거듭제곱식으로"*).
 * 칸 하나의 가짓수를 줄 수만큼 거듭 곱한다. 밑은 그 행을 낸 걸음의 식에서 읽는다. 꼴이 서지 않으면(두 끝을 함께 센 식) 풀어 쓴 수
 */
const endCount = (c: View, e: EndStateLine, x: EndRow, v: bigint): ReactNode => (v !== 0n ? powForm(c.bases.get(stepOfRow(x)), e.L, v, c.nums) ?? bigW(v) : big(v));
/** 풀어 쓴 긴 수 — 곁이 좁으면 쉼표 뒤에서만 줄을 바꾼다(자릿수 묶음 가운데서 끊지 않는다) */
const bigW = (v: bigint): ReactNode => big(v).split(",").map((p, i) => <Fragment key={i}>{i ? <>,<wbr /></> : null}{p}</Fragment>);
/** Filtered Out — 앞 행의 남은 수 − 이 행의 남은 수. 거듭제곱 꼴이면 둘을 그대로 뺀 꼴로 */
function endOut(c: View, e: EndStateLine, rows: readonly EndRow[], i: number): ReactNode {
  const x = rows[i], prev = rows[i - 1];
  if (x.out === null) return x.rule ? <DevOnly inline><span className="muted">식 정의 없음</span></DevOnly> : "";
  if (x.out === 0n || !prev || prev.left === null || x.left === null) return bigW(x.out);
  const a = powForm(c.bases.get(stepOfRow(prev)), e.L, prev.left, c.nums);
  if (!a) return bigW(x.out);
  if (x.left === 0n) return a;
  const b = powForm(c.bases.get(stepOfRow(x)), e.L, x.left, c.nums);
  return b ? <>{a} − {b}</> : bigW(x.out);
}
/** 누른 곳이 출처 칩인가 — 칩을 누르면 출처만 띄우고 띠 · 행은 고르지 않는다 */
const onChip = (t: EventTarget) => t instanceof Element && t.closest("button.num, button.var") !== null;

/** 고른 줄 수는 화면 전체가 쥔다 — 조건 목록이 오른쪽 [EndConds] 로 가서 띠 · 틀과 따로 산다 */
type EndStateProps = { upTo: number };
function EndStateBody({ upTo }: EndStateProps) {
  const c = useView();
  const { r } = c;
  const { applied, table, cur } = endTable(r, r.endState!, upTo);
  const wrapRef = useRef<HTMLDivElement>(null);
  const top = table[table.length - 1].e.L;
  return (
    <div className="eswrap" ref={wrapRef}>
      <div className="esmain">
        <div className="esband" data-part="band">
          {table.map(({ e, rows }) => {
            const last = rows[rows.length - 1], gone = last.left === 0n;
            const by = gone ? rows.find((x) => x.out !== null && x.out > 0n && x.left === 0n) : undefined;
            const choose = () => { if (!c.busy && e.L !== r.lines.at) c.pickLines(e.L); };
            // 띠 칸은 출처 칩(밑 · 지수)을 품어 button 이 아니라 role 로 고른다 — 칩을 누르면 출처만 띄운다
            return (
              <div key={e.L} role="button" tabIndex={0} className={`lc${gone ? " out" : ""}${e.L === cur.e.L ? " chosen" : ""}`} aria-pressed={e.L === cur.e.L} aria-disabled={c.busy || undefined}
                onClick={(ev) => { if (!onChip(ev.target)) choose(); }} onKeyDown={(ev) => { if (ev.target === ev.currentTarget && (ev.key === "Enter" || ev.key === " ")) { choose(); ev.preventDefault(); } }}>
                <small>줄 {e.L} 개</small><b>{last.left === null ? "?" : endCount(c, e, last, last.left)}</b>{by?.rule && <small>Apply Order {by.rule.applyOrder} 에서 지움</small>}
              </div>
            );
          })}
          <button type="button" className="lc add" disabled={c.busy} onClick={() => c.pickLines(top + 1, true)}><small>줄 {top + 1} 개</small><b>{c.busy ? "세는 중…" : "한 줄 추가하기"}</b></button>
        </div>
        <div className="esbody">
          <div className="esf">
            <ModuleFrame L={cur.e.L} applied={applied} />
          </div>
        </div>
      </div>
      <EndStateWhy wrap={wrapRef} />
    </div>
  );
}

/** 탭의 후보 모듈 표 — 원점에 이 규칙만 건 것([RulePart.alone]). 띠 · *1 ~ L* 의 수는 쌓인 수라 곁의 표([SideTable])에 있다 — 이 규칙만 건 수는 식에 없다 */
function AloneTable({ rule }: { rule: RuleRow }) {
  const { r } = useView();
  const cur = r.endState?.length && r.lines.childEnough ? endTable(r, r.endState, rule.applyOrder).cur : undefined;
  if (!cur) return null;
  return <div className="esbody"><div className="esf"><ModuleFrame L={cur.e.L} applied={[rule]} alone /></div></div>;
}
/**
 * 곁의 후보 모듈 표 — 규칙 둘 이상을 합친 표(2026-12-21 사용자 *"두개이상의 규칙이 합쳐진 후보 모듈표 는 사이드 뷰에 두는게 어떨까요?"* · *"곁으로 옮기기"*).
 * 탭이 원점에 그 규칙만 건 표를 보이는 규칙([RulePart.alone])을 볼 때만 나온다 — 그 탭의 Apply Order 까지 다 건 표와 띠(쌓인 수)다. 곁의 자리가 모자란 것은 나중에 다룬다(같은 날 사용자)
 */
function SideTable() {
  const c = useView(), { at } = c;
  const [fold, setFold] = useState<boolean | null>(null);
  const open = fold === null ? !c.narrow : !fold;
  const ref = useRef<HTMLElement>(null);
  useSideFlash(ref, `${at.upTo}|${at.focus}`);
  const focus = at.focus && at.focus !== "origin" && at.focus !== "lines" ? at.focus : null;
  if (!focus || !RULE_PARTS[focus]?.alone) return null;
  return (
    <section className="conds-side sidetable" aria-label="후보 모듈 표" ref={ref}>
      <div className="top">
        <div className="eyebrow">후보 모듈 표</div>
        <span className="muted small">Apply Order {at.upTo} 까지</span>
        <button type="button" className="close" aria-expanded={open} onClick={() => setFold(open)}>{open ? "접기" : "펴기"}</button>
      </div>
      {open && <>{focus === "lineNumber" && <TempNumberPick />}<EndStateTable upTo={at.upTo} /></>}
    </section>
  );
}

/** 오른쪽 조건 목록이 알아보는 걸음 — 걸음 상자의 `data-at`. 계산 표 · 걸음 1 은 "inputs" */
type AtStep = "inputs" | "lines" | "origin" | "rules" | "end";
/** 걸음의 이름 — 걸음 상자의 머리와 곁의 머리가 함께 쓴다 */
const STEP_NAME: Record<AtStep, string> = { inputs: "걸음 1 · 받은 값", lines: "걸음 2 · 줄 수", origin: "걸음 3 · 원점", rules: "걸음 4 · 규칙을 차례로", end: "걸음 5 · 끝" };
/** 곁이 볼 수 있는 자리 — 걸음 4 는 탭마다 하나 */
type Spot = { step: AtStep; tab?: RuleId };
/**
 * 지금 보고 있는 자리 — 조건 목록이 이 Apply Order 까지 걸고(`upTo`) 이 행을 칠한다(`focus` — 만드는 법은 "origin", 줄 수 걸음은 그 두 규칙 행 "lines").
 * `beyond` 는 조건 목록에 아직 넣지 않은 탭의 Apply Order — 그 탭을 보는 동안 목록은 넣은 데까지만 보인다.
 */
type At = { step: AtStep; upTo: number; focus: RuleId | "origin" | "lines" | null; beyond: number | null };
/**
 * 오른쪽 조건 목록에 행을 넣은 마지막 탭 — 식 정의가 있는 탭(Apply Order 3 ~ 6)까지(2026-12-18 사용자 *"4 ~ 6에도 넣기"*). 그 뒤 탭은 식 정의가 생기면 사용자가 본 뒤 넣는다.
 * 넣은 것은 조건 목록의 행뿐이다 — 걸음 안의 띠 · 틀(후보 모듈 표)은 원점과 [RULE_PARTS] 에 있는 규칙의 탭에 있다.
 * 탭 4 ~ 6 의 식은 두 끝의 줄 하나의 인수를 거듭제곱한 꼴이 아니어서(끝마다의 합 · 두 끝을 함께 센 식) 그 행의 수는 풀어 쓴 수로 둔다([endCount])
 */
const END_BUILT: RuleId = "lineNumber";

/**
 * 받은 값 하나가 한 행 — 조건 목록의 맨 위(2026-12-19 사용자 *"조건목록에 규칙뿐만아니라 줄 운반량, 생산량 등 다 표시되어야한다고 생각합니다"* · 앱에서 셋을 견준 뒤 *"한 표에 행으로"*).
 * 값은 후보를 거르지 않아 Filtered Out Set · 남은 수 칸이 없다. 이름은 앞의 세 칸을 이어 쓴다 — 한 줄에 들어가야 규칙의 행이 덜 밀린다
 */
function CondValueRows() {
  const { arms } = useView();
  const row = (k: string, unit: string, sum?: string) => (
    <tr key={k} className="valrow"><td colSpan={3}><VName k={k} /></td><td className="num" colSpan={2}><Var k={k} />{unit}{sum && <> <span className="muted">합</span> <Var k={sum} />/s</>}</td></tr>
  );
  return (
    <>
      {row("cc", " 대")}{row("cr", "/s", "cs")}{row("pc", " 대")}{row("pr", "/s", "ps")}{row("cap", "/s")}
      {arms.length ? arms.map((a) => row(`t${a.reach}`, "/s")) : <tr className="valrow"><td colSpan={3}>투입기</td><td className="num muted" colSpan={2}>아직 고르지 않았습니다</td></tr>}
    </>
  );
}

/**
 * 오른쪽에 따라오는 조건 목록(2026-12-18 사용자 *"이 표는 출처 창 처럼 오른쪽에 계속 따라다니게해주시고, (규칙마다 반복되서 등장하고있습니다.)"* ·
 * *"현재 보고있는 규칙을 강조해주세요 (현재와 똑같이)"*). 걸음마다 같은 표가 행만 늘며 되풀이되어 하나로 모았다 — 보는 자리([At])가 바뀌면 거는 데와 칠하는 행이 바뀐다.
 * 칠하는 꼴은 걸음 안에 있던 표의 고른 행과 같다(`tr.sel`). 수의 밑 · 지수에는 출처 칩을 단다(같은 날 *"거듭제곱 식에 출처 추가해주세요"*). 탭 4 ~ 6 도 같은 날 넣었다([END_BUILT]).
 */
function EndConds() {
  const c = useView();
  const { r, at } = c;
  // 처음엔 넓으면 펴고 좁으면 접는다(null) — 누르면 그 뒤로는 고른 대로
  const [fold, setFold] = useState<boolean | null>(null);
  const open = fold === null ? !c.narrow : !fold;
  const ref = useRef<HTMLElement>(null);
  const spot = `${at.upTo}|${at.focus}|${at.beyond}|${r.lines.at}`;
  useSideFlash(ref, spot);
  // 값과 규칙의 행이 길어 칠한 행이 곁의 아래로 밀린다 — 보는 자리가 바뀌면 곁 안에서만 굴려 그 행을 보인다(본문은 움직이지 않는다)
  useEffect(() => {
    const rows = ref.current?.querySelectorAll("tr.sel"), box = ref.current?.parentElement;
    if (!rows?.length || !box || box.scrollHeight <= box.clientHeight) return;
    const b = box.getBoundingClientRect(), top = rows[0].getBoundingClientRect().top, end = rows[rows.length - 1].getBoundingClientRect().bottom;
    if (end > b.bottom - 8) box.scrollBy({ top: Math.min(end - b.bottom + 8, top - b.top - 8) });
    else if (top < b.top + 8) box.scrollBy({ top: top - b.top - 8 });
  }, [spot, open]);
  if (!r.endState?.length || !r.lines.childEnough) return null;
  const { cur } = endTable(r, r.endState, at.upTo);
  const hot = (key: string) => (at.focus === "lines" ? key === "linesCap" || key === "childSum" : key === at.focus);
  const name = (x: EndRow) => (x.rule ? NAMES[x.rule.id] : "만드는 법");
  return (
    <section className="conds-side" aria-label="조건 목록" ref={ref}>
      <div className="top">
        <div className="eyebrow">조건 목록</div>
        <span className="muted small">줄 {cur.e.L} 개 · Apply Order {at.upTo} 까지</span>
        <button type="button" className="close" aria-expanded={open} onClick={() => setFold(open)}>{open ? "접기" : "펴기"}</button>
      </div>
      {open && <>
        <div className="tscroll"><table className="esconds">
          <thead><tr><th className="n">Apply Order</th><th>조건</th><th className="partcol">부분형태</th><th className="num">Filtered Out Set</th><th className="num">남은 수</th></tr></thead>
          <tbody>
            <CondValueRows />
            {cur.rows.map((x, i) => (
              <tr key={x.key} className={hot(x.key) ? "sel" : undefined}>
                <td className="n">{x.rule ? x.rule.applyOrder : ""}</td>
                <td><span className="lhint" data-hint={x.rule ? x.rule.rule : ORIGIN_HINT}>{name(x)}</span></td>
                <td className="partcol">{x.rule ? PART[x.rule.id] ?? "" : "칸마다"}</td>
                <td className={`num${x.out !== null && x.out > 0n ? " fo" : ""}`}>{endOut(c, cur.e, cur.rows, i)}</td>
                <td className="num">{x.left === null ? "?" : endCount(c, cur.e, x, x.left)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {at.beyond !== null && <DevOnly><p className="muted small">Apply Order {at.beyond} 탭을 보고 있습니다. 이 목록은 식 정의가 있는 Apply Order {at.upTo} 까지만 넣었습니다.</p></DevOnly>}
      </>}
    </section>
  );
}

// ─── 남은 후보 하나 · 지운 후보 하나 — 오른쪽 곁에서 보는 자리를 따라온다 ───
// 2026-12-18 사용자 *"넘겨보기는 걷힌상태죠. 다시 부활바랍니다"* · *"'넘겨보기'는 살아있는 후보, '지운 후보 하나' 는 죽은 후보를 보는 기능인데, 이둘이 한 화면에 존재하면 좋겠는데"*.
// 자리는 세 곳(걸음 3 · 걸음 4 규칙 탭 · 오른쪽 곁)을 앱에서 견준 뒤 사용자가 오른쪽 곁을 골랐다(같은 날 *"오른쪽 곁"*). 넘기는 단추와 차례 번호는 되살리지 않았다 — 같은 날 사용자가
// *"'◀ 앞 다음 ▶ 아무 후보' 버튼으로 '무작위 후보'를 사용자가 선택할수있게하는건 불필요한기능"* · *"'3,471째' 같은차례는 … 사용자가 알고싶지 않은정보"* 라고 했다
/**
 * 오른쪽 곁이 바뀌면 바탕을 초록에서 본래 바탕으로 되돌린다(2026-12-18 사용자 *"오른쪽 사이드 뷰 변할때도 초록색 배경으로 순간적으로 변하는 애니메이션 추가바랍니다"*).
 * 펼침 표시(UI/foldReveal.ts)와 같은 움직임이다 — 초록은 *여기가 새로 바뀌었다* 는 뜻으로 화면에서 이미 쓴다. `key` 는 곁이 보이는 것을 정하는 값이고, 처음 그릴 때는 두지 않는다
 */
function useSideFlash(ref: RefObject<Element | null>, key: string) {
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    last.current = key;
    if (ref.current) flash([ref.current]);
  }, [key, ref]);
}
/** 식이 있는 규칙 탭(Apply Order 3 부터) — 후보를 읽는 규칙 */
const candRules = (r: MakeResult) => ruleTabs(r).filter((x) => r.steps.some((s) => s.rule === x.id));
/** 보는 자리에서 지운 후보를 낼 규칙 — 탭이면 그 규칙, 걸음 5 면 건 데의 마지막 규칙, 원점 · 줄 수면 없다 */
function candRuleAt(r: MakeResult, at: At): RuleId | null {
  if (at.focus && at.focus !== "origin" && at.focus !== "lines") return at.focus;
  const xs = candRules(r).filter((x) => x.applyOrder <= at.upTo);
  return xs.length ? xs[xs.length - 1].id : null;
}
/** 후보 하나 — 줄 1 … L × 두 끝의 실제 Visit Sequence. `cells` 는 지운 규칙이 읽어 어긴 칸(빨강) */
function CandTable({ made, cells = [] }: { made: readonly MadeLine[]; cells?: EndExample["cells"] }) {
  const bad = new Set(cells.map((x) => `${x.line}${x.end}`));
  return (
    <table className="candt">
      <thead><tr><th className="n">줄</th><th>The child 쪽</th><th>The parent 쪽</th></tr></thead>
      <tbody>{made.map((l, j) => (
        <tr key={j}><td className="n">{j + 1}</td>{(["c", "p"] as const).map((k) => <td key={k} className={`lines${bad.has(`${j}${k}`) ? " bad" : ""}`}>{seqT(k === "c" ? l.child : l.parent)}</td>)}</tr>
      ))}</tbody>
    </table>
  );
}
/**
 * 남은 후보 하나 · 지운 후보 하나 — 줄 수는 띠에서 고른 것(`r.lines.at`), 규칙은 `upTo` 까지 건다.
 * 남은 것은 그 걸음의 식이 세는 차례의 첫째(make/endState.ts 의 `kept`), 지운 것은 `rule` 이 앞 걸음에서 남은 것 가운데 지운 하나와 어긴 칸(`out`). 차례 번호는 보이지 않는다
 */
function CandPair({ upTo, rule }: { upTo: number; rule: RuleId | null }) {
  const c = useView();
  const { r } = c;
  if (!r.endState?.length || !r.lines.childEnough) return null;
  const { applied, cur } = endTable(r, r.endState, upTo);
  const end = cur.rows[cur.rows.length - 1];
  const ids = new Set<RuleId | null>([null, ...applied.map((x) => x.id)]);
  const lastStep = [...cur.e.steps].reverse().find((s) => ids.has(s.rule));
  const kept = end.left !== null && end.left !== 0n ? lastStep?.kept ?? null : null;
  const row = rule ? cur.rows.find((x) => x.key === rule) ?? null : null;
  const L = cur.e.L;
  const dead = (): ReactNode => {
    if (!rule) return <p className="muted small">원점에는 Filtered Out Split Belt Candidate 가 없습니다. 걸음 2 의 두 규칙은 후보가 아니라 줄 수를 통째로 지웠습니다.</p>;
    if (!row || row.out === null) return <DevOnly><p className="muted small">식 정의가 아직 없어 지운 것을 모릅니다.</p></DevOnly>;
    if (row.out === 0n) return <p className="muted small">줄 {L} 개에서는 이 규칙이 지운 것이 없습니다.</p>;
    if (!row.ex) return <p className="muted small">앞에서 남은 것을 {row.searched.toLocaleString("en-US")} 개 보았지만 지운 것을 찾지 못했습니다.</p>;
    return <CandTable made={row.ex.made} cells={row.ex.cells} />;
  };
  return (
    <div className="cands">
      <div className="cand keep">
        <p className="cand-h"><b>Filtered In Split Belt Candidate</b> <span className="muted">줄 {L} 개 · {upTo <= 2 ? "원점" : <>Apply Order {upTo} 까지 건 뒤</>}</span></p>
        {kept ? <CandTable made={kept} /> : <p className="muted small">Filtered In Set 이 비었습니다.</p>}
      </div>
      <div className="cand gone">
        <p className="cand-h"><b>Filtered Out Split Belt Candidate</b> <span className="muted">{rule ? <>{NAMES[rule]} 의 Filtered Out Set 에서 하나 · 빨간 칸이 이 규칙이 읽어 어긴 자리</> : "원점"}</span></p>
        {dead()}
      </div>
    </div>
  );
}
/** 오른쪽 곁의 두 후보 — 조건 목록 아래에서 보는 자리를 따라온다(걸음 2 · 3 은 원점, 규칙 탭은 그 규칙, 걸음 5 는 식이 있는 마지막 규칙까지). 좁은 상자에서는 처음에 접는다 */
function CandSide() {
  const c = useView();
  const { r, at } = c;
  const [fold, setFold] = useState<boolean | null>(null);
  const open = fold === null ? !c.narrow : !fold;
  const ref = useRef<HTMLElement>(null);
  const rule = candRuleAt(r, at);
  useSideFlash(ref, `${at.upTo}|${rule}|${r.lines.at}`);
  if (!r.endState?.length || !r.lines.childEnough) return null;
  return (
    <section className="conds-side cand-side" aria-label="Filtered In · Filtered Out Split Belt Candidate" ref={ref}>
      <div className="top">
        <div className="eyebrow">Filtered In · Filtered Out Split Belt Candidate</div>
        <span className="muted small">Apply Order {at.upTo} 까지</span>
        <button type="button" className="close" aria-expanded={open} onClick={() => setFold(open)}>{open ? "접기" : "펴기"}</button>
      </div>
      {open && <CandPair upTo={at.upTo} rule={rule} />}
    </section>
  );
}

/** 표의 두 열 — 장부의 수의 끝 이름과 같다(s.c · s.p) */
type EndKey = "c" | "p";
const ENDS: readonly EndKey[] = ["c", "p"];
const END_NAMES: Record<EndKey, string> = { c: "The child", p: "The parent" };
/**
 * 규칙 하나가 물려받은 표에 더하는 것. 머리 · 띠 · 줄 하나의 칩은 원점 것을 그대로 쓴다 — 원점을 고치면 모든 규칙 탭이 따라온다.
 *   inside  칸 하나를 읽는 규칙 — 남긴 것이 원점 칩이 고를 수 있는 것의 일부라 원점 칩 안에 들어간다(2026-12-19 사용자 *"'Filtered In Visit Sequence 하나' 가 완전히 'Visit Sequence 하나' 내부에
 *           들어가야만합니다. 그게 관계니까요"* · *"관계를 한눈에 보는 것이 상당히 중요"*)
 *   rows    줄을 구별하는 규칙 — 제가 구별하는 만큼 줄 묶음을 푼 행(2026-12-20 사용자 *"두줄의 관계를 보이려면, 묶었던 줄 1~4 를 풀어서, 구분되는 두가지의 줄로 표현해야됩니다"*). 줄 하나의 칩은 `chip` 으로 받는다.
 *           하루 전에는 *붙이기만 하고 줄 묶음은 풀지 않는다* 로 두었다 — 묶음을 풀어도 칩 · 머리 · 띠를 원점에서 받으면 원점을 고친 것이 그대로 오므로 걸 까닭이 없는 제한이었다
 *           줄을 더 많이 구별하는 뒤 규칙의 행이 앞 규칙의 행을 대신한다 — 표는 그 규칙까지 다 건 뒤의 꼴이라, 뒤 행이 앞의 관계를 다 담는다
 * 여기 있는 규칙의 탭에만 후보 모듈 표가 나온다. 앞 규칙이 칩 안에 더한 것은 그대로 쌓인다.
 */
type RowsProps = { L: number; chip: (e: EndKey) => ReactNode; alone: boolean };
/**
 * `alone` — 탭의 후보 모듈 표는 원점에 이 규칙만 건 것이고, Apply Order 까지 다 건 표는 이 탭을 보는 동안 곁에 둔다([SideTable] · 2026-12-21 사용자 *"두개이상의 규칙이 합쳐진 후보 모듈표 는 사이드 뷰에 두는게 어떨까요?"* ·
 * *"'4. 한끝에서 겹치지않는다' 도 원점표 기준으로 후보 모듈표를 만드는거죠"* · *"곁으로 옮기기"* · *"탭 6 바꾸기"*). 까닭은 The Rule Book 의 규칙을 만드는 기준 ① — 그 규칙만 걸었을 때 지운 경우가 이름으로 설명되나. 규칙 4 · 6 이다
 */
type RulePart = { inside?: { id: (e: EndKey) => string; label: string }; rows?: (p: RowsProps) => ReactNode; alone?: true };
const RULE_PARTS: Partial<Record<RuleId, RulePart>> = {
  contiguous: { inside: { id: (e) => `mod.ct.${e}`, label: "Filtered In Visit Sequence 하나" } },
  noOverlap: { rows: MachineRows, alone: true },
  lineNumber: { rows: NumberRows, alone: true },
};
/**
 * 후보 모듈 표의 틀 — 원점 표이고, 규칙 탭은 이것을 물려받아 [RULE_PARTS] 의 것만 더한다(2026-12-19 사용자 — 상속 개념).
 *   A 어느 규칙도 구별하지 않는 줄은 한 묶음이다 — 원점만 보고 안다(2026-12-19 사용자 *"원점표에서 1,2,3,4 를 묶을 방법을 알고있어야했던것같습니다"*). 줄마다 하나씩이라는 것은 칩을 포개어 보인다([ModStack] ·
 *     같은 날 사용자가 넷에서 고름 *"포갠칩 좋은데요"*). 머리에는 끝만 적고 머신 대수는 오른쪽 조건 목록에 둔다. 틀의 머리글 · 안내글은 걷었다(같은 날 사용자)
 *   B 칩을 누르면 그 모듈이 어디서 왔나(가짓수의 풀이)와 원소(실제 Visit Sequence 를 k 마다 — [SeqFold])가 출처 창에 나온다 — *"실제 예시를 보고싶다면, 펼칠수도있으면"*
 *   C 같은 모듈임은 출처 칩처럼 색으로 가른다(2026-12-18 사용자 결정 *"모듈을 '출처' 표기 처럼 구분합시다"*) — 칩은 그 모듈의 가짓수(장부의 s_c · s_p)와 같은 칩이라
 *     같은 모듈은 같은 색이고, 누르면 같은 색이 모두 밝아진다. 띠 · 조건 목록의 거듭제곱 밑도 같은 칩이라 *줄 수만큼 같은 모듈을 곱했다* 가 색으로 이어진다
 */
function ModuleFrame({ L, applied, alone = false }: { L: number; applied: readonly RuleRow[]; alone?: boolean }) {
  const parts = applied.flatMap((x) => { const p = RULE_PARTS[x.id]; return p ? [{ id: x.id, ...p }] : []; });
  const chip = (e: EndKey) => {
    const id = `s.${e}`, who = END_NAMES[e];
    const inside = parts.flatMap((p) => (p.inside ? [<ModChip key={p.id} id={p.inside.id(e)} who={who} label={p.inside.label} />] : []));
    return inside.length ? <ModNest id={id} who={who}>{inside}</ModNest> : <ModChip id={id} who={who} />;
  };
  // 줄이 하나면 구별할 줄이 없다
  const Rows = L > 1 ? parts.findLast((p) => p.rows)?.rows : undefined, { r: { input: { spec: { childCount, parentCount } } } } = useView();
  return (
    <table className="esframe mod">
      <thead><tr><th className="n" colSpan={Rows ? 2 : 1}>줄</th>{ENDS.map((e) => <th key={e}>{END_NAMES[e]} 쪽</th>)}</tr></thead>
      <tbody>
        {Rows ? <Rows key={`${L}.${childCount}.${parentCount}.${alone}`} L={L} chip={chip} alone={alone} /> : <tr><td className="n">{L > 1 ? `1 ~ ${L}` : "1"}</td>{ENDS.map((e) => <td key={e}><ModStack id={`s.${e}`} L={L}>{chip(e)}</ModStack></td>)}</tr>}
      </tbody>
    </table>
  );
}

/** 남는 관계 둘 — 이름은 물음 나무의 잎([PAIR_RELS])이고, 글자의 범위는 [PAIR_FORMS] 의 것(함께 없음은 위 줄이 끝나는 머신 B · 경계 하나는 같이 맡는 머신 M) */
const KEPT_FORMS = PAIR_FORMS.filter((f) => PAIR_KEPT[f.rel]);
/** 그림의 칸 하나 — 그 줄이 머신 i 를 늘 들르나(on) · 들를 수 있나(may) · 들르지 않나. `v` 는 그 관계의 글자 값, `up` 은 위에 놓인 줄인가 */
function stripCell(rel: PairRelation, n: number, v: number, up: boolean, i: number): "on" | "may" | "" {
  if (up) return i === v ? "on" : i < v ? "may" : "";
  if (rel === "touch") return i === v ? "on" : i > v ? "may" : "";
  return i <= v ? "" : v === n - 1 ? "on" : "may"; // 아래에 한 대만 남으면 그 머신을 늘 들른다
}
/**
 * 함께 들르는 머신(용어 사전 §3) 하나를 들르는 줄의 꼴 — 그 머신보다 위 · 아래의 머신도 들르나. 넷뿐이다.
 * `most` 는 Apply Order 3 까지에 규칙 4 를 더했을 때 그 머신에 남는 줄 수의 위 끝이다 — 넷을 다 지키는 것이 3 을 건 뒤의 규칙 문장과 같다(The Rule Book 4.3). 원점에 규칙 4 만 걸 때는 [MachineChip] 의 origin
 */
const VISIT_KINDS: readonly { up: boolean; down: boolean; most: (L: number) => number; label: string }[] = [
  { up: true, down: false, most: () => 1, label: "위쪽 머신도 들르는 줄" },
  { up: false, down: false, most: (L) => L, label: "이 머신만 들르는 줄" },
  { up: false, down: true, most: () => 1, label: "아래쪽 머신도 들르는 줄" },
  { up: true, down: true, most: () => 0, label: "위쪽 머신도 아래쪽 머신도 들르는 줄" },
];
const span = (lo: number, hi: number) => (lo === hi ? `${lo}` : `${lo} ~ ${hi}`);
/**
 * 머신 단위로 본 한 끝 — 머신 하나와 그 머신을 들르는 줄 모두(규칙 4 가 읽는 단위)에서 후보를 보고, 규칙 4 의 Filtered In 이 그 안에 든다(2026-12-21 사용자 *"'두 줄이 함께 들르는 머신' 을 표현하는 원점표 … 형태 기준으로 후보 모듈 표를 구성해야"*).
 * 머신 하나를 들르는 줄은 0 ~ L 개이고, 함께 들르는 머신은 그 가운데 2 개 이상인 것이다(용어 사전 §3) — 함께 들르는 머신은 늘 있는 칸이 아니라 머신 칸의 값이다.
 * `base` 는 앞 상태다(같은 날 사용자 *"두개이상의 규칙이 합쳐진 후보 모듈표 는 사이드 뷰에"* · *"'4. 한끝에서 겹치지않는다' 도 원점표 기준으로"* · *"곁으로 옮기기"*).
 *   origin      탭 4 — 원점에 규칙 4 만. 번호가 이어지지 않아 위 · 아래 머신은 *들를 수 있음* 이고, Filtered In 은 규칙 문장 그대로다 — 지나는 줄 0 · 두 줄이 함께 들르는 머신 1(*많아야 하나*)
 *   contiguous  곁 — Apply Order 3 까지에 4 를 더한 것. 번호가 이어져 *두 줄이 함께 들르는 머신 1* 이 위 · 아래 쪽 줄 0 ~ 1 로 바뀐다. 0 ~ 1 은 3 을 건 뒤에만 문장과 같다(The Rule Book 4.3 · 원점에 걸면 더 지운다)
 * 머신 칩에 가짓수를 두지 않고 포개지 않는다 — 줄 하나가 머신 여럿을 들러 머신들은 따로 고르지 않는다(곱이 아니다). 줄 표의 포갠 칩은 곱을 뜻한다. 머신을 누르거나 끌면 그 머신의 그림이 된다
 */
function MachineChip({ e, L, base, at, go: put }: { e: EndKey; L: number; base: "origin" | "contiguous"; at: number; go: (x: number) => void }) {
  const c = useView(), { childCount, parentCount } = c.r.input.spec, n = e === "c" ? childCount : parentCount, run = base === "contiguous";
  const go = (x: number) => put(Math.min(n, Math.max(1, x)));
  const kinds = VISIT_KINDS.filter((k) => n > Number(k.up) + Number(k.down)), rows = kinds.length + (run ? 1 : 2);
  // 칩 안이라 칸을 조금 줄인다 — 번호는 13 칸부터 적힌다
  const size = n <= 6 ? 13 : Math.max(5, Math.floor(78 / n)), fin = hueStyle(c.hue(`mod.no.${e}`));
  return (
    <div className="mchip relpics" style={hueStyle(c.hue(run ? `mod.ct.${e}` : `s.${e}`))}>
      <div className="mline"><span>머신 {at}</span><Strip n={n} size={size} cell={(i) => (i === at ? "on both" : "")} onPick={go} keys={stripKeys(`${END_NAMES[e]} 쪽 머신`, 1, n, at, go)} /></div>
      <div className="mline"><span>들르는 줄</span><b>{span(0, 1)}</b></div>
      <div className="mshared">
        <div className="mline"><span>함께 들르는 머신</span><span>들르는 줄 <b>{span(2, L)}</b></span></div>
        <div className="mgrid">
          <span className="mfin" style={{ ...fin, gridRow: `1 / span ${rows}` }} aria-hidden="true" />
          <span className="mh" style={{ gridColumn: 2, gridRow: 1 }}>줄 수</span>
          <span className="mh fin" style={{ ...fin, gridColumn: 3, gridRow: 1 }}>Filtered In</span>
          {kinds.map((k, j) => {
            const fits = (!k.up || at > 1) && (!k.down || at < n), most = run ? k.most(L) : k.up && k.down ? 0 : L, row = j + 2;
            const cell = (i: number) => (!fits ? "" : i === at ? "on both" : (i < at ? k.up : k.down) ? (run && Math.abs(i - at) === 1 ? "on" : "may") : "");
            return (
              <Fragment key={k.label}>
                <span className={`mk${fits ? "" : " none"}`} style={{ gridColumn: 1, gridRow: row }} role="group" aria-label={k.label}><Strip n={n} size={size} cell={cell} onPick={go} /></span>
                <span className={`mv${fits ? "" : " none"}`} style={{ gridColumn: 2, gridRow: row }}>{fits ? span(0, L) : "—"}</span>
                <span className={`mv fin${fits ? "" : " none"}${most < L ? " cut" : ""}`} style={{ ...fin, gridColumn: 3, gridRow: row }}>{fits ? span(0, most) : "—"}</span>
              </Fragment>
            );
          })}
          {!run && <>
            <span className="mk lbl" style={{ gridColumn: 1, gridRow: rows }}>두 줄이 함께 들르는 머신</span>
            <span className="mv" style={{ gridColumn: 2, gridRow: rows }}>{span(1, n)}</span>
            <span className={`mv fin${n > 1 ? " cut" : ""}`} style={{ ...fin, gridColumn: 3, gridRow: rows }}>1</span>
          </>}
        </div>
      </div>
    </div>
  );
}
/** 머신 1 … n 마다 들르는 줄의 수 */
const visitCounts = (made: readonly MadeLine[], e: EndKey, n: number) => Array.from({ length: n }, (_, j) => made.filter((l) => (e === "c" ? l.child : l.parent).includes(j + 1)).length);
/**
 * 후보 하나를 줄 × 머신으로 놓은 격자 — 행으로 읽으면 후보의 데이터(줄마다 Visit Sequence)이고, 열로 읽으면 그 머신을 들르는 줄이다. 데이터에는 머신이라는 항목이 없어, 줄로 적힌 것을 머신 쪽에서 다시 읽는 걸음을 여기서 보인다
 * (2026-12-23 사용자 *"'Split belt 후보들' 데이터구조만 아는 상태에서 이해시키려면 … 어느 중간 단계가 빠진걸까요?"* · *"격자 짓기"*). 들르는 차례는 칸에 없어 행 머리의 목록이 맡는다(규칙 4 는 차례를 읽지 않는다).
 * 들르는 줄이 둘 이상인 열이 함께 들르는 머신이다. 열을 누르면 아래 머신 칩이 그 머신이 된다
 */
function VisitGrid({ made, e, n, at, go }: { made: readonly MadeLine[]; e: EndKey; n: number; at: number; go: (x: number) => void }) {
  const c = useView(), counts = visitCounts(made, e, n), size = stripSize(n);
  return (
    <div className="vgrid relpics" style={hueStyle(c.hue(`s.${e}`))}>
      {made.map((l, k) => { const q = e === "c" ? l.child : l.parent; return (
        <Fragment key={k}>
          <span className="vn">{k + 1}</span><span className="vq">{seqT(q)}</span>
          <Strip n={n} size={size} onPick={go} cell={(i) => `${q.includes(i) ? (counts[i - 1] > 1 ? "on both" : "on") : ""}${i === at ? " at" : ""}`} />
        </Fragment>
      ); })}
      <span className="vt">들르는 줄</span>
      <span className="strip vcount" {...stripKeys(`${END_NAMES[e]} 쪽 머신`, 1, n, at, (x) => go(Math.min(n, Math.max(1, x))))}>
        {counts.map((x, j) => <i key={j} className={`${x > 1 ? "two" : ""}${j + 1 === at ? " at" : ""}`} style={{ width: size }} title={`머신 ${j + 1}`} onClick={() => go(j + 1)}>{x}</i>)}
      </span>
    </div>
  );
}
/**
 * 머신 단위 표의 행 — 첫 행은 물려받은 줄 표이고, 그 아래가 같은 후보를 머신마다 본 것이다.
 * `alone` 이면 원점에 이 규칙만 건 표(탭) — 첫 행은 원점 칩이고 쌓인 수는 두지 않는다. 아니면 Apply Order 까지 다 건 표(곁) — 마지막 행의 수는 줄 L 개를 함께 센 그 끝의 수다
 */
function MachineRows({ L, chip, alone }: RowsProps) {
  const { r } = useView(), { childCount, parentCount } = r.input.spec;
  const [pick, setPick] = useState<Partial<Record<EndKey, number>>>({}), [gone, setGone] = useState(false);
  const step = alone ? r.endState?.find((x) => x.L === L)?.steps.find((s) => s.rule === "noOverlap") : undefined;
  const made = (gone ? step?.out?.made : step?.mid) ?? null;
  // 고른 머신 — 고르기 전에는 격자의 첫 함께 들르는 머신, 없으면 한가운데
  const atOf = (e: EndKey) => {
    const n = e === "c" ? childCount : parentCount, cs = made ? visitCounts(made, e, n) : [], j = cs.findIndex((x) => x > 1);
    return pick[e] ?? (j >= 0 ? j + 1 : Math.ceil(n / 2));
  };
  const go = (e: EndKey) => (x: number) => setPick((m) => ({ ...m, [e]: x }));
  return (
    <>
      <tr className="chainhead"><td className="n" colSpan={2}>1 ~ {L}</td>{ENDS.map((e) => <td key={e}><ModStack id={`s.${e}`} L={L}>{chip(e)}</ModStack></td>)}</tr>
      {step && <>
        <tr className="unit vhead"><td colSpan={4}><span className="eyebrow">Split Belt Candidate 하나</span>{[false, true].map((x) => (
          <button key={String(x)} type="button" className={`mini${gone === x ? " on" : ""}`} aria-pressed={gone === x} disabled={x ? !step.out : !step.mid} onClick={() => { setGone(x); setPick({}); }}>{x ? "Filtered Out" : "Filtered In"}</button>
        ))}</td></tr>
        {made && <tr className="vgridrow"><th className="n" colSpan={2}>줄 ×<br />머신</th>{ENDS.map((e) => <td key={e}><VisitGrid made={made} e={e} n={e === "c" ? childCount : parentCount} at={atOf(e)} go={go(e)} /></td>)}</tr>}
      </>}
      <tr className="unit"><th className="n" colSpan={2}>머신</th>{ENDS.map((e) => <td key={e}><MachineChip e={e} L={L} base={alone ? "origin" : "contiguous"} at={atOf(e)} go={go(e)} /></td>)}</tr>
      {!alone && <TotalRow L={L} id="mod.no" />}
      <KeyRow />
    </>
  );
}
const stripSize = (n: number) => (n <= 6 ? 14 : Math.max(5, Math.floor(84 / n)));
/** 머신 1 … n 의 칸 — 누르거나 끌면 그 머신 번호를 준다. `start` 는 끌기가 아니라 누른 것인가 */
function Strip({ n, cell, onPick, keys = {}, size = stripSize(n) }: { n: number; cell: (i: number) => string; onPick?: (i: number, start: boolean) => void; keys?: HTMLAttributes<HTMLSpanElement>; size?: number }) {
  return (
    <span className={`strip${onPick ? "" : " still"}`} {...keys}>
      {Array.from({ length: n }, (_, j) => j + 1).map((i) => (
        <i key={i} className={cell(i)} style={{ width: size }} title={`머신 ${i}`}
          onPointerDown={(ev) => { ev.currentTarget.releasePointerCapture(ev.pointerId); onPick?.(i, true); }} onPointerEnter={(ev) => { if (ev.buttons === 1) onPick?.(i, false); }}>{size >= 13 ? i : ""}</i>
      ))}
    </span>
  );
}
/** 그림의 자판 — 화살표로 글자 값을 하나씩 */
const stripKeys = (label: string, lo: number, hi: number, v: number, go: (x: number) => void): HTMLAttributes<HTMLSpanElement> => ({
  role: "slider", tabIndex: 0, "aria-label": label, "aria-valuemin": lo, "aria-valuemax": hi, "aria-valuenow": v,
  onKeyDown: (ev) => { const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0; if (d) { go(v + d); ev.preventDefault(); } },
});
const relName = (rel: PairRelation) => PAIR_RELS.find((x) => x.rel === rel)!.name;
/** 줄 L 개를 함께 센 그 끝의 수 — 누르면 출처 창 */
const TotalRow = ({ L, id, word }: { L: number; id: string; word?: string }) => (
  <tr className="pairall"><td className="n" colSpan={2}>1 ~ {L}{word && <> <span className="muted small">{word}</span></>}</td>{ENDS.map((e) => <td key={e}><Num id={`${id}.${e}`} /></td>)}</tr>
);
const KeyRow = () => (
  <tr className="pairkey"><td colSpan={4}><span className="relpics key"><i className="on" /> 늘 들름</span><span className="relpics key"><i className="may" /> 들를 수 있음</span><span className="relpics key"><i className="on both" /> 함께 들름</span></td></tr>
);
/** 두 줄로 편 행 — `head` 는 줄 L 개 가운데 어느 둘인가, `names` 는 두 줄의 이름 */
function PairRows({ L, chip, names, head, total, word }: RowsProps & { names: readonly [ReactNode, ReactNode]; head: ReactNode; total: string; word?: string }) {
  const c = useView(), spec = c.r.input.spec;
  const [at, setAt] = useState<Partial<Record<string, number>>>({});
  const strips = (e: EndKey, up: boolean) => {
    const n = e === "c" ? spec.childCount : spec.parentCount, forms = KEPT_FORMS.filter((f) => f.hi(n) >= f.lo);
    return (
      <div className="relpics" style={{ ...hueStyle(c.hue(`mod.ct.${e}`)), gridTemplateColumns: `repeat(${forms.length}, ${Math.max(54, n * stripSize(n))}px)` }}>
        {up && forms.map((f) => <span key={f.id} className="relname">{relName(f.rel)}</span>)}
        {forms.map((f) => {
          const key = `${e}.${f.id}`, hi = f.hi(n), clamp = (v: number) => Math.min(hi, Math.max(f.lo, v)), v = clamp(at[key] ?? Math.ceil(n / 2));
          const go = (x: number) => setAt((m) => ({ ...m, [key]: clamp(x) }));
          // 두 줄의 그림은 글자 하나를 함께 쓴다 — 자판은 위 행에서만 받는다
          return <Strip key={f.id} n={n} onPick={go} cell={(i) => `${stripCell(f.rel, n, v, up, i)}${f.rel === "touch" && i === v ? " both" : ""}`} keys={up ? stripKeys(`${END_NAMES[e]} 쪽 ${relName(f.rel)}`, f.lo, hi, v, go) : {}} />;
        })}
      </div>
    );
  };
  return (
    <>
      <tr className="pair a">
        <td className="n" rowSpan={2}>{head}</td><td className="n">{names[0]}</td>
        {ENDS.map((e) => <td key={e}><div className="relrow">{chip(e)}</div>{strips(e, true)}</td>)}
      </tr>
      <tr className="pair b"><td className="n">{names[1]}</td>{ENDS.map((e) => <td key={e}>{strips(e, false)}{chip(e)}</td>)}</tr>
      <TotalRow L={L} id={total} word={word} />
      <KeyRow />
    </>
  );
}

/** 이웃한 두 줄 사이 하나 — 위 줄이 끝나는 머신 v 와 남는 관계(함께 없음이면 아래 줄은 v 보다 아래에서, 경계 하나면 v 에서 시작한다) */
type Cut = { v: number; rel: PairRelation };
/** 처음 그림 — 머신을 줄 수로 고르게 나눠 자르고, 두 관계를 번갈아 둔다(자리가 없으면 경계 하나) */
const firstCuts = (n: number, L: number): Cut[] => {
  const vs = Array.from({ length: L - 1 }, (_, k) => Math.ceil(((k + 1) * n) / L));
  return vs.map((v, k) => ({ v, rel: k % 2 === 0 && v < (vs[k + 1] ?? n) ? "apart" : "touch" }));
};
/** 자르는 곳 k 의 머신 번호가 갈 수 있는 범위 — 줄마다 머신 하나는 남는다 */
const cutRange = (cuts: readonly Cut[], k: number, n: number): [number, number] => [
  k === 0 ? 1 : cuts[k - 1].v + (cuts[k - 1].rel === "apart" ? 1 : 0), (cuts[k + 1]?.v ?? n) - (cuts[k].rel === "apart" ? 1 : 0)];
/** 줄 k(0 부터)의 칸 — 위아래 자른 곳이 정한 것 */
function chainCell(cuts: readonly Cut[], k: number, n: number, i: number): string {
  const up = cuts[k - 1], dn = cuts[k], top = up ? up.v + (up.rel === "apart" ? 1 : 0) : 1, bot = dn ? dn.v : n;
  if (i < top || i > bot) return "";
  if ((up?.rel === "touch" && i === up.v) || (dn?.rel === "touch" && i === dn.v)) return "on both";
  const on = (dn && i === bot) || (up?.rel === "touch" && dn) || top === bot;
  return on ? "on" : "may";
}
/**
 * 줄마다 한 행. 번호만 다른 것은 하나로에서는 줄 1 … L 이 두 끝에서 다 위에서부터 차례로 놓인다. 칩은 줄마다 같아 원점의 포갠 칩 그대로 한 번만 둔다
 */
function LineRows({ L, chip, total, word }: RowsProps & { total: string; word?: string }) {
  const c = useView(), spec = c.r.input.spec, nOf = { c: spec.childCount, p: spec.parentCount };
  const [cuts, setCuts] = useState<Record<EndKey, Cut[]>>(() => ({ c: firstCuts(nOf.c, L), p: firstCuts(nOf.p, L) }));
  const put = (e: EndKey, k: number, x: Partial<Cut>) => setCuts((m) => ({ ...m, [e]: m[e].map((y, j) => (j === k ? { ...y, ...x } : y)) }));
  const cell = (e: EndKey, k: number) => {
    const n = nOf[e], xs = cuts[e], cut = xs[k];
    if (!cut) return <Strip n={n} cell={(i) => chainCell(xs, k, n, i)} />;
    const [lo, hi] = cutRange(xs, k, n), go = (v: number) => put(e, k, { v: Math.min(hi, Math.max(lo, v)) });
    const other: PairRelation = cut.rel === "apart" ? "touch" : "apart", stuck = other === "apart" && cut.v >= (xs[k + 1]?.v ?? n);
    return (
      <>
        <Strip n={n} cell={(i) => chainCell(xs, k, n, i)} onPick={go} keys={stripKeys(`${END_NAMES[e]} 쪽 줄 ${k + 1} 의 가장 아래 머신`, lo, hi, cut.v, go)} />
        <button type="button" className="mini rel" disabled={stuck} aria-label={`${END_NAMES[e]} 쪽 줄 ${k + 1} · ${k + 2} 의 관계 ${relName(cut.rel)}`} onClick={() => put(e, k, { rel: other })}>{relName(cut.rel)}</button>
      </>
    );
  };
  return (
    <>
      <tr className="chainhead"><td className="n" colSpan={2}>1 ~ {L}</td>{ENDS.map((e) => <td key={e}><ModStack id={`s.${e}`} L={L}>{chip(e)}</ModStack></td>)}</tr>
      {Array.from({ length: L }, (_, k) => (
        <tr key={k} className="chain-line"><td className="n" colSpan={2}>{k + 1}</td>{ENDS.map((e) => <td key={e}><div className="relpics one" style={hueStyle(c.hue(`mod.ct.${e}`))}>{cell(e, k)}</div></td>)}</tr>
      ))}
      <TotalRow L={L} id={total} word={word} />
      <KeyRow />
    </>
  );
}
/** [개발용 — 완성 뒤 삭제: 고를 것(임시)] 번호만 다른 것은 하나로의 표 꼴 둘(2026-12-20 사용자 *"규칙 6 부터 후보 모듈표 형태를 정하도록합시다"*). 고르면 고른 꼴만 남긴다 */
type NLook = "lines" | "pair";
const N_LOOKS: { id: NLook; label: string }[] = [{ id: "lines", label: "줄마다 한 행" }, { id: "pair", label: "이웃한 두 줄" }];
function NumberRows(p: RowsProps) {
  const { nLook } = useView();
  if (p.alone) return <OrderRows {...p} />;
  return nLook === "pair" ? <PairRows {...p} names={p.L === 2 ? ["1", "2"] : ["k", "k+1"]} head={<>1 ~ {p.L}<br /><span className="muted small">이웃한 둘</span></>} total="mod.ln" word="모두" /> : <LineRows {...p} total="mod.ln" word="모두" />;
}
/**
 * 원점에 규칙 6 만 건 표의 행 — 규칙 6 이 읽는 단위는 이웃한 두 줄 k · k+1 이다(2026-12-21 사용자 *"탭 6 바꾸기"* — 탭 4 와 같이 원점 + 이 규칙).
 * 차례는 [numbering](make/endState.ts)이다 — 끝마다 위아래는 (가장 위, 가장 아래) 를 차례로 견준 것이고, The child 쪽이 먼저, 같으면 The parent 쪽, 그것도 같으면 들르는 차례가 가른다(The Rule Book 6.1).
 * 두 끝을 함께 읽어 한 칸이 두 끝에 걸친다. 칸 아홉은 두 끝의 위아래 셋씩의 짝이고 Filtered In 은 줄 k 가 앞 번호로 남는 칸이다. 이 규칙만 건 수는 식에 없어 수를 두지 않는다
 */
function OrderRows({ L, chip }: RowsProps) {
  const names: readonly [string, string] = L === 2 ? ["1", "2"] : ["k", "k+1"];
  return (
    <>
      <tr className="chainhead"><td className="n" colSpan={2}>1 ~ {L}</td>{ENDS.map((e) => <td key={e}><ModStack id={`s.${e}`} L={L}>{chip(e)}</ModStack></td>)}</tr>
      <tr className="unit"><th className="n" colSpan={2}>{names[0]} · {names[1]}{L > 2 && <><br /><span className="muted small">k = 1 ~ {L - 1}</span></>}</th><td colSpan={2}><PairOrder names={names} /></td></tr>
    </>
  );
}
/** 줄 이름 뒤의 조사 — 1 · k+1 은 *이*, 2 · k 는 *가* */
const iga = (x: string) => (x === "2" || x === "k" ? "가" : "이");
type OrderRel = "first" | "same" | "second";
/** 한 끝에서 두 줄의 위아래 셋 — (가장 위, 가장 아래) 를 차례로 견준다 */
const orderRels = (a: string, b: string): { id: OrderRel; label: string }[] => [{ id: "first", label: `${a} ${iga(a)} 위` }, { id: "same", label: "같은 위아래" }, { id: "second", label: `${b} ${iga(b)} 위` }];
/** 칸 하나의 판정 — The child 쪽이 먼저 가르고, 같으면 The parent 쪽, 그것도 같으면 들르는 차례 */
const orderCell = (c: OrderRel, p: OrderRel): "keep" | "tie" | "drop" => (c === "first" || (c === "same" && p === "first") ? "keep" : c === "same" && p === "same" ? "tie" : "drop");
function PairOrder({ names }: { names: readonly [string, string] }) {
  const rels = orderRels(names[0], names[1]);
  return (
    <div className="ordchip">
      <div className="mline"><span>줄 {names[0]} · 줄 {names[1]}</span><span className="muted small">위아래 = (가장 위, 가장 아래)</span></div>
      <table className="ordgrid">
        <thead><tr><th className="corner">{END_NAMES.c} ↓ · {END_NAMES.p} →</th>{rels.map((p) => <th key={p.id}>{p.label}</th>)}</tr></thead>
        <tbody>
          {rels.map((c) => (
            <tr key={c.id}><th>{c.label}</th>{rels.map((p) => { const v = orderCell(c.id, p.id); return <td key={p.id} className={v}>{v === "keep" ? "✓" : v === "tie" ? "들르는 차례" : "✕"}</td>; })}</tr>
          ))}
        </tbody>
      </table>
      <div className="ordkey"><span className="keep">✓</span> Filtered In</div>
    </div>
  );
}
function TempNumberPick() {
  const { nLook, setNLook } = useView();
  return (
    <DevOnly><div className="tpick" role="group" aria-label="고를 것(임시)">
      <div className="tpick-g">
        <span className="tpick-q">고를 것(임시) · 규칙 6 의 표</span>
        <span className="tpick-o">{N_LOOKS.map((x) => <button key={x.id} type="button" className={`mini${nLook === x.id ? " on" : ""}`} aria-pressed={nLook === x.id} onClick={() => setNLook(x.id)}>{x.label}</button>)}</span>
      </div>
    </div></DevOnly>
  );
}

/**
 * 포갠 칩 — 줄마다 따로 하나씩 고르는 같은 모듈. 뒤의 장은 보이기만 하고 맨 앞 칩만 눌린다.
 * 줄 수만큼 포개되 세 장까지다(2026-12-19 사용자 *"3 개까지만 줄수 실제 갯수에 따라 칩을 겹쳐주세요"*) — 줄 수는 *줄* 칸의 번호가 말한다
 */
function ModStack({ id, L, children }: { id: string; L: number; children: ReactNode }) {
  const c = useView(), step = 4, sheets = Math.min(L, 3), rest = (sheets - 1) * step;
  return (
    <span className="modstack" style={{ ...hueStyle(c.hue(id)), marginRight: rest, marginBottom: rest }}>
      {Array.from({ length: sheets }, (_, k) => <i key={k} aria-hidden="true" style={{ transform: `translate(${k * step}px, ${k * step}px)`, zIndex: -k - 1 }} />)}
      {children}
    </span>
  );
}
/** 모듈 하나 — 그 모듈의 가짓수(장부의 수)의 출처 칩. 누르면 출처 창에 풀이와 원소([Source]) */
function ModChip({ id, who, label = "Visit Sequence 하나" }: { id: string; who: string; label?: string }) {
  const c = useView();
  const n = c.nums.get(id);
  if (!n) return <span>{label}</span>;
  return (
    <button type="button" data-id={id} className={`num mod${c.sel === id ? " hit" : ""}`} style={hueStyle(c.hue(id))}
      title={`${who} 쪽 모듈 — ${label.replace(/ 하나$/, "")} ${big(n.value)} 가지 가운데 하나. 누르면 출처 창에 풀이와 원소`} onClick={() => c.pick(id)}>
      {label}
    </button>
  );
}

/**
 * 모듈 속 모듈 — 원점 모듈의 칩이 안에 다른 모듈의 칩을 품는다. 단추 안에 단추를 둘 수 없어(HTML) 두 칩은 형제이고, 바깥 칩의 누르는 면(`::after`)이 테두리 안 전체를 덮는다 —
 * 보기에도 누르기에도 안쪽 칩은 바깥 칩 안에 있고, 안쪽 칩만 그 면 위에서 따로 눌린다(formulaView.css `.modnest`)
 */
function ModNest({ id, who, children }: { id: string; who: string; children: ReactNode }) {
  const c = useView();
  return <span className="modnest" style={hueStyle(c.hue(id))}><ModChip id={id} who={who} />{children}</span>;
}

/** 칸 하나가 고르는 Visit Sequence 의 가짓수 — 머신 하나만 들르는 것 n 개와, 둘 이상 들르는 모음(2ⁿ − 1 − n 개)마다 차례 둘 */
const perCell = (n: number) => n + 2 * (2 ** n - 1 - n);
const ARROW_HINT = "↓ 번호가 커지는 차례 · ↑ 번호가 작아지는 차례";

/**
 * [개발용 — 완성 뒤 삭제: 여기부터 TempKLookPick 까지] (임시) 옛 k 표 — 2026-12-09 ~ 12-17 이어진 번호 걸음 본문의 `EndValues`(고침 10 에서 걷음)를 세션 파일 기록의 12-17 판에서 그대로 옮겼다. 지금 k 표([SeqFold])와 견주려고 둔다
 * (2026-12-18 사용자 *"들르는 머신 K 로 묶는 형태가 좀 바뀐것같은데 확인바랍니다"* → *"앱에서 견주기"*). 고르면 고른 꼴만 남기고 나머지를 걷는다. 옛 표의 말(남기는 모음 · 지우는 모음)도 그대로 두었다
 */
const oldSrcN = (key: string, n: number, who: string) => src(n, `${who} 대수`, `n.${key}`);
const oldNOff = (d: number) => (d === 0 ? "top" : `top+${d}`);

/** 남기는 모음의 조건제시법 — 머신 k 대를 들르고 번호가 이어지는 모음 `{top, top+1, …, top+k−1}`(top 은 가장 위 머신의 번호 · 2026-12-16 옛 N · 2026-12-17 옛 t) */
const oldRunT = (k: number) => `{${(k <= 3 ? Array.from({ length: k }, (_, i) => oldNOff(i)) : ["top", "top+1", "…", oldNOff(k - 1)]).join(", ")}}`;
/** k 를 글자로 둔 남기는 모음의 조건제시법 */
const OLD_RUN_K = "{top, top+1, …, top+k−1}";

/** 남기는 모음 칸 — 조건제시법과 원소 수의 식. 펼치면 그것이 나타내는 모음을 원소나열법으로 모두 적는다(머신 k 대면 n − k + 1 개 — 늘 n 개 이하). 값은 합계 줄에서만(2026-12-10 사용자 — 행에는 식만) */
function OldKeptCell({ n, r }: { n: number; r: RuleValuesRow }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="vals">
      <span className="opt">{oldRunT(r.size)}</span>
      <span className="muted small"><V x={sgn([1, n], [-1, r.size], [1, 1])} /> 개</span>
      <button type="button" className="mini" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "접기 ▴" : "펼치기 ▾"}</button>
      {open && runSets(n, r.size).map((x) => <span key={setT(x)} className="opt">{setT(x)}</span>)}
    </div>
  );
}

/** 지우는 모음 칸 — 전부 − 남김의 식만. 값은 합계 줄에서만(2026-12-10 사용자 — 행에는 식만 · 값은 마우스를 올리면 뜬다) */
const oldGoneD = (n: number, k: number) => sub(bin(n, k), sgn([1, n], [-1, k], [1, 1]));

/**
 * 한 끝의 값 표 — 들르는 머신 수 k 를 접거나 펼쳐 남기는 모음의 조건제시법 · 지우는 모음, 아래에 모음 수와 Visit Sequence 수.
 * 접은 꼴은 k 를 글자로 둔 행 하나다 — 가장 위 머신 t(2026-12-16 까지 N)를 글자로 둔 것처럼(사용자 2026-12-09 — 후보 셋 가운데 고름 · 식이 세는 묶음 둘과 합계 줄만은 걷었다). 펼치면 k 마다 한 행.
 * 접고 펴는 단추는 k 행의 k 칸에 있다(펼치면 첫 행 — 사용자 2026-12-09).
 * 물음 나무는 두지 않는다(2026-12-16 사용자 — 이어진 번호는 물음 하나로 판정해 나무가 이 표에 더하는 것이 없다 · 2026-12-14 의 판정 나무 꼴을 되돌렸다).
 */
function OldKValues({ e }: { e: RuleValuesEnd }) {
  const [open, setOpen] = useState(false);
  const n = e.n, pairs = (n * (n - 1)) / 2, fmt = (x: number) => x.toLocaleString("en-US");
  const keptSets = n + pairs, keptSeqs = n + pairs * 2;
  const goneSets = e.rows.reduce((a, r) => a + r.goneCount, 0), goneSeqs = goneSets * 2;
  const toggle = <button type="button" className="mini" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "접기 ▴" : "펼치기 ▾"}</button>;
  const rows = open
    ? e.rows.map((r, i) => <tr key={r.size}><td className="n">{r.size}{i === 0 && <> {toggle}</>}</td><td><OldKeptCell n={n} r={r} /></td><VTd x={oldGoneD(n, r.size)} /><td className="n">{r.orders}</td></tr>)
    : [
      <tr key="k"><td className="n">k <span className="muted small">(1 … {n})</span> {toggle}</td>
        <td><div className="vals"><span className="opt">{OLD_RUN_K}</span><span className="muted small">{n} − k + 1 개</span></div></td>
        <td><div className="vals"><span className="f">C({n}, k) − ({n} − k + 1)</span></div></td>
        <td className="n">1 <span className="muted small">(k = 1)</span> · 2 <span className="muted small">(k ≥ 2)</span></td></tr>,
    ];
  // 펼친 꼴의 지우는 합: 행마다 C(n, k) − (남기는 수) 라 합은 (C(n, 1) + … + C(n, n)) − (남기는 수의 합). 앞 괄호가 2ⁿ − 1 이다(머신마다 들르나 · 안 들르나 2ⁿ 에서 아무것도 안 들르는 하나를 뺀다)
  // 수마다 마우스를 올리면 값이 뜬다(2026-12-10 사용자) — 머신 다섯 이상이면 가운데를 줄인다(… 앞 둘 · 끝 하나)
  const hd = n <= 4 ? n : 2, ks = Array.from({ length: n }, (_, i) => i + 1);
  const keptSum: ReactNode[] = [
    <V key="a" x={open ? add(...e.rows.map((r) => r.keptCount)) : named(`Σ (${n} − k + 1)`, BigInt(keptSets))} />,
    <V key="b" x={add(n, bin(n, 2))} />, fmt(keptSets),
  ];
  const goneSum: ReactNode[] = [
    <V key="a" x={open
      ? sub(addGap(ks.map((k) => bin(n, k)), hd, 2n ** BigInt(n) - 1n), addGap(ks.map((k) => n - k + 1), hd, BigInt((n * (n + 1)) / 2)))
      : named(`Σ [C(${n}, k) − (${n} − k + 1)]`, BigInt(goneSets))} />,
    <V key="b" x={sub(sub(pw(2, oldSrcN(e.key, n, e.who)), 1), add(n, bin(n, 2)))} />, <Num key="c" id={e.goneId} />,
  ];
  // 항마다 들르는 머신 수 k 를 단다(2026-12-16 사용자 — (8 × 1) 이 k = 1 의 항인 줄 알게. 괄호는 셈에 필요하지 않고 읽기 좋게 친다)
  const kTerm = (body: ReactNode, k: string, v: number) => named(<span className="pterm">({body})<sub className="muted">{k}</sub></span>, BigInt(v));
  const keptSeqSum: ReactNode[] = [
    <V key="a" x={open
      ? add(...e.rows.map((r) => kTerm(<>{r.keptCount} × {r.orders}</>, `k=${r.size}`, r.keptCount * r.orders)))
      : add(kTerm(<>{n} × 1</>, "k=1", n), kTerm(<><V x={bin(n, 2)} /> × 2</>, "k≥2", pairs * 2))} />,
    fmt(keptSeqs),
  ];
  return (
    <div className="stack">
      <p><b>{e.who} 쪽</b> <span className="muted">머신</span> <Var k={e.key === "c" ? "cc" : "pc"} /> <span className="muted">대</span></p>
      <p><b>들르는 머신 수 k 마다</b></p>
      <div className="scroll">
        <table>
          <thead><tr>
            <th className="n">들르는 머신 수 k</th>
            <th>남기는 모음 · 번호 사이가 비지 않는다</th><th>지우는 모음 · 번호 사이가 빈다</th><th className="n">모음 하나의 Visit Sequence</th>
          </tr></thead>
          <tbody>
            {rows}
            <tr className="sum sep"><td className="n">모음 수</td><td className="f" {...hv(BigInt(keptSets))}><EqLines parts={keptSum} /></td><td className="f" {...hv(BigInt(goneSets))}><EqLines parts={goneSum} /></td><td /></tr>
            <tr className="sum"><td className="n">Visit Sequence 수</td><td className="f" {...hv(BigInt(keptSeqs))}><EqLines parts={keptSeqSum} /></td><td className="f" {...hv(BigInt(goneSeqs))}><EqLines parts={[<V key="a" x={named(<><Num id={e.goneId} /> × <Num id={e.ordersId} /></>, BigInt(goneSeqs))} />, fmt(goneSeqs)]} /></td><td /></tr>
          </tbody>
        </table>
      </div>
      <p className="formula"><span className="muted">줄 하나가 고르는 가짓수</span> <Num id={`s.${e.key}`} /> − <Num id={e.goneId} /> × <Num id={e.ordersId} /> = <span className="muted">남기는 Visit Sequence 수(위 합계 줄 — 값은 한 번만 적는다)</span></p>
    </div>
  );
}

type KLook = "now" | "old";
const K_LOOKS: readonly { id: KLook; label: string }[] = [
  { id: "now", label: "지금 k 표" },
  { id: "old", label: "옛 k 표 (12-09 ~ 12-17)" },
];
function TempKLookPick() {
  const { kLook, setKLook } = useView();
  return (
    <DevOnly><div className="tpick" role="group" aria-label="고를 것(임시)">
      <div className="tpick-g">
        <span className="tpick-q">고를 것(임시) · k 표의 꼴</span>
        <span className="tpick-o">{K_LOOKS.map((x) => <button key={x.id} type="button" className={`mini${kLook === x.id ? " on" : ""}`} aria-pressed={kLook === x.id} onClick={() => setKLook(x.id)}>{x.label}</button>)}</span>
      </div>
    </div></DevOnly>
  );
}
/**
 * 칸 하나의 Visit Sequence 를 들르는 머신 수 k 로 접은 표 — 접은 꼴은 k 를 글자로 둔 행 하나, 펼치면 k 마다 한 행, 그 행을 펼치면 실제 Visit Sequence.
 * `split` 이면 이어진 번호(Apply Order 3)가 칸 안을 가른 대로 남는 것(번호가 이어진 것)과 Filtered Out(번호 사이가 빈 것)을 나란히 둔다(2026-12-18 · 모듈 꼴).
 */
function SeqFold({ n, who, split = false }: { n: number; who: string; split?: boolean }) {
  const { r, kLook } = useView();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ReadonlySet<string>>(new Set());
  const V = useMemo(() => visitSequences(n), [n]);
  const flip = (key: string) => setItems((x) => { const y = new Set(x); if (y.has(key)) y.delete(key); else y.add(key); return y; });
  const toggle = <button type="button" className="mini" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "접기 ▴" : "펼치기 ▾"}</button>;
  const C = (k: number) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return Math.round(v); };
  const LIMIT = 60;
  const joined = (q: number[]) => Math.max(...q) - Math.min(...q) + 1 === q.length;
  const total = perCell(n), keptAll = n * n;
  /** 실제 Visit Sequence 둘과 펼치기 — 펼치면 그 무리의 목록(앞의 LIMIT 가지) */
  const cell = (key: string, vs: VisitSequence[]) => vs.length === 0 ? <span className="muted">없다</span> : (
    <>{vs.length.toLocaleString("en-US")} 가지 · {seqT(vs[0].seq)}{vs[1] && <> · {seqT(vs[1].seq)}</>} <button type="button" className="mini" aria-expanded={items.has(key)} onClick={() => flip(key)}>{items.has(key) ? "접기 ▴" : "펼치기 ▾"}</button></>
  );
  const list = (vs: VisitSequence[]) => <>{vs.slice(0, LIMIT).map((v) => seqT(v.seq)).join(" · ")}{vs.length > LIMIT && <span className="muted"> … 모두 {vs.length.toLocaleString("en-US")} 가지 가운데 앞의 {LIMIT} 가지</span>}</>;
  const cols = split ? 5 : 4;
  const head = <p className="muted small">{who} 쪽 칸 하나가 고르는 Visit Sequence — 모두 {total.toLocaleString("en-US")} 가지{split && <> · Filtered In Visit Sequence {keptAll.toLocaleString("en-US")} · Filtered Out Visit Sequence {(total - keptAll).toLocaleString("en-US")}</>}</p>;
  // (임시) 이어진 번호의 옛 k 표 — 그 걸음의 값 표에서 이 끝의 것
  const sets = split ? r.steps.find((x) => x.rule === "contiguous")?.values : undefined;
  const oldEnd = sets?.kind === "sets" ? sets.ends.find((x) => x.who === who) : undefined;
  if (split && kLook === "old" && oldEnd) return <div className="seqfold"><TempKLookPick /><DevOnly><OldKValues e={oldEnd} /></DevOnly></div>;
  return (
    <div className="seqfold">
      {split && oldEnd && <TempKLookPick />}
      {head}
      <table>
        <thead><tr><th className="n">들르는 머신 수 k</th><th>고르는 머신</th><th>들르는 차례</th>{split ? <><th>Filtered In Visit Sequence <span className="muted thin">번호가 이어진 것</span></th><th className="fo">Filtered Out Visit Sequence <span className="muted thin">번호 사이가 빈 것</span></th></> : <th>Visit Sequence</th>}</tr></thead>
        <tbody>
          {open
            ? Array.from({ length: n }, (_, i) => {
              const k = i + 1, vs = V.filter((v) => v.seq.length === k);
              const kept = split ? vs.filter((v) => joined(v.seq)) : vs, drop = split ? vs.filter((v) => !joined(v.seq)) : [];
              const shown = [...items].filter((x) => x.startsWith(`${k}:`));
              return (
                <Fragment key={k}>
                  <tr>
                    <td className="n">{k}{k === 1 && <> {toggle}</>}</td>
                    <td className="f">C({n}, {k}) = {C(k)} 가지</td>
                    <td>{k === 1 ? "하나" : <span className="lhint" data-hint={ARROW_HINT}>↓ · ↑ 둘</span>}</td>
                    <td className="lines">{cell(`${k}:k`, kept)}</td>
                    {split && <td className="lines fo">{cell(`${k}:d`, drop)}</td>}
                  </tr>
                  {shown.map((key) => <tr key={key} className="items"><td colSpan={cols} className="lines">{key.endsWith(":d") && <span className="muted">Filtered Out Visit Sequence — </span>}{list(key.endsWith(":d") ? drop : kept)}</td></tr>)}
                </Fragment>
              );
            })
            : <tr><td className="n">k <span className="muted small">(1 … {n})</span> {toggle}</td><td>머신 1 … {n} 에서 k 대</td><td>k = 1 이면 하나 · 둘 이상이면 <span className="lhint" data-hint={ARROW_HINT}>↓ · ↑</span></td>
              {split ? <><td className="muted">번호가 이어진 머신을 그 차례로</td><td className="muted fo">번호 사이가 빈 머신을 그 차례로</td></> : <td className="muted">고른 머신을 그 차례로</td>}</tr>}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 후보 모듈 표 옆의 접는 상자 *왜 이 꼴인가* — 우리가 정한 표 꼴의 까닭이라 화면에 둔다(2026-12-17 사용자 — 게임 규칙 · 셈에서 나오는 까닭은 문서에 둔다).
 * 항목에 마우스를 올리거나 초점을 두면 표에서 그 항목이 말하는 자리가 빛난다(같은 날 사용자 — 감싼 `.eswrap` 의 data-hl).
 */
type EndAt = "band" | "frame" | "conds" | "part" | "nums";
const END_WHY: { what: string; at: EndAt; why: string }[] = [
  { what: "줄 수 띠", at: "band", why: "줄 수가 다르면 후보의 행 수가 달라 한 틀에 담을 수 없다. 받은 값만 읽는 규칙(1 · 2)은 줄 수 하나를 통째로 지우고 아래 끝만 둔다 — 위 끝을 두는 규칙이 없어 띠는 가장 적은 줄 수 하나에서 시작하고, 띠의 「한 줄 추가하기」 로 늘린다. 고른 줄 수(칸을 누르거나 늘린 것)로 뒤 걸음을 모두 센다." },
  { what: "틀 — 줄 1 ~ L × 두 끝", at: "frame", why: "후보 하나는 줄마다 두 끝에 Visit Sequence 하나씩이다. 줄마다 고르는 것이 같아 줄을 한 행으로 묶고, 줄마다 하나씩이라는 것은 칩을 포개어 보인다(세 장까지). 규칙 탭은 이 틀을 물려받아 제 모듈을 더하고, 제가 구별하는 줄만큼만 묶음을 푼다." },
  { what: "조건 목록 (오른쪽)", at: "conds", why: "받은 값마다 한 행, 만드는 법 한 행, 적용한 규칙마다 한 행이다. 받은 값은 후보를 거르지 않고 규칙이 읽기만 해서 Filtered Out Set · 남은 수가 없다. 걸음마다 행만 늘며 되풀이되어 오른쪽에 하나만 두고 따라오게 했고, 지금 보고 있는 규칙의 행을 칠한다." },
  { what: "부분형태", at: "part", why: "규칙마다 후보의 어느 자리를 읽나가 다르다. Filtered Out Split Belt Candidate 에서 이 규칙이 어긴 칸이 빨갛다." },
  { what: "Filtered Out Set · 남은 수", at: "nums", why: "수는 식 하나에서 온다. 칸마다의 수는 두지 않는다 — 줄 사이를 읽는 규칙부터 칸마다의 곱이 서지 않는다." },
];
function EndStateWhy({ wrap }: { wrap: RefObject<HTMLDivElement | null> }) {
  // 조건 목록이 오른쪽(화면 전체의 곁)으로 가서, 빛낼 자리를 화면 전체(.cf)에서 고른다
  const on = (at: EndAt | null) => { const el = wrap.current?.closest(".cf"); if (at) el?.setAttribute("data-hl", at); else el?.removeAttribute("data-hl"); };
  return (
    <details className="why-aside">
      <summary>왜 이 꼴인가</summary>
      {END_WHY.map((w) => (
        <div key={w.at} className="wi" tabIndex={0} onMouseEnter={() => on(w.at)} onMouseLeave={() => on(null)} onFocus={() => on(w.at)} onBlur={() => on(null)}>
          <b>{w.what}</b><span>{w.why}</span>
        </div>
      ))}
    </details>
  );
}

const stepValue = (s: FormulaStepData) => formulaValue(s.formula);
/**
 * 식이 두 끝의 인수의 곱이면 끝마다 줄 하나의 인수(거듭제곱의 밑)의 값 — 아니면 null. 원점과 이어진 번호의 인수는 줄 수와 상관없다(make/formula.ts 의 `perLines`).
 * 수를 거듭제곱 꼴로 적을 때 밑을 식에서 읽는다(2026-12-18 사용자 *"경우의 수도 거듭제곱 식으로 표현해주시고"* · 같은 날 이어진 번호 탭에도 *"보이는 모든 경우의수 들을 거듭제곱식으로"*).
 */
function lineBases(s: FormulaStepData): Bases | null {
  const f = s.formula;
  if (f.kind !== "ends") return null;
  const b = (x: Expr) => (x.kind === "pow" ? x.base : x);
  return [b(f.child), b(f.parent)];
}
/** 거듭제곱 꼴의 밑 둘 — 두 끝의 줄 하나의 인수(식) */
type Bases = readonly [Expr, Expr];
/** 식을 기호로 쓴 글 — 출처 글(마우스를 올리면 뜬다)에 쓴다. 수를 넣은 글은 make/formula.ts 의 `exprText` */
function symText(e: Expr, nums: ReadonlyMap<string, FormulaNumber>): string {
  const w = (x: Expr, when: Expr["kind"][]) => (when.includes(x.kind) ? `(${symText(x, nums)})` : symText(x, nums));
  switch (e.kind) {
    case "num": return nums.get(e.id)?.sym ?? e.id;
    case "add": return [symText(e.first, nums), ...e.rest.map((t) => `${t.sign < 0 ? "−" : "+"} ${w(t.e, ["add"])}`)].join(" ");
    case "mul": return e.factors.map((f) => w(f, ["add"])).join(" × ");
    case "pow": return `${w(e.base, ["add", "mul", "pow"])}^${w(e.exp, ["add", "mul", "pow"])}`;
    case "binom": return `C(${symText(e.top, nums)}, ${symText(e.bottom, nums)})`;
    case "fact": return `${w(e.of, ["add", "mul", "pow"])}!`;
  }
}
/**
 * 밑 하나의 출처(2026-12-18 사용자 *"거듭제곱 식에 출처 추가해주세요"*) — 장부의 수면 그 칩(누르면 출처 창), 식이면(이어진 번호의 s − g × 2) 값에 출처 글
 * (기호로 쓴 식 = 수를 넣은 식). 지수의 출처와 같은 갈래다([Src])
 */
function BaseNum({ e, who }: { e: Expr; who: string }) {
  const { nums } = useView();
  if (e.kind === "num") return <Num id={e.id} />;
  return <span className="lhint" data-hint={`${who} 쪽 줄 하나의 인수 — ${symText(e, nums)} = ${exprText(e, nums)}`}>{big(valueOf(e, nums))}</span>;
}
/** (b_c ^ L) × (b_p ^ L) — 그 값이 v 일 때만(아니면 null · 부르는 쪽이 풀어 쓴 수로 둔다). 밑과 지수에 출처를 단다 — 지수는 장부의 L 과 같으면 그 칩 */
function powForm(b: Bases | null | undefined, L: number, v: bigint, nums: ReadonlyMap<string, FormulaNumber>): ReactNode | null {
  if (!b || valueOf(b[0], nums) ** BigInt(L) * valueOf(b[1], nums) ** BigInt(L) !== v) return null;
  const part = (e: Expr, who: string) => <span className="pg">(<BaseNum e={e} who={who} /><Sup single><LSym L={L} /></Sup>)</span>;
  return <span className="pw">{part(b[0], "The child")} × {part(b[1], "The parent")}</span>;
}

/**
 * 옛 *두 끝에서 같은 차례* 를 뜻마다 나눈 세 걸음이 지우는 것(2026-12-10) — 까닭은 make/formula.ts 의 `noOverlapStep` 머리말.
 */
const MEANS: Partial<Record<RuleId, string>> = {
  noOverlap: "한 끝에서 두 줄이 머신 둘 이상을 함께 들르거나, 한 줄의 안쪽 머신(가장 위와 가장 아래 사이)을 다른 줄이 들르는 줄 조합을 지운다. 끝마다 따로 본다.",
  noCross: "두 줄의 위아래가 두 끝에서 서로 뒤집힌 경우를 지운다 — 줄들이 모듈 사이에서 서로 건넌다. 한 끝만 보아서는 뒤집혔는지 알 수 없어 두 끝을 함께 본다.",
  lineNumber: "번호만 바꾸면 같아지는 경우 가운데 위에서부터 번호를 매긴 하나만 남기고 나머지를 지운다.",
};
/** 게임 사실인가의 덧말 — 걸음마다 */
const FACT_NOTE: Partial<Record<RuleId, string>> = {
  noCross: " — 지하벨트로 건널 수 있다",
  lineNumber: " — 번호는 줄을 가리키는 이름일 뿐이라, 번호만 바꾸면 같은 배치다",
};

/** [개발용 — 완성 뒤 삭제: 위의 MEANS · FACT_NOTE 와 함께] 왜 거나 — 설명 문장 대신 이 판에 규칙을 걸어 보인다 */
function WhyPart({ s }: { s: FormulaStepData }) {
  if (s.rule !== "contiguous" && !(s.rule && MEANS[s.rule])) return null;
  const means = s.rule ? MEANS[s.rule] : undefined;
  return (
    <DevOnly><div className="part calc">
      <h4>왜 거나</h4>
      <Vars>
        <span>게임 사실인가</span><span>아니다{s.rule ? FACT_NOTE[s.rule] ?? "" : ""}</span><span>앱의 목적인가</span><span>아니다</span>
        <span>그러면</span><span>옛 셈은 품목의 누적 양을 줄마다 잘라 경우를 만들었고, 이 성질은 그 만드는 법 안에 들어 있었다. 끄고 켜는 규칙이 아니라 작은 공간을 만드는 법이라 늘 건다.</span>
        {means && <><span>지우는 것</span><span>{means}</span></>}
      </Vars>
      <p className="muted small">출처: 용어 사전 §The Interim Rule · 줄 표 결정 기록 2026-11-14(임시 규칙 셋의 출처 — 맡는 머신은 이어진 번호 · 두 끝에서 같은 차례 · 이웃 줄만 머신을 나눔) · 2026-12-07(늘 건다).
        {means && <> 두 끝에서 같은 차례를 뜻마다 셋으로 나눈 것은 2026-12-10(경우의 수 식 계획). 건너지 않는 까닭은 정의 3판 R12 의 까닭이고(AI), 한 끝 안의 겹침을 지우는 까닭은 기록에 없다(조사-방문-순서.md §1).</>}
      </p>
    </div></DevOnly>
  );
}

const setT = (set: number[]) => `{${set.join(", ")}}`;

/** 읽는 값과 지운 값(2026-12-08 · 2026-12-09 조건제시법으로 · k 를 접는다) — 규칙이 경우가 아니라 경우가 가진 값을 지운다는 것을 이 판의 값으로. 수는 식과 같은 칩이라 누르면 출처가 뜬다 */
type TabValues = Exclude<RuleValues, { kind: "sets" } | { kind: "overlap" }>;
/** 탭에 펴 두는 값인가 — 이어진 번호(원소)와 겹치지 않는다(물음 나무 · j · f 표)의 값은 후보 모듈 표의 칩을 누르면 출처 창에 나온다([NumSource] · 2026-12-20 사용자 *"출처 창으로 옮기기"*) */
const tabValues = (v: RuleValues | null): TabValues | null => (!v || v.kind === "sets" || v.kind === "overlap" ? null : v);
function ValuesPart({ v, received }: { v: TabValues; received: bigint }) {
  return (
    <div className="part removed">
      <h4>읽는 값과 지운 값</h4>
      {v.kind === "cross" && <><CrossPairs nc={v.nc} np={v.np} /><CrossValues rows={v.rows} L={v.L} nc={v.nc} np={v.np} mode="count" received={received} /></>}
      {v.kind === "number" && (
        <div className="stack">
          <NumberPairs nc={v.nc} np={v.np} />
          <CrossValues rows={v.rows} L={v.L} nc={v.nc} np={v.np} mode="number" received={received} />
          <p className="legend">번호를 두 끝의 차례대로 매기면 끝마다 줄 1 부터 늘어서 <b>두 끝이 다시 나뉩니다</b>. 그래서 같은 수를 끝마다의 사슬로도 셉니다 — 아래 두 표의 남는 줄 조합을 곱하면 위 표의 번호를 뗀 수와 같습니다.</p>
          {v.ends.map((e) => <ChainValues key={e.key} e={e} L={v.L} />)}
        </div>
      )}
    </div>
  );
}

/** 열고 닫는 열쇠 묶음 — 값 표의 겹을 펴고 접는다. init 은 처음부터 펴 둘 열쇠 */
function useOpenSet(init: readonly string[] = []) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(init));
  const flip = (k: string) => setOpen((x) => { const y = new Set(x); if (y.has(k)) y.delete(k); else y.add(k); return y; });
  return [open, flip] as const;
}

/**
 * 물음 나무(2026-12-11 사용자 *"화면까지 맞추기"* — 공용) — The Interim Rule 넷(이어진 번호 · 한 끝에서 겹치지 않는다 · 두 끝 사이에서 교차하지 않는다 ·
 * 번호만 다른 것은 하나로)이 갈래를 같은 꼴로 보인다. 가지는 물음의 답이고 잎은 갈래 · 판정 · 수다. 같은 물음의 답끼리는 겹치지 않으므로 잎의 수는 더할 수 있다.
 * 판정 셋 — keep 남김 · drop 지움(`broke` 어긋난 구절 — 문장의 AND 에서 어느 항이 깨졌나) · gone 앞 걸음이 이미 지웠다(`by` — 규칙 사이의 AND).
 * 설명 문단은 두지 않는다. The Rule Book 의 같은 그림은 scripts/rule-book-tree.mjs 가 그린다(잎 이름 · 물음 글을 화면과 같게).
 * **판정 나무다**(2026-12-14 사용자 — 대안 가): 물음은 규칙 문장의 구절과 앞 걸음이 지운 것에서만 오고, 잎은 판정이 갈리는 만큼만 둔다. 세는 데 필요한 구분(k · 꼴 · 칸)은
 * 나무 아래 펼침 표로 보낸다 — 표의 칸 이름은 잎 이름과 같게. 물음 글은 규칙 문장의 낱말로 쓰고 셈하는 판정법은 `hint`(마우스를 올리면 뜬다 · useHoverValue 의 data-hint)로 둔다.
 */
type QTree =
  | { ask: ReactNode; hint?: string; answers: readonly { a: ReactNode; then: QTree }[] }
  | { leaf: ReactNode; verdict: "keep" | "drop" | "gone"; broke?: string; by?: string; count?: ReactNode; more?: ReactNode };
function QNode({ t }: { t: QTree }) {
  if ("leaf" in t) {
    const v = t.verdict === "keep" ? "남김" : t.verdict === "drop" ? <>지움{t.broke && <span className="muted"> · 어긋난 구절 「{t.broke}」</span>}</> : `${t.by ?? "앞 걸음이"} 이미 지웠다`;
    return (
      <div className={`qleaf ${t.verdict}`}>
        <div><b>{t.leaf}</b> <span className="small qv">{v}</span></div>
        {(t.count != null || t.more) && <div className="qrow">{t.count != null && <span className="f">{t.count}</span>}{t.more}</div>}
      </div>
    );
  }
  return (
    <div className="qask">
      <div className="qq" {...(t.hint ? { "data-hint": t.hint } : {})}>{t.ask}</div>
      <div className="qbranches">{t.answers.map((b, i) => <div key={i} className="qbranch"><span className="qa">{b.a}</span><QNode t={b.then} /></div>)}</div>
    </div>
  );
}
const QuestionTree = ({ t }: { t: QTree }) => <div className="qtree"><QNode t={t} /></div>;

/**
 * 한 끝에서 겹치지 않는다의 그 끝 값 표(2026-12-10) — 머신 둘 이상을 들르는 줄 수 j 의 행. 받은 꼴의 자리(줄마다 따로)와 이 규칙의 자리(자유 머신 수 f 로 나눈 행의 합)를
 * 나란히 두어 규칙이 무엇만 바꿨나를 보인다. j 행을 펼치면 f 행이, f 행을 펼치면 그 행이 나타내는 줄 조합이 나온다(판정 기준 가). 수는 행의 인수에서 나온다(기준 나).
 * **행에는 식만 적고 값은 합계 줄에서 한 번만 적는다**(2026-12-10 사용자 — 행마다의 값(C(8, 2)⁴ × 8⁰ = 614,656 따위)은 알고 싶지 않은 수다).
 * f 행의 값은 f 표의 *자리의 합* 줄에, j 행의 값은 *남는 줄 조합* 줄에 한 번씩 나온다. 그래서 값만 셈하던 f 표의 *자리* · *남는 줄 조합* 칸은 걷었다 — 식으로는 앞 칸을 되풀이할 뿐이다.
 */
function OverlapValues({ e, L }: { e: OverlapEnd; L: number }) {
  const [open, flip] = useOpenSet();
  const n = e.n, rows: ReactNode[] = [];
  const place = (r: OverlapRow) => r.arrange * r.pairs * r.widths * r.singles;
  for (const x of e.js) {
    const fr = e.rows.filter((r) => r.j === x.j), kj = `j${x.j}`;
    const mine = x.j === 0 ? pw(n, srcL(L)) : named(<span className="muted">f 행의 자리의 합</span>, x.places);
    rows.push(
      <tr key={kj}>
        <td className="n">{x.j}</td>
        <VTd x={bin(L, x.j)} />
        <VTd x={pw(2, srcJ(x.j))} />
        <VTd x={mul(pw(bin(n, 2), srcJ(x.j)), pw(n, srcLJ(L, x.j)))} />
        {fr.length ? <VTd x={mine} /> : <td className="f"><span className="muted">자리 없음</span></td>}
        {fr.length ? <VTd x={mul(bin(L, x.j), pw(2, srcJ(x.j)), mine)} /> : <td className="f"><span className="muted">남지 않는다</span></td>}
        <td>{fr.length > 0 && <button type="button" className="mini" aria-expanded={open.has(kj)} onClick={() => flip(kj)}>{open.has(kj) ? "f 접기 ▴" : "f 로 나누기 ▾"}</button>}</td>
      </tr>,
    );
    if (!open.has(kj)) continue;
    rows.push(
      <tr key={`${kj}.f`} className="items"><td colSpan={7}>
        <table>
          <thead><tr>
            <th className="n">자유 머신 수 f</th><th>놓는 차례 j!</th><th>이웃 자유 머신 쌍 C(f − 1, j)</th><th>폭 C(n − f + j − 1, j − 1)</th>
            <th>머신 하나만 들르는 줄의 자리 f<sup><LSym L={L} /> − <JLetter /></sup></th><th>줄 조합</th>
          </tr></thead>
          <tbody>
            {fr.flatMap((r) => {
              const kf = `${kj}.${r.f}`;
              return [
                <tr key={kf}>
                  <td className="n">{r.f}</td>
                  <VTd x={fact(r.j)} />
                  <VTd x={bin(r.f - 1, r.j)} />
                  {r.j === 0 ? <td className="f"><span className="muted">—</span></td> : <VTd x={bin(n - r.f + r.j - 1, r.j - 1)} />}
                  <VTd x={pw(r.f, srcLJ(L, r.j))} />
                  <td><button type="button" className="mini" aria-expanded={open.has(kf)} onClick={() => flip(kf)}>{open.has(kf) ? "접기 ▴" : "펼치기 ▾"}</button></td>
                </tr>,
                ...(open.has(kf) ? [<tr key={`${kf}.items`} className="items"><td colSpan={6}><OverlapItemsList items={overlapItems(n, L, r, ITEM_LIMIT)} total={r.count / r.orders} /></td></tr>] : []),
              ];
            })}
            <tr className="sum"><td className="n">자리의 합</td><td className="f" colSpan={5} {...hv(x.places)}><EqLines parts={[
              <V key="h" x={named(<span className="muted">f 행마다 네 칸을 곱해 더한다</span>, x.places)} />,
              ...(fr.length > 1 ? [<V key="a" x={add(...fr.map(place))} />] : []),
              <b key="v">{big(x.places)}</b>,
            ]} /></td></tr>
          </tbody>
        </table>
      </td></tr>,
    );
  }
  const freeSum = e.js.reduce((a, x) => a + x.lines * x.orders * x.freePlaces, 0n), keptSum = e.js.reduce((a, x) => a + x.count, 0n);
  // 남는 줄 조합의 항은 j 행의 남는 줄 조합 칸과 같은 식이다(2026-12-16 사용자 — 20,736 대신 C(4, 0) × 2⁰ × 12⁴. 괄호는 셈에 필요하지 않고 읽기 좋게 친다).
  // j ≥ 1 의 셋째 인수는 f 행의 자리의 합이라 닫힌 꼴이 없어 그 값을 적는다. 자리가 없는 j 는 0
  const keptTerm = (x: OverlapEnd["js"][number]) => x.count === 0n ? 0
    : named(<span className="pterm">(<V x={mul(bin(L, x.j), pw(2, srcJ(x.j)), x.j === 0 ? pw(n, srcL(L)) : x.places)} />)</span>, x.count);
  return (
    <div className="stack">
      <p><b>{e.who} 쪽</b> <span className="muted">머신</span> <Var k={e.key === "c" ? "cc" : "pc"} /> <span className="muted">대 · The Belt Line</span> <Var k="L" /></p>
      <OverlapPairs e={e} />
      <p><b>남는 줄 조합의 수 — 줄 {L} 개를 함께 센다</b></p>
      <div className="scroll">
        <table>
          <thead><tr>
            <th className="n">머신 둘 이상을 들르는 줄 수 j</th><th>어느 줄인가</th><th>들르는 쪽</th>
            <th>자리 · 받은 꼴(줄마다 따로)</th><th>자리 · 이 규칙(자유 머신 수 f 로 나눔)</th><th>남는 줄 조합</th><th>f 행</th>
          </tr></thead>
          <tbody>
            {rows}
            <tr className="sum sep"><td className="n">받은 줄 조합</td><td className="f" colSpan={6} {...hv(freeSum)}><EqLines parts={[<V key="b" x={pw(add(n, mul(2, bin(n, 2))), srcL(L))} />, <V key="s" x={pw(n * n, srcL(L))} />, big(freeSum)]} /></td></tr>
            <tr className="sum"><td className="n">남는 줄 조합</td><td className="f" colSpan={6} {...hv(keptSum)}><EqLines parts={[<V key="a" x={add(...e.js.map(keptTerm))} />, <b key="v">{big(keptSum)}</b>]} /></td></tr>
          </tbody>
        </table>
      </div>
      <p className="formula"><span className="muted">지운 줄 조합 = 받은 줄 조합 − 남는 줄 조합</span> = <b>{big(freeSum - keptSum)}</b></p>
    </div>
  );
}

/** 펼친 줄 조합 — 자유 머신 · 머신 둘 이상을 들르는 줄 · 줄마다 Visit Sequence. 들르는 쪽은 번호가 커지는 쪽만 */
function OverlapItemsList({ items, total }: { items: OverlapItem[]; total: bigint }) {
  return (
    <div className="stack">
      {items.map((it, i) => (
        <div key={i} className="vals">
          <span className="muted small">자유 머신</span><span className="opt">{setT(it.free)}</span>
          <span className="muted small">{it.lines.length ? `여러 머신: 줄 ${it.lines.join(" · ")}` : "여러 머신: 없음"}</span>
          <span className="muted">→</span>
          {it.seqs.map((q, b) => <span key={b} className="opt">{seqT(q)}</span>)}
        </div>
      ))}
      <p className="muted small">{total > BigInt(items.length) ? `… 모두 ${big(total)} 가지 가운데 앞의 ${items.length} 가지` : `모두 ${big(total)} 가지`}</p>
    </div>
  );
}

/**
 * 두 줄의 관계의 이름(2026-12-11 사용자 *"화면까지 맞추기"* — 갈래를 물음 나무로). 까닭 · 기록된 판은 화면에 두지 않는다(같은 날 — 사용자가 보는 화면이다).
 * 이름 · 물음 글은 The Rule Book §4.3 과 같다. *함께 없음* 은 함께 들르는 머신이 없는 짝이라 규칙 4 의 나무에는 없고(그 규칙의 대상이 아니다), 번호만 다른 것은 하나로의 표가 쓴다.
 */
const PAIR_RELS: readonly { rel: PairRelation; name: string }[] = [
  { rel: "apart", name: "함께 없음" },
  { rel: "touch", name: "경계 하나" },
  { rel: "inside", name: "안쪽" },
  { rel: "share", name: "둘 이상" },
];
/** 구간 하나 — [5] · [5, 6] · [3, …, 8] */
const spanT = ([a, z]: readonly [number, number]) => (a === z ? `[${a}]` : z === a + 1 ? `[${a}, ${z}]` : `[${a}, …, ${z}]`);
/**
 * 관계마다 나눠 적은 집합 다섯([PAIR_FORMS])을 적는 법(2026-12-16 사용자 — 접힌 꼴은 조건제시법 하나: 글자와 범위 · 원소의 꼴 · 조건 · 원소 수의 식. 펼치면 글자에 값을 넣은 것이 행마다, 다시 펼치면 원소나열법으로 실제 놓임).
 * 구간은 [가장 위, …, 가장 아래] 이고 글자는 기계 번호다. 펼치는 글자의 이름은 칸 머리와, 잎에서는 마우스를 올리면 뜨는 덧말에 둔다.
 */
const FORM_TEXT: Record<PairFormId, { sub?: string; letterName: string; roles: string; spans: (v: string) => string; cond?: (v: string) => string; count: (n: number, v: number | string) => D }> = {
  apart: { letterName: "위 줄이 끝나는 기계 B", roles: "위 줄 · 아래 줄", spans: (v) => `[N, …, ${v}] · [P, …, Q]`, cond: (v) => `${v} < P`, count: (n, v) => mul(v, bin(sgn([1, n], [-1, v], [1, 1]), 2)) },
  touch: { letterName: "같이 맡는 기계 M", roles: "위 줄 · 아래 줄", spans: (v) => `[N, …, ${v}] · [${v}, …, P]`, count: (n, v) => mul(v, sgn([1, n], [-1, v], [1, 1])) },
  inside: { letterName: "같이 맡는 기계 M", roles: "바깥 줄 · 안쪽 줄", spans: (v) => `[N, …, P] · [${v}]`, cond: (v) => `N < ${v} < P`, count: (n, v) => mul(sgn([1, v], [-1, 1]), sgn([1, n], [-1, v])) },
  cross: { sub: "엇갈림", letterName: "같이 맡기 시작하는 기계 S", roles: "위 줄 · 아래 줄", spans: (v) => `[N, …, T] · [${v}, …, Q]`, cond: (v) => `N < ${v} < T < Q`, count: (n, v) => mul(sgn([1, v], [-1, 1]), bin(sgn([1, n], [-1, v]), 2)) },
  nest: { sub: "품음", letterName: "같이 맡기 시작하는 기계 S", roles: "바깥 줄 · 안쪽 줄", spans: (v) => `[N, …, Q] · [${v}, …, T]`, cond: (v) => `N ≤ ${v} < T ≤ Q`, count: (n, v) => mul(v, bin(sgn([1, n], [-1, v], [1, 1]), 2)) },
};

/**
 * 한 끝에서 겹치지 않는다가 읽는 값 — 두 줄 사이의 관계 넷(2026-12-10 사용자 *"네, 지어 주세요"* — 질문 2: 오래된 규칙을 의심하고 걷거나 고칠 수 있게).
 * 나무는 함께 들르는 머신에서 출발한다(2026-12-20 사용자) — 그 머신이 없는 짝은 이 규칙의 대상이 아니라 나무에 없고, 물음은 하나, 잎은 판정이 갈리는 만큼 둘이다.
 * 앞 규칙(이어진 번호)을 건 뒤라 이 물음 하나가 규칙 문장의 두 구절(많아야 하나 · 두 줄 모두의 가장 위나 가장 아래)과 같다(The Rule Book 4.3).
 * 잎에는 그 관계의 놓임을 조건제시법으로 적는다(2026-12-16 사용자 — 경우 전체가 몇인가를 앞세우지 않는다. 걸음 3 의 k 행처럼 접힌 꼴은 조건제시법, 펼치면 글자 값마다 한 행, 다시 펼치면 원소나열법으로 실제 놓임).
 * 펼치는 글자는 두 줄이 같이 맡는 기계에서 고른다(규칙의 물음이 읽는 값). 옛 꼴 열넷의 표와 짝 수의 합계 표는 걷었다 — 그 수는 식이 쓰지 않는 *모든 짝의 수* 였다.
 * 행에는 식만 적고 값은 마우스를 올리면 뜬다(2026-12-10 사용자). 설명 문단은 두지 않는다(2026-12-11 사용자).
 * 줄 L 개의 남는 수는 짝 수의 곱이 아니다(짝이 줄을 함께 쓴다) — 그 수는 아래 j · f 표가 센다. *모든 짝이 남김인 조합 = 그 표의 수* 는 시험이 잰다(formula.test.ts).
 */
function OverlapPairs({ e }: { e: OverlapEnd }) {
  const [open, flip] = useOpenSet();
  const n = e.n;
  const range = (f: (typeof PAIR_FORMS)[number]) => { const hi = f.hi(n); return hi < f.lo ? null : hi === f.lo ? `= ${hi}` : `(${f.lo} … ${hi})`; };
  const formLine = (f: (typeof PAIR_FORMS)[number]) => {
    const T = FORM_TEXT[f.id], r = range(f), sub = PAIR_KEPT[f.rel] ? undefined : T.sub ?? relName(f.rel);
    return (
      <span key={f.id} className="qform">
        <span className="qfl">
          {sub && <span className="muted small">{sub}</span>}
          <span className="lhint" data-hint={T.letterName}>{f.letter} {r ?? ""}</span>
          <span>{T.spans(f.letter)}</span>
          {T.cond && <span className="muted small">{T.cond(f.letter)}</span>}
        </span>
        <span className="qfl">
          <span><V x={T.count(n, f.letter)} /> 개</span>
          {r === null
            ? <span className="muted small">머신 {n} 대에는 없다</span>
            : <button type="button" className="mini" aria-expanded={open.has(f.id)} onClick={() => flip(f.id)}>{open.has(f.id) ? "접기 ▴" : "펼치기 ▾"}</button>}
        </span>
      </span>
    );
  };
  const leaf = (...rels: PairRelation[]): QTree => ({
    leaf: rels.map(relName).join(" · "), verdict: PAIR_KEPT[rels[0]] ? "keep" : "drop",
    count: <span className="qforms">{PAIR_FORMS.filter((f) => rels.includes(f.rel)).map(formLine)}</span>,
  });
  const tree: QTree = {
    ask: "함께 들르는 머신이 한 줄의 가장 아래이고 다른 줄의 가장 위인가",
    answers: [{ a: "예", then: leaf("touch") }, { a: "아니오", then: leaf("inside", "share") }],
  };
  const tables = PAIR_FORMS.filter((f) => open.has(f.id) && range(f) !== null).map((f) => {
    const T = FORM_TEXT[f.id], name = PAIR_RELS.find((x) => x.rel === f.rel)!.name;
    const vs = Array.from({ length: f.hi(n) - f.lo + 1 }, (_, i) => f.lo + i);
    return (
      <div key={f.id} className="stack">
        <p><b>{name}{T.sub ? ` · ${T.sub}` : ""}</b> <span className="muted">· {T.letterName} 마다</span></p>
        <div className="scroll fit">
          <table>
            <thead><tr><th className="n">{T.letterName}</th><th>{T.roles}</th><th>놓임의 수</th><th>놓임</th></tr></thead>
            <tbody>
              {vs.flatMap((v) => {
                const kv = `${f.id}.${v}`;
                return [
                  <tr key={kv}>
                    <td className="n">{v}</td>
                    <td><code>{T.spans(String(v))}</code>{T.cond && <> <span className="muted small">{T.cond(String(v))}</span></>}</td>
                    <VTd x={T.count(n, v)} />
                    <td><button type="button" className="mini" aria-expanded={open.has(kv)} onClick={() => flip(kv)}>{open.has(kv) ? "접기 ▴" : "펼치기 ▾"}</button></td>
                  </tr>,
                  ...(open.has(kv) ? [<tr key={`${kv}.items`} className="items"><td colSpan={4}><FormItemsList id={f.id} n={n} v={v} /></td></tr>] : []),
                ];
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  });
  return (
    <div className="stack">
      <p><b>두 줄 사이 — 읽는 값과 판정</b></p>
      <QuestionTree t={tree} />
      {tables}
    </div>
  );
}

/** 관계 하나의 조건제시법에 글자 값을 넣은 실제 놓임 — 위 줄(바깥 줄) · 아래 줄(안쪽 줄)의 구간 */
function FormItemsList({ id, n, v }: { id: PairFormId; n: number; v: number }) {
  const items = pairFormItems(id, n, v, ITEM_LIMIT), total = pairFormCount(id, n, v);
  return (
    <div className="stack">
      <div className="vals">{items.map(([a, b], i) => <span key={i} className="opt">{spanT(a)} · {spanT(b)}</span>)}</div>
      <p className="muted small">{total > BigInt(items.length) ? `… 모두 ${big(total)} 가지 가운데 앞의 ${items.length} 가지` : `모두 ${big(total)} 가지`}</p>
    </div>
  );
}

/**
 * 두 끝 사이에서 교차하지 않는다가 읽는 값 — 두 줄 사이의 관계를 판정 나무로(2026-12-14 사용자 — 대안 가: 물음은 규칙 문장의 구절과 앞 걸음이 지운 것에서만,
 * 세는 구분은 잎을 펼친 표로). 물음 둘 — 앞 걸음(한 끝에서 겹치지 않는다)이 지운 *한 끝에서라도 두 줄이 겹치는가* 와 규칙 문장의 *두 줄의 위아래가
 * 두 끝에서 뒤집히는가*(2026-12-20 문장을 바꾸며 함께). 잎은 판정마다 하나(겹침 · 교차 없음 · 교차)이고, 잎의 값은 잎에 한 번 적는다.
 * 펼침 표 둘 — 받은 짝을 끝마다 늘어놓는 차례의 가짓수(0 · 1 · 2)로 가른 c₀ · c₁ · c₂(The parent 는 p₀ · p₁ · p₂)와, 교차 없음을 같은 차례 · 한 끝만 정해짐 · 같은 칸으로
 * 가른 표(칸의 합이 잎의 수). 잎의 짝 수는 두 끝의 곱이다([crossPairs] · 시험이 늘어놓아 잰다). c₁ 은 줄 a 가 앞인 한 방향만 센다(줄 b 가 앞도 같은 수라 2 가 붙는다).
 * c 의 식은 한 끝에서 겹치지 않는다의 꼴([PAIR_SHAPES])을 쓰는 머신 수 k 로 모은 것이다. 물음 글 · hint · 잎 이름은 The Rule Book §5.3 의 나무와 같다
 * (scripts/rule-book-trees/noCross.json). 설명 문단은 두지 않는다.
 */
const CROSS_Q1 = "한 끝에서라도 두 줄이 겹치는가";
const CROSS_Q1_HINT = "끝마다 두 줄이 함께 들르는 머신이 2 대 이상이거나, 1 대인데 그 머신이 두 줄 모두의 가장 위나 가장 아래가 아니면 겹친다. 겹치는 끝에서는 두 줄을 어느 차례로도 위에서부터 늘어놓을 수 없다.";
const CROSS_Q2 = "두 줄의 위아래가 두 끝에서 뒤집히는가";
const CROSS_Q2_HINT = "한 끝에서는 줄 a 가 위이고 다른 끝에서는 줄 b 가 위면 예다. 위: 가장 위 머신도 가장 아래 머신도 더 아래에 있지 않고, 하나는 더 위에 있다. 같은 머신 하나에만 둘 다 서는 끝에는 위아래가 없다.";
function CrossPairs({ nc, np }: { nc: number; np: number }) {
  const [open, flip] = useOpenSet();
  const cp = crossPairs(nc, np);
  type W = (s: PairShape) => bigint;
  type DX = ReturnType<typeof add>;
  const W_: readonly W[] = [
    (s) => (PAIR_KEPT[s.rel] ? 0n : s.swaps), // 0 가지 — 겹친다
    (s) => (PAIR_KEPT[s.rel] && !isFreeShape(s) ? 1n : 0n), // 1 가지 · 줄 a 가 앞 — 남기는 꼴은 바꾼 꼴이 따로라 한 꼴이 한 방향
    (s) => (isFreeShape(s) ? 1n : 0n), // 2 가지 — 같은 머신 하나에 둘 다
  ];
  /** 한 끝의 식 — 꼴마다의 C(n, k) 를 k 로 모은다(k = 1 은 n) */
  const endD = (n: number, w: W) => {
    const by = new Map<number, bigint>();
    for (const s of PAIR_SHAPES) { const x = w(s); if (x) by.set(s.k, (by.get(s.k) ?? 0n) + x); }
    return add(...[...by].sort(([a], [b]) => a - b).map(([k, c]) => { const t = k === 1 ? n : bin(n, k); return c === 1n ? t : mul(c, t); }));
  };
  const S = (e: "c" | "p", i: 0 | 1 | 2) => {
    const end = e === "c" ? cp.c : cp.p;
    return named(<i>{e}<sub>{i}</sub></i>, i === 0 ? end.none : i === 1 ? end.ahead : end.free);
  };
  const [c0, c1, c2, p0, p1, p2] = [S("c", 0), S("c", 1), S("c", 2), S("p", 0), S("p", 1), S("p", 2)];
  const keep = cp.same + cp.oneEnd + cp.cell;
  const parts = { same: mul(2, c1, p1), oneEnd: add(mul(2, c1, p2), mul(2, c2, p1)), cell: mul(c2, p2) };
  const count = (x: DX, v: bigint) => <>짝 <V x={x} /> = <b>{big(v)}</b></>;
  const toggle = (k: string, label: string) => <button type="button" className="mini" aria-expanded={open.has(k)} onClick={() => flip(k)}>{open.has(k) ? "접기 ▴" : `${label} ▾`}</button>;
  const tree: QTree = {
    ask: CROSS_Q1, hint: CROSS_Q1_HINT,
    answers: [
      { a: "예", then: { leaf: "겹침", verdict: "gone", by: "한 끝에서 겹치지 않는다가", count: count(add(mul(c0, add(p0, mul(2, p1), p2)), mul(add(mul(2, c1), c2), p0)), cp.gone) } },
      { a: "아니오", then: { ask: CROSS_Q2, hint: CROSS_Q2_HINT, answers: [
        { a: "예", then: { leaf: "교차", verdict: "drop", broke: "뒤집히지 않는다", count: count(mul(2, c1, p1), cp.cross) } },
        { a: "아니오", then: { leaf: "교차 없음", verdict: "keep", count: count(add(mul(2, c1, p1), mul(2, c1, p2), mul(2, c2, p1), mul(c2, p2)), keep), more: toggle("keep", "펼치기") } },
      ] } },
    ],
  };
  const ROWS = ["0 가지 — 겹친다", "1 가지 — 줄 a 가 앞 (줄 b 가 앞도 같은 수)", "2 가지 — 같은 머신 하나에 둘 다 선다"] as const;
  const total = cp.gone + keep + cp.cross;
  return (
    <div className="stack">
      <p><b>두 줄 사이 — 읽는 값과 판정</b></p>
      <QuestionTree t={tree} />
      {open.has("keep") && (
        <div className="scroll fit">
          <table>
            <thead><tr><th>교차 없음 · 펼침</th><th>끝마다 늘어놓는 차례</th><th>짝</th></tr></thead>
            <tbody>
              <tr><td><b>같은 차례</b></td><td>두 끝 다 1 가지이고 같은 차례</td><VTd x={parts.same} /></tr>
              <tr><td><b>한 끝만 정해짐</b></td><td>한 끝은 1 가지 · 다른 끝은 2 가지</td><VTd x={parts.oneEnd} /></tr>
              <tr><td><b>같은 칸</b></td><td>두 끝 다 2 가지</td><VTd x={parts.cell} /></tr>
              <tr className="sum"><td className="n">교차 없음</td><td className="f" colSpan={2} {...hv(keep)}><V x={add(named("같은 차례", cp.same), named("한 끝만 정해짐", cp.oneEnd), named("같은 칸", cp.cell))} /></td></tr>
            </tbody>
          </table>
        </div>
      )}
      <div className="scroll fit">
        <table>
          <tbody>
            <tr className="sum"><td className="n">받은 짝</td><td className="f" {...hv(total)}><EqLines parts={[
              <V key="l" x={add(named("겹침", cp.gone), named("교차 없음", keep), named("교차", cp.cross))} />,
              <V key="b" x={mul(pw(bin(nc + 1, 2), TWO_LINES()), pw(bin(np + 1, 2), TWO_LINES()))} />,
              <b key="v">{big(total)}</b>,
            ]} /></td><td>{toggle("ends", "끝마다 나누기")}</td></tr>
          </tbody>
        </table>
      </div>
      {open.has("ends") && (
        <div className="scroll fit">
          <table>
            <thead><tr><th>그 끝에서 두 줄을 늘어놓는 차례</th><th>The child 쪽 <span className="muted">머신 <Var k="cc" /> 대</span></th><th>The parent 쪽 <span className="muted">머신 <Var k="pc" /> 대</span></th></tr></thead>
            <tbody>
              {ROWS.map((name, i) => (
                <tr key={i}>
                  <td>{name}</td>
                  <td className="f"><V x={S("c", i as 0 | 1 | 2)} /> = <V x={endD(nc, W_[i])} /></td>
                  <td className="f"><V x={S("p", i as 0 | 1 | 2)} /> = <V x={endD(np, W_[i])} /></td>
                </tr>
              ))}
              <tr className="sum"><td className="n">받은 짝(한 끝)</td>
                <td className="f"><V x={add(c0, mul(2, c1), c2)} /> = <V x={pw(bin(nc + 1, 2), TWO_LINES())} /></td>
                <td className="f"><V x={add(p0, mul(2, p1), p2)} /> = <V x={pw(bin(np + 1, 2), TWO_LINES())} /></td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * 번호만 다른 것은 하나로가 읽는 값 — 두 줄의 두 끝 높이. **판정 나무**(2026-12-14 사용자 — 대안 가 · 12-11 의 잎 아홉을 걷었다).
 * 물음 둘: 앞 걸음이 지운 것(두 줄의 위아래가 두 끝에서 뒤집히는가 — 예는 교차, 걸음 5 가 지웠다) · 규칙 문장의 구절(위에서부터 번호를 매긴 것인가).
 * 잎은 판정이 갈리는 셋(번호가 위에서부터 · 번호가 거꾸로 · 교차)이고 값은 잎에 한 번 적는다. 세는 구분(두 끝 높이의 아홉 칸)은 나무 아래 펼침 표로 보낸다 —
 * 칸에 그 칸이 든 잎 이름, 합 줄이 잎마다 칸을 더한다. 한 끝에서 줄 1 이 위인 짝 c₁ = C(n + 3, 4) − n = 3C(n, 2) + 3C(n, 3) + C(n, 4)(걸음 5 의 c₁ 과 같은 수 · 줄 2 가 위도 같은 수) ·
 * 같은 머신 하나인 짝 c₂ = n(The parent 는 p₁ · p₂). 칸의 짝 수는 두 끝의 곱이다. 짝은 들르는 쪽을 뺀 구간 짝(걸음 4 의 짝과 같은 단위).
 * 물음 글 · hint · 잎 이름은 The Rule Book §6.3 의 나무(scripts/rule-book-trees/lineNumber.json)와 같다. 설명 문단은 두지 않는다.
 */
type Height = 0 | 1 | 2; // 줄 1 이 위 · 같은 머신 하나 · 줄 2 가 위
type Verdict = "keep" | "drop" | "gone";
const HEIGHTS: readonly Height[] = [0, 1, 2];
const HEIGHT_A = ["줄 1 이 위", "같은 머신 하나", "줄 2 가 위"] as const;
/** 칸의 판정 — [The child 끝의 높이][The parent 끝의 높이] */
const NUMBER_CELL: readonly (readonly Verdict[])[] = [
  ["keep", "keep", "gone"],
  ["keep", "keep", "drop"],
  ["gone", "drop", "drop"],
];
const NUMBER_LEAF: Record<Verdict, string> = { keep: "번호가 위에서부터", drop: "번호가 거꾸로", gone: "교차" };
const NUMBER_HINT = {
  cross: "예 ⟺ 한 끝은 줄 1 이 위(b₁ ≤ t₂ 만 선다), 다른 끝은 줄 2 가 위(b₂ ≤ t₁ 만 선다)",
  top: "끝마다 b₁ ≤ t₂. 줄 1 의 가장 아래 머신이 줄 2 의 가장 위 머신보다 아래에 있지 않다(줄 1 이 위이거나 같은 머신 하나)",
};
function NumberPairs({ nc, np }: { nc: number; np: number }) {
  const [open, setOpen] = useState(false);
  const c4 = (n: number) => (BigInt(n + 3) * BigInt(n + 2) * BigInt(n + 1) * BigInt(n)) / 24n;
  const upD = (n: number) => add(mul(3, bin(n, 2)), mul(3, bin(n, 3)), bin(n, 4));
  const cv = [c4(nc) - BigInt(nc), BigInt(nc)], pv = [c4(np) - BigInt(np), BigInt(np)];
  const c = [named(<i>c<sub>1</sub></i>, cv[0]), named(<i>c<sub>2</sub></i>, cv[1])];
  const p = [named(<i>p<sub>1</sub></i>, pv[0]), named(<i>p<sub>2</sub></i>, pv[1])];
  const ix = (h: Height) => (h === 1 ? 1 : 0); // 줄 2 가 위는 줄 1 이 위와 같은 수
  const cellD = (hc: Height, hp: Height) => mul(c[ix(hc)], p[ix(hp)]);
  const cellsOf = (v: Verdict) => HEIGHTS.flatMap((hc) => HEIGHTS.filter((hp) => NUMBER_CELL[hc][hp] === v).map((hp) => [hc, hp] as const));
  const sumOf = (v: Verdict) => cellsOf(v).reduce((s, [hc, hp]) => s + cv[ix(hc)] * pv[ix(hp)], 0n);
  /** 잎의 수 — 식과 값(값은 여기 한 번) */
  const count = (v: Verdict, x: Parameters<typeof V>[0]["x"]) => <>짝 <V x={x} /> = <b>{big(sumOf(v))}</b></>;
  const tree: QTree = { // 줄바꿈 자리도 문서 나무(lineNumber.json 의 \n)와 같다
    ask: <>두 줄의 위아래가<br />두 끝에서 뒤집히는가</>, hint: NUMBER_HINT.cross,
    answers: [
      { a: "예", then: { leaf: NUMBER_LEAF.gone, verdict: "gone", by: "걸음 5 가", count: count("gone", mul(2, c[0], p[0])) } },
      { a: "아니오", then: { ask: <>위에서부터 번호를<br />매긴 것인가</>, hint: NUMBER_HINT.top, answers: [
        { a: "예", then: { leaf: NUMBER_LEAF.keep, verdict: "keep", count: count("keep", add(...cellsOf("keep").map(([hc, hp]) => cellD(hc, hp)))) } },
        { a: "아니오", then: { leaf: NUMBER_LEAF.drop, verdict: "drop", broke: "위에서부터 번호를 매긴 것", count: count("drop", add(...cellsOf("drop").map(([hc, hp]) => cellD(hc, hp)))) } },
      ] } },
    ],
  };
  /** 높이 머리 — 줄 2 가 위는 줄 1 이 위와 같은 이름(c₁ · p₁)만, 줄 1 이 위에 식 */
  const head = (h: Height, x: typeof c, n: number) => (
    <>{HEIGHT_A[h]} <span className="f"><V x={x[ix(h)]} />{h === 0 && <> = <V x={upD(n)} /></>}{h === 1 && <> = {n}</>}</span></>
  );
  return (
    <div className="stack">
      <p><b>두 줄 사이 — 읽는 값과 판정</b></p>
      <QuestionTree t={tree} />
      <p><b>두 끝의 높이 칸마다</b> <button type="button" className="mini" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "접기 ▴" : "펼치기 ▾"}</button></p>
      {open && (
        <div className="scroll fit">
          <table>
            <thead><tr>
              <th>The child ↓ <span className="muted">머신 <Var k="cc" /> 대</span> · The parent → <span className="muted">머신 <Var k="pc" /> 대</span></th>
              {HEIGHTS.map((hp) => <th key={hp}>{head(hp, p, np)}</th>)}
            </tr></thead>
            <tbody>
              {HEIGHTS.map((hc) => (
                <tr key={hc}>
                  <td>{head(hc, c, nc)}</td>
                  {HEIGHTS.map((hp) => {
                    const v = NUMBER_CELL[hc][hp];
                    return <td key={hp}><div className={`qleaf ${v}`}><b>{NUMBER_LEAF[v]}</b><span className="f"><V x={cellD(hc, hp)} /></span></div></td>;
                  })}
                </tr>
              ))}
              {(["keep", "drop", "gone"] as const).map((v) => (
                <tr key={v} className="sum"><td className="n">합 · {NUMBER_LEAF[v]}</td><td colSpan={3} className="f" {...hv(sumOf(v))}><V x={add(...cellsOf(v).map(([hc, hp]) => cellD(hc, hp)))} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** 값 표의 행을 겹마다 묶는다 — 처음 나온 차례를 지킨다 */
function groupRows(rs: readonly CrossRow[], key: (r: CrossRow) => string): CrossRow[][] {
  const m = new Map<string, CrossRow[]>();
  for (const r of rs) m.set(key(r), [...(m.get(key(r)) ?? []), r]);
  return [...m.values()];
}

/**
 * 두 끝 사이에서 교차하지 않는다 · 번호만 다른 것은 하나로의 값 표(2026-12-10) — 두 끝을 함께 센 행([CrossRow])을 겹으로 접었다:
 * 줄 종류(x, y, z) → 칸 수 u → 이웃 칸 쌍 a → 같은 쌍 e. 겹마다 그 겹이 곱하는 인수를 식으로만 적고(마지막 인수는 *안쪽 겹 행의 합*), 맨 안쪽 행을 펼치면 그 행이 나타내는 경우
 * (줄마다 두 끝의 Visit Sequence)가 나온다(판정 기준 가). 수는 겹의 인수를 곱해 나온다(기준 나).
 * **값은 한 번만 적는다**(2026-12-10 사용자 — 모든 규칙): 행에는 식만, 안쪽 겹 행의 값은 그 겹을 펼친 끝의 *행의 합* 줄에, 줄 종류 행의 값은 맨 아래 합계 줄에만.
 * `mode` — *count* 는 번호 붙인 수(교차하지 않는다), *number* 는 번호를 뗀 수(번호만 다른 것은 하나로 · 번호를 붙이는 인수 둘이 노란 바탕 · 펼치면 번호를 뗀 배치).
 */
function CrossValues({ rows, L, nc, np, mode, received }: { rows: CrossRow[]; L: number; nc: number; np: number; mode: "count" | "number"; received: bigint }) {
  const [open, flip] = useOpenSet();
  const labels = mode === "count" ? "count" : "layouts";
  const toggle = (k: string) => <button type="button" className="mini" aria-expanded={open.has(k)} onClick={() => flip(k)}>{open.has(k) ? "접기 ▴" : "펼치기 ▾"}</button>;
  // 겹마다 안쪽 Σ 의 값 — 행에 적지 않고 합 줄에서만 쓴다
  const eVal = (r: CrossRow) => r.ties * r.childPlaces * r.parentPlaces;
  const eSum = (ra: readonly CrossRow[]) => ra.reduce((v, r) => v + eVal(r), 0n);
  const aVal = (ra: readonly CrossRow[]) => ra[0].slots * eSum(ra);
  const aSum = (ru: readonly CrossRow[]) => groupRows(ru, (r) => String(r.a)).reduce((v, ra) => v + aVal(ra), 0n);
  const uVal = (ru: readonly CrossRow[]) => (labels === "count" ? ru[0].cells : ru[0].sizes) * aSum(ru);
  const kindVal = (rs: readonly CrossRow[]) => rs.reduce((v, r) => v + r[labels], 0n);
  /** 겹을 펼친 끝의 합 줄 — 값이 둘 이상이면 더하는 꼴도 */
  const sumRow = (key: string, lv: string, name: string, hint: string, vals: bigint[]) => {
    const total = vals.reduce((v, x) => v + x, 0n);
    return (
      <tr key={key} className={`sum ${lv}`}><td className="n">{name}</td><td className="f" {...hv(total)}><EqLines parts={[
        <V key="h" x={named(<span className="muted">{hint}</span>, total)} />,
        ...(vals.length > 1 ? [<V key="a" x={add(...vals)} />] : []),
        <b key="v">{big(total)}</b>,
      ]} /></td></tr>
    );
  };
  /** 안쪽 겹 행의 합을 곱하는 줄 — 값은 그 합 */
  const inner = (s: string, v: bigint) => <span className="eqline muted" {...hv(v)}>× {s}</span>;
  const none = <span className="muted">칸 없음</span>;
  const kinds = groupRows(rows, (r) => `${r.x}.${r.y}.${r.z}`);
  const out: ReactNode[] = [];
  for (const rs of kinds) {
    const { x, y, z, s, t } = rs[0], k1 = `${x}.${y}.${z}`;
    const counted = mul(bin(L, x), bin(L - x, y), bin(L - x - y, z), fact(t));
    const word = mul(bin(t, x), bin(t - x, y));
    const us = groupRows(rs, (r) => String(r.u));
    out.push(
      <tr key={k1} className="lv1">
        <td>{toggle(k1)} <b>줄 종류</b> 두 끝 다 여럿 {x} · The child 쪽만 {y} · The parent 쪽만 {z} · 점 {s}</td>
        <td className="f" {...hv(kindVal(rs))}><span className="eqlines">
          {mode === "count" ? <span className="eqline"><V x={lab("종류 × 차례", counted)} /></span> : <span className="eqline" {...hv(rs[0].words)}><V x={lab("종류 × 차례", counted)} /> → 종류의 차례 <span className="term changed"><V x={word} /></span></span>}
          <span className="eqline"><V x={lab("× 들르는 쪽", pw(2, add(src(x + y, "The child 쪽 머신 둘 이상을 들르는 줄 수 x + y", `nx.mc.${x}.${y}`), src(x + z, "The parent 쪽 머신 둘 이상을 들르는 줄 수 x + z", `nx.mp.${x}.${z}`))))} /></span>
          {inner("칸 수 u 행의 합", us.reduce((v, ru) => v + uVal(ru), 0n))}
        </span></td>
      </tr>,
    );
    if (!open.has(k1)) continue;
    for (const ru of us) {
      const { u } = ru[0], k2 = `${k1}.${u}`;
      const cells = lab("점 줄을 칸에 나누기", named(u === 0 ? none : `T(${s}, ${u})`, ru[0].cells));
      const sizes = u === 0 ? named(none, ru[0].sizes) : bin(s - 1, u - 1);
      out.push(
        <tr key={k2} className="lv2">
          <td>{toggle(k2)} <b>칸 수</b> u = {u}</td>
          <td className="f" {...hv(uVal(ru))}><span className="eqlines">
            {mode === "count" ? <span className="eqline"><V x={cells} /></span> : <span className="eqline" {...hv(ru[0].sizes)}><V x={cells} /> → 칸마다 점 줄 수 <span className="term changed"><V x={sizes} /></span></span>}
            {inner("이웃 칸 쌍 a 행의 합", aSum(ru))}
          </span></td>
        </tr>,
      );
      if (!open.has(k2)) continue;
      const as = groupRows(ru, (r) => String(r.a));
      for (const ra of as) {
        const { a } = ra[0], k3 = `${k2}.${a}`;
        out.push(
          <tr key={k3} className="lv3">
            <td>{toggle(k3)} <b>이웃 칸 쌍</b> a = {a}</td>
            <td className="f" {...hv(aVal(ra))}><span className="eqlines">
              <span className="eqline"><V x={lab("칸을 끼우는 자리", u === 0 ? named(none, ra[0].slots) : mul(bin(t + 1, u - a), bin(u - 1, a)))} /></span>
              {inner("같은 쌍 e 행의 합", eSum(ra))}
            </span></td>
          </tr>,
        );
        if (!open.has(k3)) continue;
        for (const r of ra) {
          const k4 = `${k3}.${r.e}`, k = t + u;
          out.push(
            <tr key={k4} className="lv4">
              <td>{toggle(k4)} <b>같은 쌍</b> e = {r.e}</td>
              <VTd x={mul(lab("같은 쌍", bin(a, r.e)), lab("The child 사슬", bin(nc + k - 1 - a, k + x + y - r.e)), lab("The parent 사슬", bin(np + k - 1 - r.e, k + x + z)))} />
            </tr>,
          );
          if (open.has(k4)) out.push(<tr key={`${k4}.items`} className="items"><td colSpan={2}><CrossItemsList items={crossItems(nc, np, L, r, labels, ITEM_LIMIT)} total={r[labels] / r.dirs} /></td></tr>);
        }
        out.push(sumRow(`${k3}.sum`, "lv4", "같은 쌍 e 행의 합", "e 행마다 세 칸을 곱해 더한다", ra.map(eVal)));
      }
      out.push(sumRow(`${k2}.sum`, "lv3", "이웃 칸 쌍 a 행의 합", "a 행마다 칸을 끼우는 자리 × 같은 쌍 e 행의 합을 더한다", as.map(aVal)));
    }
    out.push(sumRow(`${k1}.sum`, "lv2", "칸 수 u 행의 합", `u 행마다 ${mode === "count" ? "점 줄을 칸에 나누기" : "칸마다 점 줄 수"} × 이웃 칸 쌍 a 행의 합을 더한다`, us.map(uVal)));
  }
  const kept = kinds.reduce((v, rs) => v + kindVal(rs), 0n);
  return (
    <div className="stack">
      <p><b>두 끝을 함께</b> <span className="muted">The child</span> <Var k="cc" /> <span className="muted">대 · The parent</span> <Var k="pc" /> <span className="muted">대 · The Belt Line</span> <Var k="L" /></p>
      {mode === "count"
        ? <p className="legend">줄을 넷으로 가릅니다 — 두 끝 다 머신 둘 이상(<b>여럿</b>) · The child 쪽만 여럿 · The parent 쪽만 여럿 · 두 끝 다 머신 하나(<b>점</b>). 점 줄 가운데 두 끝에서 다 같은 머신을 들르는 것끼리 한 <b>칸</b>입니다. 점이 아닌 줄과 칸을 두 끝에서 함께 위에서부터 늘어놓는 차례는 하나로 정해지고, 끝마다 그 차례대로 사슬(앞 줄의 가장 아래 ≤ 뒤 줄의 가장 위)을 이룹니다. 이웃한 두 칸은 두 끝에서 다 같을 수 없으므로 The child 머신이 커지거나, The child 머신은 같고 The parent 머신이 커집니다(<b>같은 쌍</b>).</p>
        : <p className="legend">앞 걸음과 같은 행에서 번호를 붙이는 인수 둘만 바뀝니다(노란 바탕) — 종류 × 차례 → 종류의 차례, 점 줄을 칸에 나누기 → 칸마다 점 줄 수. 줄을 늘어놓는 차례가 하나로 정해져 있으니, 번호를 그 차례대로 매긴 것 하나만 남습니다. 펼치면 번호를 뗀 배치(번호는 두 끝의 차례대로)가 나옵니다.</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>겹 — 줄 종류 → 칸 수 → 이웃 칸 쌍 → 같은 쌍</th><th>그 겹이 곱하는 인수</th></tr></thead>
          <tbody>
            {out}
            <tr className="sum"><td className="n">받은 경우</td><td className="f" {...hv(received)}>{big(received)} <span className="muted">{mode === "count" ? "앞 걸음 — 끝마다 겹치지 않는 줄 조합의 곱" : "앞 걸음 — 교차하지 않는 번호 붙인 경우"}</span></td></tr>
            <tr className="sum"><td className="n">{mode === "count" ? "남는 경우" : "남는 배치"}</td><td className="f" {...hv(kept)}><EqLines parts={[
              <V key="h" x={named(<span className="muted">줄 종류 행마다 인수를 곱해 더한다</span>, kept)} />,
              ...(kinds.length > 1 ? [<V key="a" x={add(...kinds.map(kindVal))} />] : []),
              <b key="v">{big(kept)}</b>,
            ]} /></td></tr>
          </tbody>
        </table>
      </div>
      <p className="formula"><span className="muted">지운 경우 = 받은 경우 − {mode === "count" ? "남는 경우" : "남는 배치"} (셈에 쓰지 않는다 — 남는 것을 바로 센다)</span> = <b>{big(received - kept)}</b></p>
    </div>
  );
}

/** 펼친 경우 — 줄마다 The child 쪽 → The parent 쪽 Visit Sequence. 들르는 쪽은 번호가 커지는 쪽만 */
function CrossItemsList({ items, total }: { items: MadeLine[][]; total: bigint }) {
  return (
    <div className="stack">
      {items.map((made, i) => (
        <div key={i} className="vals">
          {made.map((l, b) => <span key={b} className="opt">줄 {b + 1}: {seqT(l.child)} → {seqT(l.parent)}</span>)}
        </div>
      ))}
      <p className="muted small">{total > BigInt(items.length) ? `… 모두 ${big(total)} 가지 가운데 앞의 ${items.length} 가지` : `모두 ${big(total)} 가지`} · 줄마다 The child 쪽 → The parent 쪽. 들르는 쪽은 번호가 커지는 쪽만 적었습니다(× 들르는 쪽 수는 펼치지 않습니다 — 규칙이 읽지 않습니다).</p>
    </div>
  );
}

function EqLines({ parts }: { parts: ReactNode[] }) {
  return <span className="eqlines">{parts.map((x, i) => <span key={i} className="eqline">{i > 0 && "= "}{x}</span>)}</span>;
}

/**
 * 계산 표(2026-12-09) — 가독성보다 계산. 셈이 가진 표([CalcTables])를 날것으로 보인다 — 사람을 이해시키는 표는 이 표들에서 끌어온다.
 * 값 하나는 한 곳: 끝의 머신 수는 끝마다 한 칸(받은 값 칩), The Belt Line 수는 표 위에 한 번. 경우의 수는 거듭제곱 꼴까지만 적고 곱한 값은 적지 않는다(너무 길다 — 사용자 2026-12-09).
 */
function CalcTablesBox() {
  const { r } = useView();
  const t = r.tables;
  if (!t) return null;
  const calcText = (x: StepCalcEnd) => {
    if (x.rows) return `표 ${x.rows.table}: ${x.rows.counts.map(big).join(" + ")} = ${big(x.value)}`;
    const parts = x.terms.map((y) => `${big(y.count)} × ${big(y.orders)}`);
    return `${(x.base === null ? parts.join(" + ") : [big(x.base), ...parts].join(" − "))} = ${big(x.value)}`;
  };
  return (
    <StepBox eyebrow="계산 표 · 가독성보다 계산" title="모음의 갈래 · 걸음 · 줄 조합과 경우의 갈래">
      <div className="stack">
        <div className="stack">
          <h3>가. 모음의 갈래</h3>
          <p className="legend"><b>용도</b> 끝마다 줄 하나가 들를 수 있는 머신의 모음이 어떤 갈래로 나뉘고, 어느 갈래를 어느 규칙이 지웠나를 판정합니다.</p>
          <div className="scroll">
            <table className="calc">
              <thead><tr><th>끝</th><th>갈래</th><th>모음 수의 식</th><th className="n">모음 수</th><th className="n">모음 하나의 Visit Sequence</th><th>지운 규칙</th></tr></thead>
              <tbody>
                {t.ends.map((e) => {
                  const rows = t.classes.filter((c) => c.end === e.key);
                  return rows.map((c, i) => (
                    <tr key={`${e.key}.${c.kind}`}>
                      {i === 0 && <td rowSpan={rows.length}>{e.who}<br /><span className="muted">n =</span> <Var k={e.key === "c" ? "cc" : "pc"} /></td>}
                      <td>{c.label}</td>
                      <td className="f">{c.countForm}</td>
                      <td className="n">{big(c.count)}</td>
                      <td className="n">{big(c.orders)}</td>
                      <td>{c.removedBy ? NAMES[c.removedBy] : ""}</td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="stack">
          <h3>나. 걸음</h3>
          <p className="legend"><b>용도</b> 걸음마다 끝의 수와 경우의 수를 판정합니다. 끝의 수는 줄 하나가 고를 수(경우의 수에서 L 제곱)이고, 줄 사이를 읽는 규칙부터는 한 끝의 줄 조합 수(표 다 · 마의 합 · 제곱하지 않는다)입니다. 두 끝 사이에서 교차하지 않는다는 두 끝을 함께 세어 끝마다의 수가 없습니다(표 라의 합).</p>
          <p><span className="muted">The Belt Line 수</span> L = <Var k="L" /></p>
          <div className="scroll">
            <table className="calc">
              <thead><tr><th>걸음</th>{t.ends.map((e) => <th key={e.key}>{e.who} 쪽</th>)}<th>경우의 수</th></tr></thead>
              <tbody>
                {t.steps.map((s) => (
                  <tr key={s.rule ?? "origin"}>
                    <td>{s.rule ? NAMES[s.rule] : "원점"}</td>
                    {s.ends ? s.ends.map((x) => <td key={x.key} className="f">{calcText(x)}</td>) : <td colSpan={t.ends.length} className="f">두 끝을 함께 — 표 라의 번호 붙인 수 {t.cross.length} 행의 합</td>}
                    <td className="f">{s.ends ? s.ends.map((x, i) => <Fragment key={x.key}>{i ? " × " : ""}{big(x.value)}{x.perLine && <sup><Src id="L" v={t.L} hint="이 행이 센 The Belt Line 수" /></sup>}</Fragment>) : big(s.joint ?? 0n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {t.overlap.length > 0 && (
          <div className="stack">
            <h3>다. 한 끝에서 겹치지 않는 줄 조합의 갈래</h3>
            <p className="legend"><b>용도</b> 한 끝에서 겹치지 않는다를 건 끝의 줄 조합이 (머신 둘 이상을 들르는 줄 수 j, 자유 머신 수 f) 마다 몇인가를 판정합니다. 줄 조합 수 = 어느 줄 × 들르는 쪽 × 놓는 차례 × 이웃 자유 머신 쌍 × 폭 × 머신 하나만 들르는 줄의 자리.</p>
            <div className="scroll">
              <table className="calc">
                <thead><tr><th>끝</th><th className="n">j</th><th className="n">f</th><th className="n">C(L, j)</th><th className="n">2<sup><JLetter /></sup></th><th className="n">j!</th><th className="n">C(f − 1, j)</th><th className="n">C(n − f + j − 1, j − 1)</th><th className="n">f<sup><LSym L={t.L} /> − <JLetter /></sup></th><th className="n">줄 조합 수</th></tr></thead>
                <tbody>
                  {t.ends.map((e) => {
                    const rows = t.overlap.filter((c) => c.end === e.key);
                    return rows.map((c, i) => (
                      <tr key={`${e.key}.${c.j}.${c.f}`}>
                        {i === 0 && <td rowSpan={rows.length}>{e.who}<br /><span className="muted">n =</span> <Var k={e.key === "c" ? "cc" : "pc"} /></td>}
                        <td className="n">{c.j}</td><td className="n">{c.f}</td><td className="n">{big(c.lines)}</td><td className="n">{big(c.orders)}</td><td className="n">{big(c.arrange)}</td>
                        <td className="n">{big(c.pairs)}</td><td className="n">{big(c.widths)}</td><td className="n">{big(c.singles)}</td><td className="n">{big(c.count)}</td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {t.cross.length > 0 && (
          <div className="stack">
            <h3>라. 교차하지 않는 경우의 갈래 — 두 끝을 함께</h3>
            <p className="legend"><b>용도</b> 두 끝 사이에서 교차하지 않는다와 번호만 다른 것은 하나로가 세는 경우가 (줄 종류 x · y · z, 칸 수 u, 이웃 칸 쌍 a, 같은 쌍 e) 마다 몇인가를 판정합니다. 번호 붙인 수 = 종류 × 차례 × T × 끼우는 자리 × 들르는 쪽 × 같은 쌍 × 두 사슬, 번호를 뗀 수는 종류 × 차례 · T 대신 종류의 차례 · 칸마다 점 줄 수.{t.cross.length > CALC_ROWS ? ` 행이 ${t.cross.length} 개라 앞의 ${CALC_ROWS} 행만 적습니다.` : ""}</p>
            <div className="scroll">
              <table className="calc">
                <thead><tr>
                  <th className="n">x</th><th className="n">y</th><th className="n">z</th><th className="n">s</th><th className="n">u</th><th className="n">a</th><th className="n">e</th>
                  <th className="n">종류</th><th className="n">차례</th><th className="n">T</th><th className="n">끼우는 자리</th><th className="n">들르는 쪽</th><th className="n">같은 쌍</th>
                  <th className="n">The child 사슬</th><th className="n">The parent 사슬</th><th className="n">번호 붙인 수</th><th className="n">종류의 차례</th><th className="n">칸마다 점 줄 수</th><th className="n">번호를 뗀 수</th>
                </tr></thead>
                <tbody>
                  {t.cross.slice(0, CALC_ROWS).map((c) => (
                    <tr key={`${c.x}.${c.y}.${c.z}.${c.u}.${c.a}.${c.e}`}>
                      {[c.x, c.y, c.z, c.s, c.u, c.a, c.e].map((v, i) => <td key={i} className="n">{v}</td>)}
                      {[c.kinds, c.order, c.cells, c.slots, c.dirs, c.ties, c.childPlaces, c.parentPlaces, c.count, c.words, c.sizes, c.layouts].map((v, i) => <td key={i} className="n">{big(v)}</td>)}
                    </tr>
                  ))}
                  <tr className="sum"><td className="n" colSpan={15}>합</td><td className="n">{big(t.cross.reduce((a, c) => a + c.count, 0n))}</td><td colSpan={2} /><td className="n">{big(t.cross.reduce((a, c) => a + c.layouts, 0n))}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
        {t.chains.length > 0 && (
          <div className="stack">
            <h3>마. 번호를 뗀 뒤 한 끝의 사슬의 갈래</h3>
            <p className="legend"><b>용도</b> 번호만 다른 것은 하나로 뒤 끝마다의 줄 조합(사슬)이 머신 둘 이상을 들르는 줄 수 j 마다 몇인가를 판정합니다. 줄 조합 수 = 어느 줄 × 들르는 쪽 × 사슬의 자리. 두 끝의 합을 곱하면 표 라의 번호를 뗀 수와 같습니다.</p>
            <div className="scroll">
              <table className="calc">
                <thead><tr><th>끝</th><th className="n">j</th><th className="n">어느 줄 C(L, j)</th><th className="n">들르는 쪽 2<sup><JLetter /></sup></th><th className="n">받은 자리 C(n, 2)<sup><JLetter /></sup> × n<sup><LSym L={t.L} /> − <JLetter /></sup></th><th className="n">사슬의 자리 C(n + L − 1, L + j)</th><th className="n">줄 조합 수</th></tr></thead>
                <tbody>
                  {t.ends.map((e) => {
                    const rows = t.chains.filter((c) => c.end === e.key);
                    return rows.map((c, i) => (
                      <tr key={`${e.key}.${c.j}`}>
                        {i === 0 && <td rowSpan={rows.length}>{e.who}<br /><span className="muted">n =</span> <Var k={e.key === "c" ? "cc" : "pc"} /></td>}
                        <td className="n">{c.j}</td>
                        <td className="n">{big(c.lines)}</td>
                        <td className="n">{big(c.orders)}</td>
                        <td className="n">{big(c.freePlaces)}</td>
                        <td className="n">{big(c.places)}</td>
                        <td className="n">{big(c.count)}</td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </StepBox>
  );
}

/** 계산 표 라의 행을 몇 개까지 적나 */
const CALC_ROWS = 80;
/** 위첨자 꼴의 거듭제곱 글 — 값 표에서 */
const P = ({ b, e }: { b: ReactNode; e: ReactNode }) => <>{b}<sup>{e}</sup></>;

/**
 * 번호만 다른 것은 하나로 뒤 끝마다의 사슬 표(2026-12-09 옛 두 끝에서 같은 차례 · 2026-12-10 세 걸음의 끝) — 머신 둘 이상을 들르는 줄 수 j 로 나눈 행. 셈은 남는 것을 바로 세므로 표도 남는 것을 센다
 * (이어진 번호는 셈이 빼기라 표도 빼기였다 — 같은 기준). 받은 꼴의 자리(줄마다 따로)와 이 규칙의 자리(사슬)를 나란히 두어 규칙이 무엇만 바꿨나를 보인다.
 * 접은 꼴은 j 를 글자로 둔 행 하나, 펼치면 j 마다 한 행(이어진 번호의 k 와 같은 꼴 — 사용자 2026-12-09 ②). 행의 수는 [ChainRow] — 계산 표 다와 같은 행이다.
 * **행에는 식만 적고 값은 합계 줄에서 한 번만 적는다**(2026-12-10 사용자 — 모든 규칙의 값 표). j 행의 값은 *남는 줄 조합* 줄에 한 번 나온다.
 */
function ChainValues({ e, L }: { e: ChainValuesEnd; L: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ReadonlySet<number>>(new Set());
  const n = e.n, toggle = <button type="button" className="mini" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "접기 ▴" : "펼치기 ▾"}</button>;
  const free = (j: ReactNode, lj: ReactNode) => <><P b={`C(${n}, 2)`} e={j} /> × <P b={n} e={lj} /></>;
  const flip = (j: number) => setItems((x) => { const y = new Set(x); if (y.has(j)) y.delete(j); else y.add(j); return y; });
  const rows = open
    ? e.rows.flatMap((r, i) => [
      <tr key={r.j}>
        <td className="n">{r.j}{i === 0 && <> {toggle}</>}</td>
        <VTd x={bin(L, r.j)} />
        <VTd x={pw(2, srcJ(r.j))} />
        <VTd x={mul(pw(bin(n, 2), srcJ(r.j)), pw(n, srcLJ(L, r.j)))} />
        <VTd x={bin(n + L - 1, L + r.j)} extra={r.places === 0n && <> <span className="muted">자리 없음</span></>} />
        {r.count > 0n ? <VTd x={mul(bin(L, r.j), pw(2, srcJ(r.j)), bin(n + L - 1, L + r.j))} /> : <td className="f"><span className="muted">남지 않는다</span></td>}
        <td>{r.count > 0n && <button type="button" className="mini" aria-expanded={items.has(r.j)} onClick={() => flip(r.j)}>{items.has(r.j) ? "접기 ▴" : "펼치기 ▾"}</button>}</td>
      </tr>,
      ...(items.has(r.j) ? [<tr key={`${r.j}.items`} className="items"><td colSpan={7}><ChainItemsList items={stretchItems(n, L, r.j, ITEM_LIMIT)} total={r.lines * r.places} /></td></tr>] : []),
    ])
    : [
      <tr key="j">
        <td className="n">j <span className="muted small">(0 … {L})</span> {toggle}</td>
        <td className="f">C({L}, j)</td>
        <td className="f"><P b="2" e={<JLetter />} /></td>
        <td className="f">{free(<JLetter />, <><LSym L={L} /> − <JLetter /></>)}</td>
        <td className="f">C({n + L - 1}, {L} + j)</td>
        <td className="f">C({L}, j) × <P b="2" e={<JLetter />} /> × C({n + L - 1}, {L} + j)</td>
        <td />
      </tr>,
    ];
  const freeSum = e.rows.reduce((a, r) => a + r.lines * r.orders * r.freePlaces, 0n), keptSum = e.rows.reduce((a, r) => a + r.count, 0n);
  const keptParts: ReactNode[] = [<V key="a" x={open ? add(...e.rows.map((r) => r.count)) : named(<>Σ C({L}, j) × <P b="2" e={<JLetter />} /> × C({n + L - 1}, {L} + j)</>, keptSum)} />, <b key="v">{big(keptSum)}</b>];
  return (
    <div className="stack">
      <p><b>{e.who} 쪽</b> <span className="muted">머신</span> <Var k={e.key === "c" ? "cc" : "pc"} /> <span className="muted">대 · The Belt Line</span> <Var k="L" /></p>
      <p className="legend">번호를 뗀 뒤 이 끝의 줄 조합입니다. 줄 k 가 이 끝에서 위에서 k 째라 줄 1 부터 사슬(가장 위₁ ≤ 가장 아래₁ ≤ 가장 위₂ …)을 이룹니다. <i>받은 꼴</i> 칸은 이어진 번호 뒤 이 끝의 자리(줄마다 따로)로, 세 걸음이 함께 무엇을 바꿨나를 견주려고 둡니다.</p>
      <div className="scroll">
        <table>
          <thead><tr>
            <th className="n">머신 둘 이상을 들르는 줄 수 j</th><th>어느 줄인가</th><th>들르는 쪽</th>
            <th>구간의 자리 · 받은 꼴(줄마다 따로)</th><th>구간의 자리 · 이 규칙(사슬 · 펴진 칸)</th><th>남는 줄 조합</th><th>줄 조합</th>
          </tr></thead>
          <tbody>
            {rows}
            <tr className="sum"><td className="n">받은 줄 조합</td><td className="f" colSpan={6} {...hv(freeSum)}><EqLines parts={freeParts(e, L, freeSum)} /></td></tr>
            <tr className="sum"><td className="n">남는 줄 조합</td><td className="f" colSpan={6} {...hv(keptSum)}><EqLines parts={keptParts} /></td></tr>
          </tbody>
        </table>
      </div>
      <p className="muted small"><b>펴진 칸</b> — 줄 사이에서는 번호가 같아도 되므로(경계 머신 하나를 나눠 가진다), 줄 b 의 번호에 b − 1 을 더해 머신 1 … {n} 을 1 … {n + L - 1} 칸으로 폅니다. 그러면 번호가 모두 커지는 사슬이 되어 C({n + L - 1}, {L} + j) 하나로 셉니다. 펼친 줄 조합의 화살표 왼쪽이 펴진 칸, 오른쪽이 접어 되돌린 줄 조합입니다.</p>
      <p className="formula"><span className="muted">지운 줄 조합 = 받은 줄 조합 − 남는 줄 조합 (셈에 쓰지 않는다 — 남는 것을 바로 센다)</span> = <b>{big(freeSum - keptSum)}</b></p>
    </div>
  );
}

/** 받은 줄 조합의 합계 셈 */
function freeParts(e: ChainValuesEnd, L: number, freeSum: bigint): ReactNode[] {
  const n = e.n;
  return [
    <V key="a" x={named(<>Σ C({L}, j) × <P b="2" e={<JLetter />} /> × <P b={`C(${n}, 2)`} e={<JLetter />} /> × <P b={n} e={<><LSym L={L} /> − <JLetter /></>} /></>, freeSum)} />,
    <V key="b" x={pw(add(n, mul(2, bin(n, 2))), srcL(L))} />, <V key="s" x={pw(n * n, srcL(L))} />, big(freeSum),
  ];
}

/** 펼친 항목을 몇 개까지 적나 */
const ITEM_LIMIT = 24;

/** 펼친 줄 조합 — 펴진 칸과 접어 되돌린 줄 조합. 들르는 쪽은 번호가 커지는 쪽만 */
function ChainItemsList({ items, total }: { items: ChainItem[]; total: bigint }) {
  return (
    <div className="stack">
      {items.map((it, i) => (
        <div key={i} className="vals">
          <span className="muted small">{it.lines.length ? `여러 머신: 줄 ${it.lines.join(" · ")}` : "여러 머신: 없음"}</span>
          <span className="muted small">펴진 칸</span><span className="opt">{setT(it.cells)}</span>
          <span className="muted">→</span>
          {it.seqs.map((q, b) => <span key={b} className="opt">{seqT(q)}</span>)}
        </div>
      ))}
      <p className="muted small">{total > BigInt(items.length) ? `… 모두 ${big(total)} 가지 가운데 앞의 ${items.length} 가지` : `모두 ${big(total)} 가지`} · 들르는 쪽은 번호가 커지는 쪽만 적었습니다(× 2^j 는 펼치지 않습니다 — 규칙이 읽지 않습니다).</p>
    </div>
  );
}

/** 걸음 4 의 덩이 하나 — 식이 있는 The Rule */
function StepBlock({ i }: { i: number }) {
  const { r } = useView();
  const s = r.steps[i], prev = r.steps[i - 1], rule = r.rules.find((x) => x.id === s.rule)!;
  const after = stepValue(s), shown = tabValues(s.values);
  // 이어진 번호 탭은 풀어 쓴 수를 떼고, 바뀐 뒤의 값을 거듭제곱 꼴로 적는다(2026-12-18 사용자 *"이어진 번호 탭에서 보이는 모든 경우의수 들을 거듭제곱식으로"*).
  // 바뀌기 전 식은 이미 거듭제곱 꼴이다. 다른 탭은 사용자가 본 뒤에 넓힌다
  const L = Number(s.formula.numbers.get("L")?.value ?? 0n);
  const afterPow = s.rule === "contiguous" ? powForm(lineBases(s), L, after, s.formula.numbers) : null;
  // 판 표시(임시 · 2026-12-10) — 뜻마다 나눈 세 걸음
  const fresh = s.rule === "noOverlap" || s.rule === "noCross" || s.rule === "lineNumber";
  const pj = prev.formula.kind === "joint" ? prev.formula.joint : undefined;
  return (
    <article className="rule">
      <RuleHead r={rule} />
      <FreshIf on={fresh}><p className="sentence">{rule.rule}</p></FreshIf>
      {RULE_PARTS[rule.id] && <div className="part removed">
        <h4>후보 모듈 표 <span className="muted thin">{RULE_PARTS[rule.id]!.alone ? <>원점 + Apply Order {rule.applyOrder}</> : <>Apply Order {rule.applyOrder} 까지</>}</span></h4>
        {RULE_PARTS[rule.id]!.alone ? <AloneTable rule={rule} /> : <EndStateTable upTo={rule.applyOrder} />}
      </div>}
      {shown && <FreshIf on={fresh}><ValuesPart v={shown} received={stepValue(prev)} /></FreshIf>}
      <FreshIf on={fresh}><WhyPart s={s} /></FreshIf>
      <FreshIf on={fresh}><div className="part calc">
        <h4><CountName /></h4>
        <div className="eqrow">
          <span className="lab">바뀌기 전</span><span className="formula"><FormulaLine s={prev} />{!afterPow && <> = {big(stepValue(prev))}</>}</span>
          {s.regrouped && <><span className="lab">이 규칙이 읽는 묶음으로 다시 쓰면 (값은 같다)</span><span className="formula">{s.regrouped.kind === "ends" ? <>({ex(s.regrouped.child)}) × ({ex(s.regrouped.parent)})</> : <JointLine e={s.regrouped.joint} labels />}</span></>}
          {s.jointForm && <><span className="lab">같은 묶음에서 바꾸면 (노란 바탕이 바뀐 자리)</span><span className="formula"><JointLine e={s.jointForm} base={pj} labels={false} /> = <b>{big(after)}</b></span></>}
          <span className="lab">{s.jointForm ? "두 끝으로 다시 나누면" : <span className="end changed">바뀐 뒤</span>}</span><span className="formula"><FormulaLine s={s} prev={s.jointForm ? undefined : prev} /> = <b>{afterPow ?? big(after)}</b></span>
        </div>
      </div></FreshIf>
    </article>
  );
}

/**
 * 걸음 4 — The Rule 마다 탭(`Apply Order` 3 부터). 식이 있는 The Rule 은 덩이 전체, 없는 것은 문장과 까닭. 머리말 · *읽는 것* · *바꾸는 꼴* 의 설명 문장은 걷었다(2026-12-20 사용자 *"세 곳 모두 걷기"*) —
 * 규칙 문장만 남긴다(The Rule 의 정의다). 읽는 것은 rules.ts 의 `reads`, 바꾸는 꼴은 formula.ts 의 `form` 에 있다
 * 물음은 The Rule 마다 후보의 어느 부분(부분형태)을 읽어 어떤 후보를 거르나다 — 입력도 출력도 후보들이다(2026-12-16 사용자 *"규칙의 입력과 출력은 후보들"* ·
 * 2026-12-17 *"각 규칙이 모듈처럼, 그 'Split belt 후보들' 을 부분형태를 구성"*). 식은 그 거름을 세는 수단이다(2026-12-18 옛 제목 *규칙마다 지운 경우와 바뀐 식* 을 바꿨다).
 */
/**
 * 곁의 머리 — 곁이 지금 어느 걸음 · 어느 탭을 보나와, 앞뒤 자리로 옮기는 단추(2026-12-21 사용자 *"사이드 뷰가 현재 어느걸음, 어느탭을 보고있는지 맨위에 표시해주세요. 앞뒤로 이동할수있게해주세요"*).
 * 옮기면 본문도 그 자리로 간다 — 곁은 본문이 보는 자리를 따라오므로, 곁만 옮기면 본문을 굴리는 순간 되돌아간다
 */
function SideNav({ spots, at, go }: { spots: readonly Spot[]; at: number; go: (k: number) => void }) {
  const { r } = useView(), s = spots[at], rule = s.tab ? r.rules.find((x) => x.id === s.tab) : undefined;
  const name = (k: number) => { const x = spots[k], y = x.tab ? r.rules.find((q) => q.id === x.tab) : undefined; return y ? `${y.applyOrder} ${NAMES[y.id]}` : STEP_NAME[x.step]; };
  return (
    <nav className="side-nav" aria-label="곁이 보는 자리">
      <button type="button" className="close" disabled={at === 0} title={at > 0 ? name(at - 1) : undefined} aria-label="앞 자리" onClick={() => go(at - 1)}>‹</button>
      <span className="where"><span className="eyebrow">{STEP_NAME[s.step]}</span>{rule && <b><span className="ord">{rule.applyOrder}</span> {NAMES[rule.id]}</b>}</span>
      <button type="button" className="close" disabled={at === spots.length - 1} title={at < spots.length - 1 ? name(at + 1) : undefined} aria-label="뒤 자리" onClick={() => go(at + 1)}>›</button>
    </nav>
  );
}
/** 걸음 4 의 탭 — `Apply Order` 3 부터. 고른 탭이 없으면 식이 있는 첫 The Rule(오른쪽 조건 목록도 이것으로 보는 규칙을 안다) */
const ruleTabs = (r: MakeResult) => r.rules.filter((x) => x.applyOrder >= 3);
function curRule(r: MakeResult, tab: RuleId | null): RuleRow | undefined {
  const rules = ruleTabs(r);
  return rules.find((x) => x.id === tab) ?? rules.find((x) => r.steps.some((s) => s.rule === x.id)) ?? rules[0];
}
function StepRules({ tab, onTab }: { tab: RuleId | null; onTab: (id: RuleId) => void }) {
  const { r } = useView();
  const title = "규칙마다 후보의 어느 부분을 읽어, 어떤 후보를 거르나";
  if (!r.steps.length) return <StepBox eyebrow={STEP_NAME.rules} title={title} at="rules"><p className="muted">자식이 모자라 걸음 2 에서 모든 줄 수가 지워졌습니다. 거를 후보가 없습니다.</p></StepBox>;
  const rules = ruleTabs(r);
  const stepOf = (id: RuleId) => r.steps.findIndex((s) => s.rule === id);
  const cur = curRule(r, tab)!;
  const i = stepOf(cur.id);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const j = rules.indexOf(cur), k = (j + (e.key === "ArrowRight" ? 1 : -1) + rules.length) % rules.length;
    onTab(rules[k].id);
    (e.currentTarget.querySelector(`[data-tab="${rules[k].id}"]`) as HTMLElement | null)?.focus();
    e.preventDefault();
  };
  return (
    <StepBox eyebrow={STEP_NAME.rules} title={title} at="rules">
      <div className="tabs" role="tablist" aria-label="규칙" onKeyDown={onKey}>
        {rules.map((x) => {
          const has = stepOf(x.id) >= 0;
          return (
            <button key={x.id} type="button" role="tab" data-tab={x.id} className={`tab${has ? "" : " ghost"}`} aria-selected={x.id === cur.id} tabIndex={x.id === cur.id ? 0 : -1} onClick={() => onTab(x.id)}>
              <span className="ord">{x.applyOrder}</span><span>{NAMES[x.id]}</span>{!has && !x.enabled && <span className="st">꺼 둠</span>}
            </button>
          );
        })}
      </div>
      <div className="stack" role="tabpanel">
        {i >= 0 ? <StepBlock i={i} /> : (
          <article className="rule ghost">
            <RuleHead r={cur} extra={!cur.enabled ? <span className="chip off">꺼 둠</span> : undefined} />
            <p className="sentence">{cur.rule}</p>
            {!cur.enabled
              ? <p className="legend">앱의 기본에서 꺼 둔 규칙입니다.</p>
              : <DevOnly><p className="legend">식 정의가 아직 없는 규칙입니다. 이 규칙이 지우는 경우를 아직 모릅니다.</p></DevOnly>}
          </article>
        )}
      </div>
    </StepBox>
  );
}

/**
 * 걸음 5 — 끝. 물음은 모든 The Rule 을 지키는 후보가 무엇이고 배열에 넘길 하나가 무엇인가다(2026-11-14 사용자 *"'당신이 요구하는 조건을 만족하는 split belt 후보는
 * 이러이러합니다.' 라고 말해주는 표를 원합니다"* — 2026-12-18 옛 제목 *남은 경우 · 고른 줄 수 · 만든 하나* 를 바꿨다). 배열에 넘길 하나(The Chosen Split Belt Candidate)를 고르는 걸음은 아직 없다.
 */
function StepEnd() {
  const { r } = useView();
  const title = "모든 규칙을 지키는 후보는 무엇이고, 배열에 넘길 하나는 무엇인가";
  const last = r.steps[r.steps.length - 1];
  if (!last || r.lines.at === null) return <StepBox eyebrow={STEP_NAME.end} title={title} at="end"><p className="stop">자식이 모자라 걸음 2 에서 멈췄습니다. 남은 경우는 없습니다.</p></StepBox>;
  const L = r.lines.at;
  const has = r.lines.tried.filter((t) => BigInt(t.values[t.values.length - 1]) > 0n).map((t) => t.L);
  return (
    <StepBox eyebrow={STEP_NAME.end} title={title} at="end">
      <div className="stack">
        <div className="inputs">
          <div><span className="k">③-가 남은 경우가 있는 줄 수</span><span className="v">{has.join(" · ")} …</span></div>
          <div><span className="k">③-나 고른 줄 수</span><span className="v">{L}</span></div>
          <div><span className="k">줄 {L} 개의 남은 경우</span><span className="v">{big(stepValue(last))}</span></div>
        </div>
        <p>③-가 는 남은 경우가 하나라도 있는 줄 수입니다. 원점의 띠에서 늘린 데까지만 세었으므로, 그 위의 줄 수(…)는 세지 않았습니다. ③-나 는 원점의 띠에서 고른 줄 수이고, 뒤 걸음은 모두 이 줄 수로 셉니다. <DevOnly inline>목표(<i>줄 수가 적은 것</i>)로 고르는 걸음은 아직 없습니다.</DevOnly></p>
        <h3>만든 하나</h3>
        {r.made
          ? <><p>마지막 규칙까지 남은 경우를 식이 세는 차례로 늘어놓았을 때 맨 앞(번호 0)인 경우를 줄 {L} 개로 만들었습니다. 식이 세는 차례대로 고르면 규칙을 지키는 것만 나오므로, 만든 뒤에 확인하지 않습니다.</p><LinesTable lines={r.made} /></>
          : <p className="muted">남은 경우가 없어 만들지 않았습니다.</p>}
        {r.pending.length > 0 && (
          <DevOnly><div className="pending">
            <h4>아직 없는 것 — 미구현</h4>
            {r.pending.map((p) => <p key={p.what}><b>{p.what}</b>. <span className="muted">{p.why}</span></p>)}
          </div></DevOnly>
        )}
      </div>
    </StepBox>
  );
}

// ─── 출처 창 — 고른 수의 풀이(기호로 쓴 식 → 수를 넣은 식 → 안쪽부터 계산 → 값, 받은 값까지) ───

const kidsOf = (e: Expr): Expr[] =>
  e.kind === "add" ? [e.first, ...e.rest.map((t) => t.e)] : e.kind === "mul" ? e.factors : e.kind === "pow" ? [e.base, e.exp] : e.kind === "binom" ? [e.top, e.bottom] : e.kind === "fact" ? [e.of] : [];
const heightOf = (e: Expr): number => (e.kind === "num" ? 0 : 1 + Math.max(...kidsOf(e).map(heightOf)));
type DrawMode = "sym" | "val";

/** 높이가 k 이하인 안쪽 식은 값으로 줄여 그린다 — k = −1 이면 줄이지 않는다 */
function draw(e: Expr, mode: DrawMode, k: number, nums: ReadonlyMap<string, FormulaNumber>): ReactNode {
  const reduced = (x: Expr) => x.kind !== "num" && heightOf(x) <= k;
  if (reduced(e)) return <span className="v">{big(valueOf(e, nums))}</span>;
  const w = (x: Expr, kinds: Expr["kind"][]) => (kinds.includes(x.kind) && !reduced(x) ? <>({draw(x, mode, k, nums)})</> : draw(x, mode, k, nums));
  switch (e.kind) {
    case "num": return mode === "sym" ? <Sym id={e.id} /> : <Num id={e.id} />;
    case "add": return <>{draw(e.first, mode, k, nums)}{e.rest.map((t, i) => <Fragment key={i}>{` ${t.sign < 0 ? "−" : "+"} `}{w(t.e, ["add"])}</Fragment>)}</>;
    case "mul": return <>{e.factors.map((f, i) => <Fragment key={i}>{i ? " × " : ""}{w(f, ["add"])}</Fragment>)}</>;
    case "pow": return <>{w(e.base, ["add", "mul", "pow"])}<Sup single={e.exp.kind === "num" || reduced(e.exp)}>{draw(e.exp, mode, k, nums)}</Sup></>;
    case "binom": return <>C({draw(e.top, mode, k, nums)}, {draw(e.bottom, mode, k, nums)})</>;
    case "fact": return <>{w(e.of, ["add", "mul", "pow"])}!</>;
  }
}
/** [draw] 와 같은 꼴의 글 — 바뀌지 않는 줄을 거른다 */
function drawKey(e: Expr, mode: DrawMode, k: number, nums: ReadonlyMap<string, FormulaNumber>): string {
  const reduced = (x: Expr) => x.kind !== "num" && heightOf(x) <= k;
  if (reduced(e)) return `=${valueOf(e, nums)}`;
  const w = (x: Expr, kinds: Expr["kind"][]) => (kinds.includes(x.kind) && !reduced(x) ? `(${drawKey(x, mode, k, nums)})` : drawKey(x, mode, k, nums));
  switch (e.kind) {
    case "num": return `${mode}:${e.id}`;
    case "add": return drawKey(e.first, mode, k, nums) + e.rest.map((t) => `${t.sign}${w(t.e, ["add"])}`).join("");
    case "mul": return e.factors.map((f) => w(f, ["add"])).join("×");
    case "pow": return `${w(e.base, ["add", "mul", "pow"])}^{${drawKey(e.exp, mode, k, nums)}}`;
    case "binom": return `C(${drawKey(e.top, mode, k, nums)},${drawKey(e.bottom, mode, k, nums)})`;
    case "fact": return `${w(e.of, ["add", "mul", "pow"])}!`;
  }
}

function ChainStep({ id, top }: { id: string; top: boolean }) {
  const { nums } = useView();
  const n = nums.get(id)!;
  const cap = top ? null : <div className="cap">{n.name}</div>;
  if (!n.def) {
    return (
      <div className={`step${n.from === "counted" ? " cnt" : ""}${top ? " top" : ""}`}>
        {cap}
        <div className="eqs"><span className="lhs"><Sym id={id} /></span><span className="rhs last">= <Num id={id} /></span></div>
        {!top && <p className="how small">{n.how}</p>}
      </div>
    );
  }
  const def = n.def;
  const rows: { key: string; node: ReactNode }[] = [{ key: drawKey(def, "sym", -1, nums), node: draw(def, "sym", -1, nums) }];
  for (let k = -1; k < heightOf(def); k++) {
    const key = drawKey(def, "val", k, nums);
    if (key !== rows[rows.length - 1].key) rows.push({ key, node: draw(def, "val", k, nums) });
  }
  rows.push({ key: "last", node: <Num id={id} /> });
  return (
    <div className={`step${top ? " top" : ""}`}>
      {cap}
      <div className="eqs">
        {rows.map((x, i) => (
          <Fragment key={i}>
            <span className="lhs">{i || !n.sym ? null : <Sym id={id} />}</span>
            <span className={`rhs${i === rows.length - 1 ? " last" : ""}`}>= {x.node}</span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function Chain({ id }: { id: string }) {
  const { nums } = useView();
  const seen = new Set([id]), queue = [id], steps: string[] = [], leaves: string[] = [];
  while (queue.length) {
    const cur = queue.shift()!, n = nums.get(cur)!;
    if (n.from === "value" || n.from === "index") { leaves.push(cur); continue; }
    if (n.from === "constant") continue;
    steps.push(cur);
    const inner: string[] = [];
    const walk = (e: Expr) => { if (e.kind === "num") inner.push(e.id); else kidsOf(e).forEach(walk); };
    if (n.def) walk(n.def);
    for (const x of inner) if (!seen.has(x)) { seen.add(x); queue.push(x); }
  }
  return (
    <div className="chain">
      {steps.map((x) => <ChainStep key={x} id={x} top={x === id} />)}
      {leaves.length > 0 && (
        <div className="leaves">
          <span>받은 값 · 자리 — 풀이는 여기까지 내려왔습니다</span>
          {leaves.map((x) => <span key={x}><span className="eq"><Sym id={x} /> = <Num id={x} /></span> · {nums.get(x)!.name}</span>)}
        </div>
      )}
    </div>
  );
}

/** 페이지의 이름 — 이전 · 다음 단추의 덧말 */
const pageName = (p: SrcPage, nums: ReadonlyMap<string, FormulaNumber>) => (p.kind === "var" ? varMeta(p.key)[0] : nums.get(p.key)?.name ?? "지금 줄 수에는 없는 수");

/**
 * 출처 창 — 화면 위에 열리는 모달(2026-12-19 사용자 *"출처 화면은 사이드에 존재하지말고 추가적인 모달로 볼수있게해주세요"*). 본 차례의 규칙은 srcHistory.ts.
 * 창은 body 에 붙인다 — 뿌리(.cf)가 container query 로 고정 위치의 기준이 되어, 안에 두면 화면이 아니라 뿌리를 기준으로 놓인다(valueExpr.tsx 의 값 창과 같은 까닭).
 * 닫기는 단추 · 바깥 누르기 · Esc, 오가기는 단추 · Alt + ← →. 키는 창이 먼저 받아 멈춘다 — 그대로 두면 Esc 는 위저드의 창 전체 보기까지 닫고, Alt + ← 는 브라우저가 앱을 떠난다.
 */
function SourceModal({ page, prev, next, onMove, onClose }: { page: SrcPage | null; prev?: SrcPage; next?: SrcPage; onMove: (by: -1 | 1) => void; onClose: () => void }) {
  const c = useView();
  const boxRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // 페이지마다 스크롤 자리 — 되돌아가면 누르던 자리가 다시 보인다. 새로 누른 페이지는 새 객체라 맨 위다.
  // 떠나게 하는 누르기 · 키가 처리되기 전에 읽는다 — scroll 이벤트는 늦게 와서, 바로 옮겨 가면 자리를 놓친다
  const scrolls = useRef(new WeakMap<SrcPage, number>());
  const keepScroll = useCallback(() => { if (page && bodyRef.current) scrolls.current.set(page, bodyRef.current.scrollTop); }, [page]);
  // 바깥을 눌렀나 — 창 안의 글을 끌어 고르다가 바깥에서 놓은 것은 닫기가 아니다
  const downOutside = useRef(false);
  const open = page !== null;
  useLayoutEffect(() => {
    if (page && bodyRef.current) bodyRef.current.scrollTop = scrolls.current.get(page) ?? 0;
  }, [page]);
  useEffect(() => {
    if (!open) return;
    const from = document.activeElement;
    boxRef.current?.focus({ preventScroll: true });
    return () => { if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true }); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const by = e.altKey && e.key === "ArrowLeft" ? -1 : e.altKey && e.key === "ArrowRight" ? 1 : 0;
      if (!by && e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      keepScroll();
      if (by) onMove(by); else onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, keepScroll, onMove, onClose]);
  if (!page) return null;
  const step = (by: -1 | 1, to: SrcPage | undefined, label: string) => (
    <button type="button" className="close" disabled={!to} title={to && `${pageName(to, c.nums)} (Alt + ${by < 0 ? "←" : "→"})`} onClick={() => onMove(by)}>{label}</button>
  );
  return createPortal(
    <div className="cf-modal-back" onClickCapture={keepScroll} onMouseDown={(e) => { downOutside.current = e.target === e.currentTarget; }}
      onClick={(e) => { e.stopPropagation(); if (downOutside.current && e.target === e.currentTarget) onClose(); }}>
      <div ref={boxRef} className="cf cf-modal" role="dialog" aria-modal="true" aria-label="출처" tabIndex={-1}>
        <div className="src-bar">
          <div className="eyebrow">출처</div>
          {step(-1, prev, "← 이전 페이지")}
          {step(1, next, "다음 페이지 →")}
          <button type="button" className="close end" onClick={onClose}>닫기 (Esc)</button>
        </div>
        <div ref={bodyRef} className="src" aria-live="polite">
          {page.kind === "var" ? <VarSource k={page.key} /> : <NumSource key={page.key} id={page.key} />}
        </div>
      </div>
    </div>, document.body);
}

/** 본문에 그 칩이 몇 군데 있나 — 창이 열린 동안 본문이 바뀌는 것은 줄 수를 다시 센 결과가 왔을 때(`r`)뿐이다 */
function useUses(selector: string) {
  const { mainRef, r } = useView();
  const [uses, setUses] = useState(0);
  useLayoutEffect(() => setUses(mainRef.current?.querySelectorAll(selector).length ?? 0), [mainRef, selector, r]);
  return uses;
}

/** 식 속 수 하나의 페이지 */
function NumSource({ id }: { id: string }) {
  const c = useView(), n = c.nums.get(id), ov = overlapData(c.r), oe = ov?.ends.find((e) => `mod.no.${e.key}` === id);
  const uses = useUses(`button.num[data-id="${CSS.escape(id)}"]`);
  // 줄 수를 바꾸면 장부가 바뀐다 — 앞 줄 수에서 본 페이지로 되돌아오면 없는 수일 수 있다
  if (!n) return <p className="muted">지금 고른 줄 수의 식에는 이 수가 없습니다.</p>;
  const cls = ({ made: "made", counted: "cnt", constant: "c", index: "c" } as Partial<Record<FormulaNumber["from"], string>>)[n.from] ?? "";
  return (
    <>
      <div><span className={`badge ${cls}`}>{FROM[n.from]}</span></div>
      <h3>{n.name}</h3>
      <div className="val">{big(n.value)}</div>
      {!oe && <p className="how">{n.how}</p>}
      {oe ? <OverlapValues e={oe} L={ov!.L} /> : n.def || n.from === "counted" ? <><div className="muted small">풀이</div><Chain id={id} /></> : <p className="muted small">식으로 나온 수가 아닙니다.</p>}
      {MODULES[id] && <ModuleItems k={id} />}
      <p className="muted small">이 화면에서 {uses} 군데에 쓰였습니다. 식 속 수를 누르면 그 수로 옮겨 갑니다.</p>
    </>
  );
}

/**
 * 가짓수가 곧 모듈 하나의 크기인 수 — 원점 표의 칸([ModChip])이 이 수의 칩이다. 출처 창은 풀이 아래에 그 모듈의 원소를 둔다
 * (2026-12-18 사용자 *"실제 예시를 보고싶다면, 펼칠수도있으면"* · 같은 날 *"모듈을 '출처' 표기 처럼 구분합시다"* — 칸을 누르면 펼치던 원소를 출처 창으로 옮겼다)
 */
const MODULES: Partial<Record<string, { e: "c" | "p"; split: boolean }>> = {
  "s.c": { e: "c", split: false }, "s.p": { e: "p", split: false },
  "mod.ct.c": { e: "c", split: true }, "mod.ct.p": { e: "p", split: true },
};
function ModuleItems({ k }: { k: string }) {
  const { r } = useView();
  const { e, split } = MODULES[k]!, spec = r.input.spec;
  return (
    <>
      <div className="muted small">{split ? "모듈의 원소 — Filtered In Visit Sequence · 곁에 Filtered Out Visit Sequence" : "모듈의 원소 — 칸 하나가 고르는 Visit Sequence"}</div>
      <SeqFold key={k} n={e === "c" ? spec.childCount : spec.parentCount} who={e === "c" ? "The child" : "The parent"} split={split} />
    </>
  );
}

/**
 * 이어진 번호가 남긴 모듈 — 끝마다 *번호가 이어진 Visit Sequence 하나*(2026-12-18 사용자 *"부모 머신 Visit Sequence 와 자식머신 Visit Sequence 는 다른 모듈입니다"*).
 * 가짓수는 그 걸음의 줄 하나의 인수(s − g × 2)다. 셈의 장부에는 이 수가 이름으로 없어(식은 인수를 식 그대로 거듭제곱한다) 화면이 칩을 달려고 더한다.
 * 기호는 새로 짓지 않고 비워 둔다 — 새 이름은 사용자와 합의한 뒤 쓴다
 */
/** 화면이 더한 모듈의 색 — 차례로 셈한 색은 빨강(화면에서 지움의 뜻)에 떨어질 수 있어 정해 둔다. 원점 모듈 둘과 다른 색이다 */
const MOD_HUE: Partial<Record<string, number>> = { "mod.ct.c": 265, "mod.ct.p": 40, "mod.no.c": 315, "mod.no.p": 70, "mod.ln.c": 225, "mod.ln.p": 95 };
function withModules(nums: ReadonlyMap<string, FormulaNumber>, b: Bases | null | undefined, r: MakeResult): ReadonlyMap<string, FormulaNumber> {
  const m = new Map(nums);
  if (b) ([["c", "The child", b[0]], ["p", "The parent", b[1]]] as const).forEach(([key, who, def]) => m.set(`mod.ct.${key}`, {
    id: `mod.ct.${key}`, name: `${who} 쪽 Filtered In Visit Sequence 의 가짓수`, sym: "", value: valueOf(def, nums), from: "made",
    how: `${who} 쪽 칸 하나의 Filtered In Visit Sequence — 원점 모듈의 가짓수에서 Filtered Out Visit Sequence 의 수(빈 번호가 있는 모음 × 차례 둘)를 뺀다. 이어진 번호 탭의 모듈 하나의 크기다`,
    def,
  }));
  // 한 끝에서 겹치지 않는다 — 끝마다 줄 L 개를 함께 센 수. 풀이는 식 대신 세는 표다([OverlapValues] 의 *남는 줄 조합* 줄과 같은 수)
  const ov = overlapData(r), name = (who: string, id: RuleId) => `${who} 쪽 남는 줄 조합의 수 · Apply Order ${r.rules.find((x) => x.id === id)!.applyOrder} 까지`;
  for (const e of ov?.ends ?? []) m.set(`mod.no.${e.key}`, {
    id: `mod.no.${e.key}`, name: name(e.who, "noOverlap"), sym: "", value: e.js.reduce((a, x) => a + x.count, 0n), from: "made",
    how: `${e.who} 쪽 · 줄 ${ov!.L} 개를 함께`, def: null,
  });
  // 번호만 다른 것은 하나로 — 두 끝이 다시 나뉘어, 끝마다의 식이 곧 그 끝의 수다
  const ln = r.steps.find((s) => s.rule === "lineNumber")?.formula;
  if (ln?.kind === "ends") for (const e of ENDS) {
    const def = e === "c" ? ln.child : ln.parent, who = END_NAMES[e];
    m.set(`mod.ln.${e}`, { id: `mod.ln.${e}`, name: name(who, "lineNumber"), sym: "", value: valueOf(def, nums), from: "made", how: `${who} 쪽 · 줄 ${r.lines.at} 개를 함께`, def });
  }
  return m;
}
type OverlapData = Extract<RuleValues, { kind: "overlap" }>;
const overlapData = (r: MakeResult): OverlapData | null => { const v = r.steps.find((s) => s.rule === "noOverlap")?.values; return v?.kind === "overlap" ? v : null; };

/** 받은 값 둘로 셈한 변수의 페이지 — 이름 · 값 · 기호로 쓴 식 · 수를 넣은 식(식 속 수의 페이지와 같은 꼴) */
function VarSource({ k }: { k: string }) {
  const c = useView();
  const uses = useUses(`button.var[data-k="${CSS.escape(k)}"]`);
  const [a, b] = DERIVED[k]!;
  return (
    <>
      <div><span className="badge made">{FROM.made}</span></div>
      <h3>{varMeta(k)[0]}</h3>
      <div className="val">{c.varValue(k)}</div>
      <p className="how">받은 값 둘의 곱 — 한 대의 양을 대수만큼 더했다</p>
      <div className="muted small">풀이</div>
      <p className="f"><VName k={k} /> = <VName k={a} /> × <VName k={b} /></p>
      <p className="f">= <Var k={a} /> × <Var k={b} /> = <b>{c.varValue(k)}</b></p>
      <p className="muted small">이 화면에서 {uses} 군데에 쓰였습니다.</p>
    </>
  );
}

/**
 * 다섯 걸음 화면 — `note` 는 걸음 1 머리에 놓는 글(보기 판이면 그 판이 보이려는 것, 위저드면 값이 어디서 왔나).
 * 걸음 1 은 늘 보이고, 2 ~ 5 는 셈의 결과를 읽는다. 자식이 모자라면 걸음 2 에서 멈췄다고 보인다.
 */
export default function FormulaView({ result, arms, note, onPick, busy = false }: { result: MakeResult; arms: Arm[]; note?: ReactNode; onPick?: (p: LinePick) => void; busy?: boolean }) {
  const [hist, setHist] = useState(NO_HISTORY);
  const [litVar, setLitVar] = useState<string | null>(null);
  const [tab, setTab] = useState<RuleId | null>(null);
  const [atStep, setAtStep] = useState<AtStep>("inputs");
  const [kLook, setKLook] = useState<KLook>("now");
  const [nLook, setNLook] = useState<NLook>("lines");
  const [narrow, setNarrow] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // 곁의 단추로 옮긴 자리 — 그 때문에 본문이 굴러도 굴린 자리로 다시 재지 않는다(잠깐만)
  const hold = useRef<{ step: AtStep; until: number } | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const page = hist.open ? hist.pages[hist.at] : null;
  const sel = page?.kind === "num" ? page.key : null;
  const v = litVar ?? (page?.kind === "var" ? page.key : null);
  const last = result.steps[result.steps.length - 1];
  const bases = useMemo(() => new Map(result.steps.map((s) => [s.rule, lineBases(s)] as const)), [result.steps]);
  const nums = useMemo<ReadonlyMap<string, FormulaNumber>>(() => withModules(last?.formula.numbers ?? new Map(), bases.get("contiguous"), result), [last, bases, result]);
  // 보는 자리 — 걸음 4 면 고른 탭의 규칙까지 걸고 그 행을 칠한다. 조건 목록에 아직 넣지 않은 탭이면 넣은 데까지만([END_BUILT])
  const at = useMemo<At>(() => {
    const built = result.rules.find((x) => x.id === END_BUILT)?.applyOrder ?? 6;
    if (atStep === "rules") {
      const cur = curRule(result, tab);
      return cur && cur.applyOrder <= built ? { step: atStep, upTo: cur.applyOrder, focus: cur.id, beyond: null } : { step: atStep, upTo: built, focus: null, beyond: cur?.applyOrder ?? null };
    }
    if (atStep === "end") return { step: atStep, upTo: built, focus: null, beyond: null };
    return { step: atStep, upTo: 2, focus: atStep === "origin" ? "origin" : atStep === "lines" ? "lines" : null, beyond: null };
  }, [result, atStep, tab]);
  const view = useMemo<View>(() => {
    const order = [...nums.keys()];
    const s = result.input.spec;
    const values: Record<string, string> = {
      cc: String(s.childCount), cr: num0(s.childRate), pc: String(s.parentCount), pr: num0(s.parentRate), cap: num0(s.lineCap),
      ps: num0(s.parentCount * s.parentRate), cs: num0(s.childCount * s.childRate), L: result.lines.at === null ? "—" : String(result.lines.at),
    };
    for (const a of arms) values[`t${a.reach}`] = num0(a.rate);
    return {
      r: result, arms, nums,
      hue: (id) => MOD_HUE[id] ?? Math.round((order.indexOf(id) * 137.508) % 360),
      sel, pick: (id) => setHist((h) => visit(h, "num", id)),
      v, pickVar: (k) => {
        if (DERIVED[k]) { setLitVar(null); setHist((h) => visit(h, "var", k)); }
        else setLitVar((cur) => (cur === k ? null : k));
      },
      varValue: (k) => values[k] ?? "?",
      mainRef,
      bases,
      kLook, setKLook, nLook, setNLook,
      pickLines: (L, grow) => {
        const top = result.lines.tried.length ? result.lines.tried[result.lines.tried.length - 1].L : L;
        onPick?.({ at: L, top: grow ? Math.max(top, L) : top });
      },
      busy, at, narrow,
    };
  }, [result, arms, nums, sel, v, bases, kLook, nLook, onPick, busy, at, narrow]);
  // 상자 폭 — 위저드 옆 창은 끌어서 폭이 바뀌므로 창 크기가 아니라 상자를 본다(formulaView.css 의 container query 와 같은 수)
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setNarrow(el.offsetWidth < WIDE));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // 보는 걸음 — 화면 높이의 35% 선을 지난 마지막 걸음 상자(`data-at`). 안쪽 스크롤(위저드 옆 창)도 잡게 capture 로 듣는다
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      if (hold.current && performance.now() < hold.current.until) { setAtStep(hold.current.step); return; }
      hold.current = null;
      const y = window.innerHeight * 0.35;
      let cur: AtStep = "inputs";
      for (const el of rootRef.current?.querySelectorAll<HTMLElement>("[data-at]") ?? []) if (el.getBoundingClientRect().top <= y) cur = el.dataset.at as AtStep;
      setAtStep(cur);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    window.addEventListener("scroll", on, { capture: true, passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on, { capture: true }); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  const hover = useHoverValue();
  const onMove = useCallback((by: -1 | 1) => setHist((h) => move(h, by)), []);
  const onClose = useCallback(() => setHist(close), []);
  // 곁에 둘 것이 있나 — 자식이 모자라 걸음 2 에서 멈춘 판에는 조건 목록도 후보도 없다
  const side = !!result.endState?.length && result.lines.childEnough;
  const pickTab = (id: RuleId) => {
    setTab(id);
    setAtStep("rules");
  };
  const spots: Spot[] = [{ step: "inputs" }, { step: "lines" }, { step: "origin" }, ...ruleTabs(result).map((x) => ({ step: "rules" as const, tab: x.id })), { step: "end" }];
  const spotAt = Math.max(0, spots.findIndex((s) => s.step === atStep && (atStep !== "rules" || s.tab === curRule(result, tab)?.id)));
  const goSpot = (k: number) => {
    const s = spots[k];
    if (s.tab) setTab(s.tab);
    hold.current = { step: s.step, until: performance.now() + 400 };
    // 같은 걸음 안(탭만 바뀜)이면 본문을 굴리지 않는다
    if (s.step !== atStep) rootRef.current?.querySelector(`[data-at="${s.step}"]`)?.scrollIntoView({ block: "start" });
    setAtStep(s.step);
    // 탭 줄은 옆으로 넘친다 — 고른 탭이 보이게 탭 줄만 옆으로 굴린다(본문은 세로로 움직이지 않는다)
    if (s.tab) requestAnimationFrame(() => {
      const b = rootRef.current?.querySelector<HTMLElement>(`[data-tab="${s.tab}"]`), list = b?.parentElement;
      if (!b || !list) return;
      const x = b.getBoundingClientRect(), l = list.getBoundingClientRect();
      if (x.left < l.left || x.right > l.right) list.scrollBy({ left: x.left - l.left - (l.width - x.width) / 2 });
    });
  };
  return (
    <Ctx.Provider value={view}>
      <div ref={rootRef} className={`cf${sel ? " focus" : ""}${v ? " vfocus" : ""}`} onMouseMove={hover.onMouseMove} onMouseLeave={hover.onMouseLeave}>
        <div className={`cf-wrap${side ? "" : " solo"}`}>
          <main ref={mainRef} className="cf-main">
            <header className="stack">
              <p>입력에서 끝까지, 프로그램이 경우의 수를 세는 흐름을 차례대로 따라갑니다. 걸음마다 규칙 하나가 <b>경우가 가진 어떤 값을 지웠나</b>와, 그래서 <b>식이 어떻게 바뀌었나</b>를 봅니다.</p>
              <p className="muted">식 속 수를 누르면 출처 창이 열려 그 수가 어디서 나왔는지 풀이를 보입니다. 창 안의 수를 누르면 그 수로 옮겨 가고, 이전 페이지 · 다음 페이지로 본 차례를 오갑니다. 같은 수는 같은 색입니다. 조건 목록은 곁(넓으면 오른쪽, 좁으면 아래)에 따라오며, 지금 보고 있는 규칙의 행을 칠합니다. 그 아래에는 그 규칙까지 건 뒤의 Filtered In Split Belt Candidate 와 그 규칙의 Filtered Out Split Belt Candidate 가 따라옵니다.</p>
              <DevOnly><p className="legend"><span className="fresh-in">초록 바탕</span>은 이번 판(2026-12-10)에 바뀐 곳입니다. 걸음 4 의 <i>두 끝에서 같은 차례</i> 를 뜻마다 세 탭(<i>한 끝에서 겹치지 않는다</i> · <i>두 끝 사이에서 교차하지 않는다</i> · <i>번호만 다른 것은 하나로</i> — 이름은 임시)으로 나눴습니다. 가운데 탭이 두 끝을 함께 세어 <i>교차</i> 를 보이고, 마지막 탭에서 두 끝이 다시 나뉩니다. 같은 날 끝마다 나눈 두 탭은 걷었습니다.</p></DevOnly>
            </header>
            {result.tables && <DevOnly><CalcTablesBox /></DevOnly>}
            <StepInputs note={note} />
            <StepLines />
            <StepStart />
            <StepRules tab={tab} onTab={pickTab} />
            <StepEnd />
            <DevOnly><TempFiveStagesBox /></DevOnly>
          </main>
          {side && (
            <div className="cf-side">
              <SideNav spots={spots} at={spotAt} go={goSpot} />
              <EndConds />
              <SideTable />
              <CandSide />
            </div>
          )}
        </div>
        <SourceModal page={page} prev={hist.pages[hist.at - 1]} next={hist.pages[hist.at + 1]} onMove={onMove} onClose={onClose} />
        {hover.node}
      </div>
    </Ctx.Provider>
  );
}
