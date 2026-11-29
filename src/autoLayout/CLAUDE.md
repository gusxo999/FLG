# autoLayout/ — 자동 배치

**폴더는 관심사, 파일 이름은 일의 종류.** 정의와 현재 트리는
[docs/code-folders.md](../../docs/auto-layout/common/code-folders.md) 가 단일 출처이고,
종류 여덟의 판정은 [work-kinds](../../docs/auto-layout/common/work-kinds.md) 다.

```
run/        한 번의 실행 전체 (입력 → 후보)        tree/       무엇을 몇 대 · 트리를 어떻게 앉히나
module/     모듈 안쪽 — 형제를 모른다              link/       두 모듈의 식별자를 안다
channel/    여러 연결이 나눠 쓰는 자원             perimeter/  전역 외곽
shared/     관심사가 없는 것 (타입 · 셈 · 격자 · 찍기 · 탐색)
lineTable/  줄 표 — 흐름 2. 배치 실행 밖이고 화면만 부른다(입구 gamedata/ 도 이 안)
```

**`planner/` 와 `execution/` 는 없다**(2026-09-16 · 구조-2축 계획 3). 계층은 폴더가 아니라
**파일 이름**이 말한다 — `emit.ts` 만 `PlacedCell` 을 만들고 나머지는 안 만든다.
폴더로 나눠 두었을 때 생긴 일이 이것이다: 함께 바뀌는 파일 쌍의 74%가 폴더 경계를 넘었고,
같은 관심사(`module`)가 세 폴더에 흩어져 있었다.

**폴더 말고 *모델* 을 건드릴 때는** [layout-models](../../docs/auto-layout/common/layout-models.md) —
배치 모델 넷이 각자 **무엇을 그릴 수 있고 무엇을 못 그리나**. 새 능력을 넣기 전에
*"이건 어느 모델의 일인가 · 그 모델이 그릴 수 있는 도형인가"* 를 거기서 먼저 답한다.
그걸 건너뛰면 **경계를 여는 것을 게이트를 여는 것으로 착각한다**(2026-08-18 `eligible` 실측).

## 실행 경로는 하나다 — 폴백할 옛 경로는 없다

```
run/build/layered.runLayeredWizard        ← 레시피 트리 전개 + 머신 선정까지만. **스토어를 읽는 유일한 곳**
  └ run/build/module.tryRunModulePipeline ← 배치 전부
      → 성공: CandidateLeaf 1개
      → 실패: LayoutIssue (그 문구가 UI 실패 라벨로 그대로 나간다)
```

**줄 표는 이 경로 밖이다**(2026-11-01 · 흐름 2 의 첫 조각 · 2026-11-10 `lineTable/` 한 폴더로 모았다) — `lineTable/gamedata/modules.ts` 가 위저드 입력에서 모듈과 부모 모듈마다의 줄 표(그 모듈이 자식 모듈마다 받는 품목 줄 — 줄 표는 부모 모듈마다 하나)를 뽑는다. 품목마다 레시피 · 머신 · 벨트가 다 정해져야 선다(`lineTable/base.ts` · 2026-11-11). 데이터는 정규화한 The Table 들이다(2026-11-20 확정 — 정의는 `docs/auto-layout/lineTable/lineTable-용어사전.md` §4.2). **품목 줄 하나의 The Split Belt Candidate 는 `lineTable/make/` 가 만든다** — `make/build.ts` 의 `makeItemLink` 가 The Belt Line 수마다 The Rule 을 차례로 켜 가며 The State 위에서 센다 — 머신 하나를 Unit 으로 보고(보는 Unit 넓히기 · `make/machine.ts` · 양의 영역은 `make/region.ts` — 2026-11-27), The Small Share Rule 3 도 그 머신을 볼 때 판정한다. 옛 셈(The Belt Line 하나가 Unit · The Small Share Rule 3 은 하나씩 지어 선형 계획으로 확인)은 2026-11-27 에 걷었다 — 왜 바꿨나는 `docs/auto-layout/lineTable/The-State.md` 3판 §5. 고른 하나의 두 범위 표는 `make/amount.ts` 의 선형 계획이다. The Rule 을 더했을 때 지워진 수를 Unit 마다 나누고 혼자 · 함께를 가르는 셈은 `make/removed.ts` 의 `removedOf` 다(2026-11-30 · 짝 넓히기 — `makeItemLink` 가 부르지 않고 화면이 따로 부른다 · 낱말은 임시). 내는 것은 Result Table 들 — The Remaining Count Table · The Remaining State Count Table · The Chosen Split Belt Candidate Table · 고른 하나의 The range of Amount Table · The Cumulative Table — 과, 고른 하나를 The Arrangement 가 받는 옛 꼴 `CandidateRow`(줄마다 child · parent 의 머신 번호 목록)다. 고른 하나는 계획한 양으로는 받는 머신을 다 돌릴 수 있는 짓는 법이다 — 게임에서 다 돈다는 뜻이 아니다. 화면은 셈을 worker(`UI/components/lineTable/make.worker.ts`)에서 돌린다. 옛 `listCandidates`(줄 수 하나의 split belt 후보를 하나씩 늘어놓던 옛 방식) · 묶는 값(`group.ts`) · SQL 의 꼴(`sql.ts`)은 걷었다(2026-11-20). 보류한 요구(줄마다 작은 몫 · 머신마다 줄 둘 · 줄 수가 적은 것)는 코드에 없다 — `tempPlanDocs/줄-표/줄-표.md` §2.3 에만 있다. 줄 표가 읽는 값(대수 · 한 대의 양 · 줄 상한)은 `lineTable/gamedata/valueTable.ts` 의 값 표 행에서 꺼낸다 — 화면의 값 표와 같은 수다. 줄 표가 그 수로 셈하는 값(남는 몫 · 머신 칸 · 가장 적은 줄 수)과 부등식의 끝 수의 출처는 `lineTable/values.ts` 가 판정과 같은 식으로 낸다. 배치 실행의 경로가 아니고, 위 경로의 `module/arith/cut.ts` 등을 부르지 않는다. `lineTable/arrange/` 는 split belt 후보 하나를 두 면에 짓는 도달 가능 영역 배열의 첫 조각이다(2026-11-13 · 놓기 파일을 내고 다시 읽어 견준다 — 계획 `tempPlanDocs/도달-가능-영역-배열/`). 계획 · 결정은 `tempPlanDocs/줄-표/`, 정의는 `tempPlanDocs/split-belt-…-정리/` 의 3판.

**실패는 삼키지 않는다.** 콘솔 `[autoLayout] 모듈 경로 포기 [<kind>]: <detail>` 이 단일 출처다.
자리가 없으면 **만들어 내지 말고** 정직하게 실패시킨다 — 사유 카탈로그는 `shared/issue.ts` 이고,
그 issue 를 **짓는 곳은 `run/policy.ts` 하나**다.

## 새 파일을 어디 둘지 — 두 질문

```
① 무엇에 대한 일인가      형제를 모르면 module · 두 모듈을 알면 link
                          공유 자원이면 channel · 전역 외곽이면 perimeter
                          아무 데도 아니면 shared · 줄 표(흐름 2)면 lineTable
② 무슨 종류의 일인가      types · arith(셈) · ledger(장부) · shape(도형)
                          policy(정책) · emit(찍기) · build(조율) · late(늦은 결정) · gamedata(어댑터)
```

한 종류가 300줄을 넘으면 **그 파일을 폴더로 승격**한다(`module/arith/` · `channel/ledger/`).
폴더 안의 파일 이름은 그때 **주제**가 맡는다(`module/types/line.ts` 가 그 꼴의 시작이다).

## 예약 철학 — 주체 하나가 먼저 잡는다

*"큰 그림을 보는 주체 **하나**가 자리를 먼저 잡고, 뒤 단계는 탐색 없이 놓기만 한다."*
주체가 둘로 갈리면 *"무관한 판정이 이미 끝난 예약을 삼키는"* 버그가 난다(2026-07-21 실측).
그래서 **찍는 코드가 자리를 고르고 있으면 그것은 계층이 새는 것**이다 — `emit` 은 고르지 않는다.

저장소에 남은 탐색은 **하나**다(`shared/route.dijkstraWithJumps` — 납품 사다리의 탐색 칸).

## 검증 (함정 있음)

명령과 기준선은 루트 `CLAUDE.md` 에 있다. 배치를 바꾸는 변경은
거기에 더해 **좌표 덤프 전후 비교**로 확인하고, **바꾼 분기가 실제로 불렸는지**를 먼저 본다 —
전부 통과하는데 바꾼 분기는 한 번도 안 지나는 상황이 실제로 있었다(2026-08-02).

## 문서는 코드 트리의 거울이다

```
module/ ↔ docs/auto-layout/module/     link/ ↔ .../link/     channel/ ↔ .../channel/
perimeter/ ↔ .../perimeter/            나머지 ↔ .../common/
lineTable/ ↔ .../lineTable/  — 흐름 2 의 용어 사전(lineTable-용어사전.md · 2026-11-17) · 선형 계획(선형-계획.md · 2026-11-20 — lp.ts · query.ts 의 부등식) · The State(The-State.md · 3판 2026-11-27 — make/machine.ts · make/region.ts 의 셈: Unit · 보는 Unit 넓히기 · The Frontier · Field 셋 · 양의 영역 · §9.1 이 Field 와 `MState` 의 값을 잇는다) · The Extracting(The-Extracting.md · 임시제목 — The Rule 을 차례로 켜 가며 센 수와 답 하나 꺼내기: make/build.ts 의 `makeItemLink` · make/machine.ts 의 `downCounts` · `extractOne`) · The Region Building(The-Region-Building.md · 임시제목 — make/region.ts 의 `eliminateAll` · `reduce` · `canonical`) · The Forgetting(The-Forgetting.md · 임시제목 — make/machine.ts 의 `feasOnlyAt`).
                               줄 표가 완성되면 tempPlanDocs/줄-표/ 의 사실을 옮긴다
```
