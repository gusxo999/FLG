import { machinesFor, type Catalog } from '../recipe/catalog';
import { defaultMake, tierSettings, type Depth, type Settings, type Tier } from '../recipe/job';

/** 사람이 고른 것 — 주소창에 그대로 실린다 */
export interface Choice {
  /** 게임 데이터의 이름 — 없으면 바닐라. 이 컴퓨터에서 뽑아 둔 `data/local/<이름>-export.json` 이라 개발 서버에서만 읽힌다 */
  data?: string;
  targets: { name: string; rate: number }[];
  depth: Depth;
  /** 물건 → 안에서 만들 레시피, 또는 null(밖에서) */
  flips: Record<string, string | null>;
  tier: Tier;
  over: Partial<{ belt: string; near: string; far: string; normal: string; bulk: string; pole: string; pipe: string }>;
  /** 레시피 → 기계 */
  machine: Record<string, string>;
}
export const DEFAULT: Choice = { targets: [{ name: 'chemical-science-pack', rate: 0.5 }], depth: 'basic', flips: {}, tier: 'mid', over: {}, machine: {} };

export function settingsOf(c: Catalog, ch: Choice): Settings {
  const make = defaultMake(c, ch.targets.map((t) => t.name), ch.depth, ch.flips), base = tierSettings(c, ch.tier, make), o = ch.over;
  for (const [r, m] of Object.entries(ch.machine)) if (base.machine.has(r)) base.machine.set(r, m);
  const count = (v: string | undefined, d: number) => (v && Number(v) >= 1 ? Math.floor(Number(v)) : d);
  return {
    ...base, make, target: ch.targets,
    belt: c.belts.find((b) => b.name === o.belt) ?? base.belt,
    near: c.inserters.find((i) => i.name === o.near && i.reach === 1) ?? base.near,
    far: o.far === '0' ? null : c.inserters.find((i) => i.name === o.far && i.reach === 2) ?? base.far,
    stack: { normal: count(o.normal, base.stack.normal), bulk: count(o.bulk, base.stack.bulk) },
    pole: o.pole === '0' ? null : c.poles.find((p) => p.name === o.pole) ?? base.pole,
    pipe: c.pipes.find((p) => p.name === o.pipe) ?? base.pipe,
  };
}

const pairs = (o: Record<string, string | null | undefined>) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}:${v ?? '-'}`).join(',');
const unpair = (s: string | null): Record<string, string | null> => Object.fromEntries((s ?? '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split(':'); return [k, v === '-' || v === undefined ? null : v]; }));

/** 주소에 적힌 게임 데이터의 이름 */
export const dataOf = (hash: string): string | undefined => /[#&]data=([\w-]+)/.exec(hash)?.[1];

export function toHash(ch: Choice): string {
  const q: [string, string][] = [['data', ch.data ?? ''], ['make', ch.targets.map((t) => `${t.name}:${+t.rate.toPrecision(6)}`).join(',')], ['depth', ch.depth], ['tier', ch.tier], ['flip', pairs(ch.flips)], ['tool', pairs(ch.over)], ['machine', pairs(ch.machine)]];
  return `#${q.filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('&')}`;
}
export function fromHash(c: Catalog, hash: string): Choice | null {
  const q = new Map(hash.replace(/^#/, '').split('&').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), decodeURIComponent(x.slice(i + 1))] as const; }));
  const targets = Object.entries(unpair(q.get('make') ?? null)).filter(([k, v]) => c.goods.has(k) && Number(v) > 0).map(([name, v]) => ({ name, rate: Number(v) }));
  if (!targets.length) return null;
  const drop = (o: Record<string, string | null>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)) as Record<string, string>;
  const data = dataOf(hash);
  return {
    ...(data ? { data } : {}), targets,
    depth: (['one', 'basic', 'raw'] as const).find((d) => d === q.get('depth')) ?? 'basic',
    tier: (['low', 'mid', 'high'] as const).find((d) => d === q.get('tier')) ?? 'mid',
    flips: Object.fromEntries(Object.entries(unpair(q.get('flip') ?? null)).filter(([k, v]) => c.goods.has(k) && (v === null || c.recipes.has(v)))),
    over: drop(unpair(q.get('tool') ?? null)), machine: drop(unpair(q.get('machine') ?? null)),
  };
}

/** 앱에서 만들 수 있는 물건인가 */
export const makeable = (c: Catalog, name: string): boolean => (c.makers.get(name) ?? []).some((r) => machinesFor(c, r).length > 0);

/** 자릿수를 줄여 적는다 — 0.0123 · 1.25 · 12.5 · 1,250 */
export function num(v: number): string {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a >= 1000) return Math.round(v).toLocaleString('ko-KR');
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return String(+v.toFixed(1));
  if (a >= 1) return String(+v.toFixed(2));
  return a === 0 ? '0' : String(+v.toPrecision(2));
}
