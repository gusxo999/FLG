# autoLayout/ — 자동 레이아웃 = 줄 표(흐름 2)

```
lineTable/  줄 표 — 화면만 부른다(입구 gamedata/ 도 이 안)
tree/       레시피 트리 · 머신 대수(arith/recipe) · 레시피를 돌릴 머신 고르기(gamedata/picker)
shared/     위저드 입력 타입(types.ts · WizardInput) · 벨트 · 인서터 처리량(arith/)
```

**배치 실행(흐름 1)은 없다**(2026-12-07 사용자 결정 1). 모듈 · 링크 · 채널 · 외곽 · `run/` 과 「레이아웃 생성」 단추를
코드 · 시험 · 문서째 걷었다 — AI 가 흐름 1 을 기준으로 판단할 길을 없애려는 결정이다(스위치로 끄면 끈 코드가 판단의 근거로 남는다).
옛 모습은 git 태그 `flow1-last` 에만 있다. 흐름 1 에서 남긴 것은 줄 표 · 위저드가 쓰던 것뿐이다 —
레시피 트리 셈(`tree/arith/recipe.ts`) · 머신 고르기(`tree/gamedata/picker.ts` — 옛 `run/gamedata/picker.ts` 에서 굶주림 보상을 뺐다) ·
벨트 · 인서터 처리량(`shared/arith/`) · 위저드 입력(`shared/types.ts` — 옛 `ContainerWizardInput`) ·
유체 상자 해석(`src/factorio/fluidBoxes.ts` — 옛 `module/gamedata.ts`).

**줄 표**(2026-11-01 · 흐름 2 의 첫 조각 · 2026-11-10 `lineTable/` 한 폴더로 모았다) — `lineTable/gamedata/modules.ts` 가 위저드 입력에서 모듈과 부모 모듈마다의 줄 표(그 모듈이 자식 모듈마다 받는 품목 줄 — 줄 표는 부모 모듈마다 하나)를 뽑는다. 품목마다 레시피 · 머신 · 벨트가 다 정해져야 선다(`lineTable/base.ts` · 2026-11-11). 데이터는 정규화한 The Table 들이다(2026-11-20 확정 — 정의는 `docs/auto-layout/lineTable/lineTable-용어사전.md` §4.2). **품목 줄 하나의 셈은 `lineTable/make/` 다 — 경우의 수 식의 뼈대(2026-12-07)** — `make/build.ts` 의 `makeItemLink` 가 다섯 걸음(받은 값 → 줄 수 → 원점 → The Rule 을 `Apply Order` 대로 → 끝)을 밟는다. 식이 정의된 The Rule(지금은 *이어진 번호* · *두 끝에서 같은 차례* — `make/formula.ts` · 2026-12-09)까지 셈하고, 나머지 The Rule 과 끝(무엇을 고르나 · 두 범위 표 · 배열에 넘기는 것)은 미구현으로 결과(`pendingRules` · `pending`)와 화면에 드러낸다 — 옛 셈으로 메우지 않는다. 화면의 후보 모듈 표(적용한 The Rule 을 건 뒤 · 없으면 원점)에 보일 것은 `make/endState.ts` 가 줄 수마다 낸다(2026-12-18 — 남은 수는 식의 값, 남은 것 하나와 The Rule 마다 지운 것 하나 · 어긴 칸은 식이 세는 차례로 찾는다). The Interim Rule 은 늘 켜고(끈 꼴은 정의하지 않는다), `Apply Order` 에서 한 자리 안의 맨 앞에 둔다(같은 날 — 까닭은 `make/rules.ts` 머리말). 옛 셈(The State 위에서 머신 하나를 Unit 으로 보는 보는 Unit 넓히기 — `docs/auto-layout/lineTable/The-State.md` 3판)은 시험 전용 잣대 `lineTable/ruler/` 로 옮겼다 — 식의 값을 대조하는 시험과 배열 시험만 부른다. 두 범위 표의 선형 계획은 `make/amount.ts` 에 그대로 있다(고른 하나가 생기면 쓴다). 계획 · 결정은 `tempPlanDocs/경우의-수-식/`. 화면은 셈을 worker(`UI/components/lineTable/make.worker.ts`)에서 돌리고, 결과를 `UI/components/lineTable/FormulaView.tsx`(The Rule 을 보이는 곳은 이것 하나 — 2026-12-07 · 따로 초안 페이지를 두지 않는다)로 보인다. 입력은 위저드의 값 또는 게임 데이터 없이 여는 보기 판(`UI/components/lineTable/examples.ts` — 판마다 무엇을 보이려고 있나 설명)이다. 옛 `listCandidates`(줄 수 하나의 split belt 후보를 하나씩 늘어놓던 옛 방식) · 묶는 값(`group.ts`) · SQL 의 꼴(`sql.ts`)은 걷었다(2026-11-20). 보류한 요구(줄마다 작은 몫 · 머신마다 줄 둘 · 줄 수가 적은 것)는 코드에 없다 — `tempPlanDocs/줄-표/줄-표.md` §2.3 에만 있다. 줄 표가 읽는 값(대수 · 한 대의 양 · 줄 상한)은 `lineTable/gamedata/valueTable.ts` 의 값 표 행에서 꺼낸다 — 화면의 값 표와 같은 수다. 줄 표가 그 수로 셈하는 값(남는 몫 · 머신 칸 · 가장 적은 줄 수)과 부등식의 끝 수의 출처는 `lineTable/values.ts` 가 판정과 같은 식으로 낸다. `lineTable/arrange/` 는 split belt 후보 하나를 두 면에 짓는 도달 가능 영역 배열의 첫 조각이다(2026-11-13 · 놓기 파일을 내고 다시 읽어 견준다 — 계획 `tempPlanDocs/도달-가능-영역-배열/`). 계획 · 결정은 `tempPlanDocs/줄-표/`, 정의는 `tempPlanDocs/split-belt-…-정리/` 의 3판.

## 새 파일을 어디 둘지

줄 표의 일이면 `lineTable/` 안 — 그 폴더의 차례(`gamedata/` 입구 · `make/` 셈 · `arrange/` 배열 · `ruler/` 시험 전용 잣대)를 따른다.
레시피 트리 · 머신 대수면 `tree/`, 둘 다 쓰는 처리량 · 입력 타입이면 `shared/`. 만든 뒤 `git status` 로 자리를 확인한다.

## 문서

`docs/auto-layout/lineTable/` — 흐름 2 의 용어 사전(lineTable-용어사전.md · 2026-11-17) · 선형 계획(선형-계획.md · 2026-11-20 — lp.ts · query.ts 의 부등식) · The State(The-State.md · 3판 2026-11-27 — ruler/machine.ts · ruler/region.ts 의 셈(2026-12-07 시험 전용 잣대): Unit · 보는 Unit 넓히기 · The Frontier · Field 둘 · 양의 영역 · §9.1 이 Field 와 `MState` 의 값을 잇는다) · The Extracting(The-Extracting.md · 임시제목 — The Rule 을 차례로 켜 가며 센 수와 답 하나 꺼내기: ruler/build.ts 의 `countItemLink` · ruler/machine.ts 의 `downCounts` · `extractOne`) · The Region Building(The-Region-Building.md · 임시제목 — ruler/region.ts 의 `eliminateAll` · `reduce` · `canonical`) · The Forgetting(The-Forgetting.md · 임시제목 — ruler/machine.ts 의 `feasOnlyAt`) · The Rule Book(The-Rule-Book/ · 2026-12-11 · 규칙마다 한 파일 `<규칙 id>.html` · 차례 index.html — The Rule 마다 주장(무엇을 잃지 않나) · 유도 · 반례. 판의 값을 셈하지 않는다 · 지금은 make/formula.ts 의 `contiguousStep`(§3) · `noOverlapStep`(§4) · `noCrossStep`(§5) · `lineNumberStep`(§6)).
줄 표가 완성되면 `tempPlanDocs/줄-표/` 의 사실을 옮긴다.
