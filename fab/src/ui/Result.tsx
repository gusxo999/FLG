import { useEffect, useRef, useState } from 'react';
import type { Design } from '../layout/design';
import type { Face, Line } from '../layout/face';
import type { Job } from '../recipe/job';
import { paintFactory, type Skin } from './draw';
import { sceneOf } from './scene';
import { Dot } from './Setup';
import { num } from './state';
import type { Run } from './useBench';

const FAIL: Record<string, string> = { loop: '서로 재료인 레시피', slots: '기계 둘레 부족', arms: '투입기 부족', route: '통로 막힘', power: '전봇대 자리 없음', input: '너무 큼' };

/** 되었나 · 모자라나 · 아직 보는 중인가 */
export function Mark({ run }: { run: Run }) {
  if (run.fail) return <span className="mark bad" title={FAIL[run.fail.code]}>✕</span>;
  if (run.report) return run.report.ok ? <span className="mark ok" title="충족">✓</span> : <span className="mark warn" title="모자람">▲</span>;
  return <span className="mark wait" title="검사 중">…</span>;
}

function Thumb({ design, skin }: { design: Design; skin: Skin }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, dpr = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth || 88, H = c.clientHeight || 72;
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext('2d')!, k = Math.min((W - 6) / design.w, (H - 6) / design.h);
    g.clearRect(0, 0, c.width, c.height);
    paintFactory(g, sceneOf(design), { k, x: design.w / 2 - W / 2 / k, y: design.h / 2 - H / 2 / k }, dpr, skin, { apart: 0, wires: 1, threads: 0, overlay: 'none', task: null, good: null, rest: false });
  }, [design, skin]);
  return <canvas ref={ref} />;
}

/** 기계 한 대의 단면 — 위아래 두 면에 어떤 벨트가 지나고, 레인마다 무엇이 실리나 */
function Section({ job, design, task, skin }: { job: Job; design: Design; task: number; skin: Skin }) {
  const seat = design.seats.find((s) => s.part.task === task);
  if (!seat) return null;
  const { plan } = seat.block, t = job.work.tasks[task];
  const belt = (l: Line, i: number) => (
    <div className="lane" key={i}>
      <span className="dir">{l.dir === 'in' ? '받음' : '냄'}</span>
      <i className="stripe"><b style={{ background: skin.color[l.a] }} /><b style={{ background: skin.color[l.b ?? l.a] }} /></i>
      <span className="names"><span><Dot color={skin.color[l.a]} />{skin.name[l.a]} <em>{num(l.rateA)}</em></span>{l.b !== null && <span><Dot color={skin.color[l.b]} />{skin.name[l.b]} <em>{num(l.rateB)}</em></span>}{l.rest?.map((f) => <span key={f.good}><Dot color={skin.color[f.good]} />{skin.name[f.good]} <em>{num(f.rate)}</em></span>)}</span>
    </div>
  );
  const wet = (f: Face) => f.taps.map((p) => <div className="lane" key={`t${p.good}${p.at}`}><span className="dir">관</span><i className="tube" style={{ background: skin.color[p.good] }} /><span className="names"><span><Dot color={skin.color[p.good]} />{skin.name[p.good]}</span></span></div>);
  const arms = (f: Face) => { const n = f.arms[0]?.reduce((a, b) => a + b, 0) ?? 0; return n ? <div className="arms">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div> : null; };
  const m = job.tasks[task].machine;
  if (!plan) return (
    <div className="section"><div className="plate">{m.ko}<small>{2 * (t.w + t.h)}칸 둘레 · 물건 {t.takes.length + t.gives.length}</small></div></div>
  );
  return (
    <div className="section">
      {[...plan.X.lines].reverse().map(belt)}{wet(plan.X)}{arms(plan.X)}
      <div className="plate">{m.ko}</div>
      {arms(plan.Y)}{wet(plan.Y)}{plan.Y.lines.map(belt)}
    </div>
  );
}

export function Result({ job, runs, picked, onPick, skin, onTask, onGood, onMore }: {
  job: Job; runs: Run[]; picked: number; onPick: (i: number) => void; skin: Skin; onTask: (t: number | null) => void; onGood: (g: number | null) => void; onMore: () => void;
}) {
  const run = runs[picked], d = run?.design, r = run?.report, [open, setOpen] = useState<number | null>(0);
  useEffect(() => setOpen(0), [job]);
  const count = (k: string) => d?.ents.filter((e) => e.kind === k).length ?? 0;
  const fail = runs.length > 0 && runs.every((x) => x.fail) ? runs[0].fail! : null;
  const small = Math.min(...runs.map((x) => (x.design ? x.design.w * x.design.h : Infinity)));
  const io = (out: boolean) => {
    const m = new Map<number, { rate: number; n: number; fluid: boolean }>();
    d?.gates.forEach((g, i) => { if (g.out !== out) return; const real = out && r ? r.out[i] : NaN, o = m.get(g.good) ?? { rate: 0, n: 0, fluid: g.fluid }; o.rate += real === real ? real : g.flow; o.n++; m.set(g.good, o); });
    return [...m].sort((a, b) => b[1].rate - a[1].rate);
  };
  return (
    <aside className="result">
      <section>
        <header><h2>후보</h2><button onClick={onMore}>다른 후보</button></header>
        <div className="thumbs">
          {runs.map((x, i) => (
            <button key={i} aria-pressed={i === picked} disabled={!x.design} onClick={() => onPick(i)} className={x.design && x.design.w * x.design.h === small ? 'small' : ''}>
              {x.design ? <Thumb design={x.design} skin={skin} /> : <span className="hole" />}
              <span>{x.design ? `${x.design.w}×${x.design.h}` : ''}<Mark run={x} /></span>
            </button>
          ))}
        </div>
      </section>

      {fail && <section className="fail"><h2>✕ {FAIL[fail.code] ?? fail.code}</h2>{fail.task >= 0 && job.tasks[fail.task] && <p>{job.tasks[fail.task].recipe.ko} · {job.tasks[fail.task].machine.ko} · 물건 {job.work.tasks[fail.task].takes.length + job.work.tasks[fail.task].gives.length}</p>}</section>}

      {d && (
        <section>
          <header><h2>산출</h2>{r ? <span className="time">{num(r.minutes)}분</span> : run?.running ? <span className="time">{num(run.running.minutes)}분째</span> : null}</header>
          {job.work.want.map((w) => {
            const got = r?.goods.find((g) => g.good === w.good)?.got, part = got !== undefined ? got / w.rate : run?.running?.done ?? 0;
            return (
              <div className="goal" key={w.good}>
                <div><Dot color={skin.color[w.good]} />{skin.name[w.good]}</div>
                <div className="meter" role="meter" aria-valuenow={Math.round(part * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, part * 100)}%` }} /></div>
                <div className="nums"><b>{got === undefined ? '…' : num(got)}</b><span>/ {num(w.rate)} /초</span>{run && <Mark run={run} />}</div>
              </div>
            );
          })}
          <dl className="tiles">
            <div><dt>크기</dt><dd>{d.w}×{d.h}</dd></div><div><dt>기계</dt><dd>{count('machine')}</dd></div><div><dt>투입기</dt><dd>{count('arm')}</dd></div>
            <div><dt>벨트</dt><dd>{count('belt')}</dd></div><div><dt>분배기</dt><dd>{count('splitter')}</dd></div><div><dt>전봇대</dt><dd>{count('pole')}</dd></div>
          </dl>
        </section>
      )}

      <section>
        <header><h2>레시피</h2></header>
        {job.tasks.map((t, i) => {
          const ids = d ? d.ents.map((e, k) => (e.kind === 'machine' && e.task === i ? k : -1)).filter((k) => k >= 0) : [];
          const use = r && ids.length ? ids.reduce((s, k) => s + r.use[k], 0) / ids.length : null, load = d ? d.net.parts.filter((p) => p.task === i).reduce((s, p) => s + p.load, 0) : 0;
          return (
            <div className={`card${open === i ? ' open' : ''}`} key={t.recipe.name} onMouseEnter={() => onTask(i)} onMouseLeave={() => onTask(null)}>
              <button className="head" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <Dot color={skin.color[skin.main[i]]} /><span className="name">{t.recipe.ko}</span>
                <span className="count">{ids.length ? <>×{ids.length}<small>{num(load)}</small></> : ''}</span>
                <span className="use">{use === null ? '' : `${Math.round(use * 100)}%`}</span>
              </button>
              <div className="meter thin"><i style={{ width: `${(use ?? 0) * 100}%` }} /></div>
              {open === i && d && <Section job={job} design={d} task={i} skin={skin} />}
            </div>
          );
        })}
      </section>

      {d && (
        <section>
          <header><h2>드나드는 것</h2></header>
          {([['들어옴', false], ['나감', true]] as [string, boolean][]).map(([k, out]) => (
            <div className="io" key={k}>
              <h3>{k}</h3>
              {io(out).map(([g, o]) => <div key={g} onMouseEnter={() => onGood(g)} onMouseLeave={() => onGood(null)}><Dot color={skin.color[g]} /><span className="name">{skin.name[g]}</span><b>{num(o.rate)}<small>/초</small></b><em>{o.fluid ? '관' : '벨트'} {o.n}</em></div>)}
            </div>
          ))}
        </section>
      )}
    </aside>
  );
}
