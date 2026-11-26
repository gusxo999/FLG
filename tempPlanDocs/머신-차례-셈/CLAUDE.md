> 상태: **완료(폐기 예정) — Step 1 · 2 · 3 을 끝냈다(2026-11-27). `makeItemLink` 는 머신 하나를 Unit 으로 보는 셈으로 세고, 옛 셈은 걷었으며, 문서(The-State 3판 · The-Extracting)가 새 셈을 말한다. 남은 판단 대기는 줄 표 결정 기록으로 옮겼다. 이 폴더는 다음 커밋에서 지운다.**
> 계획서는 [머신-차례-셈.md](머신-차례-셈.md). 출발은 계획 [The-State-고칠-것-셋](../The-State-고칠-것-셋/CLAUDE.md) 의 문제 2(2026-11-26 다시 쓴 정의) · Step 2(가장 작은 기억) · Step 2 뒤 조사(시험 셈). 그 계획의 문제 1(*The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 하나씩 확인한다)과 Step 2 곁 일(크기를 세어 막는다)도 이 계획이 맡는다.

# 머신 차례 셈(임시제목)

## 착수 전 읽을 것

- 계획 The-State-고칠-것-셋 의 계획서 — §1.2(문제 2 — 원인 · 방향 · 보기) · Step 2(가장 작은 기억의 표) · *Step 2 뒤 조사*(왜 이 꼴인가 · 대안 넷 · 시험 셈의 표)
- 시험 셈 — `../The-State-고칠-것-셋/머신-차례-셈.ts`(앞에서부터만 · 상태 + 영역 · 남은 합) · `머신-차례-상태-견줌.ts` · `가장-작은-기억-견줌.ts`. 그 계획 폴더를 지울 때 이 폴더로 옮긴다
- [The-State.md](../../docs/auto-layout/lineTable/The-State.md) — §1 ~ §4 · §6.3(The Parent-Child Pair 마다 센 수 — 걷을 셈) · §8
- [The-Extracting.md](../../docs/auto-layout/lineTable/The-Extracting.md) — §3(뒤에서부터 센 수 · 답 꺼내기) · §4(The State 위에서 지우지 못하는 것) · §5
- [선형-계획.md](../../docs/auto-layout/lineTable/선형-계획.md) — 모르는 수 · 열린 셈과 닫힌 셈(0 보다 많이)
- [용어 사전](../../docs/auto-layout/lineTable/lineTable-용어사전.md) — §2 The Small Share · §4.2 Result Table 들 · Parameter Table : The Count Setting Table
- 코드 — `src/autoLayout/lineTable/make/`(`state.ts` · `build.ts` · `amount.ts` · `rules.ts` · `types.ts` · `visit.ts`) · `src/autoLayout/lineTable/lp.ts` · `src/UI/components/lineTable/`(`make.worker.ts` · `LineTablePanel.tsx`)

## 하지 않는 것

- 품목 둘 이상 · The Goal(다 지키는 경우 가운데 고르는 기준) · The Interim Rule 을 바꾸거나 거두기.
- 배열(`lineTable/arrange/`) — 받는 꼴(`CandidateRow`)은 그대로 둔다.
- 시간 다듬기 — 다만 화면의 worker 가 멈추지 않는지는 Step 2 에서 잰다.
- Step 1(조사)에서 `src/` 고치기 — 스크립트는 이 폴더에.
- Step 2 에서 옛 셈(`state.ts`)과 그 시험을 걷기 — 새 셈이 견주는 잣대로 Step 3 까지 둔다.

## 스크립트(이 폴더 · `npx vite-node <파일> <인자>`)

| 파일 | 하는 일 | 인자 |
|---|---|---|
| [영역-견줌.ts](영역-견줌.ts) | Step 1 — 머신 차례(The child 먼저)로 Unit 을 하나씩 보며 영역을 정확한 부등식으로 적는 시험 셈. Unit 마다 The State 수 · 끝까지 지키는 경우의 수. `check` 는 지금 셈과 견주고, `compare` 는 {−1, 0, 1} 꼴로 다시 묶어 다른 영역을 묶었나를 센다(느리다) · `debug` 는 그런 묶음을 보인다 | `N d M p cap L interim(0·1) [check] [compare] [debug]` |

## 결정 기록

| 날짜 | 정한 것 | 까닭 | 원문 |
|---|---|---|---|
| 2026-11-26 | **계획을 세운다(승인 대기)** — 머신 하나를 한 자리로 보는 셈을 `src/` 에 짓고 지금 셈(The Belt Line 하나가 한 자리 · The Parent-Child Pair 마다 센 수)을 걷는다. 차례는 영역을 적는 법의 근거 → 셈 → 걷기와 문서 | 같은 The State 의 뜻을 영역을 적는 법이 정한다 — 틀리면 남은 경우의 수가 틀린다. 시험 셈의 방향 목록은 유도로 모자랄 수 있다(계획서 §1.4) *(AI)* | *"대답해주시고 임시제목으로 셈의 계획을 세워주세요."* |
| 2026-11-27 | **낱말을 정했다 — Unit(셈이 한 번에 보는 것 · 옛 자리) · 보는 Unit 넓히기(The Viewed Unit Widening · 옛 자리를 하나씩 붙인다).** 용어 사전 §3 · §5. *본 Unit 들과 아직 보지 않은 Unit 들이 함께 읽는 것* 의 이름은 판단 대기 — 사용자 *전체 Unit 읽기*, AI 는 권하지 않고 *둘 다 닿는 머신이나 The Belt Line* 에 The Frontier 를 권함 | 사용자 결정 · 영어 이름은 사용자가 AI 에게 맡겼다 — 과정 하나의 이름이라 The 를 붙인다(The Extracting 처럼) · Unit 은 종류의 말이라 붙이지 않는다(Field 처럼) *(AI)* | *"'보는 Unit 넓히기' 라고 합시다. 영어명도 적절히 정해주세요. 자리의 새이름 Unit 좋습니다. … '전체 Unit 읽기' 판단바랍니다. step 1 진행해주세요."* |
| 2026-11-27 | **Step 1 을 했다 — 영역을 정확한 부등식으로 적는다**(계획서 Step 1). {−1, 0, 1} 꼴은 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 이 없으면 넉넉하고(g-폴리매트로이드), 있으면 The Belt Line 셋부터 모자랄 수 있다(면 (0, 2, 1) 등). 미리 셀 수 있는 방향 목록은 2,617 가지로 불어 쓸 수 없다. 정확한 꼴은 판 아홉에서 끝까지 지키는 경우의 수가 지금 셈 · 하나씩 늘어놓은 셈과 같고, The State 수가 {−1, 0, 1} 꼴과 거의 같으며 큰 판에서 더 빠르다 | 같은 The State 의 뜻이 방향 목록에 기대지 않고 정확해진다 *(AI — 유도와 잼)* | 같은 원문 |
| 2026-11-27 | **The Frontier 를 정했다** — 본 Unit 들과 아직 보지 않은 Unit 들이 둘 다 닿는 머신이나 The Belt Line(용어 사전 §3). *함께 읽는 것* 에는 따로 이름을 두지 않는다 | 사용자 결정 | *"용어 The Frontier 라고 하겠습니다."* |
| 2026-11-27 | **Step 2 를 했다** — `make/region.ts` · `make/machine.ts` 를 두고 `makeItemLink` · `allCandidates` 가 그것으로 센다. The Small Share Rule 3 의 `Counting Method` 가 The State 로 셈이 됐다. 정한 것 다섯(답을 꺼내는 차례 · State Count 의 뜻 · State Count Limit 50,000 · 부동소수점 · 남은 자리를 다듬지 않음)과 앞당긴 것 하나(옛 Field `Full Count Limit` · `Build Try Limit` 을 걷음 — 셈이 쓰지 않아 화면이 틀린 말을 하게 되어서) — 계획서 Step 2 | 계획서 Step 2 의 불변 · 관문 — 남은 경우의 수가 옛 셈과 같고 6 × 6 이 답을 낸다 *(AI — 잼)* | *"step 2 진행해주세요."* |
| 2026-11-27 | **Step 3 을 했다** — 옛 셈 `state.ts` · `remainingRange` · 화면의 늘 한 점인 칸 · *하나씩 확인* 을 걷고 The-State 3판 · The-Extracting 을 썼다. `sharesHold` 는 시험의 잣대로 남겼다(계획에서 바꿈 — 새 셈 밖의 유일한 견줌) | 계획서 Step 3 *(AI)* | *"네 step 3 진행해주세요."* |
