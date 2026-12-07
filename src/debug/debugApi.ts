/**
 * 콘솔 디버그 API — 브라우저 콘솔(`window.flg`)에서 앱을 **치고 읽는다.**
 *
 * `installLayoutDebugApi()` 를 진입점에서 한 번 부르면 `window.flg` 가 생긴다.
 * 명령 목록의 단일 출처는 `flg.help()` 다 — 문서에 카탈로그를 적지 않는다(런타임이
 * 대신 답할 수 있는 것은 문서에 안 담는다는 [[변수명사전]] 의 범위 규칙).
 *
 * ## 이 파일이 하는 일은 조립뿐
 *
 * | 무엇 | 어디 |
 * |---|---|
 * | 등록·로그·저널·사전조건 | [registry](registry.ts) |
 * | 가동률 표 (`flg.flow`) | [flowView](flowView.ts) |
 * | 커스텀 레시피 (`flg.custom`) | [customData](customData.ts) |
 * | 한 덩어리 보고서 | [report](report.ts) |
 *
 * 배치 실행(흐름 1)의 명령(`run` · `face` · `check` · `snapshot` · `diff` · `cells` · 배치 플래그)은
 * 흐름 1 과 함께 걷었다(2026-12-07).
 *
 * ## 규약
 *
 *  - 모든 명령은 **값을 돌려주고 한 줄을 찍는다** — `[flg] <이름>(<인자>) → <결과>`.
 *  - 못 쓰는 명령은 **다음에 칠 명령**과 함께 거절한다.
 *  - 긴 산출물(단면표·보고서)은 **문자열을 반환**한다. `copy(flg.report())` 로 통째로 복사.
 */

import type { CustomDataSpec } from '../factorio/customRecipe';
import { validateCustomData } from '../factorio/customRecipeValidate';
import { gameDataContext, useCustomDataStore } from '../UI/store/customDataStore';
import { useLayoutStore } from '../UI/store/layoutStore';
import { useUiDebugStore } from '../UI/store/uiDebugStore';
import { useWizardStore, WIZARD_STEPS, type WizardStep } from '../UI/store/wizardStore';
import {
  customTemplate,
  renderCustomMachine,
  renderFit,
  renderIssues,
  renderSummary,
} from './customData';
import { buildReport, screenState } from './report';
import {
  clearJournal,
  defineGroup,
  listCommands,
  readJournal,
} from './registry';
import { renderAt, renderBreaks, renderCompare, renderMachines, renderTime } from './flowView';
import { currentFlow, simulateCurrent, simUnit } from '../UI/store/flowStore';
// ─────────────────────────────────────────────────────────────────────────────
// 조회 헬퍼
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 그리드의 origin 셀 목록 — id/타입/좌표 참조용.
 *
 * 예전엔 `layout` 열(= 그리드 좌표 − `containerOriginOffset`)도 냈다. 그 오프셋을 나르던
 * `routingEditSession` 이 영구 null 이라 **항상 (0,0) 으로 읽혔고**, 그리드 좌표를 레이아웃
 * 좌표인 척 내보내고 있었다. 좌표 프레임이 하나로 합쳐진 지금은 그 열 자체가 없다.
 */
function listEntities() {
  const { grid } = useLayoutStore.getState();
  const out: Array<{
    id: string; type: string; name: string | null;
    grid: { x: number; y: number }; dir: number;
  }> = [];
  for (let i = 0; i < grid.cells.length; i++) {
    const c = grid.cells[i];
    if (!c.entityId || !c.isOrigin) continue;
    out.push({
      id: c.entityId,
      type: String(c.entityType),
      name: c.entityName,
      grid: { x: i % grid.width, y: Math.floor(i / grid.width) },
      dir: c.direction,
    });
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 그룹
// ─────────────────────────────────────────────────────────────────────────────

const grid = defineGroup('grid', {
  place: {
    label: '캔버스 좌클릭(빈 칸)', usage: '(x, y)',
    desc: 'placeEntity 직접 — 캔버스 클릭의 여섯 분기를 안 지난다',
    fn: (x: number, y: number) => useLayoutStore.getState().placeEntity(x, y),
  },
  remove: {
    usage: '(x, y)', fn: (x: number, y: number) => useLayoutStore.getState().removeEntity(x, y),
  },
  move: {
    usage: '(id, x, y)',
    fn: (id: string, x: number, y: number) => useLayoutStore.getState().moveEntityById(id, x, y),
  },
  select: {
    usage: '(...ids)',
    fn: (...ids: string[]) => {
      useLayoutStore.setState({ selectedEntityIds: new Set(ids) });
      return ids.length;
    },
  },
  selectRect: {
    usage: '(x1, y1, x2, y2)',
    fn: (x1: number, y1: number, x2: number, y2: number) => {
      useLayoutStore.getState().selectEntitiesInRect(x1, y1, x2, y2);
      return useLayoutStore.getState().selectedEntityIds.size;
    },
  },
  clearSelection: { fn: () => useLayoutStore.getState().clearMultiSelection() },
  deleteSelected: {
    label: 'Delete 키',
    fn: () => {
      const n = useLayoutStore.getState().selectedEntityIds.size;
      useLayoutStore.getState().deleteSelectedEntities();
      return `${n}개 삭제`;
    },
  },
  deleteById: {
    usage: '(...ids)',
    fn: (...ids: string[]) => {
      useLayoutStore.setState({ selectedEntityIds: new Set(ids) });
      useLayoutStore.getState().deleteSelectedEntities();
      return `${ids.length}개 삭제`;
    },
  },
  clear: { label: '툴바 전체삭제', fn: () => useLayoutStore.getState().clearGrid() },
});

const wizard = defineGroup('wizard', {
  go: {
    label: '스테퍼 칸 클릭', usage: "('recipe'|'machine'|'inserter'|'belt'|'pipe')",
    desc: '스킵 로직 없이 그 단계로 — 화면의 스테퍼 칸 클릭과 같다',
    fn: (step: WizardStep) => {
      if (!WIZARD_STEPS.includes(step)) throw new Error(`단계 이름이 아니다: ${step} (${WIZARD_STEPS.join('|')})`);
      useWizardStore.getState().setStep(step);
      return step;
    },
  },
  reset: {
    label: '초기화',
    desc: '위저드 설정을 버린다(화면의 초기화와 같다)',
    fn: () => useWizardStore.getState().reset(),
  },
});

const flags = defineGroup('flags', {
  entityIds: {
    label: 'ENTITY IDS', usage: '(true|false)',
    fn: (v: boolean) => {
      useUiDebugStore.getState().setShowEntityDebugInfo(v);
      return v ? 'ON' : 'OFF';
    },
  },
  show: {
    fn: () => ({
      entityIds: useUiDebugStore.getState().showEntityDebugInfo,
    }),
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 커스텀 레시피 — **게임데이터를 콘솔로 넣는 유일한 길**
//
// 나머지 게임데이터는 여전히 파일 업로드뿐이다(ai-console.md §4). 커스텀만 예외인 이유는
// 원천이 파일이 아니라 우리가 만든 spec 이기 때문이다 — 다이얼로그가 낄 자리가 없다.
//
// 검증·합성·합류는 전부 스토어 아래(customRecipe · customRecipeValidate · customDataStore)에
// 있다. 그래서 이 명령들은 **방식 A**(스토어 직행)로 정직하다 — 편집기 버튼과 같은 함수를
// 부르고, 패널이 안 떠 있어도 같은 일이 일어난다.
// ─────────────────────────────────────────────────────────────────────────────

/** 이름 하나로 머신·레시피 어느 쪽이든 찾는다 — 사용자는 둘을 구분해 외우지 않는다. */
function findCustom(name: string) {
  const { machines, recipes } = useCustomDataStore.getState().data;
  return {
    machine: machines.find((m) => m.name === name),
    recipe: recipes.find((r) => r.name === name),
  };
}

/** 이 레시피를 맡는 커스텀 머신들 — `map`/`check` 가 짝을 지을 때. */
function machinesFor(recipe: { category: string }) {
  return useCustomDataStore.getState().data.machines.filter((m) =>
    m.craftingCategories.includes(recipe.category),
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 가동률 — 캔버스의 빨간 테두리를 텍스트로
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 그리드를 정상상태로 푼 결과(`analysis/flow`). 화면의 테두리와 **같은 함수**(`flowStore.currentFlow`)를
 * 부르므로 둘이 다른 답을 낼 수 없다. 자동 배치 결과만이 아니라 손으로 놓은 그리드도 푼다.
 */
const flow = defineGroup('flow', {
  machines: {
    desc: '머신마다 가동률 · 모자란 한 줄과 까닭(✗ 미달 · ? 판정 불가)',
    fn: () => {
      const s = renderMachines(currentFlow());
      console.log(s);
      return s;
    },
  },
  at: {
    usage: '(x, y)',
    desc: '칸 하나 — 벨트면 레인별 흐름·팔, 머신이면 재료별 받음/필요',
    fn: (x: number, y: number) => {
      const s = renderAt(currentFlow(), x, y);
      console.log(s);
      return s;
    },
  },
  breaks: {
    desc: '끊김 — 양끝이 안 닿은 팔 · 정면으로 마주 본 벨트. 미달의 뿌리를 그리드에서 짚는다(풀이는 이것을 조용히 건너뛴다)',
    fn: () => {
      const s = renderBreaks(currentFlow());
      console.log(s);
      return s;
    },
  },
  result: {
    desc: '분석 결과 객체 그대로(FlowResult)',
    fn: () => currentFlow(),
  },
  time: {
    usage: '(items?)',
    desc: '시간을 따라 셈한 가동률 — 지금 검사와 머신마다 나란히(쌓이는 과정 · 출력 가득 참 · 재료 없음). 인자를 빼면 가동률 칩의 낱개 플래그를 따른다',
    fn: (items?: boolean) => {
      const s = renderTime(simulateCurrent(items === undefined ? simUnit() : items ? 'items' : 'amount'), currentFlow());
      console.log(s);
      return s;
    },
  },
  compare: {
    desc: '세 셈(지금 검사 · 양 · 낱개)을 머신마다 한 표로 — CLI flow <이름> compare 와 같다',
    fn: () => {
      const s = renderCompare(currentFlow(), simulateCurrent('amount'), simulateCurrent('items'));
      console.log(s);
      return s;
    },
  },
});

const custom = defineGroup('custom', {
  template: {
    usage: '(size?)',
    desc: '채워 넣을 spec 뼈대 — 입력·출력이 마주보는 성립 예다. 여기서 시작한다',
    fn: (size = 3) => customTemplate(size),
  },
  add: {
    label: '커스텀 레시피 [저장]',
    usage: '({ machines?, recipes? })',
    desc: '검증 → 합성 → 게임데이터 합류. 이름이 같으면 덮어쓴다(= 편집)',
    fn: (spec: Partial<CustomDataSpec>) => {
      const rejects = useCustomDataStore.getState().merge(spec);
      if (rejects.length > 0) throw new Error(`\n${renderIssues(rejects)}`);
      const { machines, recipes } = useCustomDataStore.getState().data;
      return `머신 ${machines.length} · 레시피 ${recipes.length}`;
    },
  },
  check: {
    usage: '(이름?)',
    desc: '저장 안 하고 판정만. 이름을 주면 그 레시피의 유체 적합까지',
    fn: (name?: string) => {
      const state = useCustomDataStore.getState().data;
      const out: string[] = [renderIssues(validateCustomData(state, gameDataContext()))];
      if (name) {
        const { machine, recipe } = findCustom(name);
        if (!machine && !recipe) throw new Error(`커스텀에 그런 이름이 없다: ${name}`);
        if (recipe) for (const m of machinesFor(recipe)) out.push('', ...renderFit(m, recipe));
        if (machine) {
          for (const r of state.recipes.filter((x) => machine.craftingCategories.includes(x.category))) {
            out.push('', ...renderFit(machine, r));
          }
        }
      }
      const s = out.join('\n');
      console.log(s);
      return s;
    },
  },
  map: {
    usage: '(머신이름?)',
    desc: '발자국 그림 — 어느 면 어느 행에 유체 상자가 앉았나 (회전 0 기준)',
    available: () =>
      useCustomDataStore.getState().data.machines.length > 0
        ? null
        : '커스텀 머신이 없습니다 — flg.custom.add(flg.custom.template()) 를 먼저.',
    fn: (name?: string) => {
      const { machines, recipes } = useCustomDataStore.getState().data;
      const targets = name ? machines.filter((m) => m.name === name) : machines;
      if (targets.length === 0) throw new Error(`커스텀 머신이 아니다: ${name}`);
      const s = targets
        .map((m) =>
          renderCustomMachine(
            m,
            recipes.filter((r) => m.craftingCategories.includes(r.category)),
          ),
        )
        .join('\n\n');
      console.log(s);
      return s;
    },
  },
  list: {
    desc: '커스텀 전부 요약 + 판정',
    fn: () => {
      const s = renderSummary(useCustomDataStore.getState().data, gameDataContext());
      console.log(s);
      return s;
    },
  },
  get: {
    usage: '(이름)',
    desc: 'spec 원본 — 고쳐서 flg.custom.add() 로 되돌린다',
    fn: (name: string) => {
      const { machine, recipe } = findCustom(name);
      if (!machine && !recipe) throw new Error(`커스텀에 그런 이름이 없다: ${name}`);
      return machine ?? recipe;
    },
  },
  remove: {
    label: '커스텀 목록 [삭제]', usage: '(이름)',
    fn: (name: string) => {
      const store = useCustomDataStore.getState();
      const removed = [
        store.removeMachine(name) ? '머신' : null,
        store.removeRecipe(name) ? '레시피' : null,
      ].filter(Boolean);
      if (removed.length === 0) throw new Error(`커스텀에 그런 이름이 없다: ${name}`);
      return `${removed.join('·')} 삭제`;
    },
  },
  clear: {
    label: '커스텀 목록 [전체 삭제]',
    fn: () => {
      useCustomDataStore.getState().clear();
      return '비움';
    },
  },
  export: {
    // 파일이 아니라 **문자열**이다 — 다운로드된 파일을 AI 는 못 읽는다(ai-console.md §4).
    desc: 'spec 한 벌을 JSON 문자열로 — copy(flg.custom.export()) 로 복사',
    fn: () => JSON.stringify(useCustomDataStore.getState().data, null, 2),
  },
  import: {
    usage: '(json문자열 | 객체)',
    desc: '한 벌을 통째로 교체. 검증에 걸리면 아무것도 안 바꾼다',
    fn: (json: string | CustomDataSpec) => {
      const spec = typeof json === 'string' ? (JSON.parse(json) as CustomDataSpec) : json;
      const rejects = useCustomDataStore.getState().replace({
        machines: spec.machines ?? [],
        recipes: spec.recipes ?? [],
      });
      if (rejects.length > 0) throw new Error(`\n${renderIssues(rejects)}`);
      return `머신 ${spec.machines?.length ?? 0} · 레시피 ${spec.recipes?.length ?? 0}`;
    },
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 최상위 — 표면을 안 가리키는 것들
// ─────────────────────────────────────────────────────────────────────────────

const top = defineGroup('', {
  help: {
    usage: "(그룹이름?)",
    fn: (group?: string) => {
      console.log(renderHelp(group));
      return undefined;
    },
  },
  report: {
    desc: '한 덩어리 보고서 — copy(flg.report()) 로 복사',
    fn: () => {
      const s = buildReport();
      console.log(s);
      return s;
    },
  },
  ui: {
    desc: '지금 화면 상태(스크린샷 대체)',
    fn: () => {
      const s = screenState();
      console.log(s);
      return s;
    },
  },
  state: {
    fn: () => {
      const s = useLayoutStore.getState();
      return {
        selected: [...s.selectedEntityIds],
        selectedEntityName: s.selectedEntityName,
        externalAreaBbox: s.externalAreaBbox,
        undo: s.undoStack.length,
        redo: s.redoStack.length,
        entityCount: listEntities().length,
      };
    },
  },
  entities: {
    fn: () => {
      const e = listEntities();
      console.table?.(e.map((x) => ({ id: x.id, type: x.type, gx: x.grid.x, gy: x.grid.y, dir: x.dir })));
      return e;
    },
  },
  undo: { label: '되돌리기', fn: () => useLayoutStore.getState().undo() },
  redo: { label: '다시실행', fn: () => useLayoutStore.getState().redo() },
  until: {
    usage: '(조건함수, ms?)', desc: '조건이 참이 될 때까지 기다린다',
    fn: async (pred: () => boolean, ms = 10_000) => {
      const t0 = performance.now();
      while (!pred()) {
        if (performance.now() - t0 > ms) throw new Error(`until: ${ms}ms 안에 조건이 안 참이 됐다`);
        await new Promise((r) => setTimeout(r, 30));
      }
      return true;
    },
  },
  journal: {
    usage: '(clear?)',
    fn: (clear = false) => {
      if (clear) {
        clearJournal();
        return '비움';
      }
      return readJournal();
    },
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// help — **명령 목록의 단일 출처**
// ─────────────────────────────────────────────────────────────────────────────

function renderHelp(only?: string): string {
  const rows = listCommands().filter((c) => !only || c.name.startsWith(`${only}.`) || (only === '' && !c.name.includes('.')));
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const g = r.name.includes('.') ? r.name.split('.')[0] : '(최상위)';
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }
  const out: string[] = ['flg — 콘솔 디버그 API   (flg.help("wizard") 로 그룹만)'];
  for (const [g, list] of groups) {
    out.push('', `[${g}]`);
    for (const { name, spec } of list) {
      const blocked = spec.available?.() ?? null;
      const mark = blocked === null ? '✓' : '✗';
      const sig = `flg.${name}${spec.usage ?? '()'}`;
      const note = [spec.label ? `[${spec.label}]` : '', spec.desc ?? ''].filter(Boolean).join(' ');
      out.push(`  ${mark} ${sig.padEnd(46)} ${note}`);
      if (blocked !== null) out.push(`      └ ${blocked}`);
    }
  }
  out.push(
    '',
    '자주 쓰는 흐름:',
    '  copy(flg.report())               화면 상태·가동률·명령이력을 한 덩어리로',
    '  flg.flow.machines()              머신마다 가동률 — 캔버스의 빨간 테두리를 텍스트로',
    '  flg.flow.breaks()                미달의 뿌리 — 허공을 집는 팔 · 정면으로 마주 본 벨트',
    '',
    '게임에 없는 레시피를 만들어 시험하려면:',
    '  flg.custom.add(flg.custom.template(3))   뼈대 그대로 넣어 본다',
    "  flg.custom.map()                         유체 상자가 어느 면 어느 행에 앉았나",
    "  flg.custom.check('my-thing')             회전이 성립하나 · 남는 칸은 어디인가",
    '  나머지 게임데이터는 여전히 파일 업로드뿐이다 — 커스텀만 콘솔로 들어간다.',
  );
  return out.join('\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// 설치
// ─────────────────────────────────────────────────────────────────────────────

export type FlgApi = typeof top & {
  grid: typeof grid;
  wizard: typeof wizard;
  flags: typeof flags;
  custom: typeof custom;
  flow: typeof flow;
  store: typeof useLayoutStore;
};

export function installLayoutDebugApi(): void {
  const api = { ...top, grid, wizard, flags, custom, flow, store: useLayoutStore } as FlgApi;
  (window as unknown as { flg: FlgApi }).flg = api;
  console.log('[flg] 콘솔 디버그 API 설치됨. flg.help() 로 명령 목록.');
}
