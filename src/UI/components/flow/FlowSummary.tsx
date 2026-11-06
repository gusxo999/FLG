/**
 * 가동률 요약 — 캔버스 칩과 모듈 패널의 한 줄.
 *
 * 테두리를 끄고 켜는 곳이 여기 하나다(`flowStore.showMachines`). 칩은 그리드에 머신이 있을 때만
 * 뜬다 — 자동 배치 결과든 손으로 놓은 것이든 같다(분석이 그리드를 보므로).
 *
 * 칩의 둘째 줄은 **시간 셈**(지금 검사 옆에 선 새 검사)이다 — 낱개 플래그 · *셈하기* · 결과. 테두리는 지금 검사의 것이라
 * 둘을 헷갈리지 않게 줄을 따로 둔다(계획 `tempPlanDocs/가동률-검사-시간-흐름` §9).
 */

import type { FlowResult } from '../../../analysis/flow/types';
import { useT } from '../../i18n/index';
import { useCurrentFlow, useCurrentSim, useFlowStore } from '../../store/flowStore';
import { useSimPlayerStore } from '../../store/simPlayerStore';
import { useGameDataStore } from '../../store/gameDataStore';

export default function FlowSummary() {
  const t = useT();
  const result = useCurrentFlow();
  const loaded = useGameDataStore((s) => s.loaded);
  const show = useFlowStore((s) => s.showMachines);
  const setShow = useFlowStore((s) => s.setShowMachines);
  const s = result.summary;
  // 머신이 없어도 벨트가 있으면 시간 셈 줄은 뜬다 — 벨트만 놓은 판도 움직임으로 본다(첫 줄은 머신이 있을 때만)
  if (s.total === 0 && (result.belts.size === 0 || !loaded)) return null;

  return (
    <div className="absolute top-2 left-2 z-30 flex flex-col gap-1 bg-gray-950/85 border border-gray-700 rounded-lg px-2.5 py-1 text-xs shadow-lg pointer-events-auto">
      {s.total > 0 && (
        <div className="flex items-center gap-2" title={t('flow.summary.tooltip')}>
          <span className="text-gray-400 font-semibold">{t('flow.summary.title')}</span>
          {!loaded ? (
            <span className="text-gray-500">{t('flow.summary.noData')}</span>
          ) : (
            <>
              <span className="text-gray-300">{t('flow.summary.machines', { n: s.total })}</span>
              {s.short === 0 && s.unknown === 0 && s.failed === 0 && (
                <span className="text-emerald-400">{t('flow.summary.allFull')}</span>
              )}
              {s.failed > 0 && (
                <span className="text-red-200 font-bold bg-red-900/60 border border-red-500 rounded px-1">
                  ⚠ {t('flow.summary.failed', { n: s.failed })}
                </span>
              )}
              {s.short > 0 && (
                <span className="text-red-300 font-semibold">✗ {t('flow.summary.short', { n: s.short })}</span>
              )}
              {s.unknown > 0 && (
                <span className="text-orange-300">? {t('flow.summary.unknown', { n: s.unknown })}</span>
              )}
              {!result.converged && <span className="text-amber-500">{t('flow.approx')}</span>}
              <button
                onClick={() => setShow(!show)}
                className={`ml-1 px-1.5 py-0.5 rounded border text-[10px] transition-colors ${
                  show
                    ? 'border-red-700/60 text-red-200 bg-red-900/30 hover:bg-red-900/50'
                    : 'border-gray-600 text-gray-400 hover:text-gray-200'
                }`}
              >
                {show ? t('flow.summary.hide') : t('flow.summary.show')}
              </button>
            </>
          )}
        </div>
      )}
      {loaded && <SimRow />}
    </div>
  );
}

/** 시간 셈 한 줄 — 낱개 플래그 · *셈하기* · 결과 요약. 결과는 마지막 *셈하기* 가 지금 그리드 · 지금 단위의 것일 때만 보인다. */
function SimRow() {
  const t = useT();
  const sim = useCurrentSim();
  const items = useFlowStore((s) => s.simItems);
  const setItems = useFlowStore((s) => s.setSimItems);
  const run = useFlowStore((s) => s.runSim);
  const playerOpen = useSimPlayerStore((s) => s.open);
  const openPlayer = useSimPlayerStore((s) => s.openPlayer);
  const closePlayer = useSimPlayerStore((s) => s.close);
  const s = sim?.summary;
  return (
    <div className="flex items-center gap-2" title={t('flow.sim.tooltip', { window: sim?.window ?? 60 })}>
      <span className="text-gray-400 font-semibold">{t('flow.sim.title')}</span>
      <label className="flex items-center gap-1 text-[10px] text-gray-300 cursor-pointer" title={t('flow.sim.itemsHint')}>
        <input type="checkbox" checked={items} onChange={(e) => setItems(e.target.checked)} className="accent-sky-500" />
        {t('flow.sim.items')}
      </label>
      {sim && s ? (
        <>
          <span className="text-gray-300">
            {t('flow.sim.seconds', { unit: t(sim.unit === 'items' ? 'flow.sim.unitItems' : 'flow.sim.unitAmount'), n: sim.seconds })}
          </span>
          {s.short === 0 && s.unknown === 0 && <span className="text-emerald-400">{t('flow.summary.allFull')}</span>}
          {s.short > 0 && <span className="text-red-300 font-semibold">✗ {t('flow.summary.short', { n: s.short })}</span>}
          {s.unknown > 0 && <span className="text-orange-300">? {t('flow.summary.unknown', { n: s.unknown })}</span>}
          {!sim.settled && <span className="text-amber-500">{t('flow.sim.unsettled')}</span>}
        </>
      ) : (
        <button
          onClick={() => run()}
          className="ml-1 px-1.5 py-0.5 rounded border text-[10px] border-sky-700/60 text-sky-200 bg-sky-900/30 hover:bg-sky-900/50 transition-colors"
        >
          {t('flow.sim.run')}
        </button>
      )}
      <button
        onClick={() => (playerOpen ? closePlayer() : openPlayer())}
        title={t('flow.play.openHint')}
        className={`px-1.5 py-0.5 rounded border text-[10px] transition-colors ${
          playerOpen
            ? 'border-sky-400 text-white bg-sky-700/70 hover:bg-sky-700'
            : 'border-sky-700/60 text-sky-200 bg-sky-900/30 hover:bg-sky-900/50'
        }`}
      >
        {t('flow.play.open')}
      </button>
    </div>
  );
}

/** 모듈 패널의 한 줄 — 그 모듈 bbox 안에 origin 이 있는 머신들의 판정. */
export function ModuleFlowRow({ bbox }: { bbox: { x: number; y: number; w: number; h: number } }) {
  const t = useT();
  const result = useCurrentFlow();
  const inside = machinesIn(result, bbox);
  if (inside.length === 0) return null;
  const short = inside.filter((v) => v.state === 'short').length;
  const unknown = inside.filter((v) => v.state === 'unknown').length;
  const failed = inside.filter((v) => v.portFail.length > 0).length;
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-gray-500 w-10 shrink-0">{t('flow.module.label')}</span>
      <span className={short > 0 ? 'text-red-300' : 'text-emerald-300'}>
        {t('flow.module.value', { n: inside.length, short })}
        {unknown > 0 && <span className="text-orange-300">{t('flow.module.unknownPart', { unknown })}</span>}
        {failed > 0 && (
          <span className="text-red-200 font-bold"> · ⚠ {t('flow.summary.failed', { n: failed })}</span>
        )}
      </span>
    </div>
  );
}

function machinesIn(r: FlowResult, b: { x: number; y: number; w: number; h: number }) {
  return r.machines.filter((v) => v.x >= b.x && v.x < b.x + b.w && v.y >= b.y && v.y < b.y + b.h);
}
