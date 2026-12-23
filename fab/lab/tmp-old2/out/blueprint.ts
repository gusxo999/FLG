import pako from 'pako';
import type { Ent } from '../layout/block';

/** 번호를 게임의 이름으로 바꾸는 표 — 배치 코드는 이름을 모르므로 여기서 붙인다 */
export interface Names {
  belt: string; underground: string; splitter: string;
  near: string; far: string;
  pipe: string; ptg: string; pole: string;
  /** 일마다 — 기계와 레시피. 용광로처럼 레시피를 고르지 않는 기계면 recipe 가 null */
  tasks: { machine: string; recipe: string | null }[];
  /** 물건마다 게임의 이름 */
  goods: string[];
  /** 산출이 둘 이상이라 팔에 걸러 낼 물건을 적어야 하는 일 */
  sorted: boolean[];
}
export interface RawEntity {
  entity_number: number; name: string; position: { x: number; y: number };
  direction?: number; type?: 'input' | 'output'; recipe?: string;
  output_priority?: 'left' | 'right'; filter?: { name: string; quality: string; comparator: string }; mirror?: boolean; use_filters?: boolean; filters?: { index: number; name: string; quality: string; comparator: string }[];
}
export interface RawBlueprint {
  item: 'blueprint'; label: string; version: number;
  icons: { index: number; signal: { type?: string; name: string } }[];
  entities: RawEntity[]; wires?: [number, number, number, number][];
}

/** 2.0.77 */
const VERSION = 562949958467584;
/** 전봇대의 구리선 단자 */
const COPPER = 5;

export function toBlueprint(ents: Ent[], cables: [number, number][], n: Names, label: string, icon: string): RawBlueprint {
  const entities = ents.map((e, i): RawEntity => {
    const name = { machine: '', arm: e.far ? n.far : n.near, belt: n.belt, ug: n.underground, splitter: n.splitter, pipe: n.pipe, ptg: n.ptg, pole: n.pole }[e.kind] || n.tasks[e.task!].machine;
    const out: RawEntity = { entity_number: i + 1, name, position: { x: e.x + e.w / 2, y: e.y + e.h / 2 } };
    // 게임의 인서터는 집는 쪽을 방향으로 적는다
    const d = e.kind === 'arm' ? (e.dir + 2) & 3 : e.kind === 'pipe' || e.kind === 'pole' ? 0 : e.dir;
    if (d) out.direction = d * 4;
    if (e.kind === 'ug') out.type = e.io === 'in' ? 'input' : 'output';
    if (e.prefer) out.output_priority = e.prefer;
    if (e.kind === 'splitter' && e.filter !== undefined) out.filter = { name: n.goods[e.filter], quality: 'normal', comparator: '=' };
    if (e.mirror) out.mirror = true;
    if (e.kind === 'machine') { const { recipe } = n.tasks[e.task!]; if (recipe) out.recipe = recipe; }
    const only = e.kind !== 'arm' ? undefined : e.filter ?? (n.sorted[e.task ?? -1] ? e.good : undefined);
    if (only !== undefined) {
      out.use_filters = true;
      out.filters = [{ index: 1, name: n.goods[only], quality: 'normal', comparator: '=' }];
    }
    return out;
  });
  return {
    item: 'blueprint', label, version: VERSION, icons: [{ index: 1, signal: { name: icon } }], entities,
    ...(cables.length ? { wires: cables.map(([a, b]) => [a + 1, COPPER, b + 1, COPPER]) } : {}),
  };
}

export function encode(blueprint: RawBlueprint): string {
  const raw = pako.deflate(new TextEncoder().encode(JSON.stringify({ blueprint })), { level: 9 });
  let s = '';
  for (let i = 0; i < raw.length; i += 0x8000) s += String.fromCharCode(...raw.subarray(i, i + 0x8000));
  return `0${btoa(s)}`;
}
export function decode(text: string): RawBlueprint {
  const raw = Uint8Array.from(atob(text.trim().slice(1)), (c) => c.charCodeAt(0));
  return (JSON.parse(new TextDecoder().decode(pako.inflate(raw))) as { blueprint: RawBlueprint }).blueprint;
}
