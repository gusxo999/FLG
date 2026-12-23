import type { Ent } from './block';
import type { Design, Gate } from './design';
import type { Seat } from './place';
import { N, type Work } from './work';

/**
 * 떨어져 있는 전봇대들을 한 전선망으로 잇는다 — 빈칸에 가장 적은 수를 더 세운다.
 * `free` 는 그 칸이 비었는가. 이을 수 없으면 null.
 */
export function wireUp(poles: { x: number; y: number }[], wire: number, free: (x: number, y: number) => boolean, box: { x0: number; y0: number; w: number; h: number }): { added: { x: number; y: number }[]; links: [number, number][] } | null {
  const all = poles.map((p) => ({ x: p.x, y: p.y })), added: { x: number; y: number }[] = [];
  const R = Math.floor(wire), ring: [number, number][] = [], at = (x: number, y: number) => (y - box.y0) * box.w + (x - box.x0), inside = (x: number, y: number) => x >= box.x0 && y >= box.y0 && x < box.x0 + box.w && y < box.y0 + box.h;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if ((dx || dy) && dx * dx + dy * dy <= wire * wire + 1e-9) ring.push([dx, dy]);
  ring.sort((a, b) => b[0] ** 2 + b[1] ** 2 - a[0] ** 2 - a[1] ** 2);
  /** 칸에 선 전봇대의 번호 + 1 · 그 칸에서 전선이 닿는 *첫 무리 밖의* 전봇대 수 */
  const who = new Int32Array(box.w * box.h), beside = new Int32Array(box.w * box.h), first = new Uint8Array(all.length + box.w * box.h);
  const each = (p: { x: number; y: number }, f: (c: number) => void) => { for (const [dx, dy] of ring) if (inside(p.x + dx, p.y + dy)) f(at(p.x + dx, p.y + dy)); };
  all.forEach((p, i) => { who[at(p.x, p.y)] = i + 1; each(p, (c) => beside[c]++); });
  let left = all.length;
  /** 이 전봇대와 여기서 전선이 닿는 것을 모두 첫 무리에 넣는다 */
  const join = (i: number): void => {
    for (const stack = [i]; stack.length;) {
      const a = stack.pop()!;
      if (first[a]) continue;
      first[a] = 1; left--;
      each(all[a], (c) => { beside[c]--; if (who[c] && !first[who[c] - 1]) stack.push(who[c] - 1); });
    }
  };
  if (all.length) join(0);
  while (left) {
    // 첫 무리에서 빈칸을 징검다리로 삼아 가장 가까운 다른 무리까지
    const from = new Int32Array(box.w * box.h).fill(-2);
    let front: { x: number; y: number }[] = [];
    all.forEach((p, i) => { if (first[i]) { from[at(p.x, p.y)] = -1; front.push(p); } });
    let hit: { x: number; y: number } | null = null;
    while (front.length && !hit) {
      const next: { x: number; y: number }[] = [];
      for (const p of front) {
        for (const [dx, dy] of ring) {
          const x = p.x + dx, y = p.y + dy;
          if (!inside(x, y)) continue;
          const c = at(x, y);
          if (from[c] !== -2 || !free(x, y)) continue;
          from[c] = at(p.x, p.y);
          const q = { x, y };
          if (beside[c]) { hit = q; break; }
          next.push(q);
        }
        if (hit) break;
      }
      front = next;
    }
    if (!hit) return null;
    const was = all.length;
    for (let c = at(hit.x, hit.y); from[c] !== -1; c = from[c]) {
      const p = { x: (c % box.w) + box.x0, y: ((c / box.w) | 0) + box.y0 };
      all.push(p); added.push(p); left++;
      who[c] = all.length; each(p, (k) => beside[k]++);
    }
    for (let i = was; i < all.length; i++) join(i);
  }
  // 전선 — 가장 짧은 것부터 나무로
  const order: [number, number, number][] = [];
  all.forEach((p, a) => { for (const [dx, dy] of ring) if (inside(p.x + dx, p.y + dy)) { const b = who[at(p.x + dx, p.y + dy)] - 1; if (b > a) order.push([a, b, dx * dx + dy * dy]); } });
  order.sort((p, q) => p[2] - q[2] || p[0] - q[0] || p[1] - q[1]);
  const root = all.map((_, i) => i), find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  const links: [number, number][] = [];
  for (const [a, b] of order) { const p = find(a), q = find(b); if (p !== q) { root[p] = q; links.push([a, b]); } }
  return { added, links };
}

/** 전선을 잇고, 왼쪽 위가 0 이 되게 옮긴다 */
export function finish(work: Work, ents: Ent[], gates: Gate[], seats: Seat[], W: number): Omit<Design, 'net' | 'seats' | 'tries' | 'crowd' | 'laid' | 'took' | 'ruled'> | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of ents) { x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x + e.w); y1 = Math.max(y1, e.y + e.h); }
  let cables: [number, number][] = [];
  if (work.tools.pole) {
    const w = x1 - x0, used = new Uint8Array(w * (y1 - y0));
    for (const e of ents) for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) used[(e.y + j - y0) * w + e.x + i - x0] = 1;
    const mine = ents.map((e, i) => ({ e, i })).filter(({ e }) => e.kind === 'pole');
    const net = wireUp(mine.map(({ e }) => e), work.tools.pole.wire, (x, y) => !used[(y - y0) * w + x - x0], { x0, y0, w, h: y1 - y0 });
    if (!net) return null;
    const id = mine.map(({ i }) => i);
    for (const p of net.added) { id.push(ents.length); ents.push({ kind: 'pole', x: p.x, y: p.y, w: 1, h: 1, dir: N }); }
    cables = net.links.map(([a, b]) => [id[a], id[b]]);
  }
  for (const e of ents) { e.x -= x0; e.y -= y0; }
  for (const g of gates) { g.x -= x0; g.y -= y0; }
  for (const s of seats) { s.x -= x0; s.y -= y0; }
  return { ents, w: x1 - x0, h: y1 - y0, gates, cables, channel: { x: -x0, w: W } };
}
