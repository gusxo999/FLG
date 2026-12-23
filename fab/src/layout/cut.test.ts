import { describe, expect, it } from 'vitest';
import { guessArms, judge } from '../check/judge';
import { cut } from './cut';
import { design } from './design';
import { randomJob, randomWork } from './random';
import { loadsOf, sum } from './work';

/** 나누기가 지키는 것 — 배치하기 전에, 세기만 해서 다 정해진다 */
describe('묶음으로 나누기', () => {
  it('줄 하나는 벨트 한 줄까지, 한 곳에서 나오고, 어느 기계도 두 줄에 걸치지 않는다', () => {
    let seen = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const w = randomWork(seed, 7);
      let n; try { n = cut(w); } catch { continue; } // 기계 둘레에 다 못 놓는 일감
      seen++;
      for (const x of n.nets) if (!x.fluid) {
        expect(x.flow).toBeLessThanOrEqual(w.tools.belt * (1 + 1e-6));
        expect(x.from.length).toBe(1);
      }
      for (const p of n.parts) for (const f of w.tasks[p.task].takes) {
        // 묶음이 받는 물건마다 줄은 하나 — 기계는 묶음을 넘지 않으므로 걸친 기계가 없다
        expect(n.nets.flatMap((x) => x.mix ?? [x]).filter((x) => x.good === f.good && x.to.includes(p.id)).length).toBe(1);
      }
      // 묶음의 몫을 더하면 필요한 몫이 된다
      const need = loadsOf(w)!, got = w.tasks.map((_, t) => sum(n.parts.filter((p) => p.task === t).map((p) => p.load)));
      need.forEach((v, t) => expect(got[t]).toBeGreaterThanOrEqual(v * (1 - 1e-6)));
    }
    expect(seen).toBeGreaterThan(120);
  });

  it('함께 나오는 물건 하나를 다른 곳에서도 쓰면, 나머지 하나의 벨트에도 넘칠 때 나갈 길이 있다', () => {
    let seen = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const { work: w } = randomJob(seed, 6);
      let n; try { n = cut(w); } catch { continue; }
      for (const p of n.parts) {
        // 안에서 만든 재료를 쓰는 묶음에는 길을 더하지 않는다 — 쉬지 않고 돌면 다른 묶음의 재료를 빼앗는다
        if (w.tasks[p.task].takes.some((f) => w.maker[f.good] >= 0)) continue;
        const out = n.nets.filter((x) => x.from.includes(p.id) && x.to.some((y) => y !== 'edge'));
        for (const x of out) if (!x.fluid && out.some((o) => o.to.some((y) => y !== 'edge' && !x.to.includes(y)))) { seen++; expect(x.to).toContain('edge'); }
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('두 물건을 함께 만드는 묶음이 서로 기다리다 멈추지 않는다', () => {
    // 나갈 길이 없을 때는 이 일감이 찾아서 지으면 76%, 규칙으로 지으면 91% 에서 멈춰 있었다
    const { work, cycle } = randomJob(289, 6);
    for (const wiring of ['search', 'rule'] as const) expect(judge(design(work, { wiring }), work, { arms: guessArms(work), cycle }).ok).toBe(true);
  });
});
