import { useCallback, useEffect, useMemo, useState } from 'react';
import { encode, toBlueprint } from '../out/blueprint';
import { good, vanillaCatalog, type Catalog } from '../recipe/catalog';
import { fromExport } from '../recipe/import';
import { toJob } from '../recipe/job';
import type { Skin } from './draw';
import { Floor, type Stage } from './Floor';
import { Result } from './Result';
import { Setup } from './Setup';
import { dataOf, DEFAULT, fromHash, makeable, num, settingsOf, toHash, type Choice } from './state';
import { useBench } from './useBench';
import './style.css';

const VANILLA = '바닐라 2.0.77';

interface Start { catalog: Catalog; source: { name: string; bad?: boolean }; choice: Choice }
const plain = (bad?: string): Start => ({ catalog: vanillaCatalog(), source: bad ? { name: bad, bad: true } : { name: VANILLA }, choice: fromHash(vanillaCatalog(), location.hash) ?? DEFAULT });

/** 주소에 데이터만 있고 만들 것이 없을 때 */
const first = (c: Catalog, data: string): Choice | null => {
  if (/[#&]make=/.test(location.hash)) return null;
  const name = [DEFAULT.targets[0].name, ...c.makers.keys()].find((g) => makeable(c, g));
  return name ? { ...DEFAULT, data, targets: [{ ...DEFAULT.targets[0], name }] } : null;
};

/** 주소가 게임 데이터를 가리키면 그것부터 읽는다 */
export function App() {
  const name = useMemo(() => dataOf(location.hash), []), [start, setStart] = useState<Start | null>(() => (name ? null : plain()));
  useEffect(() => {
    if (!name) return;
    fetch(`/data/local/${name}-export.json`).then((r) => r.json()).then((x) => { const catalog = fromExport(x, vanillaCatalog()), choice = fromHash(catalog, location.hash) ?? first(catalog, name); setStart(choice ? { catalog, source: { name }, choice } : plain(name)); }).catch(() => setStart(plain(name)));
  }, [name]);
  return start ? <Main {...start} /> : <div className="app" aria-busy="true" />;
}

function Main(start: Start) {
  const [catalog, setCatalog] = useState(start.catalog), [source, setSource] = useState(start.source);
  const [choice, setChoice] = useState(start.choice);
  const [round, setRound] = useState(0), [picked, setPicked] = useState<number | null>(null), [stage, setStage] = useState<Stage>(3);
  const [task, setTask] = useState<number | null>(null), [lit, setLit] = useState<number | null>(null), [copied, setCopied] = useState(false);

  const settings = useMemo(() => settingsOf(catalog, choice), [catalog, choice]), job = useMemo(() => toJob(catalog, settings), [catalog, settings]);
  const runs = useBench(job, round);
  useEffect(() => { history.replaceState(null, '', toHash(choice)); }, [choice]);
  useEffect(() => { const f = () => { if (dataOf(location.hash) !== choice.data) { location.reload(); return; } const c = fromHash(catalog, location.hash); if (c) setChoice(c); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, [catalog, choice.data]);
  useEffect(() => { setPicked(null); setTask(null); setLit(null); }, [job, round]);

  // 고르지 않았으면 가장 먼저 나온 후보를 본다
  const [first, setFirst] = useState<number>(0);
  useEffect(() => { const i = runs.findIndex((r) => r.design); setFirst((old) => (runs[old]?.design ? old : i < 0 ? 0 : i)); }, [runs]);
  const at = picked ?? first, run = runs[at], d = run?.design ?? null;
  // 새 배치가 나올 때까지 앞의 것을 붙들지 않는다 — 다른 일감의 그림에 이 일감의 이름이 붙지 않게
  const skin = useMemo<Skin>(() => ({
    color: job.goods.map((n) => good(catalog, n).color), name: job.goods.map((n) => good(catalog, n).ko),
    main: job.tasks.map((t) => job.goods.indexOf(t.recipe.out[0].name)),
    belt: settings.belt.color, near: settings.near.color, far: settings.far?.color ?? '#d0533f',
    hop: { belt: settings.belt.reach, pipe: settings.pipe.reach }, cover: job.work.tools.pole?.cover ?? 0,
  }), [catalog, job, settings]);

  const copy = useCallback(async () => {
    if (!d) return;
    const label = choice.targets.map((t) => `${good(catalog, t.name).ko} ${num(t.rate)}/s`).join(' · ');
    const text = encode(toBlueprint(d.ents, d.cables, job.names, label, choice.targets[0].name));
    try { await navigator.clipboard.writeText(text); } catch {
      const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1600);
  }, [d, choice, catalog, job]);

  const load = async (f: File | null) => {
    // 다른 데이터의 도구와 기계 이름은 남기지 않는다
    const move = (c: Catalog, name: string) => { setCatalog(c); setSource({ name }); setChoice({ ...DEFAULT, tier: choice.tier, depth: choice.depth, targets: choice.targets.every((t) => c.makers.has(t.name)) ? choice.targets : c.makers.has(DEFAULT.targets[0].name) ? DEFAULT.targets : [{ name: [...c.makers.keys()][0], rate: 1 }] }); };
    if (!f) { move(vanillaCatalog(), VANILLA); return; }
    try { move(fromExport(JSON.parse(await f.text()), vanillaCatalog()), f.name); } catch { setSource({ name: f.name, bad: true }); }
  };

  const seats = d?.seats.length ?? 0, r = run?.report;
  const steps: { name: string; big: string; ms: number | null }[] = [
    { name: '묶음', big: d ? `${seats}묶음 · ${d.net.nets.length}줄` : '', ms: d?.took.cut ?? null },
    { name: '자리', big: d ? `겹침 ${d.crowd} → 통로 ${d.channel.w}` : '', ms: d?.took.seat ?? null },
    { name: '배선', big: d ? `${d.w}×${d.h}${d.ruled ? ' · 규칙으로' : d.tries > 1 ? ` · ${d.tries}번째` : ''}` : '', ms: d?.took.wire ?? null },
    { name: '가동', big: r ? `${Math.round(Math.min(...r.goods.map((g) => g.got / g.want)) * 100)}%` : run?.running ? `${num(run.running.minutes)}분째` : '', ms: run?.ms ?? null },
  ];
  return (
    <div className="app">
      <header className="top">
        <h1>FAB</h1>
        <nav aria-label="단계">
          {steps.map((s, i) => (
            <button key={s.name} aria-pressed={stage === i} onClick={() => setStage(i as Stage)}>
              <b>{s.name}</b><small>{s.ms === null ? '' : s.ms < 1000 ? `${s.ms < 10 ? s.ms.toFixed(1) : Math.round(s.ms)}ms` : `${(s.ms / 1000).toFixed(1)}s`}</small><span>{s.big}</span>
            </button>
          ))}
        </nav>
        <button className="primary" disabled={!d} onClick={copy}>{copied ? '복사됨 ✓' : '블루프린트 복사'}</button>
      </header>
      <Setup catalog={catalog} choice={choice} settings={settings} job={job} onChange={setChoice} onFile={load} source={source} />
      <main><Floor design={d} report={r} job={job} skin={skin} stage={stage} onStage={setStage} task={task} good={lit} /></main>
      <Result job={job} runs={runs} picked={at} onPick={setPicked} skin={skin} onTask={setTask} onGood={setLit} onMore={() => setRound((n) => n + 1)} />
    </div>
  );
}
