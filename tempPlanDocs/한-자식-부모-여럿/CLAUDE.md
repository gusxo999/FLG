> 상태: **승인 대기(2026-11-20)** — 사용자가 *자식 모듈 하나가 같은 품목을 부모 모듈 둘에게 보내는 기능을 어디서부터 시작하나* 를 물어 세운 임시 계획이다. 답은 *오늘 확정한 표 형식(용어 사전 §4.2 · Table 초안 6)의 view 둘(Module View · Item Link View)에서 나무 전제를 걷어 내는 것부터* 다 — The Table 들은 이미 담아 바뀌지 않는다. 코드는 하나의 품목 기능을 지으며 입구를 view 꼴로 바꿀 때 함께, 셈(The Rule · The State)의 넓힘은 하나의 품목 기능 뒤다. **다음: 사용자가 계획서 §9 의 셋(언제 자식 모듈을 하나로 두나 · 품목 줄의 뜻 · 언제 시작하나)에 답한다.** 계획서는 [한-자식-부모-여럿.md](한-자식-부모-여럿.md). **2026-12-09 — 초안을 쓰지 않는다(사용자).** 계획서 Step 0 의 *초안을 만든다* 는 다시 시작할 때 앱 화면(`FormulaView`) 기준으로 다시 세운다.

# 한 자식이 부모 여럿에게 — 자식 모듈 하나가 같은 품목을 부모 모듈 둘 이상에게 보낸다

정의 3판 범위표의 모듈 짝 항목(R1)이 문제의 범위에 넣어 두고 아직 다루지 않는 값 *한 자식이 부모 여럿에게* 를 흐름 2(줄 표에서 시작하는 새 길 — `src/autoLayout/lineTable/`)에서 다루는 일이다. 지금 레시피 트리는 같은 품목을 부모마다 따로 펼쳐 자식 모듈을 둘 짓는다(물류 과학 팩의 톱니바퀴가 그 예 — 계획서 §1.2).

머신 단위의 일(The child 한 대가 The parent 여럿에게)은 이미 줄 표에 있어 이 계획의 일이 아니다. 정의는 split belt 정리 폴더(3판)에서 넓히고, view 정의는 용어 사전 §4.2 에서 고친다 — 이 폴더는 그 둘에 걸친 차례만 든다.

## 착수 전 읽을 것

- **[The Belt Line Table 의 용어 사전](../../docs/auto-layout/lineTable/lineTable-용어사전.md) — 먼저 읽는다.** §4.2(확정한 표 형식 — view 들의 표에서 Module View · Item Link View 가 나무를 전제한다 · Option Table : The Visit Sequence Table 과 Result Table 들은 `Module` · `Item Link` 로 가른다) · §2(The Machine Column · The Face · The Belt Line · Visit Sequence — The Belt Line 이 부모 모듈 하나에서 끝나는 까닭) · §3(The State) · §1.5(표를 말하는 법)
- [계획서](한-자식-부모-여럿.md)
- 표 형식
  - [줄 표 결정 기록](../줄-표/CLAUDE.md) 2026-11-18(갈라 담기만 · 품목 줄을 자식 모듈 하나로 가른다 — 까닭이 *나무라서*) · 2026-11-19 ~ 20(작은 몫 Rule 문장 셋 · 셋째 문장은 하나씩 확인 · 표 형식 확정)
- 정의 [3판](../split-belt-문제와-도달-가능-영역-배열-문제-정리/split-belt-문제와-도달-가능-영역-배열-문제-정리-3판.md)
  - §9 범위표의 모듈 짝(R1)과 자식 주는 면의 줄(R5)
  - §6.1 품목이 여럿일 때의 출발점 — *품목끼리 양은 안 섞이므로 따로 해도 잃는 것이 없다*(이 까닭이 부모 모듈 둘에서는 서지 않는다 — 계획서 §4.1)
  - §14.1 다섯 문제(모듈 사이 문제는 이 계획 밖)
- 코드(흐름 2)
  - `src/autoLayout/lineTable/gamedata/modules.ts` — `LineModule.parentKey` · `LineLink` · `LineTableUnit`(부모 모듈마다)
  - `src/autoLayout/lineTable/gamedata/valueTable.ts` — 대수를 트리 위에서 아래로 · 머리말의 *위저드 미리보기와 같은 함수*
  - `src/autoLayout/lineTable/base.ts`(`LinkValues` · `specOf`) · `types.ts`(`LinkSpec` — 부모 쪽 하나) · `query.ts`(`minLineCount` · `listCandidates`)
  - `src/autoLayout/tree/arith/recipe.ts` `expandRecipeTree` — 흐름 1 · 위저드와 함께 쓴다. **고치지 않는다**
  - `src/UI/store/wizardDecided.ts` — 위저드가 같은 트리로 대수를 센다(계획서 Step 1 의 정할 것)
- 흐름 1 의 사실 — `docs/auto-layout/common/known-limits.md` §7(다중 부모 공유 자식 미처리) · `docs/auto-layout/common/layout-models.md`(DAG 를 못 그린다) · `docs/auto-layout/common/placement-search.md` §10.1(비-목표) · `docs/용어사전.md` *레시피 트리* · *DAG*
- [선형 계획](../../docs/auto-layout/lineTable/선형-계획.md) §3 · §7 — Step 2 에서(모르는 수와 지금 코드의 수직선 칸)
- `tempPlanDocs/재료-둘-이상-부모/judgements.md` J11 — 같은 품목의 **바깥 상자** 를 하나로 두는 다른 문제다. 섞지 않는다

## 하지 않는 것

- **Step 0 에서 코드를 고치지 않는다.** 입구 코드는 하나의 품목 기능을 지으며 view 꼴로 바뀐다 — 그 전에 고치면 옛 꼴과 새 꼴에 두 번 고친다(계획서 §3).
- **The Table 들(Option Table · Result Table · Parameter Table)의 정의를 고치지 않는다.** 나무 전제는 view 둘에만 있다(계획서 §2). The Table 을 고쳐야 할 것 같으면 그것은 이 계획의 범위가 넓어진 것이라 먼저 묻는다.
- **`expandRecipeTree` 와 흐름 1 을 고치지 않는다.** 흐름 1 의 모듈 위치는 나무만 그린다. 흐름 2 의 입구가 같은 품목의 모듈을 하나로 모은다.
- **도달 가능 영역 배열 · 모듈 사이 문제(출입구 차례 · 모듈 위치 · 채널)를 다루지 않는다** — 흐름 2 에 아직 그 단계가 없다.
- **벨트 하나가 부모 모듈 둘의 앞을 차례로 지나는 꼴을 담지 않는다** — The Face 와 The Parent Visit Sequence 의 정의를 고치는 일이다.
- **하나로 두는 것이 나은지를 코드가 고르지 않는다** — 그 판정은 모듈 위치를 읽는다.
- **품목 여럿이 한 면을 함께 쓰는 것 · 한 부모 모듈이 같은 품목을 자식 모듈 여럿에서 받는 것** 은 이 계획 밖이다.

## 결정 기록

| 날짜 | 결정 | 까닭 | 원문 |
|---|---|---|---|
| — | 아직 없다 | | |
