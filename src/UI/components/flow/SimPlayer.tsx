/**
 * 움직임의 조작 줄 — 캔버스 아래 가운데(계획 `tempPlanDocs/가동률-검사-시간-흐름/움직임.md` §3.2).
 *
 * 걸음을 돌리고 그리는 것은 캔버스의 프레임(`simPlayerStore.advanceFrame`)이 한다. 여기는 조작과 표시만 —
 * 지금 시간 · 실제 빠르기 · 품목 색 · 화살표 읽는 법 · 테두리가 무엇인지 · 게임과 다른 곳.
 */

import { useState } from 'react';
import { TICKS_PER_SECOND } from '../../../analysis/flow/simulate';
import { useT } from '../../i18n/index';
import { simItemColor } from '../../pixi/pixi-draw-sim';
import { currentPlayer, SIM_SPEEDS, useSimPlayerStore } from '../../store/simPlayerStore';

const DIFFS = ['diffSide', 'diffArm', 'diffTunnel', 'diffCurve', 'diffSplitter', 'diffFluid', 'diffChest'] as const;

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

export default function SimPlayer() {
  const t = useT();
  const open = useSimPlayerStore((s) => s.open);
  const playing = useSimPlayerStore((s) => s.playing);
  const speed = useSimPlayerStore((s) => s.speed);
  const tick = useSimPlayerStore((s) => s.tick);
  const realSpeed = useSimPlayerStore((s) => s.realSpeed);
  const { setPlaying, setSpeed, step, reset, seek, close } = useSimPlayerStore.getState();
  const [seekText, setSeekText] = useState('60');
  const [showDiff, setShowDiff] = useState(false);
  if (!open) return null;
  const player = currentPlayer();
  const items = player?.sim.items ?? [];
  const unit = player?.sim.unit === 'items' ? t('flow.sim.unitItems') : t('flow.sim.unitAmount');
  const slow = playing && realSpeed > 0 && realSpeed < speed * 0.9;

  const btn = 'px-2 py-0.5 rounded border border-gray-600 text-gray-200 hover:bg-gray-700 transition-colors';
  return (
    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 w-max max-w-[calc(100%-1rem)] bg-gray-950/90 border border-sky-800/70 rounded-lg shadow-lg text-xs px-3 py-2 space-y-1.5 pointer-events-auto">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sky-300 font-semibold">{t('flow.play.open')}</span>
        <span className="text-[10px] px-1 rounded border border-sky-700/60 text-sky-200">{unit}</span>
        <button className={`${btn} min-w-[4.5rem]`} onClick={() => setPlaying(!playing)}>
          {playing ? t('flow.play.pause') : t('flow.play.play')}
        </button>
        <button className={btn} onClick={step}>{t('flow.play.step')}</button>
        <button className={btn} onClick={reset}>{t('flow.play.reset')}</button>
        <span className="text-gray-500">{t('flow.play.speed')}</span>
        {SIM_SPEEDS.map((x) => (
          <button
            key={x}
            onClick={() => setSpeed(x)}
            className={`px-1.5 py-0.5 rounded border ${x === speed ? 'border-sky-400 bg-sky-800/60 text-white' : 'border-gray-600 text-gray-300 hover:bg-gray-700'}`}
          >
            {x < 1 ? `1/${Math.round(1 / x)}` : x}×
          </button>
        ))}
        <span className="font-mono text-gray-100 tabular-nums">
          {t('flow.play.time', { s: (tick / TICKS_PER_SECOND).toFixed(2), n: tick })}
        </span>
        {slow && <span className="text-amber-400">{t('flow.play.real', { x: realSpeed.toFixed(1) })}</span>}
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            const s = Number(seekText);
            if (Number.isFinite(s) && s >= 0) seek(s);
          }}
        >
          <input
            value={seekText}
            onChange={(e) => setSeekText(e.target.value)}
            className="w-14 px-1 py-0.5 rounded bg-gray-900 border border-gray-600 text-gray-100 font-mono"
            inputMode="decimal"
          />
          <button type="submit" className={btn}>{t('flow.play.seek')}</button>
        </form>
        <button
          className={`${btn} ${showDiff ? 'bg-amber-900/40 border-amber-600/70 text-amber-100' : 'border-amber-700/60 text-amber-200'}`}
          aria-expanded={showDiff}
          onClick={() => setShowDiff(!showDiff)}
        >
          {t('flow.play.diff')} {showDiff ? '▴' : '▾'}
        </button>
        <button className={btn} onClick={close}>{t('flow.play.close')}</button>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400">
        <span className="text-gray-500">{t('flow.play.items')}</span>
        {items.map((it, i) => (
          <span key={it} className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-black/60" style={{ background: hex(simItemColor(i)) }} />
            <span className="text-gray-300">{it}</span>
          </span>
        ))}
        <span>· {t('flow.play.arrows')}</span>
        <span>· {t('flow.play.border')}</span>
      </div>
      {showDiff && (
        <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-100/90">
          {DIFFS.map((k) => <li key={k}>{t(`flow.play.${k}`)}</li>)}
        </ul>
      )}
    </div>
  );
}
