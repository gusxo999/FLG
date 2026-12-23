import type { Ent } from '../layout/block';
import { back, DX, DY, type Dir } from '../layout/work';
import type { Report } from './bench.worker';
import { bends, tunnels, type Scene } from './scene';

/** 왼쪽 위에 보이는 바닥의 자리와 한 칸의 크기(px) */
export interface View { x: number; y: number; k: number }
export type Overlay = 'none' | 'use' | 'part' | 'power';
export interface Skin {
  /** 물건마다 색과 이름 */
  color: string[];
  name: string[];
  /** 일마다 대표 물건 */
  main: number[];
  belt: string;
  near: string;
  far: string;
  hop: { belt: number; pipe: number };
  cover: number;
}
export const INK = {
  floor: '#12171a', grid: '#1a2125', chunk: '#222b30',
  belt: '#2d3437', rail: '#465054', dark: '#0d1113',
  plate: '#3d484d', rim: '#5d6c72', plate2: '#323c41',
  text: '#e8edec', mute: '#93a1a4', pole: '#c98f5a', wire: 'rgba(214,150,92,.5)',
  good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d',
};
/** 많고 적음 — 한 색을 어둡게에서 밝게 */
const RAMP = ['#0e3d7e', '#0f4a96', '#1757ac', '#1b64be', '#2370cd', '#257de0', '#338ced', '#519ced', '#6aabf1', '#84b9f3', '#9dc8f7'];
export const ramp = (v: number): string => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(v * (RAMP.length - 1))))];
const PARTS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];

/** 어두운 바닥에서도 보이게 밝힌 색 */
export function lift(hex: string, least = 118): string {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), lum = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
  if (!(lum < least)) return hex;
  const t = (least - lum) / (255 - lum);
  return `#${v.map((c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')).join('')}`;
}

interface Kit { bend: Map<Ent, Dir>; under: { a: Ent; b: Ent }[] }
const kits = new WeakMap<Scene, Kit>();
function kitOf(s: Scene, skin: Skin): Kit {
  let k = kits.get(s);
  if (!k) {
    k = { bend: bends(s.d.ents), under: tunnels(s.d.ents, skin.hop.belt, skin.hop.pipe) };
    kits.set(s, k);
  }
  return k;
}

const TAU = Math.PI * 2, QUART = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function paintFloor(c: Ctx, W: number, H: number, v: View): void {
  c.fillStyle = INK.floor;
  c.fillRect(0, 0, W, H);
  const lines = (step: number, color: string) => {
    if (v.k * step < 7) return;
    c.strokeStyle = color; c.lineWidth = 1; c.beginPath();
    for (let x = Math.ceil(v.x / step) * step; (x - v.x) * v.k < W; x += step) { const p = Math.round((x - v.x) * v.k) + 0.5; c.moveTo(p, 0); c.lineTo(p, H); }
    for (let y = Math.ceil(v.y / step) * step; (y - v.y) * v.k < H; y += step) { const p = Math.round((y - v.y) * v.k) + 0.5; c.moveTo(0, p); c.lineTo(W, p); }
    c.stroke();
  };
  if (v.k >= 14) lines(1, INK.grid);
  lines(8, INK.chunk);
}

/** 벨트 한 칸의 모양을 길에 더한다 — 곧으면 띠, 굽으면 부채꼴 고리 */
function beltPath(c: Ctx, e: Ent, from: Dir, a: number, b: number): void {
  const { x, y, dir: d } = e;
  if (from === d) { if (d & 1) c.rect(x, y + a, 1, b - a); else c.rect(x + a, y, b - a, 1); return; }
  const px = x + 0.5 + (DX[d] - DX[from]) / 2, py = y + 0.5 + (DY[d] - DY[from]) / 2;
  const a0 = Math.atan2(-DY[d], -DX[d]), a1 = Math.atan2(DY[from], DX[from]), ccw = ((a1 - a0 + TAU * 2) % TAU) > Math.PI;
  c.moveTo(px + Math.cos(a0) * b, py + Math.sin(a0) * b);
  c.arc(px, py, b, a0, a1, ccw);
  c.arc(px, py, a, a1, a0, !ccw);
  c.closePath();
}
function chevron(c: Ctx, x: number, y: number, ang: number, s: number): void {
  const co = Math.cos(ang), si = Math.sin(ang), p = (u: number, w: number): [number, number] => [x + co * u - si * w, y + si * u + co * w];
  c.moveTo(...p(-s * 0.5, -s)); c.lineTo(...p(s * 0.5, 0)); c.lineTo(...p(-s * 0.5, s));
}
function round(c: Ctx, x: number, y: number, w: number, h: number, r: number): void { c.roundRect(x, y, w, h, r); }

export interface PaintOptions {
  /** 펼쳐 놓은 정도 1(묶음) ~ 0(제자리) */
  apart: number;
  /** 통로의 배선이 보이는 정도 0 ~ 1 */
  wires: number;
  /** 곧은 선(배선 전)의 진하기 0 ~ 1 */
  threads: number;
  overlay: Overlay;
  report?: Report;
  /** 살펴보는 일 · 물건 */
  task: number | null;
  good: number | null;
  /** 팔을 쉬는 모습으로 그린다 — 돌고 있을 때는 따로 그린다 */
  rest: boolean;
}

/** 펼쳐 놓은 묶음의 이름표 — 옆의 것과 겹치면 한 줄 올린다 */
function names(c: Ctx, s: Scene, skin: Skin, apart: number, size: number): void {
  c.globalAlpha = (apart - 0.3) / 0.7; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = INK.mute; c.strokeStyle = INK.floor; c.lineJoin = 'round'; c.lineWidth = size * 0.3;
  c.font = `500 ${size}px "Segoe UI", "Malgun Gothic", system-ui, sans-serif`;
  const put: { x: number; y: number; w: number }[] = [];
  for (const g of [...s.groups].filter((q) => q.part >= 0).sort((a, b) => a.box.x + a.dx - b.box.x - b.dx)) {
    const n = g.ids.filter((i) => s.d.ents[i].kind === 'machine').length, text = `${skin.name[skin.main[s.d.net.parts[g.part].task]]} ×${n}`;
    const x = g.box.x + g.dx * apart, w = c.measureText(text).width + size * 0.6;
    let y = g.box.y + g.dy * apart - 0.7;
    for (let up = 0; up < 4 && put.some((p) => p.x < x + w && x < p.x + p.w && Math.abs(p.y - y) < size); up++) y -= size * 1.15;
    put.push({ x, y, w });
    c.strokeText(text, x, y); c.fillText(text, x, y);
  }
  c.globalAlpha = 1;
}

/** 움직이지 않는 것 모두 */
export function paintFactory(c: Ctx, s: Scene, v: View, dpr: number, skin: Skin, o: PaintOptions): void {
  const { ents } = s.d, kit = kitOf(s, skin), k = v.k * dpr;
  const world = (dx: number, dy: number) => c.setTransform(k, 0, 0, k, (dx - v.x) * k, (dy - v.y) * k);
  if (o.threads > 0.01) threads(c, s, world, skin, o, v.k);
  for (const g of s.groups) {
    const rest = g.part < 0;
    if (rest && o.wires <= 0.01) continue;
    c.globalAlpha = rest ? o.wires : 1;
    world(g.dx * o.apart, g.dy * o.apart);
    const list = g.ids.map((i) => ents[i]);
    if (!rest && o.overlay === 'part') {
      c.fillStyle = PARTS[s.d.net.parts[g.part].task % PARTS.length]; c.globalAlpha = 0.16;
      c.beginPath(); round(c, g.box.x - 0.5, g.box.y - 0.5, g.box.w + 1, g.box.h + 1, 0.6); c.fill(); c.globalAlpha = 1;
    }
    belts(c, list, kit, skin, v.k);
    pipes(c, s, list, kit, skin, g.part);
    machines(c, s, g.ids, skin, o, v.k);
    arms(c, list, skin, o.rest);
    c.fillStyle = INK.pole; c.strokeStyle = INK.dark; c.lineWidth = 0.06;
    c.beginPath();
    for (const e of list) if (e.kind === 'pole') { c.moveTo(e.x + 0.72, e.y + 0.5); c.arc(e.x + 0.5, e.y + 0.5, 0.22, 0, TAU); }
    c.fill(); c.stroke();
    c.globalAlpha = 1;
  }
  world(0, 0);
  if (o.apart > 0.3 && v.k > 4) names(c, s, skin, o.apart, Math.max(1.05, 11 / v.k));
  if (o.wires > 0.5) {
    if (o.overlay === 'power') {
      c.fillStyle = 'rgba(201,143,90,.10)';
      for (const e of ents) if (e.kind === 'pole') c.fillRect(e.x - skin.cover, e.y - skin.cover, 1 + 2 * skin.cover, 1 + 2 * skin.cover);
      c.strokeStyle = INK.wire; c.lineWidth = 0.09; c.beginPath();
      for (const [a, b] of s.d.cables) { c.moveTo(ents[a].x + 0.5, ents[a].y + 0.5); c.lineTo(ents[b].x + 0.5, ents[b].y + 0.5); }
      c.stroke();
    }
    gates(c, s, skin, v.k, o);
  }
  if (o.good !== null) {
    c.fillStyle = lift(skin.color[o.good]); c.globalAlpha = 0.42;
    for (const g of s.groups) { if (g.part < 0 && o.wires < 0.5) continue; world(g.dx * o.apart, g.dy * o.apart); for (const i of g.ids) { const e = ents[i]; if (e.good === o.good && e.kind !== 'arm') c.fillRect(e.x, e.y, e.w, e.h); } }
    c.globalAlpha = 1;
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function threads(c: Ctx, s: Scene, world: (dx: number, dy: number) => void, skin: Skin, o: PaintOptions, k: number): void {
  world(0, 0);
  const at = (p: Scene['threads'][number]['a']) => { const g = p.group < 0 ? null : s.groups[p.group]; return [p.x + (g ? g.dx * o.apart : 0), p.y + (g ? g.dy * o.apart : 0)] as const; };
  const top = Math.max(...s.threads.map((t) => t.flow), 1);
  for (const t of s.threads) {
    if ((t.a.group < 0 || t.b.group < 0) && o.apart > 0.5) continue;
    const [x0, y0] = at(t.a), [x1, y1] = at(t.b), on = o.good === null || o.good === t.good, mid = (y0 + y1) / 2;
    c.globalAlpha = o.threads * (on ? 0.75 : 0.12); c.strokeStyle = lift(skin.color[t.good]); c.lineWidth = Math.max(1.4 / k, 0.18 + 0.5 * Math.sqrt(t.flow / top));
    c.beginPath(); c.moveTo(x0, y0);
    if (o.apart > 0.02) c.bezierCurveTo(x0, mid * o.apart + y0 * (1 - o.apart), x1, mid * o.apart + y1 * (1 - o.apart), x1, y1); else c.lineTo(x1, y1);
    c.stroke();
  }
  c.globalAlpha = 1;
}

function belts(c: Ctx, list: Ent[], kit: Kit, skin: Skin, k: number): void {
  c.fillStyle = INK.belt; c.beginPath();
  for (const e of list) {
    if (e.kind === 'belt') beltPath(c, e, kit.bend.get(e)!, 0.06, 0.94);
    else if (e.kind === 'splitter') { if (e.dir & 1) c.rect(e.x, e.y + 0.06, 1, 1.88); else c.rect(e.x + 0.06, e.y, 1.88, 1); }
    else if (e.kind === 'ug') { // 땅으로 들어가는 쪽 반은 비운다
      const h = (e.io === 'in') === (e.dir === 1 || e.dir === 2) ? 0 : 0.42;
      if (e.dir & 1) c.rect(e.x + h, e.y + 0.06, 0.58, 0.88); else c.rect(e.x + 0.06, e.y + h, 0.88, 0.58);
    }
  }
  c.fill();
  if (k > 4.5) {
    c.strokeStyle = INK.rail; c.lineWidth = 0.05; c.beginPath();
    for (const e of list) if (e.kind === 'belt') {
      const f = kit.bend.get(e)!;
      if (f === e.dir) {
        if (e.dir & 1) { c.moveTo(e.x, e.y + 0.08); c.lineTo(e.x + 1, e.y + 0.08); c.moveTo(e.x, e.y + 0.92); c.lineTo(e.x + 1, e.y + 0.92); }
        else { c.moveTo(e.x + 0.08, e.y); c.lineTo(e.x + 0.08, e.y + 1); c.moveTo(e.x + 0.92, e.y); c.lineTo(e.x + 0.92, e.y + 1); }
      } else {
        const px = e.x + 0.5 + (DX[e.dir] - DX[f]) / 2, py = e.y + 0.5 + (DY[e.dir] - DY[f]) / 2, a0 = Math.atan2(-DY[e.dir], -DX[e.dir]), a1 = Math.atan2(DY[f], DX[f]), ccw = ((a1 - a0 + TAU * 2) % TAU) > Math.PI;
        for (const r of [0.08, 0.92]) { c.moveTo(px + Math.cos(a0) * r, py + Math.sin(a0) * r); c.arc(px, py, r, a0, a1, ccw); }
      }
    }
    c.stroke();
  }
  if (k > 6.5) {
    c.strokeStyle = skin.belt; const a = c.globalAlpha; c.globalAlpha = a * 0.55; c.lineWidth = 0.075; c.beginPath();
    for (const e of list) if (e.kind === 'belt') {
      const f = kit.bend.get(e)!;
      if (f === e.dir) for (const t of [-0.25, 0.25]) chevron(c, e.x + 0.5 + DX[e.dir] * t, e.y + 0.5 + DY[e.dir] * t, QUART[e.dir], 0.15);
      else { const a0 = QUART[f], turnBy = ((e.dir - f + 5) & 3) - 1; chevron(c, e.x + 0.5 + (DX[e.dir] - DX[f]) * 0.14, e.y + 0.5 + (DY[e.dir] - DY[f]) * 0.14, a0 + (turnBy * Math.PI) / 4, 0.15); }
    }
    c.stroke(); c.globalAlpha = a;
  }
  // 지하벨트의 입 · 분배기
  c.fillStyle = skin.belt; c.beginPath();
  for (const e of list) if (e.kind === 'ug') {
    const o = (e.io === 'in') === (e.dir === 1 || e.dir === 2) ? 0.5 : 0.36;
    if (e.dir & 1) c.rect(e.x + o, e.y + 0.04, 0.14, 0.92); else c.rect(e.x + 0.04, e.y + o, 0.92, 0.14);
  }
  c.fill();
  c.strokeStyle = skin.belt; c.lineWidth = 0.09; c.beginPath();
  for (const e of list) if (e.kind === 'splitter') {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (e.dir & 1) c.rect(cx - 0.17, e.y + 0.1, 0.34, 1.8); else c.rect(e.x + 0.1, cy - 0.17, 1.8, 0.34);
    if (e.prefer) { // 먼저 채우는 쪽
      const side = e.prefer === 'left' ? -0.5 : 0.5, r = ((e.dir + 1) & 3) as Dir;
      chevron(c, cx + DX[r] * side + DX[e.dir] * 0.33, cy + DY[r] * side + DY[e.dir] * 0.33, QUART[e.dir], 0.13);
    }
  }
  c.stroke();
  // 거르는 분배기 — 걸러 내는 물건의 색을 그 물건이 가는 쪽에
  for (const e of list) if (e.kind === 'splitter' && e.filter !== undefined) {
    const side = e.prefer === 'left' ? -0.5 : 0.5, r = ((e.dir + 1) & 3) as Dir;
    c.fillStyle = lift(skin.color[e.filter]); c.beginPath(); c.arc(e.x + e.w / 2 + DX[r] * side, e.y + e.h / 2 + DY[r] * side, 0.2, 0, TAU); c.fill();
  }
  const mine = new Set(list);
  c.strokeStyle = skin.belt; c.lineWidth = 0.08; c.setLineDash([0.18, 0.22]); const a = c.globalAlpha; c.globalAlpha = a * 0.5; c.beginPath();
  for (const { a: p, b: q } of kit.under) if (p.kind === 'ug' && mine.has(p)) { c.moveTo(p.x + 0.5, p.y + 0.5); c.lineTo(q.x + 0.5, q.y + 0.5); }
  c.stroke(); c.setLineDash([]); c.globalAlpha = a;
}

function pipes(c: Ctx, s: Scene, list: Ent[], kit: Kit, skin: Skin, part: number): void {
  const byGood = new Map<number, Ent[]>();
  for (const e of list) if (e.kind === 'pipe' || e.kind === 'ptg') { const g = e.good ?? -1, l = byGood.get(g); if (l) l.push(e); else byGood.set(g, [e]); }
  if (!byGood.size) return;
  const { ents } = s.d;
  const joins = (e: Ent, d: Dir): boolean => {
    if (e.kind === 'ptg' && e.dir !== d) return false;
    const i = s.at(e.x + DX[d], e.y + DY[d]);
    if (i < 0) return false;
    const o = ents[i];
    if (o.kind === 'machine') return true;
    if ((o.kind !== 'pipe' && o.kind !== 'ptg') || (o.part ?? -1) !== part) return o.kind === 'pipe' || (o.kind === 'ptg' && o.dir === back(d));
    return o.kind === 'pipe' || o.dir === back(d);
  };
  const run = (l: Ent[]) => { for (const e of l) { const x = e.x + 0.5, y = e.y + 0.5; c.moveTo(x, y); c.lineTo(x + 0.001, y); for (const d of [0, 1, 2, 3] as Dir[]) if (joins(e, d)) { c.moveTo(x, y); c.lineTo(x + DX[d] * 0.5, y + DY[d] * 0.5); } } };
  c.lineCap = 'round';
  c.strokeStyle = '#59666b'; c.lineWidth = 0.52; c.beginPath(); for (const l of byGood.values()) run(l); c.stroke();
  for (const [g, l] of byGood) { c.strokeStyle = g < 0 ? '#7a8a90' : lift(skin.color[g], 90); c.lineWidth = 0.3; c.beginPath(); run(l); c.stroke(); }
  c.lineCap = 'butt';
  c.fillStyle = '#76858a'; c.beginPath();
  for (const l of byGood.values()) for (const e of l) if (e.kind === 'ptg') { const d = back(e.dir), x = e.x + 0.5 + DX[d] * 0.18, y = e.y + 0.5 + DY[d] * 0.18; if (d & 1) c.rect(x - 0.1, y - 0.36, 0.2, 0.72); else c.rect(x - 0.36, y - 0.1, 0.72, 0.2); }
  c.fill();
  const mine = new Set(list), a = c.globalAlpha;
  c.lineWidth = 0.12; c.setLineDash([0.12, 0.26]); c.globalAlpha = a * 0.6;
  for (const { a: p, b: q } of kit.under) if (p.kind === 'ptg' && mine.has(p)) { c.strokeStyle = lift(skin.color[p.good ?? 0] ?? '#7a8a90', 90); c.beginPath(); c.moveTo(p.x + 0.5, p.y + 0.5); c.lineTo(q.x + 0.5, q.y + 0.5); c.stroke(); }
  c.setLineDash([]); c.globalAlpha = a;
}

function machines(c: Ctx, s: Scene, ids: number[], skin: Skin, o: PaintOptions, k: number): void {
  const { ents } = s.d, l = ids.filter((i) => ents[i].kind === 'machine');
  if (!l.length) return;
  const use = o.overlay === 'use' && o.report ? o.report.use : null;
  for (const i of l) {
    const e = ents[i];
    c.fillStyle = use ? ramp(use[i]) : INK.plate; c.strokeStyle = o.task === e.task ? INK.text : INK.rim; c.lineWidth = o.task === e.task ? 0.16 : 0.07;
    c.beginPath(); round(c, e.x + 0.08, e.y + 0.08, e.w - 0.16, e.h - 0.16, 0.28); c.fill(); c.stroke();
  }
  if (use && k >= 7) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const i of l) { const e = ents[i], v = use[i]; c.fillStyle = v > 0.62 ? '#0b1a2e' : '#eef4fb'; c.font = `600 ${Math.min(1, e.w * 0.3)}px "Segoe UI", system-ui, sans-serif`; c.fillText(`${Math.round(v * 100)}`, e.x + e.w / 2, e.y + e.h / 2 + 0.03); }
    return;
  }
  if (use || k < 5) { if (!use) for (const i of l) { const e = ents[i]; c.fillStyle = lift(skin.color[skin.main[e.task!]]); c.fillRect(e.x + e.w / 2 - 0.5, e.y + e.h / 2 - 0.5, 1, 1); } return; }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const i of l) {
    const e = ents[i], g = skin.main[e.task!], cx = e.x + e.w / 2, small = e.w < 3, label = k >= 15 && !small, cy = e.y + e.h / 2 - (label ? 0.32 : 0), r = small ? 0.42 : 0.52;
    c.fillStyle = INK.plate2; c.beginPath(); c.arc(cx, cy, r + 0.2, 0, TAU); c.fill();
    c.fillStyle = lift(skin.color[g], 100); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    if (label) { c.fillStyle = INK.text; c.font = '500 0.42px "Segoe UI", "Malgun Gothic", system-ui, sans-serif'; c.fillText(skin.name[g], cx, e.y + e.h - 0.55, e.w - 0.4); }
  }
}

function arms(c: Ctx, list: Ent[], skin: Skin, rest: boolean): void {
  c.fillStyle = '#222a2d'; c.beginPath();
  for (const e of list) if (e.kind === 'arm') round(c, e.x + 0.2, e.y + 0.2, 0.6, 0.6, 0.14);
  c.fill();
  for (const e of list) if (e.kind === 'arm' && e.filter !== undefined) { c.fillStyle = lift(skin.color[e.filter]); c.beginPath(); c.arc(e.x + 0.5, e.y + 0.5, 0.17, 0, TAU); c.fill(); }
  if (!rest) return;
  c.lineCap = 'round';
  for (const far of [false, true]) {
    c.strokeStyle = far ? skin.far : skin.near; c.lineWidth = 0.15; c.beginPath();
    for (const e of list) if (e.kind === 'arm' && !!e.far === far) {
      const x = e.x + 0.5, y = e.y + 0.5, r = far ? 1.2 : 0.62, d = e.dir;
      c.moveTo(x - DX[d] * r * 0.55, y - DY[d] * r * 0.55); c.lineTo(x + DX[d] * r * 0.62, y + DY[d] * r * 0.62);
      chevron(c, x + DX[d] * r * 0.52, y + DY[d] * r * 0.52, QUART[d], 0.16);
    }
    c.stroke();
  }
  c.lineCap = 'butt';
}

function gates(c: Ctx, s: Scene, skin: Skin, k: number, o: PaintOptions): void {
  for (const g of s.d.gates) {
    const x = g.x + 0.5, y = g.out ? g.y + 1 : g.y, s1 = g.out ? 1 : -1;
    c.globalAlpha = o.good === null || o.good === g.good ? 1 : 0.25;
    c.fillStyle = lift(skin.color[g.good]);
    c.beginPath();
    if (g.out) { c.moveTo(x - 0.42, y + 0.2); c.lineTo(x + 0.42, y + 0.2); c.lineTo(x, y + 0.85); } else { c.moveTo(x - 0.42, y - 0.85); c.lineTo(x + 0.42, y - 0.85); c.lineTo(x, y - 0.2); }
    c.fill();
    if (k < 6) continue;
    c.save(); c.translate(x, y + s1 * 1.1); c.rotate(-Math.PI / 2); c.textBaseline = 'middle'; c.textAlign = g.out ? 'right' : 'left';
    c.font = '500 0.78px "Segoe UI", "Malgun Gothic", system-ui, sans-serif'; c.fillStyle = INK.text;
    c.fillText(skin.name[g.good], 0, 0.04, 9.4); c.restore();
  }
  c.globalAlpha = 1;
}

/** 돌고 있는 공장의 움직이는 것 — 벨트 위의 물건 · 팔 · 기계의 진행 */
export interface Live {
  item: Uint16Array; came: Int32Array; spots: Float32Array; phase: number;
  arms: Float32Array; armEnts: Ent[];
  /** 기계마다 진행과 상태(1 돎 · 2 재료 없음 · 3 산출 참) */
  work: Float32Array; millEnts: Ent[];
}
export function paintLive(c: Ctx, v: View, dpr: number, W: number, H: number, skin: Skin, l: Live, plain: boolean): void {
  const { k } = v, X0 = v.x - 1, Y0 = v.y - 1, X1 = v.x + W / k + 1, Y1 = v.y + H / k + 1;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 물건 — 색마다 모아서
  const byGood = new Map<number, number[]>(), { item, came, spots, phase } = l;
  for (let i = 0; i < item.length; i++) {
    const g = item[i];
    if (!g) continue;
    const x1 = spots[i * 2];
    if (!(x1 >= X0 && x1 <= X1)) continue;
    const y1 = spots[i * 2 + 1];
    if (y1 < Y0 || y1 > Y1) continue;
    const j = came[i], x0 = spots[j * 2], y0 = spots[j * 2 + 1], slide = j !== i && x0 === x0 && Math.abs(x0 - x1) + Math.abs(y0 - y1) < 0.8;
    let a = byGood.get(g);
    if (!a) byGood.set(g, (a = []));
    a.push(slide ? x0 + (x1 - x0) * phase : x1, slide ? y0 + (y1 - y0) * phase : y1);
  }
  const size = Math.max(1.4, k * 0.21), edge = k > 13;
  for (const [g, a] of byGood) {
    const color = lift(skin.color[g - 1]);
    if (edge) { c.fillStyle = 'rgba(8,11,12,.75)'; for (let i = 0; i < a.length; i += 2) c.fillRect((a[i] - v.x) * k - size / 2 - 1, (a[i + 1] - v.y) * k - size / 2 - 1, size + 2, size + 2); }
    c.fillStyle = color;
    for (let i = 0; i < a.length; i += 2) c.fillRect((a[i] - v.x) * k - size / 2, (a[i + 1] - v.y) * k - size / 2, size, size);
  }
  if (k < 5) return;
  c.setTransform(k * dpr, 0, 0, k * dpr, -v.x * k * dpr, -v.y * k * dpr);
  // 팔 — 집는 쪽에서 놓는 쪽으로 반 바퀴
  const held: number[] = [];
  c.lineCap = 'round';
  for (const far of [false, true]) {
    c.strokeStyle = far ? skin.far : skin.near; c.lineWidth = 0.13; c.beginPath();
    l.armEnts.forEach((e, i) => {
      if (!!e.far !== far || e.x < X0 || e.x > X1 || e.y < Y0 || e.y > Y1) return;
      const t = l.arms[i * 2], a = QUART[e.dir] + Math.PI * (1 - t), r = far ? 1.75 : 0.88, x = e.x + 0.5, y = e.y + 0.5, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r;
      c.moveTo(x, y); c.lineTo(hx, hy);
      if (l.arms[i * 2 + 1]) held.push(hx, hy, l.arms[i * 2 + 1] - 1);
    });
    c.stroke();
  }
  c.lineCap = 'butt';
  for (let i = 0; i < held.length; i += 3) { c.fillStyle = lift(skin.color[held[i + 2]]); c.fillRect(held[i] - 0.13, held[i + 1] - 0.13, 0.26, 0.26); }
  if (!plain) return;
  const paint = ['', INK.good, INK.warning, INK.critical];
  c.lineWidth = 0.13;
  for (const st of [1, 2, 3]) {
    c.strokeStyle = paint[st]; c.beginPath();
    l.millEnts.forEach((e, i) => {
      if (l.work[i * 2 + 1] !== st || e.x + e.w < X0 || e.x > X1 || e.y + e.h < Y0 || e.y > Y1) return;
      const small = e.w < 3, cx = e.x + e.w / 2, cy = e.y + e.h / 2 - (k >= 15 && !small ? 0.32 : 0), r = (small ? 0.42 : 0.52) + 0.12, p = st === 1 ? Math.max(0.02, l.work[i * 2]) : 1;
      c.moveTo(cx, cy - r); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * p);
    });
    c.stroke();
  }
}
