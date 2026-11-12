/**
 * 축 — split belt 후보 하나를 품목 누적 양의 축 위에 그린다: 부모 칸 · 줄 · 자식 칸, 줄이 나뉘는 곳, 걸친 머신이 두 줄과 주고받는 양
 * (사용자 2026-11-08 — 초안 ②). 표의 *칸마다 어느 수에서 나왔나* 를 읽게 돕는 그림이고, 칸과 수는 표와 같은 장부의 색이다.
 *
 * 칸은 [amountsOf](../../../autoLayout/lineTable/query.ts) 가 쓰는 칸 — 부모 i 는 [(i − 1)·d, i·d], 자식 c 는 [(c − 1)·p, c·p](덜 낸 몫이 0 일 때).
 * 줄이 나뉘는 곳은 범위라, 범위의 가운데에 선을 긋고 범위가 있으면 그 폭을 옅게 칠한다. 자식 칸은 남는 몫이 있으면 덜 낸 만큼 당겨질 수 있다(그림은 0 일 때).
 */
import type { CandidateAmounts, CandidateRow, LineRow, LinkSpec } from "../../../autoLayout/lineTable/types";
import { fmt, linesTouching } from "../../../autoLayout/lineTable/query";
import { NumRect } from "./pieces";

const W = 760, LEFT = 44, ROW = 26;

export default function CandidateAxis({ spec, cand, lines, amounts, ids }: {
  spec: LinkSpec; cand: CandidateRow; lines: readonly LineRow[]; amounts: CandidateAmounts;
  ids: { parentTotal: string };
}) {
  const T = spec.parentCount * spec.parentRate;
  if (!(T > 0)) return null;
  const sx = (v: number) => LEFT + (v / T) * W;
  const pre = `c${cand.id}:`;
  const mid = (r: readonly [number, number]) => (r[0] + r[1]) / 2;
  // 줄이 나뉘는 곳 — 마지막 줄의 Cumulative 는 받는 합이라 나뉘는 곳이 아니다
  const cuts = amounts.cumulative.slice(0, -1).map((r) => ({ r, x: mid(r) }));
  const yP = 8, yL = yP + ROW + 10, yC = yL + ROW + 10, yA = yC + ROW + 14;
  const cells = (count: number, width: number) => Array.from({ length: count }, (_, i) => [i * width, (i + 1) * width] as const);
  const wide = (a: number, b: number, px: number) => sx(b) - sx(a) >= px;
  // 걸친 머신이 줄마다 주고받는 몫 — 칸 안에서 줄이 나뉘는 곳의 양쪽
  const shares: { id: string; a: number; b: number; y: number }[] = [];
  for (const ln of lines) {
    for (const end of ["parent", "child"] as const) {
      const width = end === "parent" ? spec.parentRate : spec.childRate;
      const side = end === "parent" ? "to" : "from";
      for (const m of ln[side]) {
        const touch = linesTouching(cand, side, m);
        if (touch.length < 2) continue;
        const k = ln.line;
        const lo = (m - 1) * width, hi = m * width;
        const a = k === touch[0] ? lo : cuts[k - 2]?.x ?? lo;
        const b = k === touch[0] ? cuts[k - 1]?.x ?? hi : hi;
        shares.push({ id: `${pre}share:${k}:${end}:${m}`, a, b, y: end === "parent" ? yP : yC });
      }
    }
  }
  const ticks = [
    { v: 0, id: "c-zero", text: "0" },
    ...cuts.map((c, k) => ({ v: c.x, id: `${pre}x:${k + 1}`, text: fmt(c.x) })),
    { v: T, id: ids.parentTotal, text: fmt(T) },
  ];
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${LEFT + W + 24} ${yA + 30}`} width="100%" style={{ minWidth: 640 }} role="img" aria-label="품목 누적 양의 축 위에 부모 칸 · 줄 · 자식 칸">
        <text x={4} y={yP + 17} fontSize={10} fill="rgb(156 163 175)">부모</text>
        <text x={4} y={yL + 17} fontSize={10} fill="rgb(156 163 175)">줄</text>
        <text x={4} y={yC + 17} fontSize={10} fill="rgb(156 163 175)">자식</text>
        {cells(spec.parentCount, spec.parentRate).map(([a, b], i) => (
          <g key={`p${i}`}>
            <rect x={sx(a)} y={yP} width={sx(b) - sx(a)} height={ROW} fill="rgb(31 41 55)" stroke="rgb(75 85 99)" />
          </g>
        ))}
        {lines.map((ln) => {
          const a = ln.line === 1 ? 0 : cuts[ln.line - 2].x, b = ln.line === lines.length ? T : cuts[ln.line - 1].x;
          return (
            <g key={`l${ln.line}`}>
              <NumRect id={`${pre}amt:${ln.line}`} x={sx(a) + 1} y={yL} width={sx(b) - sx(a) - 2} height={ROW} rx={2} />
              {wide(a, b, 60) && <text x={(sx(a) + sx(b)) / 2} y={yL + 17} fontSize={11} textAnchor="middle" fill="rgb(243 244 246)" pointerEvents="none">줄 {ln.line} · {fmt(b - a)}</text>}
            </g>
          );
        })}
        {cells(spec.childCount, spec.childRate).map(([a, b], i) => (
          <g key={`c${i}`}>
            <rect x={sx(a)} y={yC} width={sx(b) - sx(a)} height={ROW} fill="rgb(31 41 55)" stroke="rgb(75 85 99)" />
          </g>
        ))}
        {shares.map((s) => <NumRect key={s.id} id={s.id} x={sx(s.a)} y={s.y} width={sx(s.b) - sx(s.a)} height={ROW} />)}
        {/* 칸 이름은 몫 조각 위에 — 조각이 이름을 가리지 않게 */}
        {cells(spec.parentCount, spec.parentRate).map(([a, b], i) => (
          wide(a, b, 70) && <text key={`pt${i}`} x={(sx(a) + sx(b)) / 2} y={yP + 17} fontSize={11} textAnchor="middle" fill="rgb(229 231 235)" pointerEvents="none">부모 {i + 1}</text>
        ))}
        {cells(spec.childCount, spec.childRate).map(([a, b], i) => (
          wide(a, b, 56) && <text key={`ct${i}`} x={(sx(a) + sx(b)) / 2} y={yC + 17} fontSize={11} textAnchor="middle" fill="rgb(229 231 235)" pointerEvents="none">자식 {i + 1}</text>
        ))}
        {cuts.map((c, k) => (
          <g key={`cut${k}`}>
            {c.r[1] - c.r[0] > 1e-6 && <rect x={sx(c.r[0])} y={yP - 4} width={sx(c.r[1]) - sx(c.r[0])} height={yC + ROW - yP + 8} fill="rgb(251 191 36)" opacity={0.12} />}
            <line x1={sx(c.x)} x2={sx(c.x)} y1={yP - 4} y2={yC + ROW + 4} stroke="rgb(251 191 36)" strokeWidth={1.5} strokeDasharray="4 3" />
          </g>
        ))}
        <line x1={LEFT} x2={LEFT + W} y1={yA} y2={yA} stroke="rgb(107 114 128)" />
        {ticks.map((t, i) => {
          const w = 8 + t.text.length * 7;
          return (
            <g key={`t${i}`}>
              <NumRect id={t.id} x={sx(t.v) - w / 2} y={yA + 4} width={w} height={16} rx={3} />
              <text x={sx(t.v)} y={yA + 16} fontSize={11} textAnchor="middle" fill="rgb(243 244 246)" pointerEvents="none">{t.text}</text>
            </g>
          );
        })}
      </svg>
      <div className="text-[10px] text-gray-500">
        칸 위의 색 조각은 걸친 머신이 두 줄과 주고받는 몫 · 노란 점선은 줄이 나뉘는 곳(범위면 그 폭을 옅게) · 칸의 폭은 <span className="text-gray-300">부모 한 대가 받는 양</span> · <span className="text-gray-300">자식 한 대가 내는 양</span>
        {spec.childCount * spec.childRate - T > 1e-9 && " · 남는 몫이 있어 자식 칸은 덜 낸 만큼 당겨질 수 있다(그림은 덜 낸 몫이 0 일 때)"}
      </div>
    </div>
  );
}
