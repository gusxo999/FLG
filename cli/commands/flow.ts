/**
 * `flow <이름> [machines | at <x> <y> | breaks | time]` — 가동률. 앱 캔버스의 테두리와 **같은 함수**(`analyzeLayout`)를 부르고,
 * 콘솔(`flg.flow.*`)과 같은 글(`debug/flowView`)로 낸다. 프로토타입과 인서터 운반량은 배치에 실린 것을 쓴다.
 * `time` 은 시간을 따라 셈한 가동률(`simulateLayout`)을 지금 검사와 나란히 낸다 — `--items` 낱개로(플래그 · 없으면 양) · `--seconds` 셈할 시간의 위 끝 · `--window` 창(초).
 * `compare` 는 세 셈(지금 검사 · 양 · 낱개)을 머신마다 한 표로.
 */

import { analyzeLayout } from '../../src/analysis/flow/build';
import { simulateLayout } from '../../src/analysis/flow/simulate';
import { renderAt, renderBreaks, renderCompare, renderMachines, renderTime } from '../../src/debug/flowView';
import { gridFromPayload, prototypesOf } from '../../src/layoutLink/codec';
import { EXIT, head, parseArgs, PROGRAM, readLayout, Refusal } from '../io';

export function flow(args: string[]): number {
  const { positional, options } = parseArgs(args, ['items']);
  const [name, view = 'machines', xs, ys] = positional;
  if (!name) throw new Refusal(`쓰는 법: ${PROGRAM} flow <이름> [machines | at <x> <y> | breaks | time [--items] | compare]`);
  const { payload } = readLayout(name);
  const grid = gridFromPayload(payload);
  const ctx = {
    ...prototypesOf(payload),
    inserterOverrides: payload.inserterOverrides,
    interiorBbox: payload.interiorBbox ?? null,
  };
  const r = analyzeLayout(grid, ctx);
  const s = r.summary;
  const verdict = `${s.total}대 · 100% ${s.full} · 미달 ${s.short} · 판정불가 ${s.unknown}${s.failed ? ` · 포트 실패 ${s.failed}` : ''}`;

  if (view === 'machines') {
    console.log(head('flow', name, verdict));
    console.log(renderMachines(r));
  } else if (view === 'breaks') {
    console.log(head('flow', `${name}, breaks`, verdict));
    console.log(renderBreaks(r));
  } else if (view === 'at') {
    const x = Number(xs);
    const y = Number(ys);
    if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Refusal(`쓰는 법: ${PROGRAM} flow ${name} at <x> <y>`);
    console.log(head('flow', `${name}, at ${x} ${y}`, verdict));
    console.log(renderAt(r, x, y));
  } else if (view === 'time' || view === 'compare') {
    const num = (key: string) => {
      const v = options.get(key);
      if (v === undefined) return undefined;
      const n = Number(v);
      if (!(n > 0)) throw new Refusal(`--${key} 는 0 보다 큰 수(초)`);
      return n;
    };
    const opts = { maxSeconds: num('seconds'), window: num('window') };
    if (view === 'compare') {
      const amount = simulateLayout(grid, ctx, { ...opts, unit: 'amount' });
      const items = simulateLayout(grid, ctx, { ...opts, unit: 'items' });
      console.log(head('flow', `${name}, compare`, `지금 검사 미달 ${r.summary.short} · 양 미달 ${amount.summary.short} · 낱개 미달 ${items.summary.short}`));
      console.log(renderCompare(r, amount, items));
      return amount.summary.short > 0 || items.summary.short > 0 || r.summary.short > 0 ? EXIT.bad : EXIT.ok;
    }
    const sim = simulateLayout(grid, ctx, { ...opts, unit: options.has('items') ? 'items' : 'amount' });
    const t = sim.summary;
    console.log(head('flow', `${name}, time`, `${t.total}대 · 100% ${t.full} · 미달 ${t.short} · 판정불가 ${t.unknown} · ${sim.seconds}초${sim.settled ? '' : ' · 자리 안 잡음'}`));
    console.log(renderTime(sim, r));
    return t.short > 0 ? EXIT.bad : EXIT.ok;
  } else {
    throw new Refusal(`'${view}' 를 모른다 — machines · at <x> <y> · breaks · time · compare`);
  }
  return s.short > 0 || s.failed > 0 ? EXIT.bad : EXIT.ok;
}
