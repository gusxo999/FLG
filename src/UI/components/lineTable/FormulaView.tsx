/**
 * 줄 표의 다섯 걸음 — *경우의 수 식 초안 1* 의 화면을 앱으로 옮겼다(2026-12-07 사용자 결정 2 — *"초안화면을 거의 그대로 앱에서 볼수있게 만들어주세요"*).
 * 까닭: 초안과 앱 화면이 따로 있으면 AI 가 어느 쪽을 보고 판단할지 헷갈린다 — 화면은 이것 하나다. 옛 초안(생성 스크립트 · 틀)은 옮긴 뒤 지웠다(커밋 기록에 있다).
 *
 * 받는 것은 셈의 결과 [MakeResult] 하나와 팔 길이마다 운반량이다. 위저드의 줄 표와 보기 판(가상의 값 · [examples.ts](./examples.ts))이 이 화면을 함께 쓴다.
 * 화면은 결과를 읽기만 한다 — 식 · 만드는 법 · 줄 수는 `autoLayout/lineTable/make/` 가 worker 에서 셈한다.
 *
 *   걸음 1 받은 값           변수 — 받은 값마다 색 · 이름을 두고, 뒤 걸음에서 그 값을 쓰는 곳에 같은 색으로 놓는다(누르면 같은 변수가 다 밝아진다)
 *   걸음 2 줄 수             받은 값만 읽는 두 The Rule 을 줄 수마다 판정한 표 · 어디서 나오나 · 줄 수 띠(① · ② · ③-가 · ③-나)
 *   걸음 3 원점              아무 The Rule 도 걸지 않은 식 · 만드는 법(임시용어) · *경우란* 창
 *   걸음 4 The Rule 을 차례로  `Apply Order` 3 부터 탭 하나씩 — 지운 경우 → 왜 → 식 → 만드는 법. 식 정의가 없는 The Rule 은 그렇다고만 보인다(미구현)
 *   걸음 5 끝                ③-가 · ③-나 · 남은 경우 · 만든 하나 · 아직 없는 것(미구현)
 *   출처 창                  식 속 수를 누르면 그 수의 풀이 — 기호로 쓴 식 → 수를 넣은 식 → 안쪽부터 계산 → 값, 받은 값까지 내려간다
 * 초안의 초록 · 빨강(이번 판에 바뀐 곳 · 다음 판에 지울 곳)은 옮기지 않았다 — 바뀐 곳은 git diff 가 보인다.
 * 화면이 넓으면 출처 창이 오른쪽에 붙어 따라오고, 좁으면(위저드 옆 창) 아래에 붙는다 — 폭은 화면이 아니라 이 상자의 폭으로 본다(container query · formulaView.css).
 */
import { createContext, Fragment, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { valueOf, type Choice, type Expr, type FormulaNumber, type FormulaStepData, type MadeLine } from "../../../autoLayout/lineTable/make/formula";
import type { MakeResult, RuleId, RuleRow } from "../../../autoLayout/lineTable/make/types";
import "./formulaView.css";

/** 팔 길이 하나의 운반량 — 고른 투입기 가운데 그 팔 길이에서 가장 빠른 것(값 표의 *투입기 — 팔 길이* 행) */
export interface Arm { reach: number; rate: number }

const big = (v: bigint | string) => BigInt(v).toLocaleString("en-US");
const num0 = (x: number) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 1000) / 1000));
const hueStyle = (h: number) => ({ "--h": h }) as CSSProperties;
/** 출처 창이 오른쪽에 붙는 폭 — formulaView.css 의 container query 와 같은 수 */
const WIDE = 860;
/** 만드는 법의 고를 거리를 몇 개까지 적나 */
const LIMIT = 24;

/** 탭 · 머리의 짧은 이름 — 내용을 풀어 쓴 문장은 [RuleRow.rule] */
const NAMES: Record<RuleId, string> = {
  linesCap: "줄 수가 받는 합을 나를 만큼", childSum: "자식이 받는 합만큼 낼 수 있나", contiguous: "이어진 번호",
  sameOrder: "두 끝에서 같은 차례", adjacent: "한 머신을 나눠 갖는 줄은 번호가 이어진다",
  lastChild: "The Small Share Rule 1", lastParent: "The Small Share Rule 2",
  parentAll: "The parent 는 모두 다 받는다", childCap: "The child 한 대는 낼 수 있는 양까지", lineCap: "The Belt Line 하나는 Cap 까지", shares: "The Small Share Rule 3",
};
const FROM: Record<FormulaNumber["from"], string> = { value: "받은 값", option: "Option Table 을 셌다", made: "식이 만든 수", counted: "셌다 · 식이 없다", index: "식 속 차례", constant: "규칙 속 상수" };

/**
 * The Rule 마다 읽는 것 — 어느 끝의 Visit Sequence 와 어느 양. 규칙 문장에서 읽었다.
 * 구조 규칙은 한 끝 안에서 판정하고, 두 끝을 묶는 것은 양을 읽는 규칙뿐이다(시험 전용 잣대 ruler/machine.ts 의 view 도 끝마다 따로 본다).
 */
const READS: Partial<Record<RuleId, [string | null, string | null]>> = {
  contiguous: ["두 끝 다 · 끝마다 따로: 줄 하나의 Visit Sequence 하나씩", null],
  sameOrder: ["두 끝 다 · 끝마다 따로: 여러 줄의 Visit Sequence 를 함께", null],
  adjacent: ["두 끝 다 · 끝마다 따로: 여러 줄의 Visit Sequence 를 함께", null],
  lastChild: ["The child 쪽 끝: 여러 줄의 Visit Sequence 를 함께", null],
  lastParent: ["The parent 쪽 끝: 여러 줄의 Visit Sequence 를 함께", null],
  parentAll: ["The parent 쪽 끝", "계획한 양"],
  childCap: ["The child 쪽 끝", "계획한 양"],
  lineCap: [null, "계획한 양"],
  shares: ["두 끝 다", "계획한 양"],
};

/** 받은 값에서 오는 변수 — 이름 · 색. 팔 길이마다 운반량은 `t<팔 길이>` */
const VARS: Record<string, [string, number]> = {
  cc: ["The child 대수", 205], cr: ["The child 한 대가 내는 양", 175], pc: ["The parent 대수", 28], pr: ["The parent 한 대가 받는 양", 350],
  cap: ["The Belt Line Cap", 275], ps: ["The parent 가 받는 합", 318], cs: ["The child 가 낼 수 있는 합", 140], L: ["The Belt Line 수", 95],
};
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
  sel: string | null;
  pick: (id: string, inAside: boolean) => void;
  v: string | null;
  pickVar: (k: string) => void;
  varValue: (k: string) => string;
  mainRef: RefObject<HTMLElement | null>;
}
const Ctx = createContext<View | null>(null);
const useView = () => useContext(Ctx)!;
/** 출처 창 안의 수인가 — 출처 창에서 누르면 늘 그 수로 옮겨 간다(본문에서 같은 수를 다시 누르면 닫는다) */
const InAside = createContext(false);

const isConst = (n: FormulaNumber) => n.from === "constant" || n.from === "index";

/** 받은 값 하나 — 색 칩(누르면 같은 변수가 쓰인 곳이 모두 밝아진다) */
function Var({ k }: { k: string }) {
  const c = useView();
  const [name, h] = varMeta(k);
  return <button type="button" className={`var${c.v === k ? " hit" : ""}`} style={hueStyle(h)} title={name} onClick={() => c.pickVar(k)}>{c.varValue(k)}</button>;
}
function VName({ k }: { k: string }) {
  const c = useView();
  const [name, h] = varMeta(k);
  return <span className={`vname${c.v === k ? " hit" : ""}`} style={hueStyle(h)}>{name}</span>;
}

/** 식 속 수 — 같은 수는 같은 색. 누르면 출처 창에 풀이 */
function Num({ id }: { id: string }) {
  const c = useView(), inAside = useContext(InAside);
  const n = c.nums.get(id);
  if (!n) return <span className="v">{id}</span>;
  return (
    <button type="button" data-id={id} className={`num${isConst(n) ? " c" : ""}${c.sel === id ? " hit" : ""}`} style={hueStyle(c.hue(id))} title={n.name} onClick={() => c.pick(id, inAside)}>
      {big(n.value)}
    </button>
  );
}
/** 식 속 수를 기호로 — 아래첨자는 `_` 뒤 */
function Sym({ id }: { id: string }) {
  const c = useView(), inAside = useContext(InAside);
  const n = c.nums.get(id)!;
  const [b, sub] = n.sym.split("_");
  return (
    <button type="button" data-id={id} className={`num sym${isConst(n) ? " c" : ""}${c.sel === id ? " hit" : ""}`} style={hueStyle(c.hue(id))} title={`${n.name} = ${big(n.value)}`} onClick={() => c.pick(id, inAside)}>
      {b}{sub && <sub>{sub}</sub>}
    </button>
  );
}

/** 위첨자 — 복사해도 ^ 가 남게 */
const Sup = ({ single, children }: { single: boolean; children: ReactNode }) => (
  <><span className="cp">{single ? "^" : "^("}</span><sup>{children}</sup>{!single && <span className="cp">)</span>}</>
);

/** 식 그리기 — 수는 칩 */
function ex(e: Expr): ReactNode {
  const w = (x: Expr, kinds: Expr["kind"][]) => (kinds.includes(x.kind) ? <>({ex(x)})</> : ex(x));
  switch (e.kind) {
    case "num": return <Num id={e.id} />;
    case "add": return <>{ex(e.first)}{e.rest.map((t, i) => <Fragment key={i}>{` ${t.sign < 0 ? "−" : "+"} `}{w(t.e, ["add"])}</Fragment>)}</>;
    case "mul": return <>{e.factors.map((f, i) => <Fragment key={i}>{i ? " × " : ""}{w(f, ["add"])}</Fragment>)}</>;
    case "pow": return <>{w(e.base, ["add", "mul", "pow"])}<Sup single={e.exp.kind === "num"}>{ex(e.exp)}</Sup></>;
    case "binom": return <>C({ex(e.top)}, {ex(e.bottom)})</>;
    case "fact": return <>{w(e.of, ["add", "mul", "pow"])}!</>;
  }
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** 다시 묶은 꼴과 견주어 바뀐 항에 노란 바탕 */
function terms(e: Expr, ref: Expr): ReactNode {
  if (e.kind !== "add" || ref.kind !== "add" || e.rest.length !== ref.rest.length) return ex(e);
  const T = [e.first, ...e.rest.map((t) => t.e)], R = [ref.first, ...ref.rest.map((t) => t.e)], S = [1, ...e.rest.map((t) => t.sign)];
  return T.map((t, i) => {
    const body = i && t.kind === "add" ? <>({ex(t)})</> : ex(t);
    const h = same(t, R[i]) ? body : <span className="term changed">{body}</span>;
    return <Fragment key={i}>{i ? ` ${S[i] < 0 ? "−" : "+"} ` : ""}{h}</Fragment>;
  });
}
/** 두 끝의 인수의 곱 — 앞 걸음과 견주어 바뀐 끝에 노란 바탕 */
function FormulaLine({ s, prev }: { s: FormulaStepData; prev?: FormulaStepData }) {
  const f = s.formula;
  const ch = !!prev && !s.regrouped && !same(prev.formula.child, f.child), pa = !!prev && !same(prev.formula.parent, f.parent);
  return (
    <>
      <span className={`end${ch ? " changed" : ""}`} title="만드는 쪽(The child) 인수">({s.regrouped ? terms(f.child, s.regrouped.child) : ex(f.child)})</span>
      {" × "}
      <span className={`end${pa ? " changed" : ""}`} title="쓰는 쪽(The parent) 인수">({ex(f.parent)})</span>
    </>
  );
}

/** 걸음 하나 — 접고 펴는 상자 */
function StepBox({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="box">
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
    <StepBox eyebrow="걸음 1 · 받은 값" title="무엇을 받아 계산하나">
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

/** 걸음 2 — 줄 수(받은 값만 읽는 두 The Rule) */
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
    <StepBox eyebrow="걸음 2 · 줄 수" title="어느 줄 수의 경우를 세나">
      <p className="legend">받은 값만 읽는 두 규칙(<code>Apply Order</code> 1 · 2)은 줄 수마다 그 줄 수의 경우를 <b>모두 지우거나 모두 남깁니다</b>. 경우를 만들기 전에 판정할 수 있어서 원점보다 앞에 둡니다.</p>
      <div className="stack">
        <article className="rule">
          <RuleHead r={r1} />
          <p className="sentence">{r1.rule}</p>
          <p className="reads"><b>읽는 것</b> 줄 수 · 줄 하나가 나르는 양 · The parent 가 받는 합</p>
          <div className="part removed">
            <h4>지운 경우</h4>
            <Vars>
              <span><VName k="cap" /></span><span className="f"><Var k="cap" /> <span className="muted">받은 값</span></span>
              <span><VName k="ps" /></span><span><span>= <VName k="pc" /> × <VName k="pr" /></span><br /><span className="f">= <Var k="pc" /> × <Var k="pr" /> = <Var k="ps" /></span></span>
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
              <span><VName k="cs" /></span><span><span>= <VName k="cc" /> × <VName k="cr" /></span><br /><span className="f">= <Var k="cc" /> × <Var k="cr" /> = <Var k="cs" /></span></span>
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
        {g.childEnough ? <LineStrip /> : <p className="stop">여기서 멈춥니다. 자식이 모자라 어떤 줄 수에서도 경우가 남지 않으므로, 뒤의 걸음은 세지 않습니다.</p>}
      </div>
    </StepBox>
  );
}

/** 줄 수 띠 — 줄 수마다 ① · ② · ③-가 · ③-나 가운데 어디에 드나를 이 판의 값으로 */
function LineStrip() {
  const { r } = useView();
  const g = r.lines, at = g.at ?? g.min;
  const tried = new Map(g.tried.map((t) => [t.L, BigInt(t.values[t.values.length - 1])]));
  const top = Math.max(g.min, at);
  const cells: ReactNode[] = [];
  for (let l = 1; l <= top; l++) {
    const tags: string[] = [];
    if (l < g.min) tags.push("①");
    else {
      tags.push(l === g.min ? "② 바닥" : "②");
      if (tried.has(l)) tags.push(tried.get(l)! > 0n ? "③-가" : "남은 경우 0");
      if (l === at) tags.push("③-나");
    }
    cells.push(<div key={l} className={`lc${l < g.min ? " out" : ""}${l === at ? " chosen" : ""}`}><b>{l}</b><small>{tags.join(" · ")}</small></div>);
  }
  return (
    <div className="part">
      <h4><VName k="L" />마다</h4>
      <div className="lcs">{cells}<div className="lc"><b>{top + 1} …</b><small>② · 세지 않았다</small></div></div>
      <p className="legend">
        ① <VName k="L" /> × <VName k="cap" /> 이 <VName k="ps" />에 모자란다 · ② 모자라지 않는다 · ③-가 식이 있는 규칙을 다 지나 남은 경우가 있다 ·
        ③-나 그 가운데 고른 줄 수(목표: 줄 수가 적은 것). 걸음 3 부터는 ③-나 의 줄 수를 셉니다.
      </p>
    </div>
  );
}

/** 만드는 법의 고르기 — 무엇을 고르나 · 고를 거리(실제 값) · 앞 걸음과 견주어 지운 것 */
function Choices({ list, prev, after = false }: { list: Choice[]; prev?: Choice[]; after?: boolean }) {
  const prevWhat = new Set((prev ?? []).map((x) => x.what));
  return (
    <div className="choices">
      {list.map((ch) => {
        const before = prev?.find((x) => x.what === ch.what);
        const now = new Set(ch.options);
        const removed = after && before ? before.options.filter((o) => !now.has(o)) : null;
        return (
          <div key={ch.what} className="choice">
            <span className="what">{ch.what}</span>{" "}
            {ch.options.slice(0, LIMIT).map((o) => <span key={o} className="opt">{o}</span>)}
            {ch.options.length > LIMIT ? <span className="muted"> … 모두 {big(BigInt(ch.options.length))} 가지</span> : <span className="muted"> ({ch.options.length} 가지)</span>}
            {removed && (removed.length
              ? <> · <span className="muted">지운 것</span> {removed.slice(0, LIMIT).map((o) => <span key={o} className="opt gone">{o}</span>)}
                {removed.length > LIMIT ? <span className="muted"> … 모두 {big(BigInt(removed.length))} 가지</span> : <span className="muted"> ({removed.length} 가지)</span>}</>
              : <> · <span className="muted">지운 것 없음 (0 가지)</span></>)}
            {after && !prevWhat.has(ch.what) && <> <span className="chip tmp">새로 생긴 고르기</span></>}
          </div>
        );
      })}
    </div>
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

/** 걸음 3 — 원점 */
function StepStart({ onCase }: { onCase: () => void }) {
  const c = useView();
  const { r } = c;
  const s0 = r.steps[0];
  if (!s0 || r.lines.at === null) {
    return <StepBox eyebrow="걸음 3 · 원점" title="② 의 줄 수에서, 아무 규칙도 걸지 않으면 경우가 몇 개인가"><p className="muted">걸음 2 에서 멈춰 세지 않습니다.</p></StepBox>;
  }
  const L = r.lines.at, Ls = r.lines.tried.map((t) => t.L);
  const times = (id: string) => (
    <>{Array.from({ length: L }, (_, i) => <Fragment key={i}>{i ? " × " : ""}<Num id={id} /></Fragment>)} = {big(c.nums.get(id)!.value ** BigInt(L))}</>
  );
  return (
    <StepBox eyebrow="걸음 3 · 원점" title="② 의 줄 수에서, 아무 규칙도 걸지 않으면 경우가 몇 개인가">
      <div className="stack">
        <Vars><span><VName k="L" /></span><span className="f"><Var k="L" /> <span className="muted">{Ls.length === 1 ? "걸음 2 의 ② 바닥" : `걸음 2 의 ② 바닥(${Ls[0]})부터 올려, 남은 경우가 처음 생긴 줄 수`}</span></span></Vars>
        <div><button type="button" className="pick" onClick={onCase}>경우란?</button></div>
        <div className="scroll">
          <table>
            <thead><tr><th>끝</th><th>머신 대수</th><th>줄 하나가 고르는 Visit Sequence 가짓수</th><th><VName k="L" />만큼 곱하면</th></tr></thead>
            <tbody>
              <tr><td>The child</td><td className="f"><Var k="cc" /></td><td className="f"><Num id="s.c" /></td><td className="f">{times("s.c")}</td></tr>
              <tr><td>The parent</td><td className="f"><Var k="pc" /></td><td className="f"><Num id="s.p" /></td><td className="f">{times("s.p")}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="formula"><FormulaLine s={s0} /> = <b>{big(valueOf(s0.formula.child, s0.formula.numbers) * valueOf(s0.formula.parent, s0.formula.numbers))}</b></div>
        <div className="part make">
          <h4>만드는 법(임시용어)</h4>
          <div className="eqrow"><span className="lab"><VName k="L" />마다<br />끝마다 하나씩 고른다</span><Choices list={s0.making.choices} /></div>
        </div>
      </div>
    </StepBox>
  );
}

const stepValue = (s: FormulaStepData) => valueOf(s.formula.child, s.formula.numbers) * valueOf(s.formula.parent, s.formula.numbers);

/** The Rule 이 읽는 것 — 어느 끝의 Visit Sequence 와 어느 양 */
function ReadsLine({ id }: { id: RuleId }) {
  const x = READS[id];
  if (!x) return null;
  const [end, qty] = x;
  const no = <span className="muted">읽지 않는다</span>;
  return (
    <div className="reads readsgrid">
      <b className="full">읽는 것</b>
      <span>Visit Sequence</span>
      <span>{end ? end.split(": ").map((p, i) => <Fragment key={i}>{i ? <br /> : null}{p}</Fragment>) : no}</span>
      <span>양</span>
      <span>{qty ? <b>{qty}</b> : no}</span>
    </div>
  );
}

/** 왜 거나 — 설명 문장 대신 이 판에 규칙을 걸어 보인다 */
function WhyPart({ s }: { s: FormulaStepData }) {
  if (s.rule !== "contiguous") return null;
  return (
    <div className="part calc">
      <h4>왜 거나</h4>
      <Vars>
        <span>게임 사실인가</span><span>아니다</span><span>앱의 목적인가</span><span>아니다</span>
        <span>그러면</span><span>옛 셈은 품목의 누적 양을 줄마다 잘라 경우를 만들었고, 이 성질은 그 만드는 법 안에 들어 있었다. 끄고 켜는 규칙이 아니라 작은 공간을 만드는 법이라 늘 건다.</span>
      </Vars>
      <p className="muted small">출처: 용어 사전 §The Interim Rule · 줄 표 결정 기록 2026-11-14(임시 규칙 셋의 출처) · 2026-12-07(늘 건다).</p>
    </div>
  );
}

/** 걸음 4 의 덩이 하나 — 식이 있는 The Rule */
function StepBlock({ i }: { i: number }) {
  const { r } = useView();
  const s = r.steps[i], prev = r.steps[i - 1], rule = r.rules.find((x) => x.id === s.rule)!;
  const gone = stepValue(prev) - stepValue(s);
  const m = s.making;
  const nowWhat = new Set(m.choices.map((x) => x.what));
  const goneWhat = prev.making.choices.filter((x) => !nowWhat.has(x.what)).map((x) => `'${x.what}'`);
  return (
    <article className="rule">
      <RuleHead r={rule} />
      <p className="sentence">{rule.rule}</p>
      <ReadsLine id={rule.id} />
      <p className="reads"><b>판정하려고 보는 것</b> {s.reads}</p>
      <div className="part removed">
        <h4>지운 경우</h4>
        {s.removed && <p>{s.removed.text}</p>}
        {s.removed?.example ? <p className="example">보기 — {s.removed.example}</p> : <p className="muted">이 판에는 그런 경우가 없습니다.</p>}
        <p className="count">지운 경우 {big(gone)} 개 → 남은 경우 {big(stepValue(s))} 개</p>
        <p className="count">줄 수마다 남은 경우: {r.lines.tried.map((t) => `줄 ${t.L} 개 → ${big(t.values[i])}`).join(" · ")}</p>
      </div>
      <WhyPart s={s} />
      <div className="part calc">
        <h4>식</h4>
        <div className="eqrow">
          <span className="lab">바뀌기 전</span><span className="formula"><FormulaLine s={prev} /></span>
          {s.regrouped && <><span className="lab">이 규칙이 읽는 묶음으로 다시 쓰면 (값은 같다)</span><span className="formula">({ex(s.regrouped.child)}) × ({ex(s.formula.parent)})</span></>}
          <span className="lab">바뀐 뒤</span><span className="formula"><FormulaLine s={s} prev={prev} /> = <b>{big(stepValue(s))}</b></span>
        </div>
        <p className="legend"><b>바꾸는 꼴</b> {s.form}. 노란 바탕이 바뀐 자리입니다.</p>
        <p>{s.text}</p>
      </div>
      <div className="part make">
        <h4>만드는 법(임시용어)</h4>
        <div className="eqrow">
          <span className="lab">바뀌기 전<br />(앞 걸음의 만드는 법)</span><Choices list={prev.making.choices} />
          <span className="lab">바뀐 뒤</span>
          <div>
            <Choices list={m.choices} prev={prev.making.choices} after />
            {goneWhat.length > 0 && <p className="legend mt">앞 걸음의 {goneWhat.join(" · ")} 고르기는 위의 새로 생긴 고르기들로 바뀌었습니다.</p>}
          </div>
        </div>
        <p>{m.text}</p>
        {m.examples.length > 0 && <p className="legend">아래는 이 만드는 법으로 만든 보기입니다.</p>}
        {m.examples.map((e) => (
          <Fragment key={e.label}>
            <p className="legend mt"><b>{e.label}</b> — 번호 {big(e.index)}</p>
            <LinesTable lines={e.lines} />
          </Fragment>
        ))}
      </div>
    </article>
  );
}

/** 걸음 4 — The Rule 마다 탭(`Apply Order` 3 부터). 식이 있는 The Rule 은 덩이 전체, 없는 것은 문장과 까닭 */
function StepRules({ tab, onTab }: { tab: RuleId | null; onTab: (id: RuleId) => void }) {
  const { r } = useView();
  const title = "규칙마다 지운 경우와 바뀐 식";
  if (!r.steps.length) return <StepBox eyebrow="걸음 4 · 규칙을 차례로" title={title}><p className="muted">걸음 2 에서 멈춰 세지 않습니다.</p></StepBox>;
  const rules = r.rules.filter((x) => x.applyOrder >= 3);
  const stepOf = (id: RuleId) => r.steps.findIndex((s) => s.rule === id);
  const cur = rules.find((x) => x.id === tab) ?? rules.find((x) => stepOf(x.id) >= 0) ?? rules[0];
  const i = stepOf(cur.id);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const j = rules.indexOf(cur), k = (j + (e.key === "ArrowRight" ? 1 : -1) + rules.length) % rules.length;
    onTab(rules[k].id);
    (e.currentTarget.querySelector(`[data-tab="${rules[k].id}"]`) as HTMLElement | null)?.focus();
    e.preventDefault();
  };
  return (
    <StepBox eyebrow="걸음 4 · 규칙을 차례로" title={title}>
      <p className="legend">
        규칙 하나가 탭 하나입니다. <code>Apply Order</code> 차례대로 놓았고, 탭마다 그 규칙이 <b>지운 경우</b>를 먼저 보이고, 그래서 <b>식</b>이 어떻게 바뀌었나를 아래에 둡니다.
        걸음 2 의 두 규칙이 줄 수의 축에서 일했다면, 여기 규칙들은 <b>줄 수마다의 식 안</b>에서 일합니다 — 같은 줄 수의 경우 가운데 어떤 것은 남기고 어떤 것은 지웁니다.
      </p>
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
            <ReadsLine id={cur.id} />
            <p className="legend">{!cur.enabled ? "앱의 기본에서 꺼 둔 규칙입니다." : "식 정의가 아직 없는 규칙입니다. 이 규칙이 지우는 경우를 아직 모릅니다."}</p>
          </article>
        )}
      </div>
    </StepBox>
  );
}

/** 걸음 5 — 끝 */
function StepEnd() {
  const { r } = useView();
  const title = "남은 경우 · 고른 줄 수 · 만든 하나";
  const last = r.steps[r.steps.length - 1];
  if (!last || r.lines.at === null) return <StepBox eyebrow="걸음 5 · 끝" title={title}><p className="stop">자식이 모자라 걸음 2 에서 멈췄습니다. 남은 경우는 없습니다.</p></StepBox>;
  const L = r.lines.at;
  const has = r.lines.tried.filter((t) => BigInt(t.values[t.values.length - 1]) > 0n).map((t) => t.L);
  return (
    <StepBox eyebrow="걸음 5 · 끝" title={title}>
      <div className="stack">
        <div className="inputs">
          <div><span className="k">③-가 남은 경우가 있는 줄 수</span><span className="v">{has.join(" · ")} …</span></div>
          <div><span className="k">③-나 고른 줄 수</span><span className="v">{L}</span></div>
          <div><span className="k">줄 {L} 개의 남은 경우</span><span className="v">{big(stepValue(last))}</span></div>
        </div>
        <p>③-가 는 남은 경우가 하나라도 있는 줄 수입니다. 바닥에서 하나씩 올려 세다가 처음 나온 데서 멈추므로, 그 위의 줄 수(…)는 세지 않았습니다. ③-나 는 그 가운데 목표(<i>줄 수가 적은 것</i>)로 고른 하나입니다.</p>
        <h3>만든 하나</h3>
        {r.made
          ? <><p>마지막 규칙의 만드는 법(임시용어)으로 줄 {L} 개의 번호 0 의 경우를 만들었습니다. 고르는 차례가 규칙을 지키게 지어져 있어, 만든 뒤에 확인하지 않습니다.</p><LinesTable lines={r.made} /></>
          : <p className="muted">남은 경우가 없어 만들지 않았습니다.</p>}
        {r.pending.length > 0 && (
          <div className="pending">
            <h4>아직 없는 것 — 미구현</h4>
            {r.pending.map((p) => <p key={p.what}><b>{p.what}</b>. <span className="muted">{p.why}</span></p>)}
          </div>
        )}
      </div>
    </StepBox>
  );
}

/** 누르면 뜨는 창 — 경우란 */
function CaseModal({ onClose }: { onClose: () => void }) {
  const { r, nums } = useView();
  const s = r.input.spec, L = r.lines.at ?? 0;
  const sc = nums.get("s.c")!.value, sp = nums.get("s.p")!.value;
  const choices = r.steps[0]?.making.choices ?? [];
  const closeRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const list = (opts: string[] | undefined, n: number) => (n <= 3 && opts
    ? <div className="seqs">{opts.map((x) => <span key={x}>{x}</span>)}</div>
    : <p className="muted">머신이 {n} 대라 다 적지 않습니다. 가짓수는 {n} + 2 × (2<sup>{n}</sup> − 1 − {n}) 입니다.</p>);
  return createPortal(
    <div className="cf-modal" role="dialog" aria-modal="true" aria-labelledby="cf-m-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet">
        <div className="top"><h2 id="cf-m-title">경우란</h2><button type="button" className="close" ref={closeRef} onClick={onClose}>닫기</button></div>
        <p>The child 머신들이 낸 물건을 벨트 줄 {L} 개로 The parent 머신들에 나릅니다. 줄마다 정할 것은 <b>두 끝에서 어느 머신 앞을 어떤 차례로 지나가나</b>입니다. 줄이 한 끝에서 들르는 머신과 그 차례를 <b>Visit Sequence</b> 라고 부릅니다.</p>
        <p>벨트는 머신 줄을 따라 한 방향으로 흐르므로, 들르는 머신을 고르면 차례는 번호가 커지는 쪽과 작아지는 쪽 둘 가운데 하나입니다. 머신 하나만 들르면 차례는 하나뿐입니다.</p>
        <h3>The child 쪽 ({s.childCount} 대) — {big(sc)} 가지</h3>{list(choices[0]?.options, s.childCount)}
        <h3>The parent 쪽 ({s.parentCount} 대) — {big(sp)} 가지</h3>{list(choices[1]?.options, s.parentCount)}
        <p><b>경우 하나</b>는 모든 줄이 The child 쪽에서 하나, The parent 쪽에서 하나를 고른 것입니다. 줄마다 따로 고르므로 경우의 수는 (The child 쪽 가짓수를 줄 수만큼 곱한 것) × (The parent 쪽 가짓수를 줄 수만큼 곱한 것)입니다. 이 판에서는 ({big(sc)} 를 {L} 번) × ({big(sp)} 를 {L} 번) 곱합니다.</p>
        <p>규칙은 이 경우들 가운데 지을 수 없거나 앱의 목적에 맞지 않는 것을 지웁니다. 걸음 4 가 그 과정입니다.</p>
      </div>
    </div>,
    document.body,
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
            <span className="lhs">{i ? null : <Sym id={id} />}</span>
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

function Source({ onClose }: { onClose: () => void }) {
  const c = useView();
  const [uses, setUses] = useState(0);
  const sel = c.sel && c.nums.has(c.sel) ? c.sel : null;
  useLayoutEffect(() => {
    setUses(sel ? c.mainRef.current?.querySelectorAll(`button.num[data-id="${CSS.escape(sel)}"]`).length ?? 0 : 0);
  });
  if (!sel) {
    return (
      <aside className="src" data-open="0" aria-live="polite">
        <div className="eyebrow">출처</div>
        <p className="muted">식 속 수를 누르면 그 수가 어디서 왔는지 여기에 풀이가 뜹니다.</p>
      </aside>
    );
  }
  const n = c.nums.get(sel)!;
  const cls = ({ made: "made", counted: "cnt", constant: "c", index: "c" } as Partial<Record<FormulaNumber["from"], string>>)[n.from] ?? "";
  return (
    <InAside.Provider value={true}>
      <aside className="src" data-open="1" aria-live="polite">
        <div className="top"><div className="eyebrow">출처</div><button type="button" className="close" onClick={onClose}>닫기</button></div>
        <div><span className={`badge ${cls}`}>{FROM[n.from]}</span></div>
        <h3>{n.name}</h3>
        <div className="val">{big(n.value)}</div>
        <p className="how">{n.how}</p>
        {n.def || n.from === "counted" ? <><div className="muted small">풀이</div><Chain id={sel} /></> : <p className="muted small">식으로 나온 수가 아닙니다.</p>}
        <p className="muted small">이 화면에서 {uses} 군데에 쓰였습니다. 식 속 수를 누르면 그 수로 옮겨 갑니다.</p>
      </aside>
    </InAside.Provider>
  );
}

/**
 * 다섯 걸음 화면 — `note` 는 걸음 1 머리에 놓는 글(보기 판이면 그 판이 보이려는 것, 위저드면 값이 어디서 왔나).
 * 걸음 1 은 늘 보이고, 2 ~ 5 는 셈의 결과를 읽는다. 자식이 모자라면 걸음 2 에서 멈췄다고 보인다.
 */
export default function FormulaView({ result, arms, note }: { result: MakeResult; arms: Arm[]; note?: ReactNode }) {
  const [sel, setSel] = useState<string | null>(null);
  const [v, setV] = useState<string | null>(null);
  const [tab, setTab] = useState<RuleId | null>(null);
  const [caseOpen, setCaseOpen] = useState(false);
  const closeCase = useCallback(() => setCaseOpen(false), []);
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const last = result.steps[result.steps.length - 1];
  const nums = useMemo<ReadonlyMap<string, FormulaNumber>>(() => last?.formula.numbers ?? new Map(), [last]);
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
      hue: (id) => Math.round((order.indexOf(id) * 137.508) % 360),
      sel, pick: (id, inAside) => setSel((cur) => (cur === id && !inAside ? null : id)),
      v, pickVar: (k) => setV((cur) => (cur === k ? null : k)),
      varValue: (k) => values[k] ?? "?",
      mainRef,
    };
  }, [result, arms, nums, sel, v]);
  // 넓은 상자에서는 처음부터 수 하나의 출처를 띄워 둔다(이어진 번호가 지운 수) — 좁으면 출처 창이 본문을 가리므로 누를 때만
  const wide = () => (rootRef.current?.offsetWidth ?? 0) >= WIDE;
  useLayoutEffect(() => {
    setSel(wide() && nums.has("ct.x.c") ? "ct.x.c" : null);
  }, [nums]);
  const pickTab = (id: RuleId) => {
    setTab(id);
    setSel(id === "contiguous" && wide() && nums.has("ct.x.c") ? "ct.x.c" : null);
  };
  return (
    <Ctx.Provider value={view}>
      <div ref={rootRef} className={`cf${sel ? " focus" : ""}${v ? " vfocus" : ""}`}>
        <div className="cf-wrap">
          <main ref={mainRef} className="cf-main">
            <header className="stack">
              <p>입력에서 끝까지, 프로그램이 경우의 수를 세는 흐름을 차례대로 따라갑니다. 걸음마다 규칙 하나가 <b>어떤 경우를 지웠나</b>와, 그래서 <b>식이 어떻게 바뀌었나</b>를 봅니다.</p>
              <p className="muted">식 속 수를 누르면 출처 창(넓으면 오른쪽, 좁으면 아래)에 그 수가 어디서 나왔는지 풀이가 뜹니다. 같은 수는 같은 색입니다.</p>
            </header>
            <StepInputs note={note} />
            <StepLines />
            <StepStart onCase={() => setCaseOpen(true)} />
            <StepRules tab={tab} onTab={pickTab} />
            <StepEnd />
          </main>
          <Source onClose={() => setSel(null)} />
        </div>
        {caseOpen && <CaseModal onClose={closeCase} />}
      </div>
    </Ctx.Provider>
  );
}
