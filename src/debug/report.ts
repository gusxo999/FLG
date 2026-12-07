/**
 * report — **한 덩어리로 복사할 수 있는 진단 보고서.**
 *
 * ## 왜 하나로 합치나
 *
 * 왕복 비용의 대부분은 사용자가 여러 곳을 복사하는 일이다. 2026-08-17 세션에서 한 번의
 * 판단에 필요했던 것만 세도 다섯 자리였다. 카운터가 한 줄로 나왔으면 첫 턴에 봤을 것이다.
 *
 * 배치 실행(흐름 1)의 카운터 · 이슈 · 규칙 검사 줄은 흐름 1 과 함께 걷었다(2026-12-07).
 *
 * ```js
 * copy(flg.report())   // devtools 의 copy() 로 통째로 클립보드에
 * ```
 */

import { useGameDataStore } from '../UI/store/gameDataStore';
import { useLayoutStore } from '../UI/store/layoutStore';
import { useWizardStore } from '../UI/store/wizardStore';
import { currentWizardDecided } from '../UI/store/wizardDecided';
import { formatJournal } from './registry';
import { flowSummaryLine } from './flowView';
import { currentFlow } from '../UI/store/flowStore';

const line = (label: string, body: string): string => `${`─ ${label}`.padEnd(10)}${body}`;
const sub = (body: string): string => `${' '.repeat(12)}${body}`;

/**
 * 지금 화면이 어떤 상태인가 — **스크린샷의 대체물**.
 * 픽셀이 아니라 상태를 찍는다.
 */
export function screenState(): string {
  const gd = useGameDataStore.getState();
  const w = useWizardStore.getState();
  const grid = useLayoutStore.getState();

  const origins = grid.grid.cells.filter((c) => c.entityId && c.isOrigin).length;
  // 정한 값 — 사람이 고른 것, 안 골랐고 후보가 하나면 그 하나(화면 · 줄 표와 같은 함수)
  const { picks } = currentWizardDecided();

  return [
    line('게임데이터', gd.loaded ? `loaded · 레시피 ${gd.recipes.length} · 엔티티 ${gd.entities.length}` : '없음'),
    line('그리드', `${grid.grid.width}×${grid.grid.height} · 엔티티 ${origins} · 선택 ${grid.selectedEntityIds.size}`
      + ` · undo ${grid.undoStack.length}/redo ${grid.redoStack.length}`),
    line('위저드', `${w.step} · 타깃 ${w.targetRecipe || '없음'} · ${w.countMode}`
      + (w.countMode === 'manual' ? `(${w.perTarget}/s)` : '')),
    sub(`머신 ${picks.machine.picked.size} · 인서터 ${picks.inserter.picked.size} · 벨트 ${picks.belt.picked.size}`
      + ` · 지하벨트 ${picks.undergroundBelt.picked.size} · 파이프 ${picks.pipe.picked.size}`
      + (Object.values(picks).some((p) => p.auto) ? ' (후보가 하나라 정해진 것 포함)' : '')),
  ].join('\n');
}

export function buildReport(): string {
  const out: string[] = [`[flg] 보고 — ${new Date().toLocaleString('ko-KR')}`, ''];
  out.push(screenState(), '');
  // **가동률** — 그리드를 정상상태로 푼 결과(`analysis/flow`). 머신별은 `flg.flow.machines()`.
  out.push(line('가동률', flowSummaryLine(currentFlow())));
  out.push('', '─ 최근 명령', formatJournal());
  return out.join('\n');
}
