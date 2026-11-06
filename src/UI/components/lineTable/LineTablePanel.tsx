/**
 * 줄 표 창 — 위저드 1 단계(레시피) 재료 트리의 *줄 표* 단추로 고른 부모 모듈 하나의 줄 표를 보인다. 줄 표는 이 창 전체의 이름이고,
 * 자식 모듈이 하나라도 있는 부모 모듈마다 하나다(사용자 2026-11-02 · 옛 *관계마다*). 자식 모듈마다 품목 하나를 싣고 이 모듈이 받는다.
 * 지금 셈은 품목마다 따로다 — 위의 품목 단추로 하나를 골라 보인다. 같은 면을 나눠 쓰는 품목들을 함께 보는 셈(조합 — 머신마다 인서터 수의 합 · 벨트 줄 수의 합 · 걸친 머신 수의 합)은 아직 없다.
 *
 * 날 표에서 절을 하나씩 건다(사용자 2026-11-02 · [lineTableSteps]) — 위에서 아래로:
 *   절 목록     날 표(FROM)와 절을 값이 정해지는 차례로. 절마다 하는 일 · 읽는 값 · 그 값이 정해지는 위저드 단계 · 그 절까지 건 줄 수.
 *               위저드에서 값이 정해지면 그 절이 켜진다. 누르면 그 절까지 건 표를 본다(처음엔 마지막으로 켜진 절).
 *   줄 수의 내력 줄 수를 1 부터 올리며, 줄 수마다 막은 절(그 절 하나만 빼면 그 줄 수에 남는 후보가 생기는 절). 누르면 그 줄 수의 표.
 *   표          하나다 — 행 하나 = split belt 후보 하나의 줄 하나(사용자의 줄 기록과 같은 칸), 굵은 머리가 후보 하나.
 *               옛 표 셋(후보 · 줄 · 줄의 머신)을 합쳤다(사용자 2026-11-03).
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 * 줄 하나가 나르는 양은 위저드에서 고른 벨트에서 온다(고른 가장 빠른 벨트의 운반량 ÷ 2) — 고정된 수가 아니므로 그 벨트를 함께 적는다.
 * 배치(칸 · 지하 · 옆 입구)는 아직 없다. 왼쪽 가장자리를 끌어 폭을 바꾼다.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSettingsStore } from "../../store/settingsStore";
import { useLineTableStore } from "../../store/lineTableStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useLineTableModules } from "./useLineTableModules";
import type { LineLink, LineModule } from "../../../autoLayout/run/build/lineTable";
import {
  amountsOf, fmt, lineCountBounds, queryLineTable, MAX_KEPT_ROWS, MAX_NEAR_MISS_ROWS,
} from "../../../autoLayout/link/lineTable/query";
import { lineRecord, machinesText, rangeText, smallsText } from "../../../autoLayout/link/lineTable/record";
import {
  lineTableSteps, type LinkValues, type StepId, type StepStop, type StepView,
} from "../../../autoLayout/link/lineTable/steps";
import type {
  CandidateRow, ClauseId, LineRow, LineTableResult, LinkSpec, Removal,
} from "../../../autoLayout/link/lineTable/types";

/** 표에 처음 보이는 split belt 후보 수 — 넘으면 *모두 보기* */
const SHOW_CANDIDATES = 40;
/** 위저드 단계 — 화면의 번호와 이름 */
const WIZARD_STEP: Record<1 | 2 | 4, string> = { 1: "1. 레시피", 2: "2. 조립기계", 4: "4. 벨트" };

/** 줄 하나가 나르는 양을 정한 벨트 — 화면 이름과 고른 벨트 수 */
interface BeltSource { name: string | null; count: number }

/** 절의 짧은 이름 — 막은 절 · 빠진 까닭별 수에 쓴다 */
function clauseLabel(id: ClauseId | Removal["rule"]): string {
  switch (id) {
    case "C1": return "부모는 모두 다 받는다";
    case "U10": return "자식 한 대는 낼 수 있는 양까지";
    case "C4": return "줄마다 작은 몫은 하나까지";
    case "R18": return "머신마다 줄은 둘까지";
    case "C2": return "줄 하나는 줄 상한까지";
  }
}

/** 절이 하는 일 — 절 목록의 문장 */
function clauseText(id: StepId): string {
  switch (id) {
    case "FROM": return "날 표 — 자식 모듈 전부가 줄 하나에 싣고, 부모 모듈 전부가 받는다. 양은 0 보다 크다는 것뿐이다";
    case "C1": return "부모는 모두 다 받는다 — 한 대에 정해진 양씩";
    case "U10": return "자식 한 대는 낼 수 있는 양까지 싣는다 — 어느 자식이든 덜 실어도 된다";
    case "C4": return "줄마다 작은 몫은 자식 쪽과 부모 쪽을 합쳐 하나까지";
    case "R18": return "머신마다 주고받는 줄은 둘까지";
    case "C2": return "줄 하나는 줄 상한까지 나른다";
  }
}

/** 절이 읽는 값 — 정해졌으면 그 값을 넣어 */
function readsText(id: StepId, v: LinkValues, belt: BeltSource): string {
  switch (id) {
    case "FROM": return "자식 모듈이 품목을 싣고 부모 모듈이 받는다(재료 트리)";
    case "C1": {
      if (!v.parent) return "부모 머신 대수 · 한 대가 받는 양";
      const { count: N, rate: d } = v.parent;
      return `부모 ${N} 대 × ${fmt(d)}/s — 합 ${fmt(N * d)}/s`;
    }
    case "U10": {
      if (!v.child) return "자식 머신 대수 · 한 대가 낼 수 있는 양";
      const { count: M, rate: p } = v.child;
      const s = v.parent ? M * p - v.parent.count * v.parent.rate : null;
      return `자식 ${M} 대 × ${fmt(p)}/s — 합 ${fmt(M * p)}/s`
        + (s === null ? "" : s > 1e-9 ? ` · 부모가 받는 합보다 ${fmt(s)}/s 많아 어느 자식이든 합쳐 그만큼 덜 실어도 된다` : s > -1e-9 ? " · 부모가 받는 합과 같아 덜 실을 수 있는 자식이 없다" : "");
    }
    case "C4": return "줄마다 작은 몫 — 두 쪽에서 줄마다 맡는 머신과 걸친 머신에서 나온다";
    case "R18": return "머신마다 주고받는 줄";
    case "C2": {
      if (v.lineCap === null) return "줄 하나가 나르는 양 — 고른 벨트에서";
      // 사용자의 꼴 — *고른 가장 빠른 벨트의 운반량 ÷ 2*(2026-10-25). 수가 어느 벨트에서 왔나를 밝힌다(2026-11-01 — 고정된 수가 아니다)
      return `줄 하나 ${fmt(v.lineCap)}/s — ${belt.count > 1 ? "고른 벨트 가운데 가장 빠른 " : "고른 벨트 "}${belt.name ?? ""}${belt.name ? "의 " : ""}운반량 ${fmt(v.lineCap * 2)}/s ÷ 2`;
    }
  }
}

const kindText = (kind: StepView["meta"]["kind"]) =>
  kind === "from" ? "늘어놓기"
    : kind === "amount" ? "양만 읽는다 — 양의 범위를 좁힌다(비면 그 후보가 없다)"
      : "줄마다 맡는 머신을 읽는다 — 후보를 뺀다";

function specOf(v: LinkValues): LinkSpec | null {
  return v.parent && v.child
    ? { parentCount: v.parent.count, parentRate: v.parent.rate, childCount: v.child.count, childRate: v.child.rate, lineCap: v.lineCap ?? 0 }
    : null;
}

export default function LineTablePanel() {
  const moduleKey = useLineTableStore((s) => s.moduleKey);
  const select = useLineTableStore((s) => s.select);
  const width = useSettingsStore((s) => s.lineTablePanelWidth);
  const setWidth = useSettingsStore((s) => s.setLineTablePanelWidth);
  const { modules, tables, lineBelt, beltCount } = useLineTableModules();
  const recipeMap = useGameDataStore((s) => s.recipeMap);
  const entityMap = useGameDataStore((s) => s.entityMap);
  const asideRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ right: number } | null>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => { if (dragRef.current) setWidth(dragRef.current.right - e.clientX); };
    const up = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, [setWidth]);

  if (!moduleKey) return null;
  const table = tables.find((t) => t.parentKey === moduleKey);
  const moduleOf = (key: string | undefined) => modules.find((m) => m.key === key);
  const nameOf = (m: LineModule | undefined) => (m ? recipeMap.get(m.recipeName)?.localised_name || m.recipeName : "?");
  const parent = moduleOf(moduleKey);
  const belt: BeltSource = {
    name: lineBelt ? entityMap.get(lineBelt)?.localised_name || lineBelt : null,
    count: beltCount,
  };

  return (
    <aside
      ref={asideRef}
      className="relative shrink-0 border-l border-gray-700 bg-gray-900 flex flex-col h-full overflow-hidden text-xs"
      style={{ width: `${width}px` }}
    >
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          dragRef.current = { right: asideRef.current?.getBoundingClientRect().right ?? window.innerWidth };
          document.body.style.cursor = "col-resize";
          document.body.style.userSelect = "none";
        }}
        onDoubleClick={() => setWidth(440)}
        title="드래그하여 폭 조절 / 더블클릭으로 초기화"
        className="absolute top-0 left-0 w-1 h-full cursor-col-resize hover:bg-orange-500/60 active:bg-orange-500 transition-colors z-10"
      />
      <div className="flex items-start justify-between px-3 py-2 border-b border-gray-700 bg-gray-950 shrink-0">
        <div className="min-w-0">
          <h3 className="font-bold text-amber-300 truncate">
            줄 표 — {table ? nameOf(parent) : "모듈이 없다"}
          </h3>
          {table && (
            <div className="text-[10px] text-gray-400">
              부모 {parent?.machineName ?? "머신 미선택"} × {parent?.machineCount ?? "?"} · 자식 모듈 {table.links.length} 개에게서 품목 {table.links.length} 개를 받는다
            </div>
          )}
        </div>
        <button onClick={() => select(null)} className="text-gray-500 hover:text-gray-200 text-lg leading-none ml-2" title="닫기">×</button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
        {!table && <div className="text-gray-500">위저드 설정이 바뀌어 이 모듈의 줄 표가 없어졌다. 위저드 1 단계(레시피) 재료 트리에서 다시 고른다.</div>}
        {table && (
          <ModuleTables
            key={table.parentKey} links={table.links} belt={belt}
            childOf={(l) => moduleOf(l.childKey)} nameOf={nameOf}
          />
        )}
      </div>
    </aside>
  );
}

/**
 * 부모 모듈 하나의 줄 표 — 받는 품목마다 셈을 따로 한다(지금은 품목을 함께 보는 셈이 없다). 품목 단추로 하나를 골라 그 품목의 표를 보인다.
 * 빼는 규칙은 품목마다가 아니라 창 전체에 건다 — 같은 규칙으로 품목들을 견주어 보게.
 */
function ModuleTables({ links, belt, childOf, nameOf }: {
  links: LineLink[]; belt: BeltSource;
  childOf: (l: LineLink) => LineModule | undefined; nameOf: (m: LineModule | undefined) => string;
}) {
  // 처음엔 줄로 나르는 첫 품목 — 유체는 파이프라 줄 표 밖이다
  const [pickedKey, setPickedKey] = useState(() => (links.find((l) => !l.fluid) ?? links[0]).key);
  const link = links.find((l) => l.key === pickedKey) ?? links[0];
  const child = childOf(link);
  return (
    <>
      <div className="text-[11px] text-gray-400 leading-snug">
        이 모듈이 받는 품목마다 줄을 따로 셈한다 — 같은 면을 나눠 쓰는 품목들을 함께 보는 셈은 아직 없다.
      </div>
      <div className="flex flex-wrap gap-1 text-[11px]">
        {links.map((l) => (
          <button
            key={l.key}
            disabled={l.fluid}
            onClick={() => setPickedKey(l.key)}
            title={l.fluid ? "유체 — 줄이 아니라 파이프로 나른다(줄 표 밖)" : undefined}
            className={`px-1.5 py-0.5 rounded border ${
              l.fluid ? "border-gray-800 text-gray-600 cursor-default"
                : l.key === link.key ? "bg-orange-700 border-orange-500 text-white" : "border-gray-700 text-gray-300 hover:bg-gray-800"
            }`}
          >
            {nameOf(childOf(l))} → {l.item}{l.fluid ? " (유체)" : ""}
          </button>
        ))}
      </div>
      <div className="text-[11px] text-gray-300 border-b border-gray-800 pb-1">
        품목 <b className="text-gray-100">{link.item}</b> — 자식 모듈 {nameOf(child)}({child?.machineName ?? "머신 미선택"} × {child?.machineCount ?? "?"})이 싣는다
      </div>
      {link.issue
        ? <div className="rounded border border-red-800/60 bg-red-950/30 text-red-200 px-2 py-1">{link.issue}</div>
        : <LinkSteps key={link.key} values={link.values} belt={belt} />}
    </>
  );
}

/** 품목 하나 — 절 목록 · 줄 수의 내력 · 표 */
function LinkSteps({ values, belt }: { values: LinkValues; belt: BeltSource }) {
  const steps = useMemo(() => lineTableSteps(values), [values]);
  const [pickedStep, setPickedStep] = useState<StepId | null>(null);
  const lastDecided = [...steps].reverse().find((s) => s.decided)!;
  const view = steps.find((s) => s.meta.id === pickedStep && s.decided) ?? lastDecided;
  return (
    <div className="space-y-3">
      <StepList steps={steps} picked={view.meta.id} onPick={setPickedStep} values={values} belt={belt} />
      <StepDetail key={view.meta.id} view={view} values={values} />
      <Glossary values={values} />
    </div>
  );
}

const th = "border border-gray-700 bg-gray-800 text-gray-300 font-normal px-1 py-0.5 whitespace-nowrap text-left";
const td = "border border-gray-800 px-1 py-0.5 align-top";

/** 절이 멈춘 까닭 — 짧게(절 목록) */
function stopShort(stop: StepStop): string {
  switch (stop.kind) {
    case "children-short": return "멈춤 — 자식이 모자란다";
    case "machine-over-cap": return "멈춤 — 이 셈의 범위 밖";
    case "child-unknown": return "멈춤 — 자식 머신을 고르면 이어 간다";
    case "upper-bound": return `없다 — 줄 ${stop.max} 개까지`;
    case "blocked-before": return "앞 절에서 멈췄다";
  }
}

/** 절 목록 — 날 표와 절을 거는 차례로. 값이 정해진 절만 누를 수 있다 */
function StepList({ steps, picked, onPick, values, belt }: {
  steps: StepView[]; picked: StepId; onPick: (id: StepId) => void; values: LinkValues; belt: BeltSource;
}) {
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">절</span>
        <span className="text-gray-400">
          {" "}— 날 표에서 출발해 값이 정해지는 차례로 하나씩 건다(차례가 중요한 절이 있는지 아직 확인하지 못해 이 차례다).
          위저드에서 값이 정해지면 그 절이 켜진다. 누르면 그 절까지 건 표를 본다.
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse w-full">
          <thead>
            <tr>{["", "하는 일", "읽는 값", "정해지는 곳", "줄 수 · 남는 후보"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {steps.map((s, i) => {
              const on = s.meta.id === picked;
              const status = !s.decided ? "아직"
                : s.stop ? stopShort(s.stop)
                  : `줄 ${s.lineCount}${s.table ? ` · ${s.table.keptCount}${s.table.keptTruncated ? "+" : ""}` : ""}`;
              return (
                <tr
                  key={s.meta.id}
                  onClick={() => s.decided && onPick(s.meta.id)}
                  className={!s.decided ? "text-gray-600" : on ? "bg-amber-900/40 text-white cursor-pointer" : "text-gray-200 hover:bg-gray-800 cursor-pointer"}
                >
                  <td className={`${td} font-mono text-sky-400 whitespace-nowrap`}>{s.meta.id === "FROM" ? "FROM" : `WHERE ${i}`}</td>
                  <td className={td}>
                    <div>{clauseText(s.meta.id)}</div>
                    <div className="text-[10px] text-gray-500">{kindText(s.meta.kind)}</div>
                  </td>
                  <td className={td}>{readsText(s.meta.id, values, belt)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {WIZARD_STEP[s.meta.wizardStep]}
                    <div className="text-[10px] text-gray-500">{s.decided ? "정해졌다" : "아직 안 정해졌다"}</div>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** 멈춘 까닭 — 문장으로(고른 절의 표 위) */
function StopNote({ stop, values }: { stop: StepStop; values: LinkValues }) {
  const p = values.parent, c = values.child, cap = values.lineCap ?? 0;
  const text = (() => {
    switch (stop.kind) {
      case "children-short":
        return `자식이 모자란다 — 자식 ${c!.count} 대 × ${fmt(c!.rate)}/s = ${fmt(c!.count * c!.rate)}/s 가 부모 ${p!.count} 대 × ${fmt(p!.rate)}/s = ${fmt(p!.count * p!.rate)}/s 보다 적어 부모가 다 받을 수 없다. 줄 수를 늘려도 서지 않는다.`;
      case "machine-over-cap":
        return stop.end === "parent"
          ? `부모 한 대가 받는 양(${fmt(p!.rate)}/s)이 줄 하나가 나르는 양(${fmt(cap)}/s)보다 크다 — 이 셈은 아직 이런 경우를 다루지 않는다.`
          : `자식 한 대가 내는 양(${fmt(c!.rate)}/s)이 줄 하나가 나르는 양(${fmt(cap)}/s)보다 크다 — 이 셈은 아직 이런 경우를 다루지 않는다.`;
      case "child-unknown":
        return "줄 하나로는 안 선다. 자식 머신을 고르지 않아 자식 쪽 머신 칸을 몰라 줄 둘부터는 셈하지 않는다 — 위저드 2. 조립기계에서 고른다.";
      case "upper-bound": {
        const min = p && c ? lineCountBounds(specOf(values)!).min : 0;
        return `줄 ${stop.max} 개까지 올려도 남는 split belt 후보가 없다 — 머신마다 주고받는 줄은 둘까지라 그 위로는 없다. 아래 표는 줄 ${min} 개(벨트만으로는 막히지 않는 첫 줄 수)의 표다 — 무엇에 걸려 빠졌나.`;
      }
      case "blocked-before":
        return "앞 절에서 멈췄다 — 이 절은 셈하지 않는다.";
    }
  })();
  return <div className="rounded border border-amber-800/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px] leading-snug">{text}</div>;
}

/** 고른 절까지 — 줄 수의 내력과 표 */
function StepDetail({ view, values }: { view: StepView; values: LinkValues }) {
  // 내력에서 누른 줄 수 — 처음엔 그 절까지 건 표의 줄 수
  const [pickedL, setPickedL] = useState<number | null>(null);
  const spec = useMemo(() => specOf(values), [values]);
  const tableL = view.table?.lineCount ?? view.lineCount;
  const L = pickedL ?? tableL;
  const res = useMemo<LineTableResult | null>(() => {
    if (L === null) return null;
    if (view.table && L === view.table.lineCount) return view.table;
    return spec && (L === 1 || (view.applied.includes("C1") && view.applied.includes("U10")))
      ? queryLineTable(spec, L, { clauses: view.applied }) : null;
  }, [L, view, spec]);
  const name = view.meta.id === "FROM" ? "날 표" : clauseLabel(view.meta.id);
  return (
    <div className="space-y-3">
      {view.stop && <StopNote stop={view.stop} values={values} />}
      {view.history.length > 0 && (
        <History view={view} picked={L} onPick={(n) => setPickedL(n === tableL ? null : n)} />
      )}
      {L !== null && (
        <section className="space-y-1">
          <div className="text-[11px] text-gray-300">
            <span className="font-semibold text-gray-100">표</span>
            <span className="text-gray-400"> — <i>{name}</i> 까지 건 표 · 줄 {L} 개
              {res && <> · 남는 split belt 후보 <b className="text-green-300">{res.keptCount}</b>
                {res.keptTruncated && <span className="text-amber-300"> (앞의 {MAX_KEPT_ROWS} 개만 담았다)</span>}</>}
            </span>
            <div className="text-[10px] text-gray-500">
              행 하나 = split belt 후보 하나의 줄 하나. 굵은 머리 줄이 split belt 후보 하나다.
              절은 split belt 후보를 통째로 남기거나 뺀다. 머신은 위에서부터 센 번호의 범위다 — 두 줄에 나오는 머신이 걸친 머신이다.
            </div>
          </div>
          {res ? <ResultTable res={res} values={values} /> : <RawTable view={view} values={values} />}
        </section>
      )}
    </div>
  );
}

/** 줄 수의 내력 — 1 부터 올리며 줄 수마다 막은 절. 누르면 그 줄 수의 표 */
function History({ view, picked, onPick }: {
  view: StepView; picked: number | null; onPick: (L: number) => void;
}) {
  const row = (L: number, body: ReactNode, key: string) => (
    <tr
      key={key}
      onClick={() => onPick(L)}
      className={`cursor-pointer ${L === picked ? "bg-amber-900/40 text-white" : "text-gray-200 hover:bg-gray-800"}`}
    >
      <td className={`${td} whitespace-nowrap`}>줄 {L}</td>
      <td className={td}>{body}</td>
    </tr>
  );
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">줄 수의 내력</span>
        <span className="text-gray-400">
          {" "}— 줄은 적을수록 좋아 1 부터 올린다. <i>막은 절</i>: 그 절 하나만 빼면 그 줄 수에 남는 split belt 후보가 생기는 절.
          부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 따지지 않는다 — 이 둘이 머신 칸을 정해, 빼면 다른 절이 읽는 값이 없어진다.
        </span>
      </div>
      <table className="text-[10.5px] border-collapse">
        <tbody>
          {view.history.map((h) => row(h.lineCount, h.blockers.length > 0
            ? <>막은 절: <span className="text-amber-200">{h.blockers.map((b) => clauseLabel(b)).join(" · ")}</span></>
            : <span className="text-amber-200">어떤 절 하나를 빼도 안 선다 — 둘 이상이 겹쳐 막는다</span>, `h${h.lineCount}`))}
          {view.lineCount !== null && view.table && row(view.lineCount, <span className="text-green-300">선다 — 남는 split belt 후보 {view.table.keptCount}</span>, "ok")}
        </tbody>
      </table>
    </section>
  );
}

/** 머신 칸을 아직 몰라 셀 수 없는 줄 하나 — 날 표 그대로 */
function RawTable({ view, values }: { view: StepView; values: LinkValues }) {
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <TableHead />
        <tbody>
          <tr className="text-gray-200">
            <td className={td}>1</td>
            <td className={td}>자식 모듈 전부</td>
            <td className={td}>부모 모듈 전부</td>
            <td className={td}>없음</td>
            <td className={`${td} whitespace-nowrap`}>{rawAmount(view.applied, values)}</td>
          </tr>
        </tbody>
      </table>
      <div className="text-[10px] text-gray-500">두 쪽 머신을 다 골라야 머신 칸이 생긴다 — 위저드 2. 조립기계.</div>
    </div>
  );
}

/** 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지가 다 걸리기 전의 줄 하나의 양 */
function rawAmount(applied: readonly ClauseId[], v: LinkValues): string {
  if (applied.includes("C1") && v.parent) return fmt(v.parent.count * v.parent.rate);
  return `0 < 양${applied.includes("C2") && v.lineCap !== null ? ` ≤ ${fmt(v.lineCap)}` : ""}`;
}

function TableHead() {
  return (
    <thead>
      <tr>
        {["줄", "싣는 머신", "받는 머신", "작은 몫", "양"].map((h) => <th key={h} className={th}>{h}</th>)}
      </tr>
    </thead>
  );
}

function ResultTable({ res, values }: { res: LineTableResult; values: LinkValues }) {
  const kept = useMemo(() => res.candidates.filter((c) => c.removed.length === 0), [res]);
  const near = useMemo(() => res.candidates.filter((c) => c.removed.length > 0), [res]);
  const [showNear, setShowNear] = useState(false);
  const counts = useMemo(() => {
    const m = new Map<Removal["rule"], number>();
    for (const c of near) for (const r of c.removed) m.set(r.rule, (m.get(r.rule) ?? 0) + 1);
    return [...m];
  }, [near]);
  const machineClauses = res.clauses.some((c) => c === "C4" || c === "R18");
  return (
    <div className="space-y-1">
      {kept.length > 0
        ? <CandidateTable res={res} rows={kept} values={values} />
        : <div className="text-gray-500 text-[11px]">남는 split belt 후보가 없다.</div>}
      {machineClauses && res.lineCount > 1 && (
        <>
          <button onClick={() => setShowNear((v) => !v)} className="text-gray-400 hover:text-gray-200 text-left text-[11px]">
            {showNear ? "▾" : "▸"} 절 하나에만 걸려 빠진 split belt 후보{" "}
            {res.nearMissTruncated ? `${MAX_NEAR_MISS_ROWS} 개 넘음 — 앞의 ${MAX_NEAR_MISS_ROWS} 개만 담았다` : `${res.nearMissCount} 개`}
            {counts.length > 0 && ` (${counts.map(([r, n]) => `${clauseLabel(r)}: ${n}`).join(" · ")})`}
          </button>
          {showNear && (
            <div className="space-y-1">
              <div className="text-[10px] text-gray-500">
                절 둘 이상에 걸린 것은 늘어놓는 도중에 쳐내서 여기 없다. 양만 읽는 절(줄 하나는 줄 상한까지 등)에 걸린 것은 양의 범위가 비어
                늘어놓을 때부터 없다 — 그 절이 줄 수를 막았나는 위 내력이 말한다.
              </div>
              {near.length > 0 && <CandidateTable res={res} rows={near} values={values} removed />}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CandidateTable({ res, rows, values, removed = false }: {
  res: LineTableResult; rows: CandidateRow[]; values: LinkValues; removed?: boolean;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, SHOW_CANDIDATES);
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <TableHead />
        {shown.map((c, i) => <CandidateBody key={c.id} no={i + 1} res={res} cand={c} values={values} removed={removed} />)}
      </table>
      {rows.length > SHOW_CANDIDATES && !all && (
        <button onClick={() => setAll(true)} className="text-[10px] text-gray-500 hover:text-gray-200">
          앞의 {SHOW_CANDIDATES} 개만 보인다 — 모두 보기({rows.length})
        </button>
      )}
    </div>
  );
}

/** split belt 후보 하나 — 머리 줄 · 줄마다 행 */
function CandidateBody({ no, res, cand, values, removed }: {
  /** 화면의 번호 — 남는 것과 빠진 것을 따로 1 부터 */
  no: number; res: LineTableResult; cand: CandidateRow; values: LinkValues; removed: boolean;
}) {
  const lines = useMemo(() => res.lines.filter((l) => l.candidate === cand.id), [res, cand]);
  // 양은 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지가 다 걸려야 잰다 — 아니면 줄 하나의 양만 적는다
  const measured = res.clauses.includes("C1") && res.clauses.includes("U10");
  const amounts = useMemo(
    () => (measured ? amountsOf(res.spec, res.lineCount, cand.cuts, res.clauses) : null),
    [measured, res, cand],
  );
  const fallback = rawAmount(res.clauses, values);
  const record = useMemo(() => lineRecord(lines, amounts, fallback), [lines, amounts, fallback]);
  const cols = 5;
  return (
    <tbody className="border-t-2 border-gray-600">
      <tr className={removed ? "bg-red-950/30 text-red-200" : "bg-gray-800/60 text-gray-100"}>
        <td className={td} colSpan={cols}>
          <b>{removed ? "빠진 " : ""}split belt 후보 {no}</b>
          <span className="text-gray-400"> · 걸친 머신 {cand.straddles}</span>
          {cand.removed.length > 0 && <span> · 빠진 까닭: {cand.removed.map((r) => r.text).join(" / ")}</span>}
          <button
            onClick={() => void navigator.clipboard?.writeText(record)}
            className="ml-2 text-[10px] text-gray-500 hover:text-gray-200"
            title={record}
          >
            줄 기록 복사
          </button>
        </td>
      </tr>
      {lines.map((ln) => (
        <LineRowView key={ln.line} ln={ln} amount={amounts ? rangeText(amounts.lines[ln.line - 1]) : fallback} />
      ))}
    </tbody>
  );
}

/** 행 하나 — 줄 기록과 같은 칸. 줄이 어디서 나뉘는지는 이웃한 두 행의 머신 칸에서 읽는다(따로 적지 않는다 — 정의 3판 §0.2) */
function LineRowView({ ln, amount }: { ln: LineRow; amount: string }) {
  return (
    <tr className="text-gray-200">
      <td className={td}>{ln.line}</td>
      <td className={`${td} whitespace-nowrap`}>{machinesText("child", ln.child)}</td>
      <td className={`${td} whitespace-nowrap`}>{machinesText("parent", ln.parent)}</td>
      <td className={`${td} whitespace-nowrap ${ln.smalls.length > 1 ? "text-red-300" : ""}`}>
        {smallsText(ln)}
      </td>
      <td className={`${td} whitespace-nowrap`}>{amount}</td>
    </tr>
  );
}

function Glossary({ values }: { values: LinkValues }) {
  const d = values.parent?.rate;
  const Item = ({ term, children }: { term: string; children: ReactNode }) => (
    <div><dt className="inline text-gray-200">{term}</dt> — <dd className="inline">{children}</dd></div>
  );
  return (
    <details className="text-[11px] text-gray-400 leading-snug">
      <summary className="cursor-pointer text-gray-300 select-none">말 풀이</summary>
      <dl className="mt-1 space-y-1">
        <Item term="날 표">아무 절도 걸지 않은 표. 줄 1 개에 자식 모듈 전부가 싣고 부모 모듈 전부가 받는다. 양은 0 보다 크다는 것뿐이다.</Item>
        <Item term="줄 k 까지의 품목 누적 양">
          줄 1 ~ k 의 양의 합. 부모는 위에서부터 차례로 한 대에 {d !== undefined ? `${fmt(d)}/s` : "정해진 양"}씩 맡는다고 본다
          {d !== undefined && <> — 부모 1 이 0 ~ {fmt(d)}, 부모 2 가 {fmt(d)} ~ {fmt(2 * d)}</>}. 이 값이 이 가운데 어디에 떨어지나를 본다.
          자식 쪽도 같은 값으로 본다(자식은 덜 실을 수 있어 한 대가 맡는 폭이 좁아질 수 있다). 이어진 값이라 표에는 범위로 나온다.
        </Item>
        <Item term="split belt 후보">줄마다 싣는 머신 · 받는 머신과 작은 몫이 같은 것들. 그 안에서 줄의 양은 하나로 정하지 않고 범위로 남는다.</Item>
        <Item term="걸친 머신">
          줄 k 까지의 품목 누적 양이 머신 한 대가 맡는 양 안에 떨어져, 그 머신이 두 줄과 주고받는 것. 이웃한 두 줄의 머신 칸에 함께 나온다 —
          줄 k 의 가장 아래 머신과 줄 k + 1 의 가장 위 머신이 같으면 그 머신이 걸친 머신이고, 다르면 두 줄은 두 머신 사이에서 나뉜다.
        </Item>
        <Item term="작은 몫">
          걸친 머신이 두 줄과 주고받는 양 가운데 적은 쪽(반보다 적은 쪽). 정확히 반이면 두 줄 가운데 하나를 작은 몫으로 읽고, 두 읽기를 다 따로 늘어놓는다.
          절이 읽는 것은 양이 아니라 어느 머신이 어느 줄에 작은 몫을 주고받나라서, 표의 <i>작은 몫</i> 칸에는 그 줄에 작은 몫을 주고받는 머신을 적는다(둘이면 그 줄은 빠진다).
          이 말이 있는 까닭 — 인서터는 두 줄에서 반쯤씩 옮기려 해서 반보다 적은 몫은 인서터가 정하지 못한다. 그 머신이 그 줄의 하류 끝에 서서 벨트 위 차례가 정하게 해야 한다.
        </Item>
        <Item term="흐름">
          그 끝(자식 쪽 · 부모 쪽)에서 벨트가 머신들 앞을 지나는 쪽. 표에 칸이 없다 — 작은 몫에서 따라 나온다. 작은 몫의 머신이 그 줄 범위의 아래 끝이면
          <i> 아래로</i>, 위 끝이면 <i>위로</i>(그 머신이 벨트가 마지막으로 지나는 자리가 되게). 작은 몫이 없는 끝은 자유다(배치가 정한다).
        </Item>
      </dl>
    </details>
  );
}
