---
tags: [auto-layout, placement, routing]
education: education/auto-layout/wizard-교육.md
---

# 레이아웃 자동완성 — 위저드 인터페이스 (parent)

> ## ⚠️ 상태 정정 (2026-07-25)
>
> **이 문서가 "현재 전략"이라 부르는 `S-LAYER` 는 코드에서 삭제됐다** (리팩토링 Phase 3).
> tidy-tree 배치·left-edge 채널·BFS 1:1 라우팅은 더 이상 실행되지 않는다.
>
> 지금 실제로 도는 것은 **모듈 파이프라인**이다:
> `layeredWizard.runLayeredWizard`(진입점 — 트리 전개·머신 선정만) →
> `run/build/module.tryRunModulePipeline`(배치 전부).
> 흐름은 [[code-folders]], 링크 모델은 [[machine-link]],
> 채널 예약은 [[channel-geometry-reservation]] 를 보라.
>


이 문서는 **자동완성 위저드 기능의 부모 문서**다. 위저드는 여러 하위 기능(트리 펼침, 머신 수 산정,
컨테이너 배치, 라우팅 등)이 단일 UI 흐름 안에 합쳐진 복합 기능이며, 각 하위 기능의 상세는 하위
문서로 분리되어 있다.

## 관련 문서 (이 위저드의 하위)

| 문서 | 주제 |
|------|------|
| [auto-layout-wizard.placement-search.md](common/placement-search.md) | ↳ **모델·전략 단일 출처** — 컨테이너 모델(불변) + 정합성 조건(C/O/M) + 전략 레이어(§5.5) |
| [auto-layout-wizard.s-layer-channel-reservation.md](channel/s-layer-channel-reservation.md) | ↳ **[역사]** 전략 S-LAYER 의 레이어 간 라우팅 채널 예약 단계 — 본체는 코드에서 삭제됨 |
| [entity-roles.md](common/entity-roles.md) | ↳ 위저드가 다루는 엔티티 4분류 (변환기 / 핸드오프 / 고체운반 / 액체운반) |
| [auto-layout-wizard.known-limits.md](common/known-limits.md) | ↳ 알려진 한계 + 우선순위(P0~P3) |
| [auto-layout-wizard.control-behavior-scope.md](../blueprint/control-behavior-scope.md) | ↳ 위저드가 추적하는 ControlBehavior 필드 범위 |

---

## 한 줄 요약

사용자가 (1) 만들 레시피와 (2) 사용할 엔티티 군을 단일 흐름의 [[용어사전#위저드 (wizard)|위저드]]로 선택하면, 시스템이 필요한 [[용어사전#머신 (machine)|머신]] 수를
자동 산출하고 그리드에 직접 배치한다.

레시피 + 사용 엔티티들 → 필요한 조립기/투입기/벨트 카운트 산출 → 격자 packer 로 직접 배치.

## 위저드 단계

총 5단계. 각 단계의 출력은 다음 단계의 후보 집합을 좁힌다.

### 1단계 — 레시피 + 수량

- 사용자가 만들 **타깃 레시피** 1개를 선택한다.
- 레시피 정보(재료/산출물/카테고리/소요 시간)를 패널에 표시.
- **[[용어사전#수량 모드 (countMode)|수량 모드]]:**
  - **`최소값` (기본)** — "타깃 레시피가 (얼마나 느리든 간에) 일단 만들어지기만 하면 되는" 가장 단순한 구성.
    트리의 모든 비-외부 노드에 조립기 1대씩 둔다. 결과 머신 수 = 트리의 비-외부 노드 수.
    **처리량 균형은 보장되지 않으며, 자식 1대로 부모 요구를 못 채우면 라인이 부분 가동될 수 있다.** 의도된 동작.
  - **사용자 지정** — 타깃 레시피 머신 수를 정수로 입력. 하위 레시피 머신 수는 비례 산정 (`ceil(rate × t_sub / t_target)`).
- **하위 재료 트리([[용어사전#레시피 트리 (recipe tree)|레시피 트리]]):** 타깃 레시피 → 재료 → 그 재료의 첫 매칭 레시피 → … 를 [[용어사전#BFS|BFS]] 로 펼쳐 보여준다.
  **펼침은 명시적 선택이다** — 레시피를 고른 직후의 트리는 접혀 있고(루트의 직속 재료가 전부
  [[용어사전#외부 공급 (external ingredient)|외부 공급]]), 행을 클릭한 품목만 **한 겹씩** 열린다.
  새로 드러난 자식은 다시 외부 공급이고, 펼치지 않은 노드와 그 후손은 라인 입력 벨트로만 수급한다.
  타깃 레시피를 바꾸면 펼침은 리셋된다 — 펼친 품목은 그 타깃의 트리에서 고른 것이라
  다음 타깃에 그대로 얹으면 고르지도 않은 하위 라인이 딸려 온다.

  **극성이 반대였다(2026-09-05 반전, 사용자 지시).** 예전 기본은 원광까지 **전부 펼친** 트리였고
  사용자가 끊을 곳을 골랐다(`externalIngredients`). 그래서 레시피를 고르는 순간 수십 노드짜리
  라인이 기본값이 됐다. 지금은 한 레시피짜리 모듈이 출발점이고, 하위 라인은 필요할 때 연다.

### 2단계 — 조립기계 선택

- 후보: 1단계에서 결정된 타깃 + 하위 재료 레시피들의 `category` 합집합을 모두 처리할 수 있는 머신.
  (`gameDataStore.getMachinesForCategory()` 의 합집합)
- 다중 체크박스. 한 카테고리에 머신이 1개뿐이면 자동 선택 + 그 카테고리는 UI 에서 생략.
- 후보가 카테고리별로 **단 하나뿐** 이면 단계 자체를 스킵.
- 사용자가 표면 호환성을 직접 책임 (`docs/surface-restriction-limits.md` 정책). 우주/지상 자동 판단 X.

### 3단계 — 투입기 선택

- 후보: `entity.type === 'inserter'` 인 모든 엔티티.
- 체크박스는 **사용자가 누른 것만** 토글된다. 선행 기술을 따라 다른 후보를 함께 체크하는 규칙은
  **없다**(2026-08-03 제거 — 아래 §"제거된 것" 참조).
- **stack size 파라미터:** 인서터별로 한 번에 집을 수 있는 최대 개수를 슬라이더/입력으로 노출.
  기본값은 stack-size override 가 없는 본래 게임 한도. 처리량 계산에는 아직 반영되지 않음 (Phase 2).
- 1개뿐이면 스킵.

### 4단계 — 벨트 선택

- 후보: `entity.type === 'transport-belt'` 의 트랜스포트 벨트, 그리고 짝이 되는 underground/splitter 변종.
- 1개뿐이면 스킵.

### 5단계 — 지하 파이프 선택

- 후보: `entity.type === 'pipe-to-ground'`.
- 1개뿐이면 스킵.
- **재설계 적용 시 (M7):** 사용자가 선택한 지하 파이프는 pipe kind 라우팅의 점프 edge 활성화 여부를 결정 — 비어 있으면 점프 edge 비활성, 지상 pipe 만 사용. 일반 (지상) `pipe` 는 게임 데이터에서 1종이라 자동 선택.

### 6단계 이후 — 모듈 / 빔(beacon)

**미구현, 보류.** UI 자리 표시만 두고 알고리즘 단계에서는 전혀 사용하지 않는다.

## 알고리즘

알고리즘 본문 (컨테이너 모델, 조건 등록부, 라우팅, 모듈 구성, **배치 전략 레이어**) 은
[auto-layout-wizard.placement-search.md](common/placement-search.md) 가
**단일 출처**다. 본 문서에서는 위저드 UI 와 알고리즘 입출력의 연결만 다룬다.

### 입력 — `WizardInput`

```
{
  targetRecipe: string,
  countMode: 'min' | { perTarget: number },
  internalIngredients: Set<string>,        // 1단계에서 펼친(=자체 생산) 재료. 비어 있으면 루트 한 겹
  selectedMachines: string[],              // 2단계
  selectedInserters: string[],             // 3단계
  inserterOverrides:                       // 3단계 — 인서터별 처리량/묶음 갯수 override
    Record<string, { throughput?: number; stackSize?: number }>,
  selectedBelts: string[],                 // 4단계
  selectedUndergroundPipes: string[],      // 5단계 (현재 라우팅에서 미사용)
  region: { x, y, w, h },                  // 폼 입력
}
```

### 결정성

- 같은 입력에 항상 같은 결과. 난수 사용 금지.
- 머신 수 산출은 항상 비음수, 정수, 단조 (수량 ↑ → 머신 수 ↑).

### 현재 구현 범위

- ✅ 레시피 트리 펼치기 (`expandRecipeTree`)
- ✅ 최소 / 처리량 모드 머신 수 계산
- ✅ 인서터 처리량 사용자 override (`inserterThroughput`)
- ✅ 배치·라우팅 — 모듈 파이프라인 (`tryRunModulePipeline`): 모듈 생성 + 채널 기하 예약 + 납품 경로 라우팅 + 외부 perimeter 반출
- ✅ fluid 라우팅 (파이프/지하파이프, 1:1)

### 구현 위치

- [shared/types.ts](../../src/autoLayout/shared/types.ts) — 위저드 입출력 타입(`ContainerWizardInput` · `ContainerWizardResult`) · 재료 트리 노드는 [tree/types/recipe.ts](../../src/autoLayout/tree/types/recipe.ts)(`RecipeTreeNode`)
- [arith/recipe.ts](../../src/autoLayout/tree/arith/recipe.ts) — 1단계 (재료 트리 + 카운트)
- [arith/inserter.ts](../../src/autoLayout/shared/arith/inserter.ts) — 투입기/벨트 처리량 모델 (사용자 override)
- [build/layered.ts](../../src/autoLayout/run/build/layered.ts) — **진입점** (`runLayeredWizard` — 트리 전개·머신 선정 후 `tryRunModulePipeline` 에 위임)
- [components/AutoLayoutModal.tsx](../../src/UI/components/AutoLayoutModal.tsx) — 위저드 UI

## 제거된 것 — 선행 기술 자동 체크 (2026-08-03)

3·4·5단계(투입기·벨트·지하 파이프)에는 **자동 체크 규칙**이 있었다: 후반 엔티티를 체크하면 그것을
언록하는 기술의 prerequisite closure 안에서 해금되는 **같은 type 의 다른 후보들도 함께 체크**됐다.
사용자 지시로 **기능 전체를 제거**했다 — 이제 체크박스는 누른 것만 토글된다.

함께 사라진 것:

- `autoLayout/techGroup.ts` (`expandSelectionByPrereq`) — 파일 삭제
- `AutoLayoutModal.toggleWithPrereq` 와 `CheckboxStep` 의 `autoCheckedHint` 프롭
- i18n `autoLayoutModal.autoCheckHint`, 그리고 `inserterHelp`·`beltHelp` 의 자동 체크 안내 문장
- `gameDataStore.resolvePrerequisites` — 이 기능이 **유일한 소비처**여서 함께 제거

> `resolveRequiredTechs` 는 남아 있다. 이 문서는 예전에 그것이 *"후보의 자동 체크 기준값"* 이라고
> 적었지만 **코드에는 그런 호출이 없었다**(2026-08-03 확인 — 저장소 밖 소비처 0). 서술만 정정했고
> 함수는 그대로 뒀다. 개념 설명은 [[tech-tree-resolution]].
