/**
 * 흐름 분석 — **지금 그리드**의 가동률 결과를 한 곳에서 꺼내고, 캔버스 표시를 끄고 켠다.
 *
 * 분석(`analysis/flow`)은 순수 함수라 입력을 넘겨야 하는데, 입력이 스토어 셋에 흩어져 있다 —
 * 그리드(`layoutStore`) · 게임데이터(`gameDataStore`) · 인서터 보정(`wizardStore`). 그걸 모으는
 * 자리가 여럿이면(캔버스 · 정보 모달 · 콘솔) 한 곳이 보정을 빠뜨리는 순간 **같은 그리드에 두 답**이
 * 나온다. 그래서 모으는 곳을 여기 하나로 둔다.
 *
 * **메모는 입력 참조로 한다.** 그리드는 바뀔 때마다 새 객체이고(`layoutStore` 의 모든 `set`),
 * 캔버스는 팬·줌마다 다시 그리므로 참조가 같으면 다시 풀지 않는다.
 *
 * **시간 셈**(`analysis/flow/simulate` — 지금 검사 옆에 선 새 검사)도 같은 입력을 여기서 모은다. 지금 검사와 달리
 * 저절로 셈하지 않고 사람이 *셈하기* 를 누를 때만 셈한다 — 빈 벨트에서 수백 초를 걸음마다 셈해 지금 검사보다 무겁다.
 * 담는 단위(낱개 · 양)는 플래그 `simItems` 이고 마지막 값을 기억한다(계획 `tempPlanDocs/가동률-검사-시간-흐름` §4).
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { analyzeLayout } from '../../analysis/flow/build';
import { simulateLayout, type SimResult, type SimUnit } from '../../analysis/flow/simulate';
import type { FlowResult } from '../../analysis/flow/types';
import { useGameDataStore } from './gameDataStore';
import { useLayoutStore } from './layoutStore';
import { useWizardStore } from './wizardStore';

/** 분석의 입력 — 스토어 셋에서 모은다. `key` 는 메모의 열쇠(참조로 견준다). 움직임(`simPlayerStore`)도 이것으로 셈을 만든다. */
export function flowInputs() {
  // `externalAreaBbox` 는 이름과 달리 **블루프린트 안쪽**이다(바깥 영역은 그 밖의 링). 분석은 그것으로
  // 무한상자의 안팎을 가른다 — 바깥 상자는 사용자가 잇는 포트, 안쪽 상자는 갇힌 포트다.
  const { grid, externalAreaBbox } = useLayoutStore.getState();
  const { entityMap, recipeMap, moduleMap } = useGameDataStore.getState();
  const { inserterOverrides } = useWizardStore.getState();
  return {
    key: [grid, entityMap, recipeMap, moduleMap, inserterOverrides, externalAreaBbox] as const,
    grid,
    ctx: { entityMap, recipeMap, moduleMap, inserterOverrides, interiorBbox: externalAreaBbox },
  };
}

export const sameKey = (a: readonly unknown[], b: readonly unknown[]) => a.every((v, i) => v === b[i]);

let memo: { key: readonly unknown[]; result: FlowResult } | null = null;

/** 지금 그리드의 분석 결과. 입력이 그대로면 지난 결과를 돌려준다. */
export function currentFlow(): FlowResult {
  const { key, grid, ctx } = flowInputs();
  if (memo && sameKey(memo.key, key)) return memo.result;
  const result = analyzeLayout(grid, ctx);
  memo = { key, result };
  return result;
}

/** 지금 그리드를 시간을 따라 셈한다 — 메모하지 않는다(콘솔 · *셈하기* 단추가 부른다). */
export function simulateCurrent(unit: SimUnit): SimResult {
  const { grid, ctx } = flowInputs();
  return simulateLayout(grid, ctx, { unit });
}

/** 플래그가 고른 담는 단위 */
export function simUnit(): SimUnit {
  return useFlowStore.getState().simItems ? 'items' : 'amount';
}

/** 마지막 *셈하기* 의 결과 — 그 뒤로 입력이나 단위가 바뀌었으면 없다(낡은 결과를 지금 그리드의 것처럼 보이지 않는다). */
export function freshSim(): SimResult | null {
  const { sim } = useFlowStore.getState();
  return sim && sim.result.unit === simUnit() && sameKey(sim.key, flowInputs().key) ? sim.result : null;
}

interface FlowUiState {
  /** 캔버스에 머신 가동률 테두리를 그리나. 기본 켜짐(`docs/UI/flow-inspection.md` §2.1). */
  showMachines: boolean;
  setShowMachines: (v: boolean) => void;
  /** 시간 셈을 낱개로 하나 — 끄면 양(플래그 · 기억한다). 셈한 결과가 지금 그리드의 것이면 바꾸자마자 다시 셈한다 */
  simItems: boolean;
  setSimItems: (v: boolean) => void;
  /** 마지막 *셈하기* — 기억하지 않는다. 지금 그리드 · 지금 단위의 것인지는 `freshSim` 이 가린다 */
  sim: { key: readonly unknown[]; result: SimResult } | null;
  runSim: () => SimResult;
}

export const useFlowStore = create<FlowUiState>()(
  persist(
    (set, get) => ({
      showMachines: true,
      setShowMachines: (showMachines) => set({ showMachines }),
      simItems: false,
      setSimItems: (simItems) => {
        const shown = freshSim() !== null;
        set({ simItems });
        if (shown) get().runSim();
      },
      sim: null,
      runSim: () => {
        const { key } = flowInputs();
        const result = simulateCurrent(simUnit());
        set({ sim: { key, result } });
        return result;
      },
    }),
    {
      name: 'factorio-layout-flow',
      partialize: (s) => ({ showMachines: s.showMachines, simItems: s.simItems }),
    },
  ),
);

/**
 * React 에서 쓰는 판 — 입력 셋을 구독해 **바뀔 때만** 다시 읽는다. 풀이는 `currentFlow` 의 메모가
 * 맡으므로 여러 컴포넌트가 불러도 한 번만 푼다.
 */
export function useCurrentFlow(): FlowResult {
  useLayoutStore((s) => s.grid);
  useLayoutStore((s) => s.externalAreaBbox);
  useGameDataStore((s) => s.entityMap);
  useGameDataStore((s) => s.recipeMap);
  useGameDataStore((s) => s.moduleMap);
  useWizardStore((s) => s.inserterOverrides);
  return currentFlow();
}

/** React 에서 쓰는 판 — 마지막 *셈하기* 가 지금 그리드 · 지금 단위의 것이면 그 결과, 아니면 null. */
export function useCurrentSim(): SimResult | null {
  useLayoutStore((s) => s.grid);
  useLayoutStore((s) => s.externalAreaBbox);
  useGameDataStore((s) => s.entityMap);
  useGameDataStore((s) => s.recipeMap);
  useGameDataStore((s) => s.moduleMap);
  useWizardStore((s) => s.inserterOverrides);
  useFlowStore((s) => s.sim);
  useFlowStore((s) => s.simItems);
  return freshSim();
}
