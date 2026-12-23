import { useEffect, useMemo, useRef, useState } from 'react';
import { beltRate, fits, machinesFor, type Catalog } from '../recipe/catalog';
import { machineOf, type Depth, type Job, type Settings, type Tier } from '../recipe/job';
import { lift } from './draw';
import { makeable, num, type Choice } from './state';

export const Dot = ({ color }: { color: string }) => <i className="dot" style={{ background: lift(color) }} />;

/** 물건 고르기 — 이름으로 찾거나 묶음에서 고른다 */
export function Picker({ catalog, open, onPick, onClose }: { catalog: Catalog; open: boolean; onPick: (name: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [q, setQ] = useState('');
  useEffect(() => { const d = ref.current!; if (open && !d.open) { setQ(''); d.showModal(); } else if (!open && d.open) d.close(); }, [open]);
  const groups = useMemo(() => {
    const m = new Map<string, { name: string; ko: string; color: string; order: string }[]>();
    for (const g of catalog.goods.values()) if (makeable(catalog, g.name)) m.set(g.group, [...(m.get(g.group) ?? []), g]);
    return [...m.values()].map((l) => l.sort((a, b) => (a.order < b.order ? -1 : 1))).sort((a, b) => (a[0].order < b[0].order ? -1 : 1));
  }, [catalog]);
  const key = q.trim().toLowerCase(), hit = (g: { name: string; ko: string }) => !key || g.ko.toLowerCase().includes(key) || g.ko.replace(/\s/g, '').includes(key.replace(/\s/g, '')) || g.name.includes(key.replace(/\s/g, '-'));
  const first = groups.flat().find(hit);
  return (
    <dialog ref={ref} className="picker" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <form method="dialog" onSubmit={(e) => { e.preventDefault(); if (key && first) onPick(first.name); }}>
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름" aria-label="물건 이름" />
        <button type="button" onClick={onClose}>닫기</button>
      </form>
      <div className="list">
        {groups.map((l) => { const s = l.filter(hit); return s.length ? <div key={l[0].name} className="chips">{s.map((g) => <button key={g.name} onClick={() => onPick(g.name)}><Dot color={g.color} />{g.ko}</button>)}</div> : null; })}
        {!first && <p className="empty">없음</p>}
      </div>
    </dialog>
  );
}

const Seg = <V extends string>({ value, list, onChange, label }: { value: V; list: [V, string][]; onChange: (v: V) => void; label: string }) => (
  <div className="seg wide" role="group" aria-label={label}>{list.map(([v, t]) => <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{t}</button>)}</div>
);

/** 양 — 초당과 분당을 오가며 적는다 */
function Rate({ value, unit, onChange }: { value: number; unit: 60 | 1; onChange: (v: number) => void }) {
  const show = (v: number) => String(+(v * unit).toPrecision(5)), [text, setText] = useState(show(value));
  useEffect(() => { setText((t) => (Math.abs(Number(t) / unit - value) < 1e-9 ? t : show(value))); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [value, unit]);
  return <input className="rate" inputMode="decimal" value={text} aria-label="양" onChange={(e) => { setText(e.target.value); const v = Number(e.target.value); if (v > 0 && Number.isFinite(v)) onChange(v / unit); }} onBlur={() => setText(show(value))} />;
}

export function Setup({ catalog, choice, settings, job, onChange, onFile, source }: {
  catalog: Catalog; choice: Choice; settings: Settings; job: Job; onChange: (c: Choice) => void; onFile: (f: File | null) => void; source: { name: string; bad?: boolean };
}) {
  const [pick, setPick] = useState<number | null>(null), [unit, setUnit] = useState<60 | 1>(1), file = useRef<HTMLInputElement>(null);
  const set = (c: Partial<Choice>) => onChange({ ...choice, ...c });
  const over = (o: Partial<Choice['over']>) => set({ over: { ...choice.over, ...o } });
  const goods = useMemo(() => [...new Set(job.goods)].map((name) => catalog.goods.get(name)!).filter(Boolean), [job, catalog]);
  const tops = new Set(choice.targets.map((t) => t.name)), pipes = catalog.pipes.filter((p) => fits(p, settings.place));
  return (
    <aside className="setup">
      <section>
        <header><h2>만들 것</h2><div className="seg"><button aria-pressed={unit === 1} onClick={() => setUnit(1)}>/초</button><button aria-pressed={unit === 60} onClick={() => setUnit(60)}>/분</button></div></header>
        {choice.targets.map((t, i) => {
          const g = catalog.goods.get(t.name);
          return (
            <div className="target" key={t.name}>
              <button className="what" onClick={() => setPick(i)}><Dot color={g?.color ?? '#888888'} />{g?.ko ?? t.name}</button>
              <Rate value={t.rate} unit={unit} onChange={(rate) => set({ targets: choice.targets.map((x, k) => (k === i ? { ...x, rate } : x)) })} />
              {choice.targets.length > 1 && <button className="icon" aria-label="빼기" onClick={() => set({ targets: choice.targets.filter((_, k) => k !== i) })}>×</button>}
            </div>
          );
        })}
        <button className="ghost" onClick={() => setPick(choice.targets.length)}>＋ 물건</button>
      </section>

      <section>
        <header><h2>안에서 만드는 깊이</h2></header>
        <Seg<Depth> label="깊이" value={choice.depth} list={[['one', '이것만'], ['basic', '중간재까지'], ['raw', '원석부터']]} onChange={(depth) => set({ depth, flips: {} })} />
        <ul className="tree">
          {goods.map((g) => {
            const rn = settings.make.get(g.name), r = rn ? catalog.recipes.get(rn) : undefined, makers = (catalog.makers.get(g.name) ?? []).filter((x) => machinesFor(catalog, x, settings.place).length);
            const list = r ? machinesFor(catalog, r, settings.place) : [];
            return (
              <li key={g.name}>
                <Dot color={g.color} /><span className="name">{g.ko}</span>
                {makers.length > 0 && !tops.has(g.name) && (
                  <div className="seg small" role="group" aria-label={g.ko}>
                    <button aria-pressed={!!r} onClick={() => set({ flips: { ...choice.flips, [g.name]: makers[0].name } })}>안</button>
                    <button aria-pressed={!r} onClick={() => set({ flips: { ...choice.flips, [g.name]: null } })}>밖</button>
                  </div>
                )}
                {r && (makers.length > 1 || list.length > 1) && (
                  <div className="opts">
                    {makers.length > 1 && <select aria-label="레시피" value={r.name} onChange={(e) => set({ flips: { ...choice.flips, [g.name]: e.target.value } })}>{makers.map((m) => <option key={m.name} value={m.name}>{m.ko}</option>)}</select>}
                    {list.length > 1 && <select aria-label="기계" value={machineOf(catalog, r, settings).name} onChange={(e) => set({ machine: { ...choice.machine, [r.name]: e.target.value } })}>{list.map((m) => <option key={m.name} value={m.name}>{m.ko}</option>)}</select>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <header><h2>도구</h2></header>
        <Seg<Tier> label="단계" value={choice.tier} list={[['low', '초반'], ['mid', '중반'], ['high', '후반']]} onChange={(tier) => set({ tier, over: {}, machine: {} })} />
        <label className="row"><span>벨트</span><select value={settings.belt.name} onChange={(e) => over({ belt: e.target.value })}>{catalog.belts.filter((b) => fits(b, settings.place)).map((b) => <option key={b.name} value={b.name}>{b.ko} · {num(beltRate(b))}/초</option>)}</select></label>
        <label className="row"><span>투입기</span><select value={settings.near.name} onChange={(e) => over({ near: e.target.value })}>{catalog.inserters.filter((i) => i.reach === 1).map((i) => <option key={i.name} value={i.name}>{i.ko}</option>)}</select></label>
        <div className="row"><span>드는 수</span><span className="pair">
          <label className="tag">보통<input type="number" min={1} max={12} value={settings.stack.normal} onChange={(e) => over({ normal: e.target.value })} /></label>
          <label className="tag">대용량<input type="number" min={2} max={24} value={settings.stack.bulk} onChange={(e) => over({ bulk: e.target.value })} /></label>
        </span></div>
        <label className="row"><span>긴 팔 투입기</span><input type="checkbox" className="switch" checked={!!settings.far} onChange={(e) => over({ far: e.target.checked ? undefined : '0' })} /></label>
        {pipes.length > 1 && <label className="row"><span>파이프</span><select value={settings.pipe.name} onChange={(e) => over({ pipe: e.target.value })}>{pipes.map((p) => <option key={p.name} value={p.name}>{p.ko} · {p.reach}</option>)}</select></label>}
        <label className="row"><span>전봇대</span><input type="checkbox" className="switch" checked={!!settings.pole} onChange={(e) => over({ pole: e.target.checked ? undefined : '0' })} /></label>
      </section>

      <section>
        <header><h2>게임 데이터</h2></header>
        <div className="row"><span className={source.bad ? 'bad' : ''}>{source.name}</span>
          <span className="pair">
            <button onClick={() => file.current!.click()}>파일</button>
            {source.name !== '바닐라 2.0.77' && <button onClick={() => onFile(null)}>바닐라</button>}
          </span></div>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
      </section>

      <Picker catalog={catalog} open={pick !== null} onClose={() => setPick(null)} onPick={(name) => {
        const i = pick!, l = [...choice.targets];
        setPick(null);
        if (l.some((t, k) => t.name === name && k !== i)) return;
        if (i < l.length) l[i] = { ...l[i], name }; else l.push({ name, rate: 1 });
        set({ targets: l, flips: i < choice.targets.length && choice.targets.length === 1 ? {} : choice.flips });
      }} />
    </aside>
  );
}
