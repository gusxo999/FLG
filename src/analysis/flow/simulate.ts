/**
 * 그리드를 **시간을 따라** 셈한다 — 빈 벨트 · 빈 머신에서 시작해 한 걸음(1/60 초)마다 벨트 · 인서터 · 머신을 움직이고,
 * 머신마다 실제로 제작한 시간으로 가동률을 낸다(계획 `tempPlanDocs/가동률-검사-시간-흐름` · 사용자 2026-11-05).
 *
 * 지금 가동률 검사([solve](solve.ts))는 다 쌓인 뒤의 모습 하나를 고정점으로 한 번에 낸다. 이것은 그 옆에 선다 — 바꾸지 않는다.
 * 바탕 그래프는 같은 [buildFlowGraph] 다 — 두 셈의 차이가 셈법의 차이만 남게.
 *
 * **담는 단위**(`unit` — 플래그)가 둘이다. `amount` 는 벨트 · 인서터 · 머신 칸이 다 소수를 담고, `items` 는 다 낱개(정수)를 담는다.
 * 제작 규칙 · 한도 · 가동률은 같다 — 플래그가 가르는 것이 그 하나여야 두 셈의 차이가 그것만 보인다(계획서 §4).
 *
 * 한 걸음은 셋이다 — ① 벨트가 움직인다 ② 인서터가 옮긴다 ③ 머신이 제작한다.
 *
 *  벨트    칸마다 레인 하나에 넷까지(게임 — 벨트 한 칸에 레인마다 물건 넷 · 물건 사이 1/4 칸). 하류부터 상류로 차례로 옮겨서,
 *          꽉 찬 줄의 빈자리가 한 걸음 안에 꼬리(가장 상류)까지 올라간다 — 정체된 벨트에서 상류 투입이 이긴다(게임 판 C 위).
 *          한 칸으로 들어오는 레인이 여럿이면 그래프의 유입 차례(뒤 먼저 · 옆 다음)로 빈자리를 준다.
 *          인서터는 지나가는 빈틈에만 놓는다(게임 사실 — 틈이 올 때까지 기다린다 · wiki *Inserters* · 사용자 2026-11-06).
 *    양    레인 노드마다 담긴 양. 한 걸음에 *담긴 양 × 속도(칸/걸음)* 만큼 하류로 가되 하류 칸의 빈자리까지. 인서터가 놓는 양은
 *          그 칸의 빈자리이면서 *레인 운반량 − 이 걸음에 그 칸으로 들어온 양* 까지(칸의 빈자리만 보면 빠른 팔이 레인 운반량보다 많이 싣는다).
 *          **땅속 구간** — 지하벨트 입구와 출구 사이 땅속 칸마다 곧은 벨트 한 칸과 같은 레인 둘을 끼운다(계획 `움직임.md` §2.1 · 사용자 2026-11-06 —
 *          땅속에도 물건이 올라가는 자리가 있다는 것만 · 정확한 수는 게임 확인 전). 그래프(지금 검사와 같은 것)는 바꾸지 않는다 — 길이는 시간의 일이다.
 *    낱개  레인 노드마다 물건의 자리(칸 안에서 0 ~ 1 · 물건의 가운데). 한 걸음에 속도만큼 가되 앞 물건과 1/4 칸 밑으로 붙지 않는다.
 *          벨트 끝(하류가 없는 칸)에서는 맨 앞 물건이 칸 끝에서 1/8 칸 앞에 선다 — 칸 하나에 넷. 인서터는 칸 가운데에 놓고,
 *          그 칸의 어느 물건과도 1/4 칸 밑으로 붙지 않을 때만 놓는다 — 틈의 크기를 *물건 하나가 설 자리* 로 놓은 것(물건 사이 1/4 칸에서).
 *  인서터  초당 운반량까지(지금 검사와 같은 저울 · 팔 동작은 안 본다 — 사용자 2026-11-05). **집은 것을 놓을 때까지 들고 있고, 손이 빌 때만
 *          다시 집는다**(사용자 2026-11-05 — 게임의 팔은 집은 물건을 들고 틈을 기다리는 동안 다음 것을 안 집는다). 손에 드는 양은 물건 하나 —
 *          운반량이 한 걸음에 하나를 넘는 팔(시험 키트의 100/s)이면 한 걸음 몫이다. 집는 몫은 걸음마다 운반량 ÷ 60 씩 쌓이고 손 크기에서 멈춘다.
 *          손을 들지 않으면 걸음마다 *지금 놓을 수 있는 만큼* 만 집어, 빈틈이 많은 쪽 팔이 머신의 몫을 더 가져갔다(1 단계 — U11 배치 1 에서 3.2 · 5.8).
 *          머신 · 상자에 넣는 팔은 받는 쪽이 받을 때만 집고, 벨트에 놓는 팔은 집어 들고 틈을 기다린다.
 *          걸음마다 팔을 보는 차례는 **마지막으로 집은 지 오래된 팔부터**, 같으면 씨앗을 정한 난수로 — 같은 머신의 팔 여럿이 하나씩 번갈아 가져간다
 *          (게임 — 팔들이 차례 없이 하나씩 가져가고 혼자 몰아 가는 팔이 없다 · 사용자 2026-11-04). 차례를 돌리기만 하면 이웃한 두 팔이 거의 늘 같은 순서가 되고,
 *          난수로만 섞으면 한 창(60 초) 안에서도 몇 % 씩 쏠린다(판 A 위 0.70 · 0.80). 벨트에서는 가까운 레인부터 집는다(게임 — wiki *Inserters*).
 *  머신    재료 한 벌이 다 있고 제작 칸이 비었으면 제작을 시작한다. 끝나면 산출이 제작 칸에 들고, 출력이 산출의 두 배를 넘지 않게 옮겨질 때
 *          비운다 — 안 비면 *출력 가득 참*. 재료는 넣기 한도까지만 받고, 출력이 산출의 두 배 이상이면 받지 않는다([insertLimit]).
 *
 * 유체는 시간으로 셈하지 않는다 — 유체 재료는 늘 있고 유체 산출은 늘 빠진다고 놓는다(계획서 §3).
 */

import { dirVec } from './gamedata';
import { buildFlowGraph, type ArmNode, type FlowGraph, type LaneNode } from './graph';
import type { FlowCtx, LaneSide, MachineState, UnknownReason } from './types';

export const TICKS_PER_SECOND = 60;
const DT = 1 / TICKS_PER_SECOND;
/** 벨트 한 칸에 레인마다 물건 넷 — 게임 사실(wiki *Transport belts/Physics* — 곧은 벨트 · 벨트 종류와 상관없다) */
export const LANE_SLOTS = 4;
/** 물건 사이(칸) — 낱개 */
const GAP = 1 / LANE_SLOTS;
/** 인서터가 벨트에 놓는 자리 — 칸 가운데 */
const DROP_AT = 0.5;
/** 보통 품질 기본 인서터의 한 번 휘두름(초) — 재료 넣기 한도의 바탕(wiki *Inserters* — Insertion limits) */
const SWING_SECONDS = 1.166;
/** 출력 칸은 산출의 몇 벌까지 받나 · 출력이 이만큼이면 재료를 안 받는다(포럼 · 개발자 답 — 1.1 때 글이라 2.0 에서 확인 전) */
const OUTPUT_CRAFTS = 2;
/** 100% 로 보는 문턱 — 시간 평균이라 지금 검사(1 − 1e-6)보다 느슨하다 */
export const SIM_FULL_U = 0.999;
/** 운반량을 모르는 팔(저울 없음)의 운반량 — 무한을 무한에 옮기지 않게 */
const UNKNOWN_CAP = 1e4;
const EPS = 1e-9;

/** 담는 단위 — `amount` 양(소수) · `items` 낱개(정수) */
export type SimUnit = 'amount' | 'items';

export interface SimOptions {
  /** 담는 단위(플래그). 기본 `amount` */
  unit?: SimUnit;
  /** 가동률을 재는 창(초). 기본 60 */
  window?: number;
  /** 이만큼 지나도 안 자리 잡으면 멈춘다(초). 기본 600 */
  maxSeconds?: number;
  /** 앞 창과 견줘 머신마다 가동률이 이만큼 안에서 움직이면 자리 잡았다. 기본 0.002 */
  tolerance?: number;
}

/**
 * 재료 하나의 넣기 한도 — 한 벌 + 1.166 초 동안 제작할 수 있는 벌 수(올림), 적어도 두 벌 · 많아야 백 벌(게임 — wiki *Inserters* Insertion limits).
 * 사용자가 말한 *재료가 적절히 소진되었다고 판단하는 로직* 이 이것이다 — 한도 밑으로 내려가면 그 머신에 넣는 팔이 다 넣기 시작한다.
 */
export function insertLimit(perCraft: number, craftSeconds: number): number {
  const crafts = Math.min(100, Math.max(2, 1 + Math.ceil(SWING_SECONDS / craftSeconds - EPS)));
  return perCraft * crafts;
}

export interface SimMachineResult {
  x: number;
  y: number;
  w: number;
  h: number;
  entityName: string | null;
  recipe: string | null;
  state: MachineState;
  /** 마지막 창의 가동률 — 제작한 시간 ÷ 창. 율을 모르면 NaN */
  u: number;
  /** 마지막 창에서 *출력 가득 참* 으로 선 몫(0..1) */
  outputFull: number;
  /** 마지막 창에서 재료가 없어 선 몫(0..1) */
  starved: number;
  /** 창마다의 가동률 — 처음 돌기 시작한 뒤 쌓이는 과정 */
  timeline: number[];
  craftsPerSec: number;
  unknown: UnknownReason[];
  /** 유체를 쓰거나 낸다 — 유체는 늘 있다고 놓은 판정이다 */
  assumedFluid: boolean;
}

export interface SimChestResult {
  x: number;
  y: number;
  /** 마지막 창에서 이 상자가 받은 양(/s) — 품목마다 */
  received: { item: string; rate: number }[];
}

export interface SimResult {
  unit: SimUnit;
  /** 셈한 시간(초) */
  seconds: number;
  window: number;
  /** 앞 창과 견줘 모든 머신의 가동률이 안 움직였다 — 아니면 `seconds` 에서 멈춘 값이다 */
  settled: boolean;
  /** origin 좌표 순(y, x) */
  machines: SimMachineResult[];
  /** 받는 상자(회수 · 중계) — 받은 것이 있는 것만 */
  chests: SimChestResult[];
  summary: { total: number; full: number; short: number; unknown: number };
}

/** 머신의 이 걸음 상태(화면이 읽는다) — `none` 은 율을 몰라 셈하지 않는 머신 */
export type SimMachineStatus = 'work' | 'outputFull' | 'starved' | 'none';

export interface MachineSim {
  known: boolean;
  craftSeconds: number;
  /** 재료 — 품목 번호 · 한 벌 · 넣기 한도 */
  ing: { i: number; per: number; limit: number }[];
  /** 산출 — 품목 번호 · 한 벌 */
  prod: { i: number; per: number }[];
  inputs: Float64Array;
  outputs: Float64Array;
  /** 제작 칸에 든 것(끝난 제작 한 벌) — 출력으로 못 옮기면 *출력 가득 참* */
  holding: boolean;
  crafting: boolean;
  progress: number;
  active: number;
  outFull: number;
  starved: number;
  timeline: number[];
  lastU: number;
  /** 이 걸음이 끝났을 때의 상태 — 보는 칸(셈은 읽지 않는다) */
  status: SimMachineStatus;
}

/** 진행 방향 d(0 · 4 · 8 · 12)의 오른쪽(그리드는 y 가 아래로) — graph 의 것과 같다 */
function nearLaneOf(belt: { x: number; y: number; dir: number }, arm: { x: number; y: number }): LaneSide | null {
  const v = belt.dir === 0 ? { x: 0, y: -1 } : belt.dir === 4 ? { x: 1, y: 0 } : belt.dir === 8 ? { x: 0, y: 1 } : { x: -1, y: 0 };
  const r = { x: -v.y, y: v.x };
  const dx = Math.sign(arm.x - belt.x), dy = Math.sign(arm.y - belt.y);
  if (dx === r.x && dy === r.y) return 'right';
  if (dx === -r.x && dy === -r.y) return 'left';
  return null;
}

/**
 * 시간을 따라 셈하는 상태 하나 — `step()` 이 한 걸음. 화면의 움직임(계획서 3 단계)도 이것을 한 걸음씩 부른다.
 */
export class FlowSim {
  readonly g: FlowGraph;
  readonly unit: SimUnit;
  readonly items: string[] = [];
  /**
   * 시간 셈의 레인 — 앞 `g.lanes.length` 개는 그래프의 레인 그대로(번호도 같다), 그 뒤는 땅속 레인. 땅속 레인의 `cell` 은 입구 칸이다
   * (한 레인으로 들어오는 차례를 셀 때 출구 칸이 입구 칸을 *뒤* 로 알아보게).
   */
  readonly lanes: LaneNode[];
  /** 땅속 레인의 자리 — `lanes[g.lanes.length + h]` 가 `tunnel[h]` 칸의 그 레인이다. 방향은 입구의 방향 */
  readonly tunnel: { x: number; y: number; dir: number; side: LaneSide }[] = [];
  private readonly itemIdx = new Map<string, number>();
  /** 양 — 레인 × 품목의 담긴 양 */
  readonly lane: Float64Array;
  /** 레인마다 담긴 양의 합(낱개면 물건 수) */
  readonly laneTotal: Float64Array;
  /** 보는 칸 — 이 걸음에 벨트가 이 레인의 물건을 옮겼나(칸 안에서 나아갔거나 · 넘어갔거나 · 넘어왔다). 인서터가 놓고 집은 것은 안 센다 */
  readonly laneMoved: Uint8Array;
  /** 낱개 — 레인마다 물건의 자리(앞에서부터 · 칸 안 0 ~ 1)와 품목 번호 */
  readonly lanePos: number[][];
  readonly laneItem: number[][];
  private readonly laneSpeed: Float64Array;
  /** 양 — 레인마다 이 걸음에 들어온 양(상류에서 옮겨 온 것 + 인서터가 놓은 것) */
  private readonly laneIn: Float64Array;
  /** 벨트를 옮기는 차례 — 하류부터, 한 레인으로 들어오는 것은 유입 차례대로 */
  private readonly laneOrder: number[];
  /** 팔마다 한 걸음에 쌓이는 집는 몫 · 손 크기 · 쌓인 몫 · 손에 든 품목(없으면 −1)과 양 */
  private readonly armTick: Float64Array;
  private readonly armHandCap: Float64Array;
  private readonly armBudget: Float64Array;
  readonly armHandItem: Int32Array;
  readonly armHand: Float64Array;
  /** 보는 칸 — 이 걸음에 팔이 놓은 양 */
  readonly armMoved: Float64Array;
  /** 팔이 벨트에서 집을 때 먼저 보는 레인(가까운 레인) */
  private readonly armNearLane: Int32Array;
  /** 팔을 보는 차례 — 걸음마다 섞고, 마지막으로 집은 지 오래된 팔부터 */
  private readonly armOrder: number[];
  private readonly armLastPick: Float64Array;
  readonly machines: MachineSim[];
  /** 상자 × 품목 — 중계 상자에 든 양(움직임이 읽는다) */
  readonly chestStock: Float64Array;
  /** 상자 × 품목 — 이 창에서 받은 양 */
  private readonly chestGot: Float64Array;
  private lastChestGot: Float64Array;
  private tick = 0;
  private readonly windowTicks: number;
  private readonly opts: SimOptions;
  /** 마지막으로 닫은 창에서 머신마다 *출력 가득 참* · 재료 없음으로 선 몫 */
  private lastOutFull: number[] = [];
  private lastStarved: number[] = [];
  private seed = 0x9e3779b9;

  constructor(grid: Parameters<typeof buildFlowGraph>[0], ctx: FlowCtx, opts: SimOptions = {}) {
    this.opts = opts;
    this.unit = opts.unit ?? 'amount';
    const g = this.g = buildFlowGraph(grid, ctx);
    // 품목 번호 — 머신의 재료 · 산출, 상자의 공급 · 회수
    for (const m of g.machines) {
      const r = m.rates;
      if (!r) continue;
      for (const it of [...r.needs.keys(), ...r.makes.keys(), ...r.unknownYield]) this.idx(it);
    }
    for (const c of g.chests) for (const it of [...c.role.supply, ...c.role.sinkItems]) this.idx(it);
    const I = this.items.length;
    this.lanes = this.withTunnels();
    const L = this.lanes.length;
    this.lane = new Float64Array(this.unit === 'amount' ? L * I : 0);
    this.laneTotal = new Float64Array(L);
    this.laneMoved = new Uint8Array(L);
    this.lanePos = this.lanes.map(() => []);
    this.laneItem = this.lanes.map(() => []);
    this.laneSpeed = new Float64Array(L);
    this.laneIn = new Float64Array(L);
    for (let l = 0; l < L; l++) {
      const cap = this.lanes[l].cap; // 레인 하나의 운반량(/s) = 속도(칸/s) × 4
      this.laneSpeed[l] = Number.isFinite(cap) ? Math.min(1, cap / (LANE_SLOTS * TICKS_PER_SECOND)) : 1;
    }
    this.laneOrder = this.orderLanes();
    const A = g.arms.length;
    this.armTick = new Float64Array(A);
    this.armHandCap = new Float64Array(A);
    this.armBudget = new Float64Array(A);
    this.armHandItem = new Int32Array(A).fill(-1);
    this.armHand = new Float64Array(A);
    this.armMoved = new Float64Array(A);
    this.armNearLane = new Int32Array(A).fill(-1);
    g.arms.forEach((a, k) => {
      const perTick = Math.min(a.cap, UNKNOWN_CAP) * DT;
      this.armTick[k] = perTick;
      this.armHandCap[k] = Math.max(1, perTick); // 물건 하나 — 한 걸음에 하나를 넘는 팔이면 한 걸음 몫
      if (a.from.kind !== 'belt') return;
      const b = g.belts[a.from.cell];
      const near = nearLaneOf(b, a);
      this.armNearLane[k] = b.lanes[near === 'right' ? 1 : 0];
    });
    this.armOrder = [...g.arms.keys()];
    this.armLastPick = new Float64Array(A).fill(-1);
    this.machines = g.machines.map((m) => this.machineSim(m.rates));
    this.chestStock = new Float64Array(g.chests.length * I);
    this.chestGot = new Float64Array(g.chests.length * I);
    this.lastChestGot = new Float64Array(g.chests.length * I);
    this.windowTicks = Math.max(1, Math.round((opts.window ?? 60) * TICKS_PER_SECOND));
  }

  /**
   * 그래프의 레인에 땅속 레인을 끼운다 — 하류 칸이 붙어 있지 않은 레인이 지하 입구다(다른 이음은 다 이웃 칸이다).
   * 그 사이 칸마다 레인 하나를 같은 운반량으로 놓아 입구 → 땅속 칸들 → 출구로 잇는다. 레인은 그대로다(왼쪽은 왼쪽).
   */
  private withTunnels(): LaneNode[] {
    const { lanes, belts } = this.g;
    const out = lanes.map((ln) => ({ ...ln }));
    lanes.forEach((ln, u) => {
      if (ln.next < 0) return;
      const a = belts[ln.cell], b = belts[lanes[ln.next].cell];
      const gap = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) - 1;
      if (gap <= 0) return;
      const v = dirVec(a.dir);
      let prev = u;
      for (let k = 1; k <= gap; k++) {
        out[prev].next = out.length;
        prev = out.length;
        out.push({ cell: ln.cell, side: ln.side, cap: ln.cap, capKnown: ln.capKnown, next: -1 });
        this.tunnel.push({ x: a.x + v.x * k, y: a.y + v.y * k, dir: a.dir, side: ln.side });
      }
      out[prev].next = ln.next;
    });
    return out;
  }

  private idx(item: string): number {
    let i = this.itemIdx.get(item);
    if (i === undefined) { i = this.items.length; this.items.push(item); this.itemIdx.set(item, i); }
    return i;
  }

  /** 낱개면 내림 — 팔은 물건을 쪼개 옮기지 않는다 */
  private whole(x: number): number {
    return this.unit === 'items' ? Math.floor(x + EPS) : x;
  }

  private machineSim(r: FlowGraph['machines'][number]['rates']): MachineSim {
    const I = this.items.length;
    const base = {
      inputs: new Float64Array(I), outputs: new Float64Array(I), holding: false, crafting: false, progress: 0,
      active: 0, outFull: 0, starved: 0, timeline: [] as number[], lastU: NaN, status: 'none' as SimMachineStatus,
    };
    if (!r || !(r.craftsPerSec > 0)) return { known: false, craftSeconds: Infinity, ing: [], prod: [], ...base };
    const craftSeconds = 1 / r.craftsPerSec;
    // 한 벌 = 정격(/s) ÷ 제작 수(/s). 수율을 모르는 산출은 한 벌에 하나로 놓는다(낙관 — 지금 검사도 흐름에는 싣는다)
    const ing = [...r.needs].map(([it, rate]) => {
      const per = rate / r.craftsPerSec;
      return { i: this.itemIdx.get(it)!, per, limit: insertLimit(per, craftSeconds) };
    });
    const prod = [
      ...[...r.makes].map(([it, rate]) => ({ i: this.itemIdx.get(it)!, per: rate / r.craftsPerSec })),
      ...[...r.unknownYield].map((it) => ({ i: this.itemIdx.get(it)!, per: 1 })),
    ];
    return { known: true, craftSeconds, ing, prod, ...base };
  }

  /** 하류부터 상류로 — 뿌리(하류가 없는 레인)에서 거슬러 올라가는 너비 우선. 고리는 아무 데서나 끊는다 */
  private orderLanes(): number[] {
    const { belts } = this.g, lanes = this.lanes;
    const up: number[][] = lanes.map(() => []);
    lanes.forEach((ln, u) => { if (ln.next >= 0) up[ln.next].push(u); });
    // 한 레인으로 들어오는 것 — 그 칸의 유입 차례(뒤 → 왼 옆 → 오른 옆), 같은 칸이면 왼 레인 먼저
    const rank = (u: number, v: number) => {
      const into = belts[lanes[v].cell].inflows.findIndex((f) => f.cell === lanes[u].cell);
      return (into < 0 ? 99 : into) * 2 + (lanes[u].side === 'left' ? 0 : 1);
    };
    up.forEach((list, v) => list.sort((a, b) => rank(a, v) - rank(b, v)));
    const order: number[] = [];
    const seen = new Uint8Array(lanes.length);
    const bfs = (start: number) => {
      const q = [start];
      seen[start] = 1;
      for (let h = 0; h < q.length; h++) {
        const v = q[h];
        order.push(v);
        for (const u of up[v]) if (!seen[u]) { seen[u] = 1; q.push(u); }
      }
    };
    lanes.forEach((ln, l) => { if (ln.next < 0 && !seen[l]) bfs(l); });
    lanes.forEach((_, l) => { if (!seen[l]) bfs(l); });
    return order;
  }

  /** 지금까지 셈한 시간(초) */
  get seconds(): number { return this.tick / TICKS_PER_SECOND; }

  /** 한 걸음 — 벨트 → 인서터 → 머신. 창이 끝나면 머신마다 가동률을 적는다 */
  step(): void {
    this.laneMoved.fill(0);
    if (this.unit === 'items') this.moveItems(); else this.moveAmounts();
    this.moveArms();
    for (const m of this.machines) {
      this.craft(m);
      m.status = !m.known ? 'none' : m.crafting ? 'work' : this.blockedByOutput(m) ? 'outputFull' : 'starved';
    }
    this.tick++;
    if (this.tick % this.windowTicks === 0) this.closeWindow();
  }

  // ── ① 벨트 ────────────────────────────────────────────────────────────────

  private moveAmounts(): void {
    const I = this.items.length, lanes = this.lanes, q = this.lane, tot = this.laneTotal;
    this.laneIn.fill(0);
    for (const u of this.laneOrder) {
      const v = lanes[u].next;
      if (v < 0 || tot[u] <= EPS) continue;
      const out = Math.min(tot[u] * this.laneSpeed[u], LANE_SLOTS - tot[v]);
      if (out <= EPS) continue;
      const f = out / tot[u];
      for (let i = 0; i < I; i++) {
        const d = q[u * I + i] * f;
        if (d === 0) continue;
        q[u * I + i] -= d;
        q[v * I + i] += d;
      }
      tot[u] -= out;
      tot[v] += out;
      this.laneIn[v] += out;
      this.laneMoved[u] = 1;
      this.laneMoved[v] = 1;
    }
  }

  private moveItems(): void {
    const lanes = this.lanes;
    for (const u of this.laneOrder) {
      const pos = this.lanePos[u];
      if (pos.length === 0) continue;
      const its = this.laneItem[u], s = this.laneSpeed[u], v = lanes[u].next;
      for (let j = 0; j < pos.length; j++) {
        let limit: number;
        if (j > 0) limit = pos[j - 1] - GAP;
        else if (v < 0) limit = 1 - GAP / 2; // 벨트 끝 — 맨 앞 물건이 칸 끝에서 1/8 칸 앞에 선다
        else {
          const pv = this.lanePos[v];
          limit = pv.length ? 1 + pv[pv.length - 1] - GAP : Infinity;
        }
        const np = Math.min(pos[j] + s, limit);
        if (np > pos[j]) { pos[j] = np; this.laneMoved[u] = 1; }
      }
      // 칸을 넘은 물건은 다음 칸의 맨 뒤로 — 위의 한계 덕에 그 칸의 맨 뒤 물건보다 1/4 칸 뒤다
      while (v >= 0 && pos.length && pos[0] >= 1 - EPS) {
        this.lanePos[v].push(pos.shift()! - 1);
        this.laneItem[v].push(its.shift()!);
        this.laneTotal[u]--;
        this.laneTotal[v]++;
        this.laneMoved[v] = 1;
      }
    }
  }

  // ── ② 인서터 ──────────────────────────────────────────────────────────────

  private moveArms(): void {
    const o = this.armOrder, last = this.armLastPick;
    for (let j = o.length - 1; j > 0; j--) {
      const r = Math.floor(this.random() * (j + 1));
      const t = o[j]; o[j] = o[r]; o[r] = t;
    }
    o.sort((x, y) => last[x] - last[y]); // 안정 정렬 — 같으면 섞인 차례
    this.armMoved.fill(0);
    for (const k of o) this.armStep(k);
  }

  /** mulberry32 — 씨앗이 같으면 같은 차례 */
  private random(): number {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** 들고 있던 것을 놓고, 손이 비면 집어서 또 놓는다 */
  private armStep(k: number): void {
    this.armBudget[k] = Math.min(this.armHandCap[k], this.armBudget[k] + this.armTick[k]);
    this.dropHand(k);
    if (this.armHand[k] > EPS) return;
    this.armHandItem[k] = -1;
    this.pickHand(k);
    this.dropHand(k);
  }

  private pickHand(k: number): void {
    const a = this.g.arms[k];
    for (const i of this.offered(k)) {
      // 머신 · 상자에 넣는 팔은 받는 쪽이 받는 만큼만 집는다. 벨트에 놓는 팔은 집어 들고 틈을 기다린다
      const room = a.to.kind === 'belt' ? Infinity : this.accepts(a, i);
      const amt = this.whole(Math.min(this.armBudget[k], this.armHandCap[k], this.available(k, i), room));
      if (amt <= EPS) continue;
      this.take(k, i, amt);
      this.armHandItem[k] = i;
      this.armHand[k] = amt;
      this.armBudget[k] -= amt;
      this.armLastPick[k] = this.tick;
      return;
    }
  }

  private dropHand(k: number): void {
    const i = this.armHandItem[k];
    if (i < 0 || this.armHand[k] <= EPS) return;
    const a = this.g.arms[k];
    const amt = this.whole(Math.min(this.armHand[k], this.accepts(a, i)));
    if (amt <= EPS) return;
    this.give(a, i, amt);
    this.armHand[k] -= amt;
    this.armMoved[k] += amt;
  }

  /** 팔의 집는 쪽이 내놓는 품목 — 머신에 넣으면 한도에서 가장 먼 재료부터 */
  private offered(k: number): number[] {
    const a = this.g.arms[k], I = this.items.length;
    let list: number[];
    if (a.from.kind === 'machine') {
      const m = this.machines[a.from.m];
      list = m.prod.filter((p) => m.outputs[p.i] > EPS).map((p) => p.i);
    } else if (a.from.kind === 'chest') {
      const c = a.from.c, role = this.g.chests[c].role;
      list = [...role.supply].map((it) => this.itemIdx.get(it)!);
      for (let i = 0; i < I; i++) if (this.chestStock[c * I + i] > EPS && !list.includes(i)) list.push(i);
    } else if (a.from.kind === 'belt') {
      const [l0, l1] = this.g.belts[a.from.cell].lanes;
      list = [];
      if (this.unit === 'items') {
        for (const i of [...this.laneItem[l0], ...this.laneItem[l1]]) if (!list.includes(i)) list.push(i);
      } else {
        for (let i = 0; i < I; i++) if (this.lane[l0 * I + i] + this.lane[l1 * I + i] > EPS) list.push(i);
      }
    } else return [];
    if (a.to.kind === 'machine') {
      const m = this.machines[a.to.m];
      const fill = (i: number) => { const g = m.ing.find((x) => x.i === i); return g ? m.inputs[i] / g.limit : Infinity; };
      list.sort((x, y) => fill(x) - fill(y));
    }
    return list;
  }

  private available(k: number, i: number): number {
    const a = this.g.arms[k], I = this.items.length;
    if (a.from.kind === 'machine') return this.machines[a.from.m].outputs[i];
    if (a.from.kind === 'chest') {
      const c = a.from.c;
      return this.g.chests[c].role.supply.has(this.items[i]) ? Infinity : this.chestStock[c * I + i];
    }
    if (a.from.kind === 'belt') {
      const [l0, l1] = this.g.belts[a.from.cell].lanes;
      if (this.unit === 'items') return this.count(l0, i) + this.count(l1, i);
      return this.lane[l0 * I + i] + this.lane[l1 * I + i];
    }
    return 0;
  }

  private count(l: number, i: number): number {
    let n = 0;
    for (const x of this.laneItem[l]) if (x === i) n++;
    return n;
  }

  /** 놓는 쪽이 이 품목을 지금 얼마나 받나 */
  private accepts(a: ArmNode, i: number): number {
    const to = a.to;
    if (to.kind === 'belt') {
      const d = a.dropLane;
      if (d < 0) return 0;
      if (this.unit === 'items') return this.lanePos[d].every((p) => Math.abs(p - DROP_AT) >= GAP - EPS) ? 1 : 0;
      const pass = LANE_SLOTS * this.laneSpeed[d] - this.laneIn[d]; // 이 걸음에 그 자리를 지나갈 수 있는 몫
      return Math.max(0, Math.min(LANE_SLOTS - this.laneTotal[d], pass));
    }
    if (to.kind === 'machine') {
      const m = this.machines[to.m];
      if (!m.known) return 0;
      const g = m.ing.find((x) => x.i === i);
      if (!g) return 0;
      // 출력이 산출의 두 배 이상이면 재료를 안 받는다
      if (m.prod.some((p) => m.outputs[p.i] >= OUTPUT_CRAFTS * p.per - EPS)) return 0;
      const room = g.limit - m.inputs[i];
      return this.unit === 'items' ? Math.max(0, Math.ceil(room - EPS)) : Math.max(0, room);
    }
    if (to.kind === 'chest') {
      const role = this.g.chests[to.c].role;
      return role.sinkAll || role.sinkItems.has(this.items[i]) || role.relay ? Infinity : 0;
    }
    return 0;
  }

  private take(k: number, i: number, amt: number): void {
    const a = this.g.arms[k], I = this.items.length;
    if (a.from.kind === 'machine') { this.machines[a.from.m].outputs[i] -= amt; return; }
    if (a.from.kind === 'chest') {
      if (!this.g.chests[a.from.c].role.supply.has(this.items[i])) this.chestStock[a.from.c * I + i] -= amt;
      return;
    }
    if (a.from.kind !== 'belt') return;
    const [l0, l1] = this.g.belts[a.from.cell].lanes;
    const near = this.armNearLane[k] >= 0 ? this.armNearLane[k] : l0;
    let left = amt;
    for (const l of near === l0 ? [l0, l1] : [l1, l0]) {
      if (this.unit === 'items') {
        // 그 품목의 맨 앞 물건부터
        const its = this.laneItem[l];
        for (let j = 0; j < its.length && left > EPS;) {
          if (its[j] !== i) { j++; continue; }
          its.splice(j, 1);
          this.lanePos[l].splice(j, 1);
          this.laneTotal[l]--;
          left--;
        }
      } else {
        const d = Math.min(left, this.lane[l * I + i]);
        this.lane[l * I + i] -= d;
        this.laneTotal[l] -= d;
        left -= d;
      }
      if (left <= EPS) break;
    }
  }

  private give(a: ArmNode, i: number, amt: number): void {
    const I = this.items.length, to = a.to;
    if (to.kind === 'belt') {
      const d = a.dropLane;
      if (this.unit === 'items') {
        // 칸 가운데에 하나 — 앞에서부터 자리 순을 지킨다
        const pos = this.lanePos[d];
        let j = 0;
        while (j < pos.length && pos[j] > DROP_AT) j++;
        pos.splice(j, 0, DROP_AT);
        this.laneItem[d].splice(j, 0, i);
        this.laneTotal[d]++;
        return;
      }
      this.lane[d * I + i] += amt;
      this.laneTotal[d] += amt;
      this.laneIn[d] += amt;
      return;
    }
    if (to.kind === 'machine') { this.machines[to.m].inputs[i] += amt; return; }
    if (to.kind === 'chest') {
      const c = to.c, role = this.g.chests[c].role;
      this.chestGot[c * I + i] += amt;
      if (!(role.sinkAll || role.sinkItems.has(this.items[i]))) this.chestStock[c * I + i] += amt;
    }
  }

  // ── ③ 머신 ────────────────────────────────────────────────────────────────

  private craft(m: MachineSim): void {
    if (!m.known) return;
    if (!m.crafting) {
      this.release(m);
      if (!this.begin(m)) { if (this.blockedByOutput(m)) m.outFull += DT; else m.starved += DT; return; }
      m.progress = 0;
    }
    m.progress += DT;
    m.active += DT;
    while (m.progress >= m.craftSeconds - EPS) {
      const extra = m.progress - m.craftSeconds;
      m.crafting = false;
      m.holding = true; // 산출은 제작 칸에 — 출력으로 옮기기는 release
      this.release(m);
      if (this.begin(m)) { m.progress = Math.max(0, extra); continue; }
      // 다음 제작을 못 시작했다 — 남은 몫은 쉰 시간이다
      m.active -= Math.max(0, extra);
      if (this.blockedByOutput(m)) m.outFull += Math.max(0, extra); else m.starved += Math.max(0, extra);
      m.progress = 0;
      break;
    }
  }

  /**
   * 쉬는 까닭이 출력인가 — 제작 칸이 안 비었거나, 출력이 산출의 두 배라 재료를 못 받는다. 뒤의 것도 *출력 가득 참* 으로 센다 —
   * 재료가 없는 것은 출력이 막아서다(게임 판 C 위의 출구 쪽 머신 — 사용자가 본 것은 *출력 가득 참*).
   */
  private blockedByOutput(m: MachineSim): boolean {
    return m.holding || m.prod.some((p) => m.outputs[p.i] >= OUTPUT_CRAFTS * p.per - EPS);
  }

  /** 제작 칸을 출력으로 — 출력이 산출의 두 배를 넘지 않을 때만 다 옮긴다 */
  private release(m: MachineSim): void {
    if (!m.holding) return;
    if (m.prod.some((p) => m.outputs[p.i] + p.per > OUTPUT_CRAFTS * p.per + EPS)) return;
    for (const p of m.prod) m.outputs[p.i] += p.per;
    m.holding = false;
  }

  /** 재료 한 벌이 다 있고 제작 칸이 비었으면 시작한다 */
  private begin(m: MachineSim): boolean {
    if (m.holding) return false;
    if (m.ing.some((g) => m.inputs[g.i] < g.per - EPS)) return false;
    for (const g of m.ing) m.inputs[g.i] = Math.max(0, m.inputs[g.i] - g.per);
    m.crafting = true;
    return true;
  }

  // ── 창 ───────────────────────────────────────────────────────────────────

  private closeWindow(): void {
    const W = this.windowTicks / TICKS_PER_SECOND;
    for (const m of this.machines) {
      if (!m.known) continue;
      m.lastU = m.active / W;
      m.timeline.push(m.lastU);
      m.active = 0;
    }
    this.lastChestGot = this.chestGot.slice();
    this.chestGot.fill(0);
    this.lastOutFull = this.machines.map((m) => m.outFull / W);
    this.lastStarved = this.machines.map((m) => m.starved / W);
    for (const m of this.machines) { m.outFull = 0; m.starved = 0; }
  }

  /** 앞 창과 견줘 모든 머신의 가동률이 `tolerance` 안에서 움직였나 */
  settled(): boolean {
    const tol = this.opts.tolerance ?? 0.002;
    return this.machines.every((m) => {
      if (!m.known) return true;
      const t = m.timeline;
      return t.length >= 2 && Math.abs(t[t.length - 1] - t[t.length - 2]) <= tol;
    });
  }

  /** 마지막으로 닫은 창의 결과 */
  result(): SimResult {
    const W = this.windowTicks / TICKS_PER_SECOND, I = this.items.length, g = this.g;
    const machines: SimMachineResult[] = g.machines.map((node, k) => {
      const m = this.machines[k];
      const r = node.rates;
      const unknown: UnknownReason[] = node.unknownKind ? [node.unknownKind] : [...(r?.reasons ?? [])];
      const u = m.known ? m.lastU : NaN;
      const state: MachineState = !m.known || Number.isNaN(u) ? 'unknown' : u >= SIM_FULL_U ? 'full' : 'short';
      return {
        x: node.x, y: node.y, w: node.w, h: node.h, entityName: node.cell.entityName, recipe: node.cell.recipe ?? null,
        state, u, outputFull: this.lastOutFull[k] ?? 0, starved: this.lastStarved[k] ?? 0,
        timeline: [...m.timeline], craftsPerSec: r?.craftsPerSec ?? NaN, unknown,
        assumedFluid: !!r && (r.fluidIngredients.length > 0 || r.fluidProducts.length > 0),
      };
    });
    machines.sort((a, b) => a.y - b.y || a.x - b.x);
    const chests: SimChestResult[] = [];
    g.chests.forEach((c, ci) => {
      const received: SimChestResult['received'] = [];
      for (let i = 0; i < I; i++) {
        const got = this.lastChestGot[ci * I + i];
        if (got > EPS) received.push({ item: this.items[i], rate: got / W });
      }
      if (received.length) chests.push({ x: c.x, y: c.y, received });
    });
    chests.sort((a, b) => a.y - b.y || a.x - b.x);
    const summary = { total: machines.length, full: 0, short: 0, unknown: 0 };
    for (const v of machines) summary[v.state]++;
    return { unit: this.unit, seconds: this.seconds, window: W, settled: this.settled(), machines, chests, summary };
  }
}

/** 그리드를 자리 잡을 때까지(또는 `maxSeconds` 까지) 셈한 결과 */
export function simulateLayout(grid: Parameters<typeof buildFlowGraph>[0], ctx: FlowCtx, opts: SimOptions = {}): SimResult {
  const sim = new FlowSim(grid, ctx, opts);
  const maxTicks = Math.round((opts.maxSeconds ?? 600) * TICKS_PER_SECOND);
  const windowTicks = Math.max(1, Math.round((opts.window ?? 60) * TICKS_PER_SECOND));
  for (let t = 1; t <= maxTicks; t++) {
    sim.step();
    if (t % windowTicks === 0 && sim.settled()) break;
  }
  return sim.result();
}
