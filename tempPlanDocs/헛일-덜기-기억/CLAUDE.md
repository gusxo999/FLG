> 상태: **완료(폐기 예정)** — Step 1 끝 · Step 2 는 길을 찾지 못해 닫음 · Step 3 열지 않음(2026-11-27). 설계 근거와 남은 것은 docs/auto-layout/lineTable/The-State.md §5.3 · §7 로 옮겼다.
> 계획서는 [헛일-덜기-기억.md](헛일-덜기-기억.md). 짝 계획 [헛일-덜기-영역-짓기](../헛일-덜기-영역-짓기/CLAUDE.md) 와 따로 진행하고 따로 끝난다(사용자 *"B C 는 분리시켜주세요"* — 대화에서 이 계획이 C, 짝이 B 다).
> 두 계획을 묶는 이름 *헛일 덜기*(영어 *The Waste Reduction*)는 AI 가 권한 임시제목이다 — 용어 선정이 필요하다. 이름이 바뀌면 두 폴더 이름도 바꾼다.

# 헛일 덜기 — 기억(임시제목)

## 착수 전 반드시 읽을 것

- [The-State.md](../../docs/auto-layout/lineTable/The-State.md) 3판 — §5(The Frontier · 가장 작은 기억) · §6(Field 셋 — `Visit Status` · `Previous Machine Visitors` · `Amount Region`) · §7(Unit 을 볼 때 판정하는 것 · 남은 합) · §8(양의 영역 · 합이 정해진 평면) · §9
- [The-Extracting.md](../../docs/auto-layout/lineTable/The-Extracting.md) — §1(`State Count` — The State 가 가장 많은 Unit 의 가짓수) · §3(뒤에서부터 센 수 · 답을 꺼내는 차례)
- 짝 계획의 계획서 §1.2(같은 영역을 다른 부등식으로 적는다 — 이 계획이 줄이는 것과 다르다)
- 코드 — `src/autoLayout/lineTable/make/machine.ts` 의 `machineCtx` · `view` · `widen`

## 하지 않는 것

- 영역을 짓는 법(`region.ts`) — 짝 계획의 일이다.
- A(`Apply Order` 바꾸기) — 짝 계획서 §2. 사용자가 들이자고 하면 따로 한다.
- *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 다시 켜기. 이 계획의 Step 1 은 켠 판에서 돌지 않게 막는다.
- 답을 꺼내는 차례 · Result Table 의 꼴 · 품목 둘 이상 · 화면.

## 스크립트(`npx vite-node <파일>`)

| 파일 | 하는 일 |
|---|---|
| [꼭-필요한-State.ts](꼭-필요한-State.ts) | 느린 판(The parent 2 × 12/s · The child 3 × 9/s · The Belt Line Cap 7.5/s · The Belt Line 넷 · The Interim Rule 끔)에서 Unit 마다 지은 The State 수와, 뒤에 남은 Unit 들의 판정이 같은 것끼리 묶은 수 |
| 짝 계획 폴더의 [시험셈](../헛일-덜기-영역-짓기/시험셈/machine.ts) · [같은가.ts](../헛일-덜기-영역-짓기/같은가.ts) · [시간.ts](../헛일-덜기-영역-짓기/시간.ts) | 스위치 `lastFeas` 가 이 계획의 C1 이다. 짝 계획 폴더를 먼저 지우면 이 폴더로 옮긴다 |

## 결정 기록

| 날짜 | 정한 것 | 까닭 | 원문 |
|---|---|---|---|
| 2026-11-27 | **계획을 세운다(승인 대기)** — Step 1 마지막 Unit 앞에서는 해가 있나만 남긴다(C1) → Step 2 뒤가 가르지 않는 차이를 잊는 길을 찾는다(조사) → Step 3 짓는다(Step 2 가 길을 찾았을 때만). 짝 계획(B)과 따로 | 느린 판에서 지은 The State 가 꼭 필요한 수의 몇 배다(The child 2 뒤 2,364 대 278 · The parent 1 뒤 3,394 대 70). C1 은 유도가 서고 시험셈에서 느린 판 78.8 → 5.9 초다. 나머지는 길을 모른다 *(AI)* | *"고칠길 셋 전부 좋습니다. 셋다 시도해봐주세요."* · *"계획서 작성바랍니다. B C 는 분리시켜주세요."* |
