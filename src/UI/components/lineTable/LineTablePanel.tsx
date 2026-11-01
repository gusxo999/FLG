/**
 * 줄 표 창 — 왼쪽 모듈 목록에서 고른 모듈이 받고 내는 품목마다, split belt 할당량 쿼리의 결과를 줄 기록으로 보인다.
 *
 * 흐름 2(정의 3판 *SQL 쿼리처럼*)의 첫 조각이다 — 늘어놓기(FROM) → 칸 셈(SELECT) → 빼기(WHERE).
 * 남는 split belt 후보와, 까닭이 하나뿐인 빠진 split belt 후보를 함께 보인다. 배치(칸 · 지하 · 옆 입구)는 아직 없다.
 * 왼쪽 가장자리를 끌어 폭을 바꾼다.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useSettingsStore } from "../../store/settingsStore";
import { useLineTableStore } from "../../store/lineTableStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useLineTableModules } from "./useLineTableModules";
import type { LineLink, LineModule } from "../../../autoLayout/run/build/lineTable";
import {
  amountsOf, firstStandingLineCount, fmt, lineCountBounds, queryLineTable,
  MAX_KEPT_ROWS, MAX_NEAR_MISS_ROWS,
} from "../../../autoLayout/link/lineTable/query";
import { lineRecord } from "../../../autoLayout/link/lineTable/record";
import type { CandidateRow, LineTableResult, LinkSpec } from "../../../autoLayout/link/lineTable/types";

export default function LineTablePanel() {
  const moduleKey = useLineTableStore((s) => s.moduleKey);
  const select = useLineTableStore((s) => s.select);
  const width = useSettingsStore((s) => s.lineTablePanelWidth);
  const setWidth = useSettingsStore((s) => s.setLineTablePanelWidth);
  const { modules, links } = useLineTableModules();
  const recipeMap = useGameDataStore((s) => s.recipeMap);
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

  const mod = modules.find((m) => m.key === moduleKey);
  if (!moduleKey) return null;

  const nameOf = (m: LineModule | undefined) => (m ? recipeMap.get(m.recipeName)?.localised_name || m.recipeName : "?");
  const inputs = links.filter((l) => l.parentKey === moduleKey);
  const outputs = links.filter((l) => l.childKey === moduleKey);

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
          <h3 className="font-bold text-amber-300 truncate">줄 표 — {mod ? nameOf(mod) : "모듈이 없다"}</h3>
          {mod && <div className="text-[10px] text-gray-400">{mod.machineName ?? "머신 미선택"} × {mod.machineCount} · 내는 품목 {mod.itemName}</div>}
        </div>
        <button onClick={() => select(null)} className="text-gray-500 hover:text-gray-200 text-lg leading-none ml-2" title="닫기">×</button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        {!mod && <div className="text-gray-500">위저드 설정이 바뀌어 이 모듈이 없어졌다. 왼쪽에서 다시 고른다.</div>}
        {mod && inputs.length === 0 && outputs.length === 0 && <div className="text-gray-500">이 모듈은 다른 모듈과 잇는 품목이 없다(위저드에서 재료를 펼치면 생긴다).</div>}
        {inputs.map((l) => (
          <LinkSection key={l.key} link={l} title={`받는 품목 ${l.item} ← ${nameOf(modules.find((m) => m.key === l.childKey))}`} />
        ))}
        {outputs.map((l) => (
          <LinkSection key={l.key} link={l} title={`내보내는 품목 ${l.item} → ${nameOf(modules.find((m) => m.key === l.parentKey))}`} />
        ))}
      </div>
    </aside>
  );
}

function LinkSection({ link, title }: { link: LineLink; title: string }) {
  return (
    <section className="space-y-1.5">
      <h4 className="font-semibold text-gray-100 border-b border-gray-800 pb-0.5">{title}</h4>
      {link.spec && <SpecLine spec={link.spec} />}
      {link.issue
        ? <div className="rounded border border-red-800/60 bg-red-950/30 text-red-200 px-2 py-1">{link.issue}</div>
        : link.spec && <LinkQuery spec={link.spec} />}
    </section>
  );
}

function SpecLine({ spec }: { spec: LinkSpec }) {
  const T = spec.parentCount * spec.parentRate, s = spec.childCount * spec.childRate - T;
  return (
    <div className="text-[11px] text-gray-400 leading-snug">
      부모 {spec.parentCount} × {fmt(spec.parentRate)}/s · 자식 {spec.childCount} × {fmt(spec.childRate)}/s ·
      합 {fmt(T)}/s · 남는 몫 {fmt(s)}/s · 줄 상한 {fmt(spec.lineCap)}/s
    </div>
  );
}

function LinkQuery({ spec }: { spec: LinkSpec }) {
  const bounds = useMemo(() => lineCountBounds(spec), [spec]);
  const first = useMemo(() => firstStandingLineCount(spec), [spec]);
  const [chosen, setChosen] = useState<number | null>(null);
  const L = chosen ?? first ?? bounds.min;
  const res = useMemo(() => queryLineTable(spec, L), [spec, L]);
  const kept = res.candidates.filter((c) => c.removed.length === 0);
  const near = res.candidates.filter((c) => c.removed.length > 0);
  const [showNear, setShowNear] = useState(false);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of near) for (const r of c.removed) m.set(r.rule, (m.get(r.rule) ?? 0) + 1);
    return [...m];
  }, [near]);

  const lineCounts: number[] = [];
  for (let n = bounds.min; n <= bounds.max; n++) lineCounts.push(n);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-gray-500 mr-1">줄 수</span>
        {lineCounts.map((n) => (
          <button
            key={n}
            onClick={() => setChosen(n)}
            className={`px-1.5 py-0.5 rounded border text-[11px] ${n === L ? "bg-amber-700 border-amber-500 text-white" : "border-gray-700 text-gray-300 hover:bg-gray-800"}`}
            title={n === first ? "남는 split belt 후보가 있는 가장 적은 줄 수" : undefined}
          >
            {n}{n === first ? "*" : ""}
          </button>
        ))}
      </div>
      {first === null && (
        <div className="text-amber-300/90 text-[11px]">줄 수를 위 끝({bounds.max})까지 올려도 남는 split belt 후보가 없다.</div>
      )}
      <pre className="bg-gray-950 border border-gray-800 rounded px-2 py-1 text-[10.5px] text-sky-200 whitespace-pre-wrap leading-snug">
{`FROM   줄 ${L} 개로 끊는 길 — 줄마다 ≤ ${fmt(spec.lineCap)}/s(C2) · 부모는 모두 ${fmt(spec.parentRate)}/s(C1) · 자식 한 대 ≤ ${fmt(spec.childRate)}/s, 아무나 덜 돈다(U10)
SELECT 줄마다 싣는 머신 · 받는 머신(벨트가 지나는 차례) · 양 · 흐름 · 걸침 · 작은 몫
WHERE  C4 한 줄은 작은 몫을 두 끝 합쳐 많아야 하나
  AND  R18 한 머신은 두 줄까지`}
      </pre>
      <div className="text-gray-300">
        남는 split belt 후보 <b className="text-green-300">{res.keptCount}</b>
        {res.keptTruncated && <span className="text-amber-300"> (앞의 {MAX_KEPT_ROWS} 개만 담았다)</span>}
      </div>
      <div className="space-y-1">
        {kept.map((c) => <CandidateCard key={c.id} res={res} cand={c} />)}
      </div>
      <button onClick={() => setShowNear((v) => !v)} className="text-gray-400 hover:text-gray-200 text-left">
        {showNear ? "▾" : "▸"} 까닭이 하나뿐인 빠진 split belt 후보 {res.nearMissTruncated ? `${MAX_NEAR_MISS_ROWS} 개 넘음 — 앞의 ${MAX_NEAR_MISS_ROWS} 개만 담았다` : res.nearMissCount}
        {counts.length > 0 && ` — ${counts.map(([r, n]) => `${r} ${n}`).join(" · ")}`}
      </button>
      {showNear && (
        <div className="space-y-1">
          <div className="text-[10px] text-gray-500">까닭이 둘 이상인 행은 늘어놓는 도중에 쳐내서 여기 없다.</div>
          {near.map((c) => <CandidateCard key={c.id} res={res} cand={c} />)}
        </div>
      )}
    </div>
  );
}

function CandidateCard({ res, cand }: { res: LineTableResult; cand: CandidateRow }) {
  const [open, setOpen] = useState(false);
  const text = useMemo(() => {
    if (!open) return "";
    const lines = res.lines.filter((l) => l.candidate === cand.id);
    const machines = res.machines.filter((m) => m.candidate === cand.id);
    return lineRecord(lines, machines, amountsOf(res.spec, res.lineCount, cand.cuts));
  }, [open, res, cand]);
  const removed = cand.removed.length > 0;
  return (
    <div className={`rounded border ${removed ? "border-red-900/60 bg-red-950/10" : "border-gray-800 bg-gray-950/40"}`}>
      <button onClick={() => setOpen((v) => !v)} className="w-full text-left px-2 py-1 flex items-start gap-1.5">
        <span className="text-gray-500 shrink-0">{open ? "▾" : "▸"}</span>
        <span className="min-w-0">
          <span className="text-gray-200">split belt 후보 {cand.id + 1}</span>
          <span className="text-gray-500"> · 걸친 머신 {cand.straddles}</span>
          {cand.removed.map((r, i) => <div key={i} className="text-red-300 text-[11px] leading-snug">{r.text}</div>)}
        </span>
      </button>
      {open && (
        <div className="px-2 pb-1.5">
          <pre className="text-[10.5px] text-gray-200 whitespace-pre-wrap leading-snug font-mono">{text}</pre>
          <button onClick={() => void navigator.clipboard?.writeText(text)} className="text-[10px] text-gray-500 hover:text-gray-200">줄 기록 복사</button>
        </div>
      )}
    </div>
  );
}
