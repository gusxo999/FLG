/**
 * 배열 보기 — 줄 표의 고른 하나(Result Table : The Chosen Split Belt Candidate Table)를 도달 가능 영역 배열(Step 1)이 실제 칸에 지은 모양(사용자 2026-11-13 — *임시 화면을 실제 앱에서*).
 * 읽는 사람은 도달 가능 영역 배열을 처음 보는 사람이다. 화면은 **배열로 푼다** 는 것이 보이게 짠다(사용자 2026-11-13 — *왜 배열인지까지 ·
 * 배열을 사용해 문제를 해결한다는 걸 보여 줄 수 있는 구조*):
 *   문제   팔이 닿는 칸(기둥 옆 한 칸 폭의 세로줄)을 줄 여럿이 나눠 써야 한다 — 한 칸에는 벨트 하나
 *   배열   그래서 세로줄의 행마다 주인 줄을 적는 배열을 채운다 — 배열의 칸에는 값이 하나라 두 줄이 한 행을 원하면 적을 수 없다(못 짓는다)
 *   푼다   배열을 다 채우면 그 배열대로 벨트를 놓는다 — 배열 표와 그림이 행마다 나란해 같은 것임이 보인다
 * 짓는 것은 `autoLayout/lineTable/arrange` 의 순수 함수가 내는 배열(`Built.faces` · `Built.gap`)이다 — 화면이 셈을 따로 하지 않는다.
 * 프로토타입은 시험 키트(3×3 머신 · 레인 하나가 줄 상한인 벨트 · 인서터 100/s)라 실제 레시피의 머신 크기와 다를 수 있다.
 * 돌려 본 가동률은 앱 캔버스의 시간 셈과 같은 함수(`simulateLayout`)이고, 판정이 아니라 보이는 값이다.
 * *캔버스에서 열기* 는 같은 배치를 링크로 새 탭에 연다 — 링크로 연 탭은 사용자의 배치를 덮지 않는다(저장소 CLAUDE.md).
 * 위저드 칸은 좁아 화면 가운데 덮개 창으로 연다(바깥을 누르거나 Esc 로 닫는다). 임시 화면이다 — 계획 `tempPlanDocs/도달-가능-영역-배열/` 이 끝나면 다시 본다.
 */
import { useEffect, useMemo, useState } from "react";
import { fmt } from "../../../autoLayout/lineTable/query";
import { arrange } from "../../../autoLayout/lineTable/arrange/build";
import { kitFor } from "../../../autoLayout/lineTable/arrange/kit";
import type { PlaceFile } from "../../../autoLayout/lineTable/arrange/emit";
import type { Built, Dir, RowOwner, Stuck } from "../../../autoLayout/lineTable/arrange/types";
import type { CandidateAmounts, CandidateRow, LinkSpec } from "../../../autoLayout/lineTable/types";
import { cellsOfPlacements, gridFromPayload, layoutLinkUrl, payloadFromGrid, prototypesOf, type LayoutLinkPayload, type Placement } from "../../../layoutLink/codec";
import { simulateLayout } from "../../../analysis/flow/simulate";
import { DevOnlyTag } from "../DevOnly";

const CELL = 20, PAD = 12, HEAD = 18;
const LINE_COLORS = ["#f0a04f", "#5cc28a", "#a68cf0", "#f07882", "#6cb6e8", "#e3c552", "#4fd1c5", "#d58ad8"];
const lineColor = (k: number) => LINE_COLORS[(k - 1) % LINE_COLORS.length];

/** 짓는 차례 — 배열을 채우는 차례다 */
type StepKey = "all" | "empty" | "arms" | "fill" | "gap" | "place";
const STEPS: { key: StepKey; label: string; text: string }[] = [
  { key: "all", label: "다 보기", text: "다 지은 모양이다. 단추로 배열을 채우는 차례를 하나씩 볼 수 있다. 위의 줄을 누르면 그 줄만 진하게 보인다." },
  { key: "empty", label: "1 빈 배열", text: "기계를 세우면 기둥마다 팔이 닿는 세로줄(옅은 띠)이 생긴다. 배열의 칸은 이 세로줄의 행이다 — 왼쪽 표의 행 하나가 그림의 행 하나다. 아직 다 비었다." },
  { key: "arms", label: "2 팔 자리 적기", text: "줄마다 맡은 기계의 팔 자리를 배열에 적는다. 기계가 한 줄과만 주고받으면 가운데 행, 두 줄이면 위 줄은 맨 위 행 · 아래 줄은 맨 아래 행, 세 줄이면 세 행을 다 쓴다." },
  { key: "fill", label: "3 지나갈 행 채우기", text: "줄마다 첫 팔 자리부터 마지막 팔 자리까지 채운다. 자식 쪽은 두 기둥 사이로 나가는 행까지(아래로 흐르는 줄은 마지막 팔 한 칸 아래 — 모든 팔이 벨트의 같은 쪽 레인에 놓게). 다른 줄이 이미 적은 행이면 적을 수 없다 — 그러면 못 짓는다." },
  { key: "gap", label: "4 사이 배열", text: "두 기둥 사이의 세로 열마다 주인 줄을 정한다(그림 위의 열 번호). 줄은 나가는 행에서 제 열까지 오른쪽으로, 제 열에서 들어갈 행까지 위나 아래로 간다. 줄끼리 서로 건너지 않는 차례로 열을 나눈다." },
  { key: "place", label: "5 배열대로 놓기", text: "배열에 적힌 대로 벨트를 놓는다. 화살표가 흐르는 쪽이다 — 줄마다 적힌 차례대로 기계 앞을 지나고, 부모 쪽 마지막 칸은 기계 쪽을 보고 멈춘다." },
];
const ORDER: StepKey[] = ["empty", "arms", "fill", "gap", "place"];
const reached = (step: StepKey, k: StepKey) => step === "all" || ORDER.indexOf(k) <= ORDER.indexOf(step);

interface MachineSim { side: "child" | "parent"; machine: number; u: number | null }
interface SimView { machines: MachineSim[]; settled: boolean; seconds: number }

/** 지은 놓기 파일 → 앱의 배치(링크로 여는 꼴) · 칸 */
function layoutOf(spec: LinkSpec, file: PlaceFile) {
  const merged: LayoutLinkPayload = { v: 1, entities: kitFor(spec), recipes: file.recipes as LayoutLinkPayload["recipes"], modules: [], cells: [] };
  const lookup = prototypesOf(merged);
  const { cells } = cellsOfPlacements(file.place as Placement[], lookup.entityMap);
  const grid = gridFromPayload({ ...merged, cells });
  const { payload } = payloadFromGrid(grid, lookup, { title: file.title, inserterOverrides: file.inserterOverrides, labels: file.labels });
  return { grid, lookup, payload, inserterOverrides: file.inserterOverrides };
}

function simOf(layout: ReturnType<typeof layoutOf>, built: Built): SimView {
  const sim = simulateLayout(layout.grid, { ...layout.lookup, inserterOverrides: layout.inserterOverrides, interiorBbox: null });
  return {
    settled: sim.settled, seconds: sim.seconds,
    machines: built.machines.map((m) => {
      const s = sim.machines.find((q) => q.x === m.x && q.y === m.y);
      return { side: m.side, machine: m.machine, u: s && Number.isFinite(s.u) ? Math.round(s.u * 1000) / 10 : null };
    }),
  };
}

const chain = (side: string, list: readonly number[]) => list.map((m) => `${side} ${m}`).join(" → ");
const rangeText = (r: readonly [number, number]) => (Math.abs(r[1] - r[0]) < 1e-6 ? fmt(r[0]) : `${fmt(r[0])} ~ ${fmt(r[1])}`);
/** 배열 한 칸의 글 — 그 단계에서 아직 안 적힌 칸은 빈칸 */
const ownerOf = (o: RowOwner | null, step: StepKey): RowOwner | null => {
  if (!o || !reached(step, "arms")) return null;
  if (!reached(step, "fill") && o.role !== "팔") return null;
  return o;
};
const ownerText = (o: RowOwner) => [o.role, o.edge].filter(Boolean).join(" · ");
/** 그림이 그리는 것 — 다 지은 것(`Built`) 또는 배열을 채우다 멈춘 것(`Stuck` — 벨트 · 사이 배열이 아직 없다) */
type View = Pick<Built, "machines" | "arms" | "belts" | "faces" | "gap" | "columns" | "width" | "height"> & { conflict?: Stuck["conflict"] };
const viewOfStuck = (st: Stuck): View => ({ ...st, belts: [], gap: [] });

export default function ArrangeBlock({ name, spec, cand, amounts, onClose }: {
  name: string; spec: LinkSpec; cand: CandidateRow; amounts: CandidateAmounts; onClose: () => void;
}) {
  const r = useMemo(() => arrange(spec, cand, name), [spec, cand, name]);
  const layout = useMemo(() => (r.ok ? layoutOf(spec, r.file) : null), [r, spec]);
  const [step, setStep] = useState<StepKey>("all");
  const [focus, setFocus] = useState<number | null>(null);
  const [sim, setSim] = useState<SimView | "running" | null>(null);
  useEffect(() => {
    if (!layout || !r.ok) { setSim(null); return; }
    setSim("running");
    const t = setTimeout(() => setSim(simOf(layout, r.built)), 30);
    return () => clearTimeout(t);
  }, [layout, r]);
  useEffect(() => { setStep("all"); setFocus(null); }, [name]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const slack = spec.childCount * spec.childRate - spec.parentCount * spec.parentRate;
  const openCanvas = () => {
    if (!layout) return;
    window.open(layoutLinkUrl(`${window.location.origin}${window.location.pathname}`, layout.payload), "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <section
        role="dialog" aria-label={`배열 보기 — 고른 하나 ${name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1240px] max-h-[94vh] overflow-auto rounded border border-sky-900/70 bg-gray-900 px-3 py-3 space-y-3 text-[11.5px] text-gray-300 shadow-2xl"
      >
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-semibold text-gray-100 text-[13px]">배열 보기</span>
          <DevOnlyTag what="이 창 전체" />
          <span className="text-gray-400">— 고른 하나({name})를 배열로 풀어 실제 칸에 지은 모양</span>
          {layout && (
            <button onClick={openCanvas} className="text-[10.5px] px-1.5 rounded border border-sky-700 text-sky-300 hover:bg-sky-950" title="같은 배치를 링크로 새 탭의 캔버스에 연다 — 지금 배치를 덮지 않는다">
              캔버스에서 열기(새 탭)
            </button>
          )}
          <button onClick={onClose} className="ml-auto text-[10.5px] px-1.5 rounded border border-gray-600 text-gray-300 hover:bg-gray-800">닫기(Esc)</button>
        </div>

        {/* 왜 배열인가 — 문제 → 배열 → 푼다 */}
        <div className="grid gap-2 md:grid-cols-3">
          <div className="rounded border border-gray-700 p-2 space-y-1">
            <div className="text-[10px] tracking-wider text-gray-500">1 · 문제</div>
            <div className="font-semibold text-gray-100">팔이 닿는 칸은 기둥 옆 한 줄뿐이다</div>
            <p className="text-gray-400 leading-snug">
              split belt 후보는 줄마다 어느 기계가 어떤 차례로 싣고 받을지만 정한다. 그런데 팔(인서터)은 기계 바로 옆 칸에 서서 그 너머 <b className="text-gray-200">한 칸</b>에만
              닿는다. 그래서 줄이 기계와 물건을 주고받으려면 기둥 옆의 그 한 칸 폭 세로줄(<b className="text-gray-200">도달 가능 영역</b>)을 지나야 하고, 모든 줄이 이 세로줄 하나를
              나눠 써야 한다. 한 칸에는 벨트 하나만 놓인다.
            </p>
          </div>
          <div className="rounded border border-sky-900 bg-sky-950/20 p-2 space-y-1">
            <div className="text-[10px] tracking-wider text-sky-400">2 · 배열</div>
            <div className="font-semibold text-gray-100">행마다 주인을 적는 배열로 나눈다</div>
            <p className="text-gray-400 leading-snug">
              그래서 세로줄의 <b className="text-gray-200">행 번호마다 주인 줄을 하나 적는 배열</b>을 채운다(아래 왼쪽 표). 배열의 칸에는 값이 하나만 들어가므로 “한 칸에 벨트 하나” 가
              저절로 지켜진다 — 두 줄이 한 행을 원하면 적을 수 없고, 그러면 못 짓는다. 두 기둥 사이도 세로 열마다 주인을 적는 배열로 나눈다. 이 일의 이름 “배열” 이 여기서 왔다.
            </p>
          </div>
          <div className="rounded border border-gray-700 p-2 space-y-1">
            <div className="text-[10px] tracking-wider text-gray-500">3 · 푼다</div>
            <div className="font-semibold text-gray-100">배열대로 벨트를 놓는다</div>
            <p className="text-gray-400 leading-snug">
              배열을 다 채우면 줄마다 제 기계의 팔 자리를 시킨 차례로 지나는지 배열만 보고 알 수 있고, 벨트는 배열에 적힌 대로 놓는다. 아래 표의 행과 그림의 행은 하나씩 나란하다 —
              표의 한 칸이 그림의 벨트 한 칸이다. 지금은 품목 하나라 줄이 남의 기계 앞을 지나지 않는 가장 쉬운 경우다. 품목이 여럿이면 줄이 남의 기계 앞을 지나야 해
              배열이 더 붐비고, 그때 짓는 법은 아직 정하지 않았다.
            </p>
          </div>
        </div>

        {/* 받은 줄 나눔 */}
        <div className="space-y-1">
          <div className="text-gray-400">
            <span className="font-semibold text-gray-200">받은 줄 나눔 — 시킨 것</span>
            <span> · 자식 {spec.childCount}대 × {fmt(spec.childRate)}/s · 부모 {spec.parentCount}대 × {fmt(spec.parentRate)}/s · 줄 {cand.lineCount}개 · 벨트 한 줄은 한쪽 레인만(레인 하나 {fmt(spec.lineCap)}/s)
              {slack > 1e-9 && ` · 자식은 합쳐 ${fmt(slack)}/s 를 덜 내도 된다`} · 기계는 3×3 로 놓았다(시험 키트)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {cand.lines.map((l) => (
              <button
                key={l.line}
                onClick={() => setFocus(focus === l.line ? null : l.line)}
                className={`text-left rounded border px-1.5 py-1 min-w-[13em] ${focus === l.line ? "border-gray-400 bg-gray-800" : "border-gray-700 hover:bg-gray-950"}`}
                style={{ borderLeft: `4px solid ${lineColor(l.line)}` }}
              >
                <div className="font-semibold text-gray-100">줄 {l.line}</div>
                <div><span className="text-gray-500">싣는 기계 </span><span className="font-mono">{chain("자식", l.child)}</span></div>
                <div><span className="text-gray-500">받는 기계 </span><span className="font-mono">{chain("부모", l.parent)}</span></div>
                <div><span className="text-gray-500">계획한 양 </span><span className="font-mono">{rangeText(amounts.lines[l.line - 1])}/s</span></div>
              </button>
            ))}
          </div>
        </div>

        {!r.ok ? (
          <div className="rounded border border-dashed border-red-700 p-2 space-y-1.5">
            <div className="font-semibold text-red-300">배열을 다 채우지 못했다 — 짓지 않는다</div>
            {r.stuck && (
              <div className="text-gray-200">
                {r.stuck.conflict.side === "child" ? "자식" : "부모"} 쪽 배열의 행 {r.stuck.conflict.row}(표와 그림의 빨간 칸) — 먼저 적힌 것은 줄 {r.stuck.conflict.has.line}({ownerText(r.stuck.conflict.has)}),
                이어서 적혀야 하는 것은 줄 {r.stuck.conflict.wants.line}({ownerText(r.stuck.conflict.wants)}). 배열의 칸 하나에는 값이 하나라 여기서 멈춘다 — 그 칸에 벨트 둘을 놓을 수 없다는 것과 같은 말이다.
              </div>
            )}
            <div className="text-gray-400">{r.reason}</div>
            {r.stuck && (
              <div className="flex gap-3 overflow-x-auto items-start">
                <ArrayTable faces={r.stuck.faces} height={r.stuck.height} step="fill" focus={focus} conflict={r.stuck.conflict} />
                <Drawing view={viewOfStuck(r.stuck)} spec={spec} step="fill" focus={focus} sim={null} />
              </div>
            )}
            <div className="text-gray-500">두 줄이 같은 행을 원하면 거기서 멈추고 까닭을 낸다. 다른 split belt 후보를 지어 보지 않는다. 이 까닭은 지금 짓는 법(팔 길이 1 · 땅속 없음)의 한계일 수 있어 줄 표로 옮기지 않았다(계획서 정할 것 4).</div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1">
              {STEPS.map((s) => (
                <button key={s.key} onClick={() => setStep(s.key)}
                  className={`text-[10.5px] px-1.5 rounded-full border ${step === s.key ? "border-sky-500 bg-sky-800 text-white" : "border-gray-600 text-gray-300 hover:bg-gray-800"}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="text-gray-400 leading-snug min-h-[2.4em] max-w-[100ch]">{STEPS.find((s) => s.key === step)!.text}</div>
            <div className="flex gap-3 overflow-x-auto items-start">
              <ArrayTable faces={r.built.faces} height={r.built.height} step={step} focus={focus} />
              <Drawing view={r.built} spec={spec} step={step} focus={focus} sim={sim && sim !== "running" ? sim : null} />
            </div>
            <div className="text-[10.5px] text-gray-500">그림의 한 칸 = 게임의 한 칸 · 기계는 3×3 · 옅은 띠 = 팔이 닿는 세로줄(배열의 칸) · 작은 네모 = 팔(화살표는 놓는 쪽) · 점선 네모 = 상자 · 빨간 테두리 = 돌려 보니 100% 로 못 도는 부모</div>
            <GapArray built={r.built} step={step} focus={focus} />
          </div>
        )}

        {r.ok && (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded border border-gray-700 p-2 space-y-1">
              <div className="font-semibold text-gray-100">다시 읽어 보기 — 시킨 대로 지었나</div>
              <div className="text-gray-400">배열만 보고도 알 수 있지만, 짓는 코드를 쓰지 않고 놓인 칸만 보고 벨트를 흐르는 쪽으로 따라가며 어느 기계가 싣고 받는지 다시 적었다.</div>
              <div className={r.same ? "text-green-300 font-semibold" : "text-red-300 font-semibold"}>
                {r.same ? "받은 줄 나눔과 같다 — 줄마다 시킨 기계를 시킨 차례로 지난다" : "받은 줄 나눔과 다르다"}
              </div>
              {r.read.lines.map((l, i) => (
                <div key={i} className="font-mono text-[10.5px]">{chain("자식", l.child)} <span className="text-gray-500">⟶</span> {chain("부모", l.parent)}</div>
              ))}
              <div className="text-gray-500">{r.read.problems.length ? r.read.problems.join(" · ") : "줄끼리 섞이는 칸 없음 · 싣는 팔은 모두 벨트의 같은 쪽 레인에 놓는다"}</div>
            </div>
            <div className="rounded border border-gray-700 p-2 space-y-1">
              <div className="font-semibold text-gray-100">게임처럼 돌려 보기</div>
              <div className="text-gray-400">캔버스의 시간 셈과 같은 셈으로 기계마다 몇 % 돌았나를 쟀다. 계획한 양으로는 모든 부모가 다 돌게 짜였지만, 실제로 나누는 것은 팔이라 다를 수 있다. 합격 판정이 아니라 보이는 값이다.</div>
              {sim === "running" || sim === null ? <div className="text-gray-500">셈하는 중…</div> : <SimBars sim={sim} slack={slack} />}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * 배열 표 — 두 세로줄의 행마다 주인. 행의 높이를 그림과 같게 두어 표의 행 하나가 그림의 행 하나와 나란하다.
 * `conflict` — 배열을 채우다 멈춘 칸(이미 적힌 줄과 적히려 한 줄)을 빨갛게 둘 다 적는다
 */
function ArrayTable({ faces, height, step, focus, conflict }: { faces: Built["faces"]; height: number; step: StepKey; focus: number | null; conflict?: Stuck["conflict"] }) {
  const W1 = 34, W2 = 128;
  const W = W1 + W2 * 2 + 6, H = height * CELL + PAD * 2 + 14;
  const Y = (y: number) => PAD + HEAD + y * CELL;
  const cols = [{ side: "child" as const, x: W1, name: "자식 쪽 배열" }, { side: "parent" as const, x: W1 + W2 + 6, name: "부모 쪽 배열" }];
  return (
    <svg viewBox={`0 0 ${W} ${H + HEAD}`} width={W} height={H + HEAD} className="shrink-0" role="img" aria-label="배열 — 두 세로줄의 행마다 주인 줄">
      <text x={0} y={PAD + 10} fontSize={10} fill="rgb(156 163 175)">행</text>
      {cols.map((c) => <text key={c.side} x={c.x + 2} y={PAD + 10} fontSize={10} fontWeight={600} fill="rgb(125 211 252)">{c.name}</text>)}
      {Array.from({ length: height }, (_, y) => (
        <g key={y}>
          <text x={W1 - 6} y={Y(y) + 13.5} fontSize={9.5} textAnchor="end" fontFamily="ui-monospace, monospace" fill="rgb(107 114 128)">{y}</text>
          {cols.map((c) => {
            if (conflict && conflict.side === c.side && conflict.row === y) {
              return (
                <g key={c.side}>
                  <rect x={c.x} y={Y(y) + 1} width={W2} height={CELL - 2} rx={2} fill="rgb(239 68 68)" fillOpacity={0.25} stroke="rgb(239 68 68)" strokeWidth={2} />
                  <text x={c.x + 5} y={Y(y) + 13.5} fontSize={9.5} fill="rgb(254 202 202)">{`줄 ${conflict.has.line} · 줄 ${conflict.wants.line} — 함께 못 적힌다`}</text>
                  <title>{`이미 적힌 것: 줄 ${conflict.has.line} · ${ownerText(conflict.has)} / 적히려 한 것: 줄 ${conflict.wants.line} · ${ownerText(conflict.wants)}`}</title>
                </g>
              );
            }
            const o = ownerOf(faces[c.side][y], step);
            const dim = o && focus !== null && o.line !== focus ? 0.25 : 1;
            return (
              <g key={c.side} opacity={dim}>
                <rect x={c.x} y={Y(y) + 1} width={W2} height={CELL - 2} rx={2} fill={o ? lineColor(o.line) : "transparent"} fillOpacity={o ? 0.22 : 0}
                  stroke={o ? lineColor(o.line) : "rgb(55 65 81)"} strokeDasharray={o ? undefined : "2 2"} />
                <text x={c.x + 5} y={Y(y) + 13.5} fontSize={9.5} fill={o ? "rgb(229 231 235)" : "rgb(75 85 99)"}>
                  {o ? `줄 ${o.line} · ${reached(step, "fill") ? ownerText(o) : o.role}` : "—"}
                </text>
              </g>
            );
          })}
        </g>
      ))}
      <text x={0} y={Y(height) + 12} fontSize={9.5} fill="rgb(107 114 128)">칸 하나에 값 하나 — 두 줄이 한 행에 못 적힌다</text>
    </svg>
  );
}

/** 사이 배열 — 두 기둥 사이의 세로 열마다 주인 줄(왼쪽부터) */
function GapArray({ built: b, step, focus }: { built: Built; step: StepKey; focus: number | null }) {
  const on = reached(step, "gap");
  return (
    <div className="flex flex-wrap items-center gap-1 text-[10.5px]">
      <span className="font-semibold text-sky-300">사이 배열</span>
      <span className="text-gray-500">— 두 기둥 사이의 세로 열마다 주인 줄(왼쪽부터 · 그림 위의 열 번호):</span>
      {b.gap.map((line, i) => {
        const s = b.lines.find((x) => x.line === line)!;
        const straight = s.column === null;
        return (
          <span key={i} className="rounded border px-1 font-mono" style={{ borderColor: on ? lineColor(line) : "rgb(55 65 81)", opacity: on && (focus === null || focus === line) ? 1 : 0.35 }}>
            열 {i + 1}: {on ? `줄 ${line}${straight ? "(나가는 행과 들어갈 행이 같아 세로로 안 간다)" : ""}` : "—"}
          </span>
        );
      })}
    </div>
  );
}

function SimBars({ sim, slack }: { sim: SimView; slack: number }) {
  const ms = [...sim.machines].sort((a, b) => (a.side === b.side ? a.machine - b.machine : a.side === "parent" ? -1 : 1));
  const short = ms.filter((m) => m.side === "parent" && (m.u ?? 0) < 99.5);
  return (
    <div className="space-y-1">
      <div className={short.length ? "text-red-300 font-semibold" : "text-green-300 font-semibold"}>
        {short.length ? `부모 ${short.map((m) => m.machine).join(" · ")} 이 100% 로 못 돈다` : "부모가 모두 100% 돈다"}
      </div>
      {ms.map((m) => {
        const bad = m.side === "parent" && (m.u ?? 0) < 99.5;
        return (
          <div key={`${m.side}${m.machine}`} className="grid grid-cols-[4.2em_minmax(0,1fr)_3.8em] items-center gap-1.5">
            <span>{m.side === "child" ? "자식" : "부모"} {m.machine}</span>
            <span className="h-2 rounded bg-gray-800 overflow-hidden">
              <span className={`block h-full ${m.side === "child" ? "bg-gray-500" : bad ? "bg-red-500" : "bg-green-500"}`} style={{ width: `${Math.max(0, Math.min(100, m.u ?? 0))}%` }} />
            </span>
            <span className={`font-mono text-right ${bad ? "text-red-300" : "text-gray-300"}`}>{m.u === null ? "—" : `${m.u}%`}</span>
          </div>
        );
      })}
      <div className="text-gray-500">
        {slack > 1e-9 ? `자식은 합쳐 초당 ${fmt(slack)}개를 덜 내도 되므로 100% 밑이어도 괜찮다. ` : "자식이 낼 수 있는 양과 부모가 쓰는 양이 같아 자식도 다 돌아야 한다. "}
        {sim.settled ? `${sim.seconds}초까지 셈해 값이 자리 잡았다.` : `${sim.seconds}초까지 셈해도 값이 계속 움직였다 — 마지막 60초의 값이다.`}
      </div>
    </div>
  );
}

/**
 * 지은 칸의 그림 — 한 칸이 게임의 한 칸. 행의 높이를 배열 표와 같게 둔다.
 * 5 단계 전에는 세로줄의 칸을 배열에서 바로 그린다(아직 벨트가 아니라 배열에 적힌 칸이다). 5 단계에서 배열대로 놓은 벨트를 화살표와 함께 그린다
 */
function Drawing({ view: b, spec, step, focus, sim }: { view: View; spec: LinkSpec; step: StepKey; focus: number | null; sim: SimView | null }) {
  const k = b.columns;
  const W = b.width * CELL + PAD * 2, H = b.height * CELL + PAD * 2 + HEAD;
  const X = (x: number) => PAD + x * CELL, Y = (y: number) => PAD + HEAD + y * CELL;
  const dim = (line: number) => (focus !== null && line !== focus ? 0.18 : 1);
  const arrow = (cx: number, cy: number, dir: Dir, color: string, size = 5) => {
    const rot = { N: -90, E: 0, S: 90, W: 180 }[dir];
    return (
      <path d={`M ${-size * 0.55} ${-size} L ${size * 0.65} 0 L ${-size * 0.55} ${size}`} fill="none" stroke={color} strokeWidth={2}
        strokeLinecap="round" strokeLinejoin="round" transform={`translate(${cx} ${cy}) rotate(${rot})`} />
    );
  };
  const grid = [];
  for (let x = 0; x <= b.width; x++) grid.push(<line key={`gx${x}`} x1={X(x)} y1={Y(0)} x2={X(x)} y2={Y(b.height)} />);
  for (let y = 0; y <= b.height; y++) grid.push(<line key={`gy${y}`} x1={X(0)} y1={Y(y)} x2={X(b.width)} y2={Y(y)} />);
  const span = (side: "child" | "parent") => {
    const ms = b.machines.filter((m) => m.side === side);
    return [Math.min(...ms.map((m) => m.y)), Math.max(...ms.map((m) => m.y)) + 3] as const;
  };
  const arrows = reached(step, "place");
  // 5 단계 전 — 배열에 적힌 칸(세로줄은 그 단계까지 적힌 행 · 사이는 4 단계부터)
  const written: { line: number; x: number; y: number }[] = arrows ? [] : [
    ...(["child", "parent"] as const).flatMap((side) => b.faces[side].flatMap((o, y) => {
      const w = ownerOf(o, step);
      return w ? [{ line: w.line, x: side === "child" ? k.childBelt : k.parentBelt, y }] : [];
    })),
    ...(reached(step, "gap") ? b.belts.filter((c) => c.part === "gap") : []),
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="shrink-0" role="img" aria-label="왼쪽 자식 기둥 · 오른쪽 부모 기둥 · 팔이 닿는 세로줄 · 그 사이 벨트 줄">
      <g stroke="rgb(31 41 55)" strokeWidth={1}>{grid}</g>
      {/* 팔이 닿는 세로줄(도달 가능 영역) — 배열의 칸 */}
      {(["child", "parent"] as const).map((side) => {
        const [a, z] = span(side);
        const x = side === "child" ? k.childBelt : k.parentBelt;
        return (
          <g key={`reach${side}`}>
            <rect x={X(x)} y={Y(a)} width={CELL} height={(z - a) * CELL} fill="rgb(56 189 248)" fillOpacity={0.08} stroke="rgb(56 189 248)" strokeOpacity={0.5} strokeDasharray="3 3" />
            <text x={X(x) + CELL / 2} y={PAD + 10} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="rgb(125 211 252)">{side === "child" ? "자식 쪽 배열" : "부모 쪽 배열"}</text>
          </g>
        );
      })}
      {/* 사이 배열의 열 번호 */}
      {b.gap.map((line, i) => (
        <text key={`gc${i}`} x={X(k.childBelt + 2 + i) + CELL / 2} y={Y(0) - 3} textAnchor="middle" fontSize={9} fontFamily="ui-monospace, monospace"
          fill={reached(step, "gap") ? lineColor(line) : "rgb(75 85 99)"} opacity={reached(step, "gap") ? dim(line) : 1}>{i + 1}</text>
      ))}
      {b.machines.map((m) => {
        const s = sim?.machines.find((q) => q.side === m.side && q.machine === m.machine);
        const bad = m.side === "parent" && s && s.u !== null && s.u < 99.5;
        const chestX = m.side === "child" ? k.childChest : k.parentChest, armX = m.side === "child" ? k.childArmIn : k.parentArmOut;
        return (
          <g key={`m${m.side}${m.machine}`}>
            <rect x={X(m.x) + 1.5} y={Y(m.y) + 1.5} width={CELL * 3 - 3} height={CELL * 3 - 3} rx={3} fill="rgb(39 51 52)" stroke={bad ? "rgb(239 68 68)" : "rgb(120 140 140)"} strokeWidth={bad ? 2.5 : 1}>
              <title>{`${m.side === "child" ? "자식" : "부모"} ${m.machine} — ${m.side === "child" ? `초당 ${fmt(spec.childRate)}개를 만든다` : `초당 ${fmt(spec.parentRate)}개를 쓴다`}${s && s.u !== null ? ` · 돌려 보니 ${s.u}%` : ""}`}</title>
            </rect>
            <text x={X(m.x) + CELL * 1.5} y={Y(m.y) + CELL * 1.35} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="rgb(220 230 230)" pointerEvents="none">
              {m.side === "child" ? "자식" : "부모"} {m.machine}
            </text>
            {s && s.u !== null && arrows && (
              <text x={X(m.x) + CELL * 1.5} y={Y(m.y) + CELL * 2.15} textAnchor="middle" fontSize={9.5} fontFamily="ui-monospace, monospace" fill={bad ? "rgb(252 165 165)" : "rgb(156 163 175)"} pointerEvents="none">
                {s.u}%
              </text>
            )}
            <rect x={X(chestX) + 3} y={Y(m.y + 1) + 3} width={CELL - 6} height={CELL - 6} rx={2} fill="none" stroke="rgb(156 163 175)" strokeDasharray="3 2">
              <title>{m.side === "child" ? "재료 상자 — 자식이 쓸 재료를 끝없이 준다" : "받는 상자 — 부모가 만든 것을 다 받는다"}</title>
            </rect>
            <rect x={X(armX) + 4} y={Y(m.y + 1) + 4} width={CELL - 8} height={CELL - 8} rx={2} fill="rgb(107 114 128)" />
            {arrow(X(armX) + CELL / 2, Y(m.y + 1) + CELL / 2, "E", "rgb(17 24 39)", 3.5)}
          </g>
        );
      })}
      {written.map((c) => (
        <rect key={`w${c.x},${c.y}`} x={X(c.x) + 1} y={Y(c.y) + 1} width={CELL - 2} height={CELL - 2} rx={2} fill={lineColor(c.line)} fillOpacity={0.4} stroke={lineColor(c.line)} opacity={dim(c.line)}>
          <title>{`줄 ${c.line} — 배열에 적힌 칸(아직 벨트를 놓지 않았다)`}</title>
        </rect>
      ))}
      {arrows && b.belts.map((c) => {
        const col = lineColor(c.line);
        return (
          <g key={`b${c.x},${c.y}`} opacity={dim(c.line)}>
            <rect x={X(c.x) + 1} y={Y(c.y) + 1} width={CELL - 2} height={CELL - 2} rx={2} fill={col} fillOpacity={0.2} stroke={col}>
              <title>{`줄 ${c.line} — 벨트(${{ N: "위로", E: "오른쪽으로", S: "아래로", W: "왼쪽으로" }[c.dir]} 흐른다)`}</title>
            </rect>
            {arrow(X(c.x) + CELL / 2, Y(c.y) + CELL / 2, c.dir, col)}
          </g>
        );
      })}
      {b.conflict && (() => {
        const c = b.conflict, x = c.side === "child" ? k.childBelt : k.parentBelt;
        return (
          <g>
            <rect x={X(x) + 1} y={Y(c.row) + 1} width={(CELL - 2) / 2} height={CELL - 2} fill={lineColor(c.has.line)} fillOpacity={0.75} />
            <rect x={X(x) + CELL / 2} y={Y(c.row) + 1} width={(CELL - 2) / 2} height={CELL - 2} fill={lineColor(c.wants.line)} fillOpacity={0.75} />
            <rect x={X(x) - 1} y={Y(c.row) - 1} width={CELL + 2} height={CELL + 2} rx={2} fill="none" stroke="rgb(239 68 68)" strokeWidth={2.5}>
              <title>{`줄 ${c.has.line} · 줄 ${c.wants.line} — 이 칸 하나를 둘 다 원한다. 벨트는 하나만 놓인다`}</title>
            </rect>
          </g>
        );
      })()}
      {reached(step, "arms") && b.arms.map((a) => (
        <g key={`a${a.x},${a.y}`} opacity={dim(a.line)}>
          <rect x={X(a.x) + 3} y={Y(a.y) + 3} width={CELL - 6} height={CELL - 6} rx={2} fill={lineColor(a.line)}>
            <title>{a.side === "child" ? `팔 — 자식 ${a.machine} 이 만든 것을 줄 ${a.line} 에 싣는다` : `팔 — 줄 ${a.line} 에서 집어 부모 ${a.machine} 에 넣는다`}</title>
          </rect>
          {arrow(X(a.x) + CELL / 2, Y(a.y) + CELL / 2, "E", "rgb(17 24 39)", 3.5)}
        </g>
      ))}
    </svg>
  );
}
