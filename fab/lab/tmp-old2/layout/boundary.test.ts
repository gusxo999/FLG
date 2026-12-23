import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { guessArms, judge } from '../check/judge';
import raw from '../recipe/vanilla.json';
import { design } from './design';
import { randomJob, type Job } from './random';
import { dice } from './work';

/**
 * 경계 — **배치 코드는 레시피를 모른다.**
 *
 * 말로만 지키지 않고 세 가지로 본다. 이 폴더가 밖의 코드를 부르지 않나 · 게임의 이름을 알지 않나 · 처음 보는 일감도 같은 길로 지나가나.
 */
const here = dirname(fileURLToPath(import.meta.url)), files = readdirSync(here).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
const code = files.map((f) => ({ f, text: readFileSync(join(here, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '') }));

const good = (job: Job, options = {}) => {
  const d = design(job.work, options), v = judge(d, job.work, { arms: guessArms(job.work), cycle: job.cycle });
  return { faults: v.faults, strays: v.sim.strays.length, short: v.goods.filter((g) => g.got < g.want * 0.99) };
};
const FINE = { faults: [], strays: 0, short: [] };

describe('배치 코드의 경계', () => {
  it('이 폴더의 코드는 이 폴더 안의 것만 부른다', () => {
    const outside = code.flatMap(({ f, text }) => [...text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]).filter((p) => !/^\.\/[a-z]+$/.test(p)).map((p) => `${f} → ${p}`));
    expect(outside).toEqual([]);
  });

  it('게임의 물건 · 레시피 이름이 코드에 없다', () => {
    const { goods, recipes } = raw as unknown as { goods: Record<string, unknown>; recipes: Record<string, unknown> };
    const names = new Set([...Object.keys(goods), ...Object.keys(recipes)]);
    for (const kind of ['pipe', 'splitter']) names.delete(kind); // 놓이는 것의 종류 이름과 같다
    const known = code.flatMap(({ f, text }) => [...text.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).filter((s) => names.has(s)).map((s) => `${f}: ${s}`));
    expect(known).toEqual([]);
  });

  it.each([1, 2, 3, 4, 5, 8, 10, 12, 15, 16])('지어낸 일감 %i — 처음 보는 기계와 재료도 규칙을 지키고 제 양을 낸다', (seed) => {
    expect(good(randomJob(seed, 5))).toEqual(FINE);
  });

  it('물건의 번호를 뒤섞어도 제 양을 낸다 — 번호에 뜻이 없다', () => {
    const { work: w, cycle } = randomJob(3, 5), r = dice(7), to = w.fluid.map((_, i) => i).map((i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.i);
    const at = (g: number) => (g < 0 ? g : to[g]), put = <V>(l: V[]): V[] => { const o = [...l]; l.forEach((v, i) => { o[to[i]] = v; }); return o; };
    const flow = <F extends { good: number }>(f: F): F => ({ ...f, good: at(f.good) });
    const work = { ...w, fluid: put(w.fluid), maker: put(w.maker), want: w.want.map(flow), tasks: w.tasks.map((t) => ({ ...t, takes: t.takes.map(flow), gives: t.gives.map(flow), ports: t.ports.map(flow) })) };
    expect(good({ work, cycle })).toEqual(FINE);
  });
});
