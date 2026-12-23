import type { Ent } from '../layout/block';
import type { Gate } from '../layout/design';
import { back, DX, DY, turn, type Dir, type Port, type Work } from '../layout/work';

/**
 * 놓인 것의 목록만 보고 게임의 규칙을 어긴 곳을 찾는다.
 *
 * 배치 코드가 무엇을 하려 했는지는 보지 않는다 — 형식(타입)과 방향 셈 말고는 배치 코드를 부르지 않는다.
 * 그래서 배치 코드가 틀리면 여기서 드러난다.
 */
export interface Fault { rule: string; x: number; y: number; more?: string }
export interface Board { ents: Ent[]; gates: Gate[]; cables: [number, number][]; w: number; h: number }

export type Mover = { e: Ent; /** 분배기의 몇째 칸 */ s: number };
export const isMover = (e: Ent): boolean => e.kind === 'belt' || e.kind === 'ug' || e.kind === 'splitter';

/** 기계의 유체 자리가 닿는 바깥 칸 — 뒤집은 기계면 동과 서를 바꾸고, 기계가 돌아간 만큼 자리도 돈다 */
export function portCells(e: Ent, task: { w: number; h: number; ports: Port[] }): { good: number; x: number; y: number; dir: Dir }[] {
  return task.ports.map((p) => {
    let { side, at } = p, w = task.w, h = task.h;
    if (e.mirror) { if (side === 1 || side === 3) side = side === 1 ? 3 : 1; else at = w - 1 - at; }
    for (let k = 0; k < e.dir; k++) { at = side === 0 || side === 2 ? at : h - 1 - at; side = turn(side, 1); [w, h] = [h, w]; }
    const x = side === 1 ? e.x + w : side === 3 ? e.x - 1 : e.x + at, y = side === 0 ? e.y - 1 : side === 2 ? e.y + h : e.y + at;
    return { good: p.good, x, y, dir: side };
  });
}

export function faults(b: Board, work: Work): Fault[] {
  const out: Fault[] = [], bad = (rule: string, x: number, y: number, more?: string) => { out.push({ rule, x, y, ...(more ? { more } : {}) }); };
  const cell = new Map<number, { e: Ent; s: number }>(), key = (x: number, y: number) => (y + 16) * 8192 + x + 16, at = (x: number, y: number) => cell.get(key(x, y));
  for (const e of b.ents) for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) {
    const x = e.x + i, y = e.y + j;
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) bad('바닥 밖', x, y, e.kind);
    if (cell.has(key(x, y))) bad('겹침', x, y, `${e.kind} · ${at(x, y)!.e.kind}`);
    cell.set(key(x, y), { e, s: i + j });
  }

  // 지하벨트 — 입구에서 나가는 쪽으로 처음 만나는 같은 축의 지하벨트가 짝이다
  const mates = new Set<Ent>();
  for (const e of b.ents) if (e.kind === 'ug' && e.io === 'in') {
    let ok = false;
    for (let k = 1; k <= work.tools.beltHop; k++) {
      const o = at(e.x + DX[e.dir] * k, e.y + DY[e.dir] * k)?.e;
      if (o?.kind !== 'ug' || (o.dir & 1) !== (e.dir & 1)) continue;
      ok = o.io === 'out' && o.dir === e.dir && !mates.has(o);
      if (ok) mates.add(o);
      break;
    }
    if (!ok) bad('지하벨트의 짝이 없다', e.x, e.y);
  }
  for (const e of b.ents) if (e.kind === 'ug' && e.io === 'out' && !mates.has(e)) bad('지하벨트의 짝이 없다', e.x, e.y);

  // 벨트 — 앞 칸이 받아 주나
  for (const e of b.ents) if (isMover(e) && !(e.kind === 'ug' && e.io === 'in')) for (let s = 0; s < e.w * e.h; s++) {
    const x = e.x + (e.w > 1 ? s : 0), y = e.y + (e.h > 1 ? s : 0), f = at(x + DX[e.dir], y + DY[e.dir])?.e;
    if (!f || !isMover(f)) {
      if (e.kind === 'splitter') bad('분배기 앞이 비었다', x, y);
      continue;
    }
    if (f.dir === back(e.dir)) bad('마주 보는 벨트', x, y);
    else if (f.kind === 'splitter' && f.dir !== e.dir) bad('분배기에 옆으로 들어간다', x, y);
    else if (f.kind === 'ug' && f.dir !== e.dir) bad('지하벨트에 옆으로 들어간다', x, y);
    else if (f.kind === 'ug' && f.io === 'out') bad('지하벨트 출구의 뒤로 들어간다', x, y);
  }

  // 팔 — 한쪽은 기계, 다른 쪽은 땅 위의 벨트
  for (const e of b.ents) if (e.kind === 'arm') {
    const r = e.far ? 2 : 1, to = at(e.x + DX[e.dir] * r, e.y + DY[e.dir] * r)?.e, from = at(e.x - DX[e.dir] * r, e.y - DY[e.dir] * r)?.e;
    // 긴 팔도 기계 쪽은 두 칸이다 — 기계가 두 칸보다 얇으면 닿지 않는다
    if (!((to?.kind === 'machine' && from?.kind === 'belt') || (from?.kind === 'machine' && to?.kind === 'belt'))) bad('팔이 닿지 않는다', e.x, e.y, `${from?.kind} → ${to?.kind}`);
  }

  // 관 — 이어진 무리마다 유체가 하나인가, 기계가 원하는 유체가 오나
  const pipes = b.ents.filter((e) => e.kind === 'pipe' || e.kind === 'ptg'), id = new Map(pipes.map((e, i) => [e, i]));
  const root = pipes.map((_, i) => i), find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i]))), join = (a: number, c: number) => { root[find(a)] = find(c); };
  const opens = (e: Ent, d: Dir) => e.kind === 'pipe' || e.dir === d;
  for (const e of pipes) {
    for (const d of [0, 1, 2, 3] as Dir[]) {
      const o = at(e.x + DX[d], e.y + DY[d])?.e;
      if (o && id.has(o) && opens(e, d) && opens(o, back(d))) join(id.get(e)!, id.get(o)!);
    }
    if (e.kind !== 'ptg') continue;
    const d = back(e.dir);
    let ok = false;
    for (let k = 1; k <= work.tools.pipeHop; k++) {
      const o = at(e.x + DX[d] * k, e.y + DY[d] * k)?.e;
      if (o?.kind !== 'ptg' || (o.dir & 1) !== (e.dir & 1)) continue;
      ok = o.dir === d;
      if (ok) join(id.get(e)!, id.get(o)!);
      break;
    }
    if (!ok) bad('지하파이프의 짝이 없다', e.x, e.y);
  }
  const holds = new Map<number, { goods: Set<number>; fed: boolean }>();
  const group = (i: number) => { const r = find(i); if (!holds.has(r)) holds.set(r, { goods: new Set(), fed: false }); return holds.get(r)!; };
  for (const g of b.gates) if (g.fluid) {
    const e = at(g.x, g.y)?.e;
    if (!e || !id.has(e)) { bad('드나드는 관이 없다', g.x, g.y); continue; }
    const h = group(id.get(e)!); h.goods.add(g.good); if (!g.out) h.fed = true;
  }
  const thirsty: { r: number; good: number; x: number; y: number }[] = [];
  for (const m of b.ents) if (m.kind === 'machine') {
    const t = work.tasks[m.task!], makes = new Set(t.gives.map((f) => f.good));
    for (const p of portCells(m, t)) {
      const e = at(p.x, p.y)?.e, on = e && id.has(e) && opens(e, back(p.dir));
      if (p.good < 0) { if (on && e.good !== undefined) { const h = group(id.get(e)!); h.goods.add(-1 - m.task!); } continue; }
      if (!on) { bad('유체 자리에 관이 없다', p.x, p.y, `물건 ${p.good}`); continue; }
      const h = group(id.get(e)!);
      h.goods.add(p.good);
      if (makes.has(p.good)) h.fed = true; else thirsty.push({ r: id.get(e)!, good: p.good, x: p.x, y: p.y });
    }
  }
  for (const [r, h] of holds) {
    const real = [...h.goods].filter((g) => g >= 0);
    if (real.length > 1) bad('유체가 섞인다', pipes[r].x, pipes[r].y, real.join(' · '));
    // 쓰지 않는 자리에 닿는 것은 같은 유체를 받는 기계의 자리일 때만 괜찮다
    for (const g of h.goods) if (g < 0) {
      const t = work.tasks[-1 - g];
      if (!real.some((x) => t.takes.some((f) => f.good === x) || t.gives.some((f) => f.good === x))) bad('쓰지 않는 유체 자리에 닿는다', pipes[r].x, pipes[r].y);
    }
  }
  for (const t of thirsty) if (!group(t.r).fed) bad('유체가 오지 않는다', t.x, t.y, `물건 ${t.good}`);

  // 전기
  const { pole } = work.tools;
  if (pole) {
    const poles = b.ents.filter((e) => e.kind === 'pole');
    for (const e of b.ents) {
      if (e.kind !== 'arm' && !(e.kind === 'machine' && work.tasks[e.task!].powered)) continue;
      if (!poles.some((p) => p.x + pole.cover >= e.x && p.x - pole.cover < e.x + e.w && p.y + pole.cover >= e.y && p.y - pole.cover < e.y + e.h)) bad('전기가 닿지 않는다', e.x, e.y, e.kind);
    }
    const pr = b.ents.map((_, i) => i), pf = (i: number): number => (pr[i] === i ? i : (pr[i] = pf(pr[i])));
    for (const [i, j] of b.cables) {
      const p = b.ents[i], q = b.ents[j];
      if (p.kind !== 'pole' || q.kind !== 'pole' || Math.hypot(p.x - q.x, p.y - q.y) > pole.wire + 1e-9) bad('전선이 닿지 않는다', p.x, p.y);
      pr[pf(i)] = pf(j);
    }
    if (new Set(b.ents.flatMap((e, i) => (e.kind === 'pole' ? [pf(i)] : []))).size > 1) bad('전선망이 끊겼다', 0, 0);
  }
  for (const g of b.gates) if (!g.fluid) { const e = at(g.x, g.y)?.e; if (!e || !isMover(e) || e.dir !== g.dir) bad('드나드는 벨트가 없다', g.x, g.y); }
  return out;
}
