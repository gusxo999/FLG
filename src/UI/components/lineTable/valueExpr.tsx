/**
 * 값 표의 식 조각 — 행에는 식만 적고, 마우스를 올린 자리의 값을 띄운다(2026-12-10 사용자 — 행에서 걷은 값을 호버로 본다).
 *
 * 값을 띄우는 단위: 곱 · 더하기의 항 하나하나와, 칸(또는 줄) 전체. 거듭제곱 · C(·, ·) · 계승 · 이름 붙인 덩이는 통째로 한 단위다 —
 * C(12, 2)⁰ × 12⁴ 의 칸에서 C(12, 2)⁰ 위는 C(12, 2)⁰ 의 값, 12⁴ 위는 12⁴ 의 값, 그 밖의 칸 안은 칸 전체의 값(사용자 2026-12-10 — 올린 자리의 식 하나).
 * 그래서 C(12, 2)⁰ 안의 C(12, 2) 는 따로 띄우지 않는다. 밑이 괄호로 묶은 식이면 괄호 안의 항은 다시 단위다. 맨 수 하나는 단위가 아니다(제 값이 곧 글자다).
 * 글자(j · k)가 든 조각은 값이 없어 바깥 단위의 값이 뜬다.
 *
 * 뿌리에 [useHoverValue] 를 붙이면 마우스 아래에서 가장 안쪽의 단위(`data-v`)를 밝히고 그 값을 띄운다.
 */
import { Fragment, useRef, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** 식 조각 */
export type D =
  | { k: "n"; v: bigint }
  | { k: "s"; t: ReactNode }
  | { k: "C"; a: D; b: D }
  | { k: "^"; b: D; e: D }
  | { k: "!"; x: D }
  | { k: "×"; xs: D[] }
  | { k: "+"; xs: D[]; neg: boolean[]; gap?: number; v?: bigint }
  | { k: "w"; t: ReactNode; v: bigint | null }
  | { k: "lab"; t: ReactNode; x: D };

type In = D | number | bigint | string;
const d = (x: In): D => (typeof x === "object" ? x : typeof x === "string" ? { k: "s", t: x } : { k: "n", v: BigInt(x) });

/** C(a, b) */
export const bin = (a: In, b: In): D => ({ k: "C", a: d(a), b: d(b) });
/** b^e */
export const pw = (b: In, e: In): D => ({ k: "^", b: d(b), e: d(e) });
/** x! */
export const fact = (x: In): D => ({ k: "!", x: d(x) });
export const mul = (...xs: In[]): D => ({ k: "×", xs: xs.map(d) });
export const add = (...xs: In[]): D => ({ k: "+", xs: xs.map(d), neg: xs.map(() => false) });
/** a − b − … */
export const sub = (a: In, ...bs: In[]): D => ({ k: "+", xs: [a, ...bs].map(d), neg: [false, ...bs.map(() => true)] });
/** 부호를 섞은 더하기 — sgn([1, 3], [-1, 2], [1, 1]) 은 3 − 2 + 1 */
export const sgn = (...ts: [1 | -1, In][]): D => ({ k: "+", xs: ts.map(([, x]) => d(x)), neg: ts.map(([s]) => s < 0) });
/** 가운데를 줄인 더하기 — 앞의 `head` 개 · … · 끝의 하나(항이 head + 1 개 이하면 다 적는다). 값은 줄인 항까지 더한 `v` */
export const addGap = (xs: In[], head: number, v: bigint): D =>
  xs.length <= head + 1 ? add(...xs) : { k: "+", xs: [...xs.slice(0, head), xs[xs.length - 1]].map(d), neg: new Array<boolean>(head + 1).fill(false), gap: head, v };
/** 이름 붙인 덩이 — 값은 셈이 준다(T(3, 2) · Σ … · 'f 행의 자리의 합' 따위). 값이 없으면 null */
export const named = (t: ReactNode, v: bigint | null): D => ({ k: "w", t, v });
/** 이름표를 단 조각 — 이름표 위에서도 그 조각의 값이 뜬다 */
export const lab = (t: ReactNode, x: In): D => ({ k: "lab", t, x: d(x) });

function binom(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n || k > n) return 0n;
  const kk = k > n - k ? n - k : k;
  let r = 1n;
  for (let i = 1n; i <= kk; i++) r = (r * (n - kk + i)) / i;
  return r;
}
const factorial = (x: bigint) => {
  let r = 1n;
  for (let i = 2n; i <= x; i++) r *= i;
  return r;
};

/** 조각의 값 — 글자가 들어 있으면 null */
export function val(x: D): bigint | null {
  switch (x.k) {
    case "n": return x.v;
    case "s": return null;
    case "C": { const a = val(x.a), b = val(x.b); return a === null || b === null ? null : binom(a, b); }
    case "^": { const b = val(x.b), e = val(x.e); return b === null || e === null || e < 0n ? null : b ** e; }
    case "!": { const v = val(x.x); return v === null ? null : factorial(v); }
    case "×": {
      let r = 1n;
      for (const y of x.xs) { const v = val(y); if (v === null) return null; r *= v; }
      return r;
    }
    case "+": {
      if (x.v !== undefined) return x.v;
      let r = 0n;
      for (let i = 0; i < x.xs.length; i++) { const v = val(x.xs[i]); if (v === null) return null; r += x.neg[i] ? -v : v; }
      return r;
    }
    case "w": return x.v;
    case "lab": return val(x.x);
  }
}

const fmt = (v: bigint) => v.toLocaleString("en-US");
/** 값을 띄우는 자리의 속성 — 값이 없으면 빈 것 */
export const hv = (v: bigint | null): { "data-v"?: string } => (v === null ? {} : { "data-v": fmt(v) });

const compound = (x: D) => x.k === "×" || x.k === "+";
/** 맨 수 · 글자는 단위가 아니다 */
const isUnit = (x: D) => x.k !== "n" && x.k !== "s";
function draw(x: D, unit: boolean, paren = false): ReactNode {
  const body = paren ? <>({shape(x)})</> : shape(x);
  const v = unit && isUnit(x) ? val(x) : null;
  return v === null ? body : <span className="hv" data-v={fmt(v)}>{body}</span>;
}
function shape(x: D): ReactNode {
  const op = (neg: boolean) => ` ${neg ? "−" : "+"} `;
  switch (x.k) {
    case "n": return fmt(x.v);
    case "s": return x.t;
    case "C": return <>C({draw(x.a, false)}, {draw(x.b, false)})</>;
    case "^": return <>{draw(x.b, false, compound(x.b) || x.b.k === "^")}<sup>{draw(x.e, false)}</sup></>;
    case "!": return <>{draw(x.x, false, compound(x.x))}!</>;
    case "×": return x.xs.map((y, i) => <Fragment key={i}>{i ? " × " : ""}{draw(y, true, y.k === "+")}</Fragment>);
    case "+": return x.xs.map((y, i) => (
      <Fragment key={i}>{i === 0 ? "" : x.gap === i ? `${op(false)}…${op(x.neg[i])}` : op(x.neg[i])}{draw(y, true, y.k === "+")}</Fragment>
    ));
    case "w": return x.t;
    case "lab": return <>{x.t} {draw(x.x, false)}</>;
  }
}

/** 식 조각 하나 — 조각 전체도 단위 */
export const V = ({ x }: { x: D }) => <>{draw(x, true)}</>;

/** 값 표의 칸 — 칸 전체가 그 식의 값을 띄우고, 안의 항은 따로 띄운다. `extra` 는 식 뒤에 붙는 덧말 */
export function VTd({ x, className = "f", colSpan, extra }: { x: D; className?: string; colSpan?: number; extra?: ReactNode }) {
  return <td className={className} colSpan={colSpan} {...hv(val(x))}>{draw(x, false)}{extra}</td>;
}

/**
 * 값을 띄우는 장치 — 뿌리의 onMouseMove · onMouseLeave 에 붙이고 `node` 를 그린다. 마우스 아래에서 가장 안쪽의 `data-v` 를 밝히고 그 값을 마우스 옆에 띄운다.
 * `data-hint` 는 값 대신 그 글을 띄운다(2026-12-14 — 물음 나무의 물음 글 위에 셈하는 판정법).
 * 띄우는 창은 body 에 붙인다 — 뿌리(.cf)가 container query 로 고정 위치의 기준이 되어, 안에 두면 화면이 아니라 뿌리를 기준으로 놓인다.
 */
export function useHoverValue() {
  const tip = useRef<HTMLDivElement>(null), cur = useRef<HTMLElement | null>(null);
  const mark = (el: HTMLElement | null) => {
    if (el === cur.current) return;
    cur.current?.classList.remove("hv-on");
    el?.classList.add("hv-on");
    cur.current = el;
  };
  const onMouseMove = (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLElement>("[data-v],[data-hint]");
    mark(el);
    const t = tip.current;
    if (!t) return;
    if (!el) { t.style.display = "none"; return; }
    const hint = el.dataset.hint;
    t.textContent = hint ?? `= ${el.dataset.v}`;
    t.classList.toggle("hint", hint !== undefined);
    t.style.display = "block";
    const x = Math.min(e.clientX + 14, window.innerWidth - t.offsetWidth - 8);
    const y = e.clientY + 18 + t.offsetHeight > window.innerHeight ? e.clientY - t.offsetHeight - 10 : e.clientY + 18;
    t.style.left = `${x}px`;
    t.style.top = `${y}px`;
  };
  const onMouseLeave = () => {
    mark(null);
    if (tip.current) tip.current.style.display = "none";
  };
  const node = createPortal(<div ref={tip} className="cf-hvtip" style={{ display: "none" }} />, document.body);
  return { onMouseMove, onMouseLeave, node };
}
