/**
 * 마우스를 올린 머신의 관계 창 — 그 머신 + 바로 위 부모 + 바로 아래 자식을 감싸는 사각형의 오른쪽에
 * (계획 `tempPlanDocs/가동률-검사-시간-흐름/움직임.md` §9.6). 오른쪽에 자리가 없으면 왼쪽에, 양쪽 다 없으면(사각형이 캔버스만큼
 * 넓다) 마우스를 올린 머신의 반대쪽 끝에 — 창이 사각형을 덮더라도 그 머신은 가리지 않는다.
 *
 * **창은 사각형에 붙는다(틈이 없다)** — 사각형 안에서 창으로 마우스를 옮기는 동안 관계가 안 풀리고, 창 위에 있는 동안은 그대로라
 * 굴려 읽을 수 있다(사용자 2026-11-06). 사각형 안에서는 다른 머신 위를 지나도 관계가 안 바뀐다(`hoverAt`). 창에서 캔버스로
 * 나가면 캔버스가 다시 가린다, 다른 곳으로 나가면 닫는다.
 *
 * 줄마다 머신 하나 — 번호(캔버스의 번호) · 관계 · 레시피 · 상태 · 제작 진행 · 재료 · 산출. 재료는 넣기 한도까지의 막대에
 * 한 벌의 눈금을 긋고, 한 벌이 안 되면 속 빈 막대로 그린다(벨트의 멈춘 화살표와 같은 규칙 — 색이 아니라 모양).
 * 셈 상태를 그대로 읽는다(움직임.md §1) — 걸음마다 다시 그린다.
 */

import { useLayoutEffect, useRef } from 'react';
import { useT } from '../../i18n/index';
import { simItemColor, STATUS_COLOR, STATUS_KEY } from '../../pixi/pixi-draw-sim';
import { relationGroup, type GroupRow } from '../../pixi/simGeometry';
import { useLayoutStore } from '../../store/layoutStore';
import { clearHover, currentPlayer, RELATION_PANEL_ATTR, useSimPlayerStore, type SimPlayer } from '../../store/simPlayerStore';

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
/** 창이 사각형의 테두리를 덮는 폭(px) — 틈이 있으면 그 틈에서 관계가 풀려 창으로 못 옮긴다 */
const OVERLAP = 2;
const ROLE_KEY = { parent: 'flow.rel.parent', self: 'flow.rel.self', child: 'flow.rel.child' } as const;

export default function SimRelationPanel() {
  const t = useT();
  const hover = useSimPlayerStore((s) => s.hover);
  useSimPlayerStore((s) => s.tick); // 걸음마다 다시 그린다
  const viewport = useLayoutStore((s) => s.viewport);
  const tileSize = useLayoutStore((s) => s.tileSize);
  const ref = useRef<HTMLDivElement>(null);
  const player = currentPlayer();
  const group = player && hover !== null && hover < player.sim.g.machines.length
    ? relationGroup(player.rel, player.sim.g.machines, hover) : null;
  const T = tileSize * viewport.zoom;
  const self = player && hover !== null ? player.sim.g.machines[hover] : null;
  const boxPx = group && self && {
    left: group.box.x * T + viewport.offsetX,
    right: (group.box.x + group.box.w) * T + viewport.offsetX,
    top: group.box.y * T + viewport.offsetY,
    selfX: (self.x + self.w / 2) * T + viewport.offsetX,
  };

  // 자리는 그린 뒤 창의 크기를 재서 — 오른쪽 · 왼쪽 · 마우스를 올린 머신의 반대쪽 끝 차례
  useLayoutEffect(() => {
    const el = ref.current, parent = el?.parentElement;
    if (!el || !parent || !boxPx) return;
    const W = parent.clientWidth, H = parent.clientHeight, w = el.offsetWidth, h = el.offsetHeight;
    const right = boxPx.right - OVERLAP, left = boxPx.left + OVERLAP - w;
    const x = right + w <= W - 8 ? right : left >= 8 ? left : boxPx.selfX > W / 2 ? 8 : W - w - 8;
    const top = Math.max(8, Math.min(boxPx.top, H - h - 8));
    el.style.left = `${Math.max(8, x)}px`;
    el.style.top = `${top}px`;
  });

  if (!player || !group || hover === null) return null;
  return (
    <div
      ref={ref}
      {...{ [RELATION_PANEL_ATTR]: '' }}
      onPointerLeave={(e) => { if (!(e.relatedTarget instanceof HTMLCanvasElement)) clearHover(); }}
      className="absolute z-40 w-[26rem] max-h-[calc(100%-1rem)] overflow-y-auto overscroll-contain bg-gray-950/90 border border-slate-200/70 rounded-lg shadow-lg text-[11px] px-2.5 py-1.5"
    >
      <div className="text-[10px] text-gray-400 pb-1">{t('flow.rel.legend')}</div>
      {group.rows.map((r, k) => <Row key={r.m} p={player} row={r} n={k + 1} hover={hover} />)}
    </div>
  );
}

function Row({ p, row, n, hover }: { p: SimPlayer; row: GroupRow; n: number; hover: number }) {
  const t = useT();
  const { sim, rel } = p;
  const node = sim.g.machines[row.m];
  const ms = sim.machines[row.m];
  const items = sim.unit === 'items';
  const fmt = (v: number) => (items ? String(Math.round(v)) : v.toFixed(1));
  // 이 줄과 마우스를 올린 머신 사이에 오가는 품목
  const between = row.role === 'child' ? rel[hover].children.get(row.m) : row.role === 'parent' ? rel[hover].parents.get(row.m) : null;
  const recipe = node.rates?.recipe ?? node.cell.recipe ?? '?';
  const frac = ms.holding ? 1 : ms.crafting ? Math.min(1, ms.progress / ms.craftSeconds) : 0;

  return (
    <div className="border-t border-gray-800 first:border-t-0 py-1.5 space-y-1">
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 min-w-5 text-center font-bold rounded bg-slate-50 text-gray-950 px-1">{n}</span>
        <span className={row.role === 'self' ? 'text-white font-semibold' : 'text-gray-400'}>{t(ROLE_KEY[row.role])}</span>
        <span className="text-gray-100 truncate">{recipe}</span>
        {ms.status === 'none'
          ? <span className="ml-auto shrink-0 text-gray-500">{t('flow.rel.unknown')}</span>
          : <span className="ml-auto shrink-0 font-semibold" style={{ color: hex(STATUS_COLOR[ms.status]) }}>{t(STATUS_KEY[ms.status])}</span>}
      </div>
      {between && (
        <div className="text-[10px] text-gray-400">
          {t(row.role === 'child' ? 'flow.rel.gives' : 'flow.rel.takes', { items: [...between].join(', ') })}
        </div>
      )}
      {ms.known && (
        <>
          <div className="flex items-center gap-1.5">
            <span className="w-24 shrink-0 text-gray-500">{t('flow.rel.craft')}</span>
            <span className="relative inline-block w-20 h-2 shrink-0 rounded-sm bg-gray-800 border border-gray-600">
              <span className="absolute inset-y-0 left-0 rounded-sm bg-emerald-400" style={{ width: `${frac * 100}%` }} />
            </span>
            <span className="tabular-nums text-gray-300">{Math.round(frac * 100)}%</span>
          </div>
          {ms.ing.map((g) => {
            const item = sim.items[g.i];
            const have = ms.inputs[g.i];
            return (
              <div key={item} className="flex items-center gap-1.5">
                <ItemName item={item} color={simItemColor(g.i)} />
                <Bar value={have} limit={g.limit} per={g.per} color={hex(simItemColor(g.i))} />
                <span className="tabular-nums whitespace-nowrap text-gray-200">{fmt(have)}<span className="text-gray-500"> / {fmt(g.limit)}</span></span>
                <span className="whitespace-nowrap text-gray-500">{t('flow.rel.perCraft', { n: fmt(g.per) })}</span>
                {rel[row.m].external.has(item) && <span className="whitespace-nowrap text-sky-300">{t('flow.rel.external')}</span>}
              </div>
            );
          })}
          {ms.prod.map((g) => {
            const item = sim.items[g.i];
            return (
              <div key={item} className="flex items-center gap-1.5">
                <ItemName item={item} color={simItemColor(g.i)} />
                <span className="whitespace-nowrap text-gray-200">{t('flow.rel.output', { n: fmt(ms.outputs[g.i]) })}</span>
                {ms.holding && <span className="whitespace-nowrap text-amber-300">{t('flow.rel.holding', { n: fmt(g.per) })}</span>}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

function ItemName({ item, color }: { item: string; color: number }) {
  return (
    <span className="w-24 shrink-0 flex items-center gap-1 min-w-0">
      <span className="inline-block w-2 h-2 shrink-0 rounded-full border border-black/60" style={{ background: hex(color) }} />
      <span className="truncate text-gray-300">{item}</span>
    </span>
  );
}

/** 넣기 한도까지의 막대 · 한 벌의 눈금. 한 벌이 안 되면 속 빈 막대 — 다음 제작을 못 시작한다 */
function Bar({ value, limit, per, color }: { value: number; limit: number; per: number; color: string }) {
  const f = limit > 0 ? Math.min(1, value / limit) : 0;
  const tick = limit > 0 ? Math.min(1, per / limit) : 0;
  const short = value < per - 1e-9;
  return (
    <span className="relative inline-block w-20 h-2 shrink-0 rounded-sm bg-gray-800 border border-gray-600">
      <span
        className="absolute inset-y-0 left-0 rounded-sm"
        style={{ width: `${f * 100}%`, background: short ? 'transparent' : color, boxShadow: short ? `inset 0 0 0 1px ${color}` : undefined }}
      />
      <span className="absolute -top-0.5 -bottom-0.5 w-px bg-white/90" style={{ left: `${tick * 100}%` }} />
    </span>
  );
}
