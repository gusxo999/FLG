> 상태: **진행 중 — Step 1(문제 3)을 끝냈다(2026-11-26). 다음은 Step 2(문제 2) — 정할 것 둘(새 Field 이름 · 한도의 수)을 받은 뒤. Step 3(문제 1)은 해결을 모른다 — 조사부터. 하는 차례는 3 → 2 → 1(Step 1 · 2 · 3).**
> 계획서는 [The-State-고칠-것-셋.md](The-State-고칠-것-셋.md). 이름은 임시제목이다. 문제의 번호는 사용자가 적은 차례다 — 1 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 하나씩 확인한다 · 2 여섯 대씩 판이 막는 곳을 빠져나간다 · 3 *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 의 Field 가 The State 만 가른다.

# The State 에서 고칠 것 셋(임시제목)

## 착수 전 읽을 것

- [The-State.md](../../docs/auto-layout/lineTable/The-State.md) — §4.2(The State 의 정의) · §6.2(곁 사실 — 문제 3 의 유도) · §6.3(The Parent-Child Pair 마다 센 수 — 문제 1 · 2) · §7 · §8
- [The-Extracting.md](../../docs/auto-layout/lineTable/The-Extracting.md) — §3(답 하나를 꺼낸다) · §4(The State 위에서 지우지 못하는 것 — 문제 1)
- [용어 사전](../../docs/auto-layout/lineTable/lineTable-용어사전.md) — §2 *The Small Share · The Small Share Rule*(까닭 · 기억을 늘려 본 시험) · §4.2 Parameter Table : The Count Setting Table
- [정의 3판 §2.1](../split-belt-문제와-도달-가능-영역-배열-문제-정리/split-belt-문제와-도달-가능-영역-배열-문제-정리-3판.md) — 제약 전파(2 과도기 · 3 나중 · 4 알고 둔 예외)
- 코드 — `src/autoLayout/lineTable/make/`(`state.ts` 의 `stateCtx` · `step` · `forward` · `backward` · `MAX_PAIR_SPACE` / `build.ts` 의 `countAt` · `makeItemLink` / `amount.ts` 의 `sharesHold` / `rules.ts` 의 `DEFAULT_COUNT_SETTING`) · `src/UI/components/lineTable/`(`LineTablePanel.tsx` 의 worker 처리 · `make.worker.ts`)

## 하지 않는 것

- 머신 여섯 대 이상에서 답을 내는 일(셈의 크기를 줄이기) — 철회한 계획 *띄엄띄엄한 범위* 의 일이었다(줄 표 결정 기록 2026-11-26).
- The Interim Rule 을 바꾸거나 거두기 · 화면에서 끄는 단추.
- 품목 둘 이상 · 시간 한도 · The Goal.
- Step 3(조사)에서 `src/` 고치기 — 스크립트는 이 폴더에.

## 스크립트(이 폴더 · `npx vite-node <파일> <인자>`)

| 파일 | 하는 일 | 인자 |
|---|---|---|
| [잰-것.ts](잰-것.ts) | 앱의 기본에서 *한 머신을 나눠 갖는 …* 을 켜나 끄나에 따라 The State 수 · 시간 · 기억(계획서 §1.2 · §1.3 의 표). Step 1 뒤로는 *두 끝에서 같은 차례* 를 켠 채라 켜나 끄나 같다 — §1.3 의 *지금* 칸은 Step 1 전 코드의 수 | `N d M p cap L adjacent(0·1) [between·levels·make]` |

## 결정 기록

| 날짜 | 정한 것 | 까닭 | 원문 |
|---|---|---|---|
| 2026-11-26 | 계획을 세운다 · 하는 차례는 3 → 2 → 1 | 문제 3 은 유도가 서 있고 정할 것이 없다. 문제 2 의 한도는 문제 3 을 고친 뒤의 The State 로 재야 한다(문제 3 이 여섯 대씩의 The Belt Line 사이 셈을 374 MB → 50 MB 로 줄인다). 문제 1 은 조사이고 결과를 모른다 *(AI)* | *"이 세가지를 고칠 계획서를 작성해주세요. 기본적인 문제 정의만해주셔도좋고, 해결방법이 너무나도 당연하다면 해결방법도 계획서에 작성해주세요. 모르면 모른다고 계획서에 작성해주세요."* |
| 2026-11-26 | **Step 1 을 했다** — 함께 켜면 Field 셋을 두지 않는다. 계획서의 할 일 그대로 · 남은 경우의 수와 고른 하나는 그대로 · *한 머신을 나눠 갖는 …* 행의 The State 수가 앞 행과 같아졌다. 기록은 [줄 표 결정 기록](../줄-표/CLAUDE.md) 2026-11-26 | 계획서 §4 Step 1 · 사용자 승인 | *"네 문제 3 진행해주시고 완료뒤 계획서 정리 및 커밋해주세요."* |
