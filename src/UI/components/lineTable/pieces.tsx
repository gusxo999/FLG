/**
 * 수의 색과 설명 — 값 표 · 줄 표의 수를 그 값의 색으로 칠하고, 마우스를 올리면 설명을 띄우고, 누르면 그 수가 쓰인 곳만 진하게 남긴다
 * (사용자 2026-11-08 — *그 값들이 어떻게 가공되고 있는지 알 수 있도록 그 값을 쓰고 있는 글자 배경에 색* · *수 전부* · *호버링했을 때 적당한 설명*).
 *
 * 글은 조각([Piece])이다 — 수는 어느 값의 수인가(`ref`)를 들고, 같은 ref 는 같은 색이다. 같은 15 라도 부모 한 대가 받는 양 · 줄 상한 ·
 * 줄 1 까지의 누적 양은 ref 가 달라 색이 다르다. 굵은 수(`key`)는 그 수가 정해지는 자리다. 색은 수가 처음 나오는 차례로 색상환을
 * 황금각(137.5°)씩 돌려 이웃한 수끼리 멀게 하고, 규칙 속 상수(`constant`)는 회색이다.
 *
 * 수를 누르면 찾기 띠가 뜬다 — 같은 수(같은 색)가 있는 자리를 `<` `>`(또는 F3 · Shift+F3)로 하나씩 옮겨 다닌다(사용자 2026-11-08 — *Ctrl + F 와 비슷하게*).
 * 차례는 화면에 놓인 차례(문서 차례)이고, 지금 자리는 `data-num-current="k / n"` 으로 표시한다(`index.css` — 노란 테두리 · 옮길 때마다
 * 번쩍임 · 위에 몇째인가를 적은 딱지). 다른 수는 흐려져 지금 자리가 눈에 띈다(사용자 2026-11-08 — *현재 순서에 해당하는 숫자가 뭔지 화면에서*).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { NumberInfo, Piece } from "../../../autoLayout/link/lineTable/types";

interface Entry { info: NumberInfo; hue: number }
interface Tip { entry: Entry; left: number; top: number; above: boolean; uses: number }
interface BookValue {
  entries: Map<string, Entry>;
  /** 찾는 수 — 누른 수의 ref */
  focus: string | null;
  /** 수를 누른다 — 그 수를 찾고, 누른 자리를 지금 자리로. 같은 수를 다시 누르거나 null 이면 찾기를 끝낸다 */
  select: (id: string | null, name?: string, el?: Element) => void;
  showTip: (entry: Entry, el: HTMLElement) => void;
  hideTip: () => void;
}

/** 찾는 수가 있는 자리 — 화면에 놓인 차례 */
const occurrences = (id: string) => Array.from(document.querySelectorAll(`[data-num-ref="${CSS.escape(id)}"]`));

const Book = createContext<BookValue | null>(null);

const hueAt = (i: number) => Math.round((i * 137.508) % 360);

function entriesOf(infos: readonly NumberInfo[], from = new Map<string, Entry>()): Map<string, Entry> {
  const out = new Map(from);
  for (const info of infos) if (!out.has(info.id)) out.set(info.id, { info, hue: hueAt(out.size) });
  return out;
}

/** 수의 장부 — 이 안의 [Pieces] 가 색 · 설명 · 따라가기를 함께 쓴다. 설명 창도 여기서 그린다 */
export function NumberBook({ infos, children }: { infos: readonly NumberInfo[]; children: ReactNode }) {
  const [focus, setFocus] = useState<{ id: string; name: string } | null>(null);
  const [pos, setPos] = useState<{ i: number; n: number } | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const cursor = useRef<Element | null>(null);
  const entries = useMemo(() => entriesOf(infos), [infos]);

  /** 지금 자리 — 딱지 글은 `k / n`. 같은 자리를 다시 표시해도 번쩍이게 속성을 지웠다가 다시 단다 */
  const mark = (el: Element | null, label = "") => {
    cursor.current?.removeAttribute("data-num-current");
    if (el) {
      void el.getBoundingClientRect();
      el.setAttribute("data-num-current", label);
    }
    cursor.current = el;
  };
  /** 같은 수의 다음(1) · 앞(−1) 자리로 — 끝에서 처음으로 돈다 */
  const step = useCallback((d: 1 | -1) => {
    if (!focus) return;
    const list = occurrences(focus.id);
    if (list.length === 0) return;
    const at = cursor.current ? list.indexOf(cursor.current) : -1;
    const i = at < 0 ? (d === 1 ? 0 : list.length - 1) : (at + d + list.length) % list.length;
    mark(list[i], `${i + 1} / ${list.length}`);
    list[i].scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    setPos({ i, n: list.length });
  }, [focus]);
  // F3 · Shift+F3 — 브라우저의 찾기 대신 같은 수의 다음 · 앞 자리
  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "F3") return;
      e.preventDefault();
      step(e.shiftKey ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus, step]);

  const value = useMemo<BookValue>(() => ({
    entries, focus: focus?.id ?? null,
    select: (id, name, el) => {
      if (id === null || id === focus?.id) {
        mark(null);
        setFocus(null);
        setPos(null);
        return;
      }
      const list = occurrences(id);
      const i = el ? Math.max(0, list.indexOf(el)) : 0;
      mark(list[i] ?? null, `${i + 1} / ${list.length}`);
      setFocus({ id, name: name ?? id });
      setPos({ i, n: list.length });
    },
    showTip: (entry, el) => {
      const r = el.getBoundingClientRect();
      const uses = document.querySelectorAll(`[data-num-ref="${CSS.escape(entry.info.id)}"]:not([data-num-key])`).length;
      // 아래 자리가 모자라면 위로 — 설명은 많아야 여섯 줄 남짓이다
      const above = r.bottom + 150 > window.innerHeight;
      setTip({ entry, left: Math.min(Math.max(8, r.left), window.innerWidth - 368), top: above ? r.top - 6 : r.bottom + 6, above, uses });
    },
    hideTip: () => setTip(null),
  }), [entries, focus]);
  return (
    <Book.Provider value={value}>
      {focus && pos && <FindBar name={focus.name} pos={pos} onStep={step} onClose={() => value.select(null)} />}
      {children}
      {tip && <TipBox tip={tip} />}
    </Book.Provider>
  );
}

/** 찾기 띠 — 수를 눌렀을 때만 뜬다. 값 표 · 줄 표를 내려가도 위에 붙어 있다 */
function FindBar({ name, pos, onStep, onClose }: { name: string; pos: { i: number; n: number }; onStep: (d: 1 | -1) => void; onClose: () => void }) {
  const btn = "px-1.5 rounded border border-gray-600 text-gray-200 hover:text-white hover:bg-gray-800";
  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-x-2 gap-y-1 rounded border border-amber-600/70 bg-gray-900/95 px-2 py-1 text-[11px] shadow-lg backdrop-blur">
      <span className="text-gray-400">찾는 수</span>
      <span className="min-w-0 text-gray-100 truncate">{name}</span>
      <span className="font-mono text-amber-200">{pos.i + 1} / {pos.n}</span>
      <button type="button" onClick={() => onStep(-1)} className={btn} aria-label="앞 자리" title="같은 수의 앞 자리(Shift+F3)">&lt;</button>
      <button type="button" onClick={() => onStep(1)} className={btn} aria-label="다음 자리" title="같은 수의 다음 자리(F3)">&gt;</button>
      <button type="button" onClick={onClose} className={`${btn} ml-auto`} title="찾기를 끝내고 모두 본다">모두 보기</button>
    </div>
  );
}

/** 안쪽에서 수를 더한다(split belt 후보가 정한 수) — 색은 바깥 수 다음 차례부터 */
export function NumberBookMore({ infos, children }: { infos: readonly NumberInfo[]; children: ReactNode }) {
  const outer = useContext(Book);
  const entries = useMemo(() => entriesOf(infos, outer?.entries), [infos, outer?.entries]);
  const value = useMemo(() => (outer ? { ...outer, entries } : null), [outer, entries]);
  if (!value) return <>{children}</>;
  return <Book.Provider value={value}>{children}</Book.Provider>;
}

function TipBox({ tip }: { tip: Tip }) {
  const { info } = tip.entry;
  const above = tip.above;
  return (
    <div
      role="tooltip"
      className="fixed z-50 max-w-[360px] rounded border border-gray-600 bg-gray-900 text-gray-100 px-2.5 py-2 text-[11px] leading-snug shadow-xl pointer-events-none"
      style={{ left: tip.left, top: above ? undefined : tip.top, bottom: above ? window.innerHeight - tip.top : undefined }}
    >
      <div className="font-semibold">{info.name}</div>
      <div className="text-[10px] text-gray-400 mt-1">어떻게</div>
      <div>{info.how}</div>
      <div className="text-[10px] text-gray-400 mt-1">쓰는 곳 — 이 화면에 {tip.uses} 군데</div>
      <div>{info.use}</div>
    </div>
  );
}

/** 수를 다루는 법 — 찾는 중이면 찾기 띠가 대신한다 */
export function FocusBar() {
  const book = useContext(Book);
  if (!book || book.focus) return null;
  return (
    <div className="text-[10.5px] text-gray-400">
      수에 마우스를 올리면 설명이 뜨고, 누르면 그 수가 쓰인 곳만 진하게 남고 찾기 띠의 &lt; &gt; 로 같은 수가 있는 자리를 하나씩 옮겨 다닌다. 같은 색은 같은 수다.
    </div>
  );
}

/** 조각을 그린다 — 글 · 굵은 글 · 수(그 값의 색) */
export function Pieces({ p }: { p: readonly Piece[] | null | undefined }) {
  if (!p || p.length === 0) return null;
  return (
    <>
      {p.map((x, i) => (typeof x === "string"
        ? <span key={i}>{x}</span>
        : "strong" in x
          ? <b key={i} className="font-semibold text-gray-100">{x.strong}</b>
          : <Num key={i} id={x.ref} text={x.text} isKey={!!x.key} />))}
    </>
  );
}

function Num({ id, text, isKey }: { id: string; text: string; isKey: boolean }) {
  const book = useContext(Book);
  const entry = book?.entries.get(id);
  const hue = entry?.hue ?? 0;
  const sat = entry?.info.constant ? 6 : entry ? 42 : 0;
  const dim = book?.focus !== null && book?.focus !== undefined && book.focus !== id;
  const on = book?.focus === id;
  return (
    <span
      data-num-ref={id}
      data-num-key={isKey ? "" : undefined}
      tabIndex={isKey ? 0 : undefined}
      onMouseEnter={(e) => { if (entry) book?.showTip(entry, e.currentTarget); }}
      onMouseLeave={() => book?.hideTip()}
      onFocus={(e) => { if (entry) book?.showTip(entry, e.currentTarget); }}
      onBlur={() => book?.hideTip()}
      onClick={(e) => { e.stopPropagation(); book?.select(id, entry?.info.name ?? text, e.currentTarget); }}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); book?.select(id, entry?.info.name ?? text, e.currentTarget); } }}
      className={`font-mono whitespace-nowrap rounded-[3px] px-[3px] cursor-help text-gray-50 ${isKey ? "font-semibold" : ""}`}
      style={{
        background: `hsl(${hue} ${sat}% 28%)`,
        opacity: dim ? 0.25 : 1,
        outline: on ? `2px solid hsl(${hue} 70% 68%)` : undefined,
      }}
    >
      {text}
    </span>
  );
}

/** 축 그림의 칸 하나를 그 수의 색으로 — 마우스를 올리면 설명, 누르면 따라가기(글자와 같은 장부) */
export function NumRect({ id, x, y, width, height, rx = 0 }: { id: string; x: number; y: number; width: number; height: number; rx?: number }) {
  const book = useContext(Book);
  const entry = book?.entries.get(id);
  const hue = entry?.hue ?? 0;
  const sat = entry?.info.constant ? 6 : entry ? 42 : 0;
  const dim = book?.focus !== null && book?.focus !== undefined && book.focus !== id;
  return (
    <rect
      data-num-ref={id}
      x={x} y={y} width={Math.max(0, width)} height={height} rx={rx}
      fill={`hsl(${hue} ${sat}% 28%)`}
      stroke={book?.focus === id ? `hsl(${hue} 70% 68%)` : "none"}
      strokeWidth={2}
      opacity={dim ? 0.25 : 1}
      style={{ cursor: "help" }}
      onMouseEnter={(e) => { if (entry) book?.showTip(entry, e.currentTarget as unknown as HTMLElement); }}
      onMouseLeave={() => book?.hideTip()}
      onClick={(e) => { e.stopPropagation(); book?.select(id, entry?.info.name ?? id, e.currentTarget); }}
    />
  );
}
