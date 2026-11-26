> 상태: **끝남(폐기 예정) — 문제 3 은 Step 1 이 고쳤고(2026-11-26), 문제 1 · 2 와 Step 2 곁 일은 계획 [머신-차례-셈](../머신-차례-셈/CLAUDE.md) 의 Step 2 가 풀었다(2026-11-27 — The Small Share Rule 3 을 The State 로 세고 · 머신 여섯 대 이상에서 답을 내고 · State Count Limit 으로 막는다). 남길 것(Step 2 의 표 · 스크립트 셋)은 머신-차례-셈 Step 3 에서 옮기고 이 폴더를 지운다.**
> 계획서는 [The-State-고칠-것-셋.md](The-State-고칠-것-셋.md). 이름은 임시제목이다. 문제의 번호는 사용자가 적은 차례다 — 1 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 하나씩 확인한다 · 2 The Belt Line 을 한 자리로 붙이는 차례에서는 앞에 채운 자리들과 뒤에 붙일 자리들이 함께 읽는 것이 모든 머신이라 The State 가 묶지 못한다(머신 여섯 대씩에서 메모리가 모자란 원인) · 3 *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 의 Field 가 The State 만 가른다.

# The State 에서 고칠 것 셋(임시제목)

## 착수 전 읽을 것

- [The-State.md](../../docs/auto-layout/lineTable/The-State.md) — §4.2(The State 의 정의) · §6.2(곁 사실 — 문제 3 의 유도) · §6.3(The Parent-Child Pair 마다 센 수 — 문제 1 · 2) · §7 · §8
- [The-Extracting.md](../../docs/auto-layout/lineTable/The-Extracting.md) — §3(답 하나를 꺼낸다) · §4(The State 위에서 지우지 못하는 것 — 문제 1)
- [용어 사전](../../docs/auto-layout/lineTable/lineTable-용어사전.md) — §2 *The Small Share · The Small Share Rule*(까닭 · 기억을 늘려 본 시험) · §4.2 Parameter Table : The Count Setting Table
- [정의 3판 §2.1](../split-belt-문제와-도달-가능-영역-배열-문제-정리/split-belt-문제와-도달-가능-영역-배열-문제-정리-3판.md) — 제약 전파(2 과도기 · 3 나중 · 4 알고 둔 예외)
- 코드 — `src/autoLayout/lineTable/make/`(`state.ts` 의 `stateCtx` · `step` · `forward` · `backward` · `MAX_PAIR_SPACE` / `build.ts` 의 `countAt` · `makeItemLink` / `amount.ts` 의 `sharesHold` · `rangesOf` / `rules.ts` 의 `DEFAULT_COUNT_SETTING`) · `src/UI/components/lineTable/`(`LineTablePanel.tsx` 의 worker 처리 · `make.worker.ts`)
- Step 2 — 철회한 계획 *띄엄띄엄한 범위*(커밋 `02d8a70` 의 `tempPlanDocs/띄엄띄엄한-범위/`): The Belt Line 차례 · The Interim Rule 을 켠 판에서 둘 다 닿는 머신 하나만 기억한 셈과 잰 수 · `가장-작은-기억.ts`(뒤 판정이 같은 것끼리 묶은 수를 세는 셈 — Step 2 가 같은 종류를 머신 차례로도 센다)

## 하지 않는 것

- 머신 차례로 붙이기를 짓는 일 — Step 2 가 (가) 로 끝나면 따로 계획한다. *띄엄띄엄한 범위* 는 다시 꺼내지 않는다(The Interim Rule 을 켰을 때만 선다 — 줄 표 결정 기록 2026-11-26).
- The Interim Rule 을 바꾸거나 거두기 · 화면에서 끄는 단추.
- 품목 둘 이상 · 시간 한도 · The Goal.
- Step 2 · Step 3(조사)에서 `src/` 고치기 — 스크립트는 이 폴더에.

## 스크립트(이 폴더 · `npx vite-node <파일> <인자>`)

| 파일 | 하는 일 | 인자 |
|---|---|---|
| [잰-것.ts](잰-것.ts) | 앱의 기본에서 *한 머신을 나눠 갖는 …* 을 켜나 끄나에 따라 The State 수 · 시간 · 기억(계획서 §1.2 · §1.3 의 표). Step 1 뒤로는 *두 끝에서 같은 차례* 를 켠 채라 켜나 끄나 같다 — §1.3 의 *지금* 칸은 Step 1 전 코드의 수 | `N d M p cap L adjacent(0·1) [between·levels·make]` |
| [가장-작은-기억-견줌.ts](가장-작은-기억-견줌.ts) | Step 2 — 끝까지 지키는 경우를 다 만들어, 채우는 차례 넷(The Belt Line · 머신 The child 먼저 · The parent 먼저 · 두 끝 번갈아)으로 자리마다 뒤 판정이 같은 것끼리 묶은 수 · 지금 셈의 The State 수 · 머신 자리의 표시가 경우와 하나씩 맞나. `dfs` 는 지금 셈이 무거운 판에서 경우를 The Belt Line 사이의 The Rule 로만 줄여 다 만든다 | `N d M p cap L interim(0·1) [SR3 0·1] [dfs]` |
| [머신-차례-상태-견줌.ts](머신-차례-상태-견줌.ts) | Step 2 뒤 조사 — 끝까지 지키는 경우의 앞 자리만으로, 머신 차례(The child 먼저)의 *지을 The State*(상태 + 양의 영역) 수와 가장 작은 기억을 견주고 모자라지 않나를 본다 | `N d M p cap L interim(0·1) [dfs]` |
| [머신-차례-셈.ts](머신-차례-셈.ts) | Step 2 뒤 조사 — 머신 차례로 채우는 시험 셈(앞에서부터만). 자리마다 The State 수 · 끝까지 지키는 경우의 수 · 시간 · 메모리. `check` 는 지금 셈과 경우의 수를 견주고, `sum` 은 남은 합을 영역에 더한다 | `N d M p cap L interim(0·1) [check] [sum]` |

## 결정 기록

| 날짜 | 정한 것 | 까닭 | 원문 |
|---|---|---|---|
| 2026-11-26 | 계획을 세운다 · 하는 차례는 3 → 2 → 1 | 문제 3 은 유도가 서 있고 정할 것이 없다. 문제 2 의 한도는 문제 3 을 고친 뒤의 The State 로 재야 한다(문제 3 이 여섯 대씩의 The Belt Line 사이 셈을 374 MB → 50 MB 로 줄인다). 문제 1 은 조사이고 결과를 모른다 *(AI)* | *"이 세가지를 고칠 계획서를 작성해주세요. 기본적인 문제 정의만해주셔도좋고, 해결방법이 너무나도 당연하다면 해결방법도 계획서에 작성해주세요. 모르면 모른다고 계획서에 작성해주세요."* |
| 2026-11-26 | **Step 1 을 했다** — 함께 켜면 Field 셋을 두지 않는다. 계획서의 할 일 그대로 · 남은 경우의 수와 고른 하나는 그대로 · *한 머신을 나눠 갖는 …* 행의 The State 수가 앞 행과 같아졌다. 기록은 [줄 표 결정 기록](../줄-표/CLAUDE.md) 2026-11-26 | 계획서 §4 Step 1 · 사용자 승인 | *"네 문제 3 진행해주시고 완료뒤 계획서 정리 및 커밋해주세요."* |
| 2026-11-26 | **문제 2 를 다시 정의했다** — *막는 곳이 크기를 보지 않는다* 에서 *The Belt Line 을 한 자리로 붙이면 The State 가 묶지 못한다* 로(계획서 §1.2). 방향은 머신 차례로 붙이기(임시제목 · 대화의 대안 1). Step 2 는 두 차례의 가장 작은 기억을 견주는 조사로 바꾸고, 앞판 Step 2(짓는 동안 세어 막기)는 *Step 2 곁 일* 로 옮겼다. 하지 않는 것의 *셈의 크기를 줄이기* 를 거뒀다. 견준 다른 길 — The Belt Line 차례에서 켠 판의 좁아짐만 쓰는 셈(*띄엄띄엄한 범위* — 철회한 까닭이 그대로) · 지금 셈을 두고 막기만(알고리즘을 고치지 않는다) | 메모리 부족은 *The State 수 × The State 하나의 크기* 의 결과이고, The State 가 묶지 못하는 원인은 앞 자리와 뒤 자리가 둘 다 닿는 것이 모든 머신이라서다. 머신을 한 자리로 두면 둘 다 닿는 것이 The Belt Line 이라 The Interim Rule 에 기대지 않고 줄 수 있고, *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 이 읽는 값도 한 머신을 붙일 때 다 갖춰진다 *(AI — 유도 · 판으로 확인하지 않았다)* | *"문제 2 가 지금 메모리가 부족한게 문제라고했는데, 제 생각에는 사실 알고리즘이 문제입니다. 수많은 경우의 수를 적절히 처리하지 못하고있는 상황이라고 할수있습니다."* · *"문제 2를 대안1 방법으로 다시 정의하라는뜻입니다."* |
| 2026-11-26 | **Step 2 를 했다** — 판 열둘에서 채우는 차례 넷의 가장 작은 기억(계획서 Step 2 의 표). 판정은 *(가) 쪽이지만 물음 그대로는 서지 않는다* — 머신 차례도 머신 수에 따라 늘지만 The Belt Line 차례보다 훨씬 느리고, The Interim Rule 을 켜든 끄든 작게 남는 것은 머신 차례뿐이다. 켠 판에서는 어느 차례든 한두 자릿수라 앱의 기본에서 메모리가 모자란 까닭은 Field 다. 채우는 차례는 The child 먼저(두 끝 번갈아는 늘 크다). 붙이기 대신 *채우기* 를 권했다(사용자 판단 대기 — 문서의 '붙이' 32 곳은 그대로) | 계획서 Step 2 의 *끝났다고 알 길* *(AI — 잼)* | *"대답해주시고, Step 2 조사는 대답해주신뒤 진행해주세요."* |
| 2026-11-26 | **Step 2 뒤 조사 — 지금 셈이 왜 이 꼴인가 · 대안**(계획서 *Step 2 뒤 조사*). 메모리를 정하는 것은 *The Belt Line 하나를 한 자리로* 와 *세 The Rule 을 The Parent-Child Pair 마다 센 수로* 의 짝이고, 자리를 하나씩 붙이는 틀 자체는 아니다. 그 짝은 경우를 처음부터 The Belt Line 들의 목록으로 본 데서 따라 나온 첫 선택이었다(줄 표 결정 기록 11-12 · 11-14 · 11-15 · 11-16). 대안 넷 가운데 머신 차례 시험 셈(`머신-차례-셈.ts`)이 판 열다섯에서 경우의 수가 같고 6 × 6 을 0.45 초 · 44 MB · The State 125 가지에 셌다 | 사용자의 물음 · 잰 것 *(AI)* | *"메모리 부족이 구조적으로 이셈방식에서 오는게 아닌지 의심되는데, 제말이 맞습니까? 왜 이런식으로 구현될수밖에없는지 구현과정 앞뒤 문맥을 조사해서 설명해주세요. 대안이 있다면 대안을 조사해주세요."* |
