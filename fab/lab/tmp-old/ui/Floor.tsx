import { useEffect, useMemo, useRef, useState } from 'react';
import { begin, type Run as Sim } from '../check/sim';
import type { Design } from '../layout/design';
import type { Job } from '../recipe/job';
import type { Report } from './bench.worker';
import { INK, lift, paintFactory, paintFloor, paintLive, ramp, type Live, type Overlay, type Skin, type View } from './draw';
import { sceneOf, type Box, type Scene } from './scene';
import { num } from './state';

/** 보는 단계 — 묶음을 펼쳐 놓은 모습 · 자리를 잡은 모습 · 이은 모습 · 돌고 있는 모습 */
export type Stage = 0 | 1 | 2 | 3;
export interface FloorProps {
  design: Design | null;
  report?: Report;
  job: Job;
  skin: Skin;
  stage: Stage;
  onStage: (s: Stage) => void;
  task: number | null;
  good: number | null;
}
const SPEEDS = [1, 4, 16, 64] as const;
/** 상자가 다 보이게 — 아래에는 단추 줄이 얹힐 자리를 남긴다 */
const fit = (b: Box, w: number, h: number, foot: number): View => {
  const k = Math.min(w / b.w, (h - foot) / b.h, 46);
  return { k, x: b.x + b.w / 2 - w / 2 / k, y: b.y + b.h / 2 - (h - foot) / 2 / k };
};
const mix = (a: View, b: View, t: number): View => {
  // 확대는 곱으로, 가운데는 더하기로 섞는다
  const k = a.k * Math.pow(b.k / a.k, t);
  return { k, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function Floor({ design, report, job, skin, stage, onStage, task, good }: FloorProps) {
  const box = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), clock = useRef<HTMLSpanElement>(null);
  const [overlay, setOverlay] = useState<Overlay>('none'), [speed, setSpeed] = useState<number>(4), [play, setPlay] = useState(true);
  const [hover, setHover] = useState<{ x: number; y: number; i: number } | null>(null);
  const scene = useMemo<Scene | null>(() => (design ? sceneOf(design) : null), [design]);
  // 그리는 고리가 읽는 값 — 화면을 다시 만들지 않고 바뀐다
  const now = useRef({ scene, report, skin, stage, overlay, speed, play, task, good, onStage });
  now.current = { scene, report, skin, stage, overlay, speed, play, task, good, onStage };
  const st = useRef<{ view: View | null; free: boolean; pos: number; sim: Sim | null; live: Live | null; ticks: number; dirty: boolean; restart: boolean }>({ view: null, free: false, pos: 0, sim: null, live: null, ticks: 0, dirty: true, restart: false });

  // 새 배치 — 묶음에서 시작해 자리로, 배선으로, 켜기로 이어서 보여 준다
  useEffect(() => {
    const s = st.current;
    s.free = false; s.sim = null; s.live = null; s.ticks = 0; s.dirty = true; s.pos = 0;
    setHover(null);
    if (!scene) return;
    const { d } = scene, { work } = job;
    const sim = begin({ ents: d.ents, gates: d.gates, work, belt: work.tools.belt, arms: job.arms, cycle: job.cycle, beltHop: work.tools.beltHop, pipeHop: work.tools.pipeHop });
    s.sim = sim;
    s.live = { item: sim.item, came: sim.came, spots: sim.spots(), phase: 0, arms: sim.arms(), armEnts: d.ents.filter((e) => e.kind === 'arm'), work: sim.work(), millEnts: d.ents.filter((e) => e.kind === 'machine') };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);
  useEffect(() => { st.current.dirty = true; }, [report, skin, overlay, task, good, stage]);

  useEffect(() => {
    const cv = canvas.current!, host = box.current!, still = document.createElement('canvas');
    let W = 0, H = 0, foot = 0, dpr = 1, raf = 0, last = performance.now(), key = '';
    const size = () => {
      const r = host.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); dpr = Math.min(2, window.devicePixelRatio || 1); foot = (bar.current?.offsetHeight ?? 40) + 14;
      for (const c of [cv, still]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      st.current.dirty = true;
    };
    const ro = new ResizeObserver(size);
    ro.observe(host); size();
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(60, t - last), n = now.current, s = st.current, g = cv.getContext('2d')!;
      last = t;
      if (!n.scene) { paintFloor(g, cv.width, cv.height, { x: 0, y: 0, k: 24 * dpr }); return; }
      // 단계 사이를 매끄럽게 — 켜는 단계까지 저절로 나아간다
      const goal = n.stage;
      if (s.pos !== goal) { const step = dt / 760; s.pos = Math.abs(goal - s.pos) <= step ? goal : s.pos + Math.sign(goal - s.pos) * step; s.dirty = true; }
      const apart = 1 - ease(Math.min(1, Math.max(0, s.pos))), wires = Math.min(1, Math.max(0, s.pos - 1)), on = s.pos >= 3 && s.sim !== null;
      const best = mix(fit(n.scene.full, W, H, foot), fit(n.scene.spread, W, H, foot), apart);
      if (!s.free || !s.view) { if (!s.view || s.view.k !== best.k || s.view.x !== best.x || s.view.y !== best.y) { s.view = best; s.dirty = true; } }
      const v = s.view!;
      if (on && n.play) {
        const until = performance.now() + 11, ticks = Math.max(1, Math.round((dt / (1000 / 60)) * n.speed));
        let left = ticks;
        while (left > 0 && performance.now() < until) { const k = Math.min(left, 8); s.sim!.go(k); left -= k; s.ticks += k; }
      }
      const k2 = `${v.x},${v.y},${v.k},${on}`;
      if (s.dirty || k2 !== key) {
        const c = still.getContext('2d')!;
        c.setTransform(1, 0, 0, 1, 0, 0);
        paintFloor(c, still.width, still.height, { x: v.x, y: v.y, k: v.k * dpr });
        paintFactory(c, n.scene, v, dpr, n.skin, { apart, wires, threads: s.pos < 1 ? 1 : 1 - Math.min(1, s.pos - 1), overlay: n.overlay, report: n.report, task: n.task, good: n.good, rest: !on || v.k < 5 });
        s.dirty = false; key = k2;
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(still, 0, 0);
      if (on) {
        const l = s.live!;
        l.phase = s.sim!.phase(); l.arms = s.sim!.arms(); l.work = s.sim!.work();
        paintLive(g, v, dpr, W, H, n.skin, l, n.overlay !== 'use');
      }
      if (clock.current) { const m = Math.floor(s.ticks / 3600), sec = Math.floor(s.ticks / 60) % 60; clock.current.textContent = `${m}:${String(sec).padStart(2, '0')}`; }
    };
    raf = requestAnimationFrame(frame);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = st.current; if (!s.view) return;
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k = Math.max(1.2, Math.min(90, s.view.k * Math.pow(1.0016, -e.deltaY)));
      s.view = { k, x: s.view.x + mx / s.view.k - mx / k, y: s.view.y + my / s.view.k - my / k }; s.free = true;
    };
    cv.addEventListener('wheel', wheel, { passive: false });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('wheel', wheel); };
  }, []);

  const drag = useRef<{ x: number; y: number; v: View } | null>(null);
  const spot = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(), v = st.current.view; return v ? { px: e.clientX - r.left, py: e.clientY - r.top, x: Math.floor(v.x + (e.clientX - r.left) / v.k), y: Math.floor(v.y + (e.clientY - r.top) / v.k) } : null; };
  const again = () => { const s = st.current; if (!scene) return; s.ticks = 0; const { d } = scene, { work } = job; s.sim = begin({ ents: d.ents, gates: d.gates, work, belt: work.tools.belt, arms: job.arms, cycle: job.cycle, beltHop: work.tools.beltHop, pipeHop: work.tools.pipeHop }); if (s.live) { s.live.item = s.sim.item; s.live.came = s.sim.came; } };
  const refit = () => { st.current.free = false; st.current.dirty = true; };

  return (
    <div className="floor" ref={box}>
      <canvas ref={canvas} tabIndex={0} aria-label="배치"
        onPointerDown={(e) => { const v = st.current.view; if (!v) return; (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, v }; }}
        onPointerMove={(e) => {
          const g = drag.current;
          if (g) { const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.abs(dx) + Math.abs(dy) > 3) { st.current.view = { ...g.v, x: g.v.x - dx / g.v.k, y: g.v.y - dy / g.v.k }; st.current.free = true; setHover(null); } return; }
          const p = spot(e), i = p && scene && st.current.pos >= 2 ? scene.at(p.x, p.y) : -1;
          setHover((h) => (i < 0 ? null : h?.i === i && Math.abs(h.x - p!.px) < 6 && Math.abs(h.y - p!.py) < 6 ? h : { x: p!.px, y: p!.py, i }));
        }}
        onPointerUp={() => { drag.current = null; }} onPointerLeave={() => setHover(null)} onDoubleClick={refit}
        onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); setPlay((p) => !p); } else if (e.key === 'f' || e.key === 'F') refit(); else if (e.key >= '1' && e.key <= '4') onStage((Number(e.key) - 1) as Stage); }} />
      {hover && design && <Tip at={hover} design={design} report={report} job={job} skin={skin} sim={st.current.sim} spots={st.current.live?.spots ?? null} />}
      <div className="bar" ref={bar}>
        <div className="group">
          <button className="icon" onClick={() => { if (stage !== 3) onStage(3); setPlay(stage !== 3 || !play); }} aria-label={play && stage === 3 ? '멈춤' : '재생'}>{play && stage === 3 ? '❚❚' : '▶'}</button>
          <button className="icon" onClick={again} aria-label="처음부터">↺</button>
          <span className="clock" ref={clock}>0:00</span>
          <div className="seg">{SPEEDS.map((v) => <button key={v} aria-pressed={speed === v} onClick={() => setSpeed(v)}>×{v}</button>)}</div>
        </div>
        <div className="group">
          <div className="seg">
            {([['none', '기본'], ['use', '가동률'], ['part', '묶음'], ['power', '전기']] as [Overlay, string][]).map(([k, t]) => <button key={k} aria-pressed={overlay === k} disabled={k === 'use' && !report} onClick={() => setOverlay(k)}>{t}</button>)}
          </div>
          <button onClick={refit}>맞춤</button>
        </div>
      </div>
      {overlay === 'use' ? (
        <div className="legend"><span>0</span><i className="scale" style={{ background: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map(ramp).join(',')})` }} /><span>100%</span></div>
      ) : stage === 3 ? (
        <div className="legend"><span><b style={{ color: INK.good }}>◔</b> 가동</span><span><b style={{ color: INK.warning }}>○</b> 재료 없음</span><span><b style={{ color: INK.critical }}>○</b> 산출 참</span></div>
      ) : null}
    </div>
  );
}

const KIND: Record<string, string> = { belt: '벨트', ug: '지하 벨트', splitter: '분배기', pipe: '파이프', ptg: '지하 파이프', pole: '전봇대', arm: '투입기' };
function Tip({ at, design, report, job, skin, sim, spots }: { at: { x: number; y: number; i: number }; design: Design; report?: Report; job: Job; skin: Skin; sim: Sim | null; spots: Float32Array | null }) {
  const e = design.ents[at.i];
  if (!e) return null;
  const rows: [string, string][] = [], dot = (g: number) => <i className="dot" style={{ background: lift(skin.color[g]) }} />;
  let title = KIND[e.kind] ?? '', mark: number | null = e.good ?? null;
  if (e.kind === 'machine') {
    const t = job.tasks[e.task!];
    title = t.recipe.ko; mark = skin.main[e.task!];
    rows.push(['기계', t.machine.ko]);
    if (report && report.use[at.i] === report.use[at.i]) {
      rows.push(['가동', `${Math.round(report.use[at.i] * 100)}%`]);
      if (report.dry[at.i] > 0.01) rows.push(['재료 없음', `${Math.round(report.dry[at.i] * 100)}% · ${skin.name[report.lack[at.i]] ?? ''}`]);
      if (report.full[at.i] > 0.01) rows.push(['산출 참', `${Math.round(report.full[at.i] * 100)}%`]);
    }
  } else if (e.kind === 'arm') { title = e.far ? '긴 팔 투입기' : '투입기'; if (e.good !== undefined) rows.push(['꺼냄', skin.name[e.good]]); } else if (e.good !== undefined) {
    // 벨트 위에 지금 있는 것
    const seen = new Map<number, number>();
    if (sim && spots) for (let i = 0; i < sim.item.length; i++) if (sim.item[i] && Math.floor(spots[i * 2]) === e.x && Math.floor(spots[i * 2 + 1]) === e.y) seen.set(sim.item[i] - 1, (seen.get(sim.item[i] - 1) ?? 0) + 1);
    const list = seen.size ? [...seen.keys()] : [e.good];
    rows.push(['물건', list.map((g) => skin.name[g]).join(' · ')]);
    const n = e.net !== undefined ? design.net.nets[e.net] : undefined;
    if (n) rows.push(['줄 전체', `${num(n.flow)}/s`]);
  }
  return (
    <div className="tip" style={{ left: at.x + 14, top: at.y + 14 }}>
      <strong>{mark !== null && dot(mark)}{title}</strong>
      {rows.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
    </div>
  );
}
