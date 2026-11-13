/**
 * 배열 보기 — 줄 표에서 고른 split belt 후보 하나를 도달 가능 영역 배열(Step 1)이 실제 칸에 지은 모양(사용자 2026-11-13 — *임시 화면을 실제 앱에서*).
 * 읽는 사람은 도달 가능 영역 배열을 처음 보는 사람이다 — 그림 · 짓는 차례 · 다시 읽기 · 돌려 본 가동률을 낱말 풀이와 함께 보인다.
 * 위저드 칸은 좁아 그림이 들어가지 않으므로 화면 가운데 덮개 창으로 연다(바깥을 누르거나 Esc 로 닫는다).
 *
 * 짓는 것은 `autoLayout/lineTable/arrange` 의 순수 함수(줄 표의 셈은 고치지 않는다). 프로토타입은 시험 키트(3×3 머신 · 레인 하나가 줄 상한인 벨트 ·
 * 인서터 100/s)라 실제 레시피의 머신 크기와 다를 수 있다. 돌려 본 가동률은 앱 캔버스의 시간 셈과 같은 함수(`simulateLayout`)이고, 판정이 아니라 보이는 값이다.
 * *캔버스에서 열기* 는 같은 배치를 링크로 새 탭에 연다 — 링크로 연 탭은 사용자의 배치를 덮지 않는다(저장소 CLAUDE.md).
 * 임시 화면이다 — 계획 `tempPlanDocs/도달-가능-영역-배열/` 이 끝나면 다시 본다.
 */
import { useEffect, useMemo, useState } from "react";
import { amountsOf, fmt } from "../../../autoLayout/lineTable/query";
import { arrange } from "../../../autoLayout/lineTable/arrange/build";
import { kitFor } from "../../../autoLayout/lineTable/arrange/kit";
import type { PlaceFile } from "../../../autoLayout/lineTable/arrange/emit";
import type { Built, Dir } from "../../../autoLayout/lineTable/arrange/types";
import type { CandidateItem } from "../../../autoLayout/lineTable/group";
import type { LinkSpec } from "../../../autoLayout/lineTable/types";
import { cellsOfPlacements, gridFromPayload, layoutLinkUrl, payloadFromGrid, prototypesOf, type LayoutLinkPayload, type Placement } from "../../../layoutLink/codec";
import { simulateLayout } from "../../../analysis/flow/simulate";

const CELL = 20, PAD = 12;
const LINE_COLORS = ["#f0a04f", "#5cc28a", "#a68cf0", "#f07882", "#6cb6e8", "#e3c552", "#4fd1c5", "#d58ad8"];
const lineColor = (k: number) => LINE_COLORS[(k - 1) % LINE_COLORS.length];

type StepKey = "all" | "machines" | "arms" | "child" | "gap" | "parent";
const STEPS: { key: StepKey; label: string; text: string }[] = [
  { key: "all", label: "다 보기", text: "다 지은 모양이다. 단추로 짓는 차례를 하나씩 볼 수 있다. 왼쪽의 줄을 누르면 그 줄만 진하게 보인다." },
  { key: "machines", label: "1 기계", text: "기계를 세운다. 왼쪽 기둥이 자식(만드는 쪽), 오른쪽 기둥이 부모(쓰는 쪽)다. 자식은 맨 왼쪽 상자에서 재료를 받고, 부모가 만든 것은 맨 오른쪽 상자가 받는다." },
  { key: "arms", label: "2 팔", text: "줄과 닿는 자리마다 팔(인서터)을 단다. 기계가 한 줄과만 주고받으면 가운데 칸, 두 줄이면 위 줄은 맨 위 칸 · 아래 줄은 맨 아래 칸, 세 줄이면 세 칸을 다 쓴다. 팔은 왼쪽에서 집어 오른쪽에 놓는다." },
  { key: "child", label: "3 자식 쪽 벨트", text: "줄마다 싣는 기계 앞을 적힌 차례대로 지나고, 마지막 기계 곁에서 오른쪽으로 꺾여 나간다. 아래로 흐르는 줄은 마지막 팔보다 한 칸 아래에서 꺾는다 — 그래야 모든 팔이 벨트의 같은 쪽 레인에 놓는다." },
  { key: "gap", label: "4 사이", text: "두 기둥 사이에서 줄마다 제 세로 길로 위나 아래로 가, 부모 쪽에서 들어갈 행에 맞춘다. 줄끼리 서로 건너지 않게 세로 길의 차례를 정한다." },
  { key: "parent", label: "5 부모 쪽 벨트", text: "줄마다 받는 기계 앞을 적힌 차례대로 지나고, 마지막 기계 곁에서 기계 쪽을 보고 멈춘다." },
];
const ORDER: StepKey[] = ["machines", "arms", "child", "gap", "parent"];
const shown = (step: StepKey, part: StepKey) => step === "all" || ORDER.indexOf(part) <= ORDER.indexOf(step);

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

export default function ArrangeBlock({ item, onClose }: { item: CandidateItem; onClose: () => void }) {
  const { res, cand } = item;
  const spec = res.spec;
  const r = useMemo(() => arrange(spec, cand), [spec, cand]);
  const amounts = useMemo(() => amountsOf(spec, cand), [spec, cand]);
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
  useEffect(() => { setStep("all"); setFocus(null); }, [item.name]);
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
      role="dialog" aria-label={`배열 보기 — split belt 후보 ${item.name}`}
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-[1180px] max-h-[92vh] overflow-auto rounded border border-sky-900/70 bg-gray-900 px-3 py-3 space-y-2 text-[11.5px] text-gray-300 shadow-2xl"
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-semibold text-gray-100 text-[13px]">배열 보기</span>
        <span className="text-gray-400">— split belt 후보 {item.name} 을 실제 칸에 지은 모양</span>
        {layout && (
          <button onClick={openCanvas} className="text-[10.5px] px-1.5 rounded border border-sky-700 text-sky-300 hover:bg-sky-950" title="같은 배치를 링크로 새 탭의 캔버스에 연다 — 지금 배치를 덮지 않는다">
            캔버스에서 열기(새 탭)
          </button>
        )}
        <button onClick={onClose} className="ml-auto text-[10.5px] px-1.5 rounded border border-gray-600 text-gray-300 hover:bg-gray-800">닫기(Esc)</button>
      </div>
      <p className="text-gray-400 leading-snug max-w-[78ch]">
        왼쪽 기계들(<b className="text-gray-200">자식</b>)이 품목을 만들고 오른쪽 기계들(<b className="text-gray-200">부모</b>)이 다 쓴다. 줄 표는 품목을 몇 줄의 벨트로 나눠
        줄마다 어느 기계가 어떤 차례로 싣고 받을지를 정한다(split belt 후보). 그것을 받아 기계 옆에서 팔이 닿는 칸(도달 가능 영역)에 벨트를 실제로 놓는 일이
        <b className="text-gray-200"> 도달 가능 영역 배열</b>이고, 아래가 그 결과다. 기계는 3×3 로 놓았다(시험 키트 — 실제 기계 크기와 다를 수 있다) ·
        벨트 한 줄은 한쪽 레인만 쓴다(레인 하나 {fmt(spec.lineCap)}/s).
      </p>

      <div className="grid gap-3 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-1.5 min-w-0">
          <div className="text-gray-400">
            자식 {spec.childCount}대 × {fmt(spec.childRate)}/s · 부모 {spec.parentCount}대 × {fmt(spec.parentRate)}/s · 줄 {cand.lineCount}개
            {slack > 1e-9 && ` · 자식은 합쳐 ${fmt(slack)}/s 를 덜 내도 된다`}
          </div>
          <div className="text-gray-200 font-semibold">받은 줄 나눔 — 시킨 것</div>
          {cand.lines.map((l) => (
            <button
              key={l.line}
              onClick={() => setFocus(focus === l.line ? null : l.line)}
              className={`block w-full text-left rounded border px-1.5 py-1 ${focus === l.line ? "border-gray-400 bg-gray-800" : "border-gray-700 hover:bg-gray-900"}`}
              style={{ borderLeft: `4px solid ${lineColor(l.line)}` }}
            >
              <div className="font-semibold text-gray-100">줄 {l.line}</div>
              <div><span className="text-gray-500">싣는 기계 </span><span className="font-mono">{chain("자식", l.from)}</span></div>
              <div><span className="text-gray-500">받는 기계 </span><span className="font-mono">{chain("부모", l.to)}</span></div>
              <div><span className="text-gray-500">계획한 양 </span><span className="font-mono">{rangeText(amounts.lines[l.line - 1])}/s</span></div>
            </button>
          ))}
        </div>

        <div className="space-y-1.5 min-w-0">
          {!r.ok ? (
            <div className="rounded border border-dashed border-red-700 p-2 space-y-1">
              <div className="font-semibold text-red-300">배열이 짓지 않았다</div>
              <div>{r.reason}</div>
              <div className="text-gray-500">못 지으면 다른 split belt 후보를 지어 보지 않고 까닭을 내고 멈춘다. 이 까닭은 지금 짓는 법(팔 길이 1 · 땅속 없음)의 한계일 수 있어 줄 표로 옮기지 않았다(계획서 정할 것 4).</div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1">
                {STEPS.map((s) => (
                  <button key={s.key} onClick={() => setStep(s.key)}
                    className={`text-[10.5px] px-1.5 rounded-full border ${step === s.key ? "border-sky-500 bg-sky-800 text-white" : "border-gray-600 text-gray-300 hover:bg-gray-800"}`}>
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="text-gray-400 leading-snug min-h-[3em]">{STEPS.find((s) => s.key === step)!.text}</div>
              <div className="overflow-x-auto">
                <Drawing built={r.built} spec={spec} step={step} focus={focus} sim={sim && sim !== "running" ? sim : null} />
              </div>
            </>
          )}
        </div>
      </div>

      {r.ok && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded border border-gray-700 p-2 space-y-1">
            <div className="font-semibold text-gray-100">다시 읽어 보기 — 시킨 대로 지었나</div>
            <div className="text-gray-400">짓는 코드를 쓰지 않고, 놓인 칸만 보고 벨트를 흐르는 쪽으로 따라가며 어느 기계가 싣고 받는지 다시 적었다.</div>
            <div className={r.same ? "text-green-300 font-semibold" : "text-red-300 font-semibold"}>
              {r.same ? "받은 줄 나눔과 같다 — 줄마다 시킨 기계를 시킨 차례로 지난다" : "받은 줄 나눔과 다르다"}
            </div>
            {r.read.lines.map((l, i) => (
              <div key={i} className="font-mono text-[10.5px]">{chain("자식", l.from)} <span className="text-gray-500">⟶</span> {chain("부모", l.to)}</div>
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

/** 지은 칸의 그림 — 한 칸이 게임의 한 칸 */
function Drawing({ built: b, spec, step, focus, sim }: { built: Built; spec: LinkSpec; step: StepKey; focus: number | null; sim: SimView | null }) {
  const k = b.columns;
  const W = b.width * CELL + PAD * 2, H = b.height * CELL + PAD * 2 + 14;
  const X = (x: number) => PAD + x * CELL, Y = (y: number) => PAD + y * CELL;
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
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="왼쪽 자식 기둥 · 오른쪽 부모 기둥 · 그 사이 벨트 줄">
      <g stroke="rgb(31 41 55)" strokeWidth={1}>{grid}</g>
      {shown(step, "machines") && b.machines.map((m) => {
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
            {s && s.u !== null && (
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
      {(["child", "gap", "parent"] as const).filter((p) => shown(step, p)).map((part) => b.belts.filter((c) => c.part === part).map((c) => {
        const col = lineColor(c.line);
        return (
          <g key={`b${c.x},${c.y}`} opacity={dim(c.line)}>
            <rect x={X(c.x) + 1} y={Y(c.y) + 1} width={CELL - 2} height={CELL - 2} rx={2} fill={col} fillOpacity={0.2} stroke={col}>
              <title>{`줄 ${c.line} — 벨트(${{ N: "위로", E: "오른쪽으로", S: "아래로", W: "왼쪽으로" }[c.dir]} 흐른다)`}</title>
            </rect>
            {arrow(X(c.x) + CELL / 2, Y(c.y) + CELL / 2, c.dir, col)}
          </g>
        );
      }))}
      {shown(step, "arms") && b.arms.map((a) => (
        <g key={`a${a.x},${a.y}`} opacity={dim(a.line)}>
          <rect x={X(a.x) + 3} y={Y(a.y) + 3} width={CELL - 6} height={CELL - 6} rx={2} fill={lineColor(a.line)}>
            <title>{a.side === "child" ? `팔 — 자식 ${a.machine} 이 만든 것을 줄 ${a.line} 에 싣는다` : `팔 — 줄 ${a.line} 에서 집어 부모 ${a.machine} 에 넣는다`}</title>
          </rect>
          {arrow(X(a.x) + CELL / 2, Y(a.y) + CELL / 2, "E", "rgb(17 24 39)", 3.5)}
        </g>
      ))}
      {shown(step, "child") && b.lines.map((s) => (
        <text key={`t${s.line}`} x={X(k.childBelt + 1) + 2} y={Y(s.exitRow) - 2} fontSize={9.5} fontFamily="ui-monospace, monospace" fill={lineColor(s.line)} opacity={dim(s.line)}>줄 {s.line}</text>
      ))}
      <text x={X(0)} y={Y(b.height) + 12} fontSize={9.5} fontFamily="ui-monospace, monospace" fill="rgb(107 114 128)">한 칸 = 게임의 한 칸 · 기계는 3×3 · 빨간 테두리 = 돌려 보니 100% 로 못 도는 부모</text>
    </svg>
  );
}
