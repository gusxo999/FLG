import { describe, expect, it } from 'vitest';
import { design } from '../layout/design';
import { vanillaCatalog } from '../recipe/catalog';
import { defaultMake, tierSettings, toJob } from '../recipe/job';
import { decode, encode, toBlueprint } from './blueprint';

describe('블루프린트', () => {
  const c = vanillaCatalog(), make = defaultMake(c, ['advanced-circuit'], 'basic');
  const job = toJob(c, { ...tierSettings(c, 'mid', make), make, target: [{ name: 'advanced-circuit', rate: 1 }] }), d = design(job.work);
  const bp = decode(encode(toBlueprint(d.ents, d.cables, job.names, '고급 회로', 'advanced-circuit')));

  it('문자열로 바꿨다가 되읽으면 놓은 것이 그대로다', () => {
    expect(bp.entities.length).toBe(d.ents.length);
    expect(bp.label).toBe('고급 회로');
    const taken = new Set<string>();
    d.ents.forEach((e, i) => {
      const o = bp.entities[i];
      expect([o.position.x, o.position.y]).toEqual([e.x + e.w / 2, e.y + e.h / 2]);
      for (let x = 0; x < e.w; x++) for (let y = 0; y < e.h; y++) { const k = `${e.x + x},${e.y + y}`; expect(taken.has(k)).toBe(false); taken.add(k); }
    });
  });

  it('이름은 여기서만 붙는다 — 기계에는 레시피, 투입기의 방향은 집는 쪽, 전선은 전신주끼리', () => {
    d.ents.forEach((e, i) => {
      const o = bp.entities[i];
      if (e.kind === 'machine') expect(o.recipe).toBe(job.tasks[e.task!].recipe.name);
      if (e.kind === 'arm') expect((o.direction ?? 0) / 4).toBe((e.dir + 2) % 4);
      if (e.kind === 'ug') expect(o.type).toBe(e.io === 'in' ? 'input' : 'output');
      expect(o.name).toBeTruthy();
    });
    for (const [a, , b] of bp.wires ?? []) { expect(bp.entities[a - 1].name).toMatch(/pole/); expect(bp.entities[b - 1].name).toMatch(/pole/); }
  });
});
