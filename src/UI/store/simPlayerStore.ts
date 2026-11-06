/**
 * 움직임(애니메이션)의 조작 — 계획 `tempPlanDocs/가동률-검사-시간-흐름/움직임.md`.
 *
 * 움직임은 시간 셈([FlowSim](../../analysis/flow/simulate.ts))을 앱 안에서 한 걸음씩 돌리고 그 상태를 캔버스에 그린다.
 * 칩의 *셈하기* 숫자(`simulateLayout`)와 같은 클래스 · 같은 옵션 · 같은 씨앗이라, 같은 초에 가면 같은 상태다(움직임.md §4).
 *
 * **셈 상태는 스토어 밖(`player`)에 둔다.** 걸음마다 바뀌는 큰 상태를 React 가 구독하지 않게 — 스토어는 조작 줄이 보일 것
 * (열림 · 재생 · 빠르기 · 지금 걸음)만 든다. 걸음을 돌리고 그리는 것은 캔버스의 프레임(`pixi-manager` 의 ticker)이 `advanceFrame` 으로 한다.
 */

import { create } from 'zustand';
import { machineRelations, type MachineRelations } from '../../analysis/flow/relations';
import { FlowSim, TICKS_PER_SECOND } from '../../analysis/flow/simulate';
import { laneGeoms, relationGroup, type LaneGeom } from '../pixi/simGeometry';
import { flowInputs, sameKey, simUnit } from './flowStore';

/** 빠르기 — 1/10 · 1/4 배는 물건이 하나씩 올라가는 것을 보려고(사용자 2026-11-06) */
export const SIM_SPEEDS = [0.1, 0.25, 1, 4, 16] as const;
/** 인서터가 옮긴 칸 · 벨트에 놓은 자리를 밝혀 두는 실제 시간(초) — 한 프레임이면 눈에 안 보인다(움직임.md §3.3) */
export const FLASH_SECONDS = 0.3;
/** 한 프레임에 걸음을 돌리는 시간의 위 끝(ms) — 넘으면 그 프레임은 거기서 멈추고 *실제 빠르기* 가 낮아진다 */
const FRAME_BUDGET_MS = 12;
/** 운반량을 모르는 레인의 화살표 빠르기(칸/초) */
const UNKNOWN_ARROW_SPEED = 1.875;

export interface SimPlayer {
  sim: FlowSim;
  /** 셈을 만든 입력 — 바뀌면 움직임을 닫는다 */
  key: readonly unknown[];
  /** 레인마다 그리는 자리(`sim.lanes` 와 같은 번호) */
  geo: LaneGeom[];
  /** 레인마다 화살표의 자리(0 ~ 1) — 움직인 몫만큼 흐른다(움직임.md §3.3.1) */
  phase: Float64Array;
  /** 레인마다 화살표가 흐르는 빠르기(칸/초) — 그 레인의 벨트 빠르기 */
  arrowSpeed: Float64Array;
  /** 팔마다 — 옮긴 뒤 남은 밝힘(실제 초, `FLASH_SECONDS` 에서 0 으로) */
  armFlash: Float64Array;
  /** 레인마다 — 인서터가 그 레인에 놓은 뒤 남은 밝힘(실제 초) */
  dropFlash: Float64Array;
  /** 프레임마다 생기는 걸음의 소수 몫 */
  carry: number;
  /** 머신마다 자식 · 부모 · 바깥 공급(`sim.g.machines` 와 같은 번호) — 마우스를 올린 머신의 관계(움직임.md §9.6) */
  rel: MachineRelations[];
}

let player: SimPlayer | null = null;

/** 열린 움직임 — 없으면 null. 캔버스가 그릴 때 읽는다 */
export function currentPlayer(): SimPlayer | null {
  return player;
}

function newPlayer(): SimPlayer {
  const { key, grid, ctx } = flowInputs();
  const sim = new FlowSim(grid, ctx, { unit: simUnit() });
  const L = sim.lanes.length;
  const arrowSpeed = new Float64Array(L);
  sim.lanes.forEach((ln, l) => { arrowSpeed[l] = Number.isFinite(ln.cap) ? ln.cap / 4 : UNKNOWN_ARROW_SPEED; });
  return {
    sim, key, geo: laneGeoms(sim, grid), phase: new Float64Array(L), arrowSpeed,
    armFlash: new Float64Array(sim.g.arms.length), dropFlash: new Float64Array(L), carry: 0, rel: machineRelations(sim.g),
  };
}

/** 이 프레임에 돌릴 걸음 수 — 빠르기 × 지난 시간 × 60 에 지난 프레임의 소수 몫을 더한다. 시험한다 */
export function stepsForFrame(speed: number, dtMs: number, carry: number): { steps: number; carry: number } {
  const want = carry + (speed * Math.max(0, dtMs) * TICKS_PER_SECOND) / 1000;
  const steps = Math.floor(want + 1e-9);
  return { steps, carry: want - steps };
}

interface SimPlayerState {
  open: boolean;
  playing: boolean;
  speed: number;
  /** 지금 걸음 — 조작 줄의 표시(프레임마다 갱신) */
  tick: number;
  /** 지난 프레임의 실제 빠르기 — 걸음이 밀리면 `speed` 보다 낮다 */
  realSpeed: number;
  /** 마우스를 올린 머신(`sim.g.machines` 번호) — 그 머신 + 바로 위 부모 + 바로 아래 자식을 감싸 보이고 옆 창에 적는다 */
  hover: number | null;
  openPlayer: () => void;
  close: () => void;
  setPlaying: (v: boolean) => void;
  setSpeed: (v: number) => void;
  step: () => void;
  reset: () => void;
  /** 그 초로 — 지금보다 앞이면 처음부터 다시 돌린다(씨앗이 같아 같은 상태가 된다) */
  seek: (seconds: number) => void;
}

const tickOf = () => (player ? Math.round(player.sim.seconds * TICKS_PER_SECOND) : 0);

export const useSimPlayerStore = create<SimPlayerState>()((set, get) => ({
  open: false,
  playing: false,
  speed: 1,
  tick: 0,
  realSpeed: 0,
  hover: null,
  openPlayer: () => {
    player = newPlayer();
    set({ open: true, playing: false, tick: 0, realSpeed: 0, hover: null });
  },
  close: () => {
    player = null;
    set({ open: false, playing: false, tick: 0, realSpeed: 0, hover: null });
  },
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  step: () => {
    if (!player) return;
    set({ playing: false });
    runSteps(player, 1);
    set({ tick: tickOf() });
  },
  reset: () => {
    if (!get().open) return;
    player = newPlayer();
    set({ playing: false, tick: 0, realSpeed: 0, hover: null });
  },
  seek: (seconds) => {
    if (!get().open) return;
    const target = Math.max(0, Math.round(seconds * TICKS_PER_SECOND));
    if (!player || target < tickOf()) player = newPlayer();
    const p = player;
    for (let t = tickOf(); t < target; t++) p.sim.step();
    p.armFlash.fill(0);
    p.dropFlash.fill(0);
    set({ playing: false, tick: tickOf() });
  },
}));

/** 관계 창의 표시 — 캔버스를 벗어나 이 창으로 들어갔으면 관계를 풀지 않는다(창을 굴려 읽게 — 움직임.md §9.6) */
export const RELATION_PANEL_ATTR = 'data-sim-relation-panel';

export function inRelationPanel(t: EventTarget | null): boolean {
  return t instanceof Element && t.closest(`[${RELATION_PANEL_ATTR}]`) !== null;
}

export function clearHover(): void {
  if (useSimPlayerStore.getState().hover !== null) useSimPlayerStore.setState({ hover: null });
}

/**
 * 마우스가 그리드 좌표(칸 단위 · 소수)에 있다 — 지금 관계를 감싸는 사각형 안이면 **안의 머신과 상관없이** 그대로, 밖이면
 * 머신 위일 때 그 머신 · 아니면 없다. 사각형 안의 다른 머신이 관계를 바꾸면 창으로 가는 길이 머신에 막혀 창을 못 굴린다
 * (사용자 2026-11-06). 다른 머신으로 바꾸려면 사각형 밖으로 한 번 나간다. 캔버스를 벗어나면 `clearHover` — 관계 창으로
 * 들어갔을 때는 빼고.
 */
export function hoverAt(gx: number, gy: number): void {
  const st = useSimPlayerStore.getState();
  if (!player) return;
  const { machines } = player.sim.g;
  if (st.hover !== null) {
    const { box } = relationGroup(player.rel, machines, st.hover);
    if (gx >= box.x && gx < box.x + box.w && gy >= box.y && gy < box.y + box.h) return;
  }
  const m = machines.findIndex((n) => gx >= n.x && gx < n.x + n.w && gy >= n.y && gy < n.y + n.h);
  const next = m < 0 ? null : m;
  if (next !== st.hover) useSimPlayerStore.setState({ hover: next });
}

/** 걸음을 돌리며 이 프레임의 보는 칸을 모은다 — 화살표는 움직인 걸음의 몫만큼 흐르고, 옮긴 팔 · 놓은 자리는 밝힌다 */
function runSteps(p: SimPlayer, steps: number, dtSec = steps / TICKS_PER_SECOND, budgetMs = Infinity): number {
  const { sim } = p;
  const L = sim.lanes.length;
  const moved = new Float64Array(L);
  const t0 = performance.now();
  let done = 0;
  for (; done < steps; done++) {
    if (done > 0 && performance.now() - t0 > budgetMs) break;
    sim.step();
    for (let l = 0; l < L; l++) if (sim.laneMoved[l] || sim.laneTotal[l] <= 1e-9) moved[l]++;
    sim.g.arms.forEach((a, k) => {
      if (sim.armMoved[k] <= 1e-9) return;
      p.armFlash[k] = FLASH_SECONDS;
      if (a.to.kind === 'belt' && a.dropLane >= 0) p.dropFlash[a.dropLane] = FLASH_SECONDS;
    });
  }
  if (done > 0) {
    for (let l = 0; l < L; l++) p.phase[l] = (p.phase[l] + p.arrowSpeed[l] * dtSec * (moved[l] / done)) % 1;
  }
  return done;
}

/** 걸음이 없는 프레임 — 지금 걸음의 상태로 움직이는 레인의 화살표만 흐른다(재생을 멈췄을 때 · 느린 빠르기에서 걸음 사이) */
function flowIdle(p: SimPlayer, dtSec: number): void {
  const { sim } = p;
  for (let l = 0; l < sim.lanes.length; l++) {
    if (sim.laneMoved[l] || sim.laneTotal[l] <= 1e-9) p.phase[l] = (p.phase[l] + p.arrowSpeed[l] * dtSec) % 1;
  }
}

/** 밝힘이 실제 시간으로 흐려진다 */
function fade(p: SimPlayer, dtSec: number): void {
  for (const f of [p.armFlash, p.dropFlash]) for (let i = 0; i < f.length; i++) if (f[i] > 0) f[i] = Math.max(0, f[i] - dtSec);
}

/**
 * 캔버스의 프레임마다 — 재생 중이면 걸음을 돌린다. 셈을 만든 입력(그리드 · 게임데이터 · 인서터 보정)이 바뀌었으면
 * 움직임을 닫는다(바뀐 그리드 위에 옛 셈을 그리지 않는다 — 움직임.md §3.5). 단위가 바뀌었으면 처음으로. 그릴 것이 있으면 true.
 */
export function advanceFrame(dtMs: number): boolean {
  const st = useSimPlayerStore.getState();
  if (!st.open || !player) return false;
  if (!sameKey(player.key, flowInputs().key)) {
    st.close();
    return false;
  }
  if (player.sim.unit !== simUnit()) {
    st.reset(); // 낱개 단추를 바꾸면 처음으로(움직임.md §3.2)
    return true;
  }
  const dtSec = Math.max(0, dtMs) / 1000;
  fade(player, dtSec);
  if (!st.playing) {
    // 재생 중이 아니어도 움직이는 레인의 화살표는 흐른다 — 지금 걸음의 상태로(사용자 2026-11-06)
    flowIdle(player, dtSec);
    return true;
  }
  const plan = stepsForFrame(st.speed, dtMs, player.carry);
  player.carry = plan.carry;
  if (plan.steps === 0) {
    flowIdle(player, dtSec); // 느린 빠르기에서 걸음 사이의 프레임
    return true;
  }
  // 화살표는 움직임의 빠르기를 곱하지 않는다 — 화면의 실제 시간만큼(움직임.md §3.3.1)
  const done = runSteps(player, plan.steps, dtSec, FRAME_BUDGET_MS);
  // 실제 빠르기는 한 프레임의 셈 시간이 위 끝을 넘어 걸음을 덜 돌렸을 때만 낮다
  let realSpeed = st.speed;
  if (done < plan.steps) {
    player.carry = 0;
    realSpeed = dtSec > 0 ? done / TICKS_PER_SECOND / dtSec : st.speed;
  }
  const tick = tickOf();
  if (tick !== st.tick || Math.abs(realSpeed - st.realSpeed) > 0.05 * st.speed) useSimPlayerStore.setState({ tick, realSpeed });
  return true;
}
