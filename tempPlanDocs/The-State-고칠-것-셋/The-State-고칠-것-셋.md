# The State 에서 고칠 것 셋(임시제목)

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** 팩토리오, 그리고 [The-State](../../docs/auto-layout/lineTable/The-State.md) §1 ~ §6(경우 · The Rule · 자리를 하나씩 붙이며 어긴 것을 지운다 · The State 와 Field)과 [The-Extracting](../../docs/auto-layout/lineTable/The-Extracting.md) §3 · §4(뒤에서부터 센 수 · 답 하나를 꺼낸다 · The State 위에서 지우지 못하는 것).
- **다 읽으면 답할 물음.** (1) 셋이 저마다 무엇이 문제인가(§1). (2) 무엇을 알고 무엇을 모르나(§1 · §6). (3) 무엇부터, 왜 그 차례로 하나(§4).

문제의 번호는 사용자가 적은 차례 그대로다(2026-11-26). 하는 차례는 3 → 2 → 1 이다 — 까닭은 §4 첫머리.

| 문제 | 한 줄 | 해결 |
|---|---|---|
| 1 | *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 The State 위에서 지우지 못해, 경우를 하나씩 지어 보고 확인한다 | **모른다** — 조사부터(Step 3) |
| 2 | 머신 여섯 대씩인 판이 막는 곳을 빠져나가, 까닭을 내지 않고 기억이 모자라 멈춘다 | 방향은 당연하다 — 짓는 동안 세어 막는다. 한도의 수와 Field 이름은 정할 것(Step 2) |
| 3 | *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 의 Field 가 판정을 바꾸지 않은 채 The State 를 가른다 | 당연하다 — 조건 하나(Step 1) · **고쳤다(2026-11-26)** |

## 1. 푸는 문제

### 1.1 문제 1 — 경우를 하나씩 지어 보고 확인하는 The Rule

- **물음.** 왜 이 The Rule 하나만 하나씩 확인하고, 그것이 무엇을 어기나?
- **앞에서 받는 것.** The-Extracting §4.
- **다음에 넘기는 것.** 문제가 셋인 까닭 · 아는 것 · 모르는 것.

**무엇이 일어나나.** *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 Field 여덟을 다 합쳐도 같은 The State 안에서 판정이 갈린다 — 문서의 보기 판(The parent 2 대 × 16/s · The child 3 대 × 12/s · The Belt Line Cap 15/s · The Belt Line 셋)에서 The Rule 을 다 켜면 끝까지 지키는 The State 26 가지 가운데 9 가지에서 갈린다(The-Extracting §4.1). 그래서 `build.ts` 는 뒤에서부터 센 수가 0 이 아닌 The State 만 따라 완성된 경우를 Visit Sequence 번호 차례로 하나씩 짓고, 하나마다 선형 계획법으로 해가 있나를 본다(`amount.ts` 의 `sharesHold`).

**문제인 까닭 — 셋.**

1. **철학을 어긴다.** 정의 3판 §2.1 의 2 — *해 보고 나서야 아는 찾기를 하지 않는다* — 를 어기고, 3 의 *나중에 허락하는 찾기* 의 조건 3.1(*그 조건이 읽는 값이 칸에 놓아야 생기는 값이라 배열 전에 셀 수 없다*)에도 맞지 않는다. 이 The Rule 이 읽는 것은 배열 전에 셀 수 있는 The Amount 다. 그래서 지금은 *알고 둔 예외* 로 적혀 있다(3판 §2.1 의 4). The-Extracting §3.2 의 *먼저 고르지 않는다* 가 서지 않는 유일한 곳이기도 하다.
2. **과정이 다 보이지 않는다.** 앞 행의 수가 `Full Count Limit`(4,000)을 넘으면 다 짓지 않고 되는 것 하나를 찾으면 멈춘다. 그때 Result Table : The Remaining Count Table 의 이 The Rule 행은 정확한 수가 아니라 *1 ~ 앞 행의 수* 의 범위다(`build.ts` 의 `remainingRange`).
3. **답이 있어도 못 찾을 수 있다.** 다 짓지 않을 때 `Build Try Limit`(3,000)개를 지어도 통과하는 것이 없으면 그 The Belt Line 수에 남는 것이 없다고 보고 The Belt Line 을 하나 늘린다(`makeItemLink` 의 `if (!r.one) continue`). 3,001 번째에 답이 있었어도 그렇다. 정의 3판 §2.1 의 1.8 — *줄 수도 셀 수 있는 것이라, 못 지었다고 줄을 늘리면 지어 보고서 아는 일이 된다* — 과 같은 꼴이다. 이것이 실제로 일어난 판이 있는지는 모른다.

**아는 것.**

- **기억을 그냥 늘리면 묶음이 없어진다.** The Belt Line 마다 들르는 머신과 마지막 머신을 다 기억하면 판정이 갈리지 않지만, 15,048 개가 2,532 묶음에 들 뿐이다(용어 사전 §2 *The Small Share · The Small Share Rule* 의 시험).
- **두 The Interim Rule 을 켠 꼴에서는 길이 하나 보였다.** 경계 머신과 Cumulative 의 영역을 기억하고 셋(앞 자리들 안의 부등식 · 경계 The child 에서 실은 양의 양쪽 끝 · 경계 머신을 앞 자리 둘 이상이 들렀을 때 값 하나)을 더하면 판 여섯에서 판정이 섞이지 않았다 — 증명은 없고, 임시 규칙에만 선다. 그 계획(*띄엄띄엄한 범위*)은 2026-11-26 철회했다(줄 표 결정 기록).
- **실마리 — 두 The Belt Line 이 나눠 갖는 The parent** *(유도 — 이 계획을 쓰며 · 판으로 확인하지 않았다)*. *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* 때문에 The parent 를 마지막으로 들르지 않는 The Belt Line 은 많아야 하나다. The parent 한 대를 두 The Belt Line 이 나눠 갖고 그 가운데 하나가 마지막으로 들르지 않으면, 이 The Rule 은 *마지막으로 들르지 않는 쪽에서 받는 양 ≥ 마지막으로 들르는 쪽에서 받는 양* 이고, 둘의 합은 그 The parent 한 대가 받는 양으로 정해져 있다. 그래서 이 The Rule 은 *마지막으로 들르는 The Belt Line 이 그 The parent 에게 주는 양은 한 대가 받는 양의 반까지* 와 같다 — The Belt Line Cap 과 같은 **양의 상한** 꼴이고, 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 The State 로 판정하는 셈(The-State §6.3)이 이미 다루는 것과 같은 종류다. The-Extracting §4.1 의 앱 기본 보기(The parent 1 을 The Belt Line 1 · 2 가 나눠 갖고 2 가 마지막으로 들르지 않는다 — *16 가운데 8 이상*)가 바로 이 경우다.
  - **이 꼴이 아닌 곳.** 셋 이상이 나눠 가지면 *마지막으로 들르는 쪽 하나하나 ≤ 마지막으로 들르지 않는 쪽* 이 서로 묶여 한 The Belt Line 의 상한 하나로 쓰이지 않는다. The child 쪽은 합이 정해져 있지 않아(낼 수 있는 양까지) 상한 꼴이 아니다 — *한 대가 낼 수 있는 양의 반까지* 는 따라 나오는 조건일 뿐, 같지 않다. The-Extracting §4.1 의 첫 보기(The child 1 을 The Belt Line 2 · 3 이 나눠 갖는다)는 The child 쪽이 함께 걸린다.

**모르는 것.**

- 이 The Rule 을 The State 위에서 지우는 법 — 일반 꼴(셋 이상 · The child 쪽)에서.
- 위 실마리의 상한을 §6.3 의 셈에 넣을 수 있나, 넣으면 The State 가 얼마나 커지나. 지금 셈은 The Parent-Child Pair 마다 *The Belt Line Cap 만큼 나를 수 있는 The Belt Line 이 몇 개인가* 를 센다. The Belt Line 마다 상한이 다르면 개수가 아니라 상한의 합을 들어야 할 수 있는데, 따져 보지 않았다.
- 지울 수 없는 것이라면 그 까닭.

### 1.2 문제 2 — 막는 곳이 크기를 보지 않는다

- **물음.** 왜 여섯 대씩인 판은 까닭 없이 멈추나?
- **앞에서 받는 것.** The-State §6.3(The Parent-Child Pair 마다 센 수) · §8 의 첫 함정.
- **다음에 넘기는 것.** 기억을 정하는 것 · 지금 막는 곳 · 모르는 것.

**기억을 정하는 것.** The State 하나는 The Parent-Child Pair 마다 값 셋(`Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load`)과 그것을 이은 열쇠 글자를 든다. 그래서 The State 하나의 크기는 The Parent-Child Pair 수에 비례하고, 기억은 *The State 수 × The Parent-Child Pair 수* 로 는다. The Parent-Child Pair 수는 머신 다섯 대씩(한 대의 양이 같은 판)에서 637, 여섯 대씩에서 2,509 다. The Belt Line 사이만 셈할 때(`build.ts` 가 The Rule 마다 돌리는 셈)는 The Parent-Child Pair 를 들지 않아 The State 하나가 작다.

**지금 막는 곳.** `state.ts` 의 `MAX_PAIR_SPACE` 는 *The parent 수 + The child 수 > 16* 일 때만 막는다. The Parent-Child Pair 목록이 2^16 을 넘지 않게 하는 한도이고, The State 수는 보지 않는다. 여섯 대씩은 2^12 라 지나가고, 셈하는 동안 기억이 모자라 멈춘다. 까닭 글(*The State 로 셀 수 있는 크기*)도 하는 일과 다르다. 머신 수 한도(`visit.ts` 의 `MAX_MACHINES` 12)는 Visit Sequence 를 늘어놓는 한도라 이것도 아니다.

**잰 것**(Node · 기억 한도 4 GB · 2026-11-26 · [잰-것.ts](잰-것.ts)).

| 판 (The parent / The child) | 셈 | The State 수 (1 · 2 · 3 자리까지) | 시간 · 기억 |
|---|---|---|---|
| 5 대 × 7.2/s / 5 대 × 7.2/s, The Belt Line 셋 | 마지막 셈 | 625 · 21,025 · 235,975 | 19 초 · 867 MB (`makeItemLink` 전체는 2026-11-25 에 20 초 · 1.7 GB) |
| 6 대 × 6/s / 6 대 × 6/s, The Belt Line 셋 | 마지막 셈 | — | 기억이 모자라 멈춤(Node 의 치명 오류) |

**문제인 까닭.** *실패는 삼키지 않는다*(저장소 루트 CLAUDE.md). 까닭을 내는 길은 이미 있다 — 셈이 던지면 `makeItemLink` 가 잡아 `stopped` 에 *The Belt Line L 개를 셈하지 못했다 — …* 로 적고, 화면은 *고른 것이 없다 — …* 로 보인다. 기억이 모자라 멈추는 것은 던진 것이 아니라 이 길을 타지 않는다.

**모르는 것.**

- 브라우저의 worker 에서 기억이 모자라면 어떻게 되나 — 화면의 `worker.onerror`(*셈하다 멈췄다*)로 오나, 탭이 죽나. 재지 않았다.
- worker 가 들 수 있는 기억의 한도. 재지 않았다.
- 다섯 대씩 판이 지금 브라우저에서 끝까지 가나. 재지 않았다.

### 1.3 문제 3 — 판정을 바꾸지 않는 Field 가 The State 를 가른다

- **물음.** 왜 이 Field 셋을 두면 안 되나?
- **앞에서 받는 것.** The-State §4.2 · §6.2.
- **다음에 넘기는 것.** 유도 · 잰 크기 · 해결.

**무엇이 일어나나.** *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 는 Field 셋(`Previous Machines` · `Visited Machines` · `Both-Visited Neighbors`)을 읽는다. 그런데 *두 끝에서 같은 차례* 를 함께 켜면 이 The Rule 이 어기는 경우는 *두 끝에서 같은 차례* 도 어긴다 — The-State §6.2 의 곁 사실이 유도를 적었다(*끝마다 새 자리의 가장 작은 번호가 바로 앞 자리의 가장 큰 번호 이상이면 둘 다 저절로 선다*). 그래도 `state.ts` 의 `step` 은 `rules.adjacent` 가 켜져 있으면 세 Field 를 늘 채워, 판정에 쓰이지 않는 값이 The State 를 가른다.

**문제인 까닭.** The State 의 정의를 어긴다 — *The State 는 k 자리까지 채운 것 하나를, 켠 The Rule 들이 앞으로 판정하려고 알아야 하는 것만 남겨 줄인 것이다*(The-State §4.2). 이 Field 셋은 함께 켜면 앞으로의 어떤 판정도 바꾸지 않는다.

**잰 크기**([잰-것.ts](잰-것.ts) — The Interim Rule 을 다 켠 앱의 기본에서 *한 머신을 나눠 갖는 …* 을 켜나 끄나. 함께 켜면 지우는 경우가 같으므로 끈 쪽의 수가 곧 고친 뒤의 수다. *지금* 칸은 Step 1 전 코드의 수이고, Step 1 뒤 코드로 다시 재면 여섯 대씩의 The Belt Line 사이 셈이 켠 채로 14,400 가지 · 53 MB 다).

| 판 (The parent / The child) | 셈 | 지금 (3 자리까지의 The State 수 · 시간 · 기억) | Field 셋을 빼면 |
|---|---|---|---|
| 2 대 × 16/s / 3 대 × 12/s(문서의 보기) | The Belt Line 사이만 | 203 | 44 |
| 〃 | 마지막 셈 | 441 | 390 |
| 6 대 × 6/s / 6 대 × 6/s | The Belt Line 사이만 | 509,796 · 2.8 초 · 374 MB | 14,400 · 0.6 초 · 50 MB |
| 5 대 × 7.2/s / 5 대 × 7.2/s | 마지막 셈 | 235,975 · 19 초 | 232,871 · 19 초 |
| 6 대 × 6/s / 6 대 × 6/s | 마지막 셈 | 기억이 모자라 멈춤 | 기억이 모자라 멈춤 |

**이것만으로는 다섯 대 한도가 바뀌지 않는다.** The Belt Line 사이만 하는 셈은 크게 줄지만, 마지막 셈의 크기는 The Parent-Child Pair 마다 센 수가 정해서 거의 그대로다. 고른 하나는 세 판(문서의 보기 · 품목 줄 a 3 × 12 / 3 × 12 · U11 3 × 15 / 5 × 9 의 The Belt Line 넷)에서 같았다.

**해결 — 당연하다.** 두 The Rule 이 함께 켜져 있으면 *한 머신을 나눠 갖는 …* 의 Field 를 채우지도 판정하지도 않는다(Step 1). 임시 규칙 둘에 기대지만, 셈을 하나 더 짓는 것이 아니라 조건 하나다 — 하나라도 끄면 지금과 같다.

## 2. 안 푸는 것

- **머신 여섯 대 이상에서 답을 내는 일 — 셈의 크기를 줄이는 일.** 문제 3 을 고쳐도 마지막 셈은 거의 그대로이고(§1.3), 문제 2 는 막고 까닭을 낼 뿐이다. 줄이는 길은 철회한 계획 *띄엄띄엄한 범위* 의 일이었다(줄 표 결정 기록 2026-11-26).
- **The Interim Rule 을 바꾸거나 거두는 일, 화면에서 끄는 단추.**
- **품목 둘 이상.**
- **시간 한도** — 다섯 대씩 판이 20 초 걸리는 것.
- **다 지키는 경우 가운데 고르는 기준(The Goal).**

## 3. 열리는 문

- **문제 3 뒤** — The State 가 정의대로 앞으로의 판정에 쓰이는 것만 든다. *다른 켠 The Rule 이 판정을 함의하면 그 Field 를 두지 않는다* 의 첫 보기가 되고, Step 2 의 한도를 고친 The State 로 잴 수 있다.
- **문제 2 뒤** — 앱이 줄 표의 답을 못 낼 때 늘 까닭을 낸다. 셈의 크기를 줄이는 일을 다시 꺼낼 때, 어느 판이 어느 자리에서 몇 가지에 멈췄나가 까닭에 남는다.
- **문제 1 이 풀리면** — 알고 둔 예외가 없어져 *먼저 고르지 않는다* 가 어디서나 서고, Result Table : The Remaining Count Table 의 마지막 행이 늘 정확한 수이며, `Full Count Limit` · `Build Try Limit` 이 필요 없어진다(§1.1 의 셋째 까닭도 함께 없어진다).

## 4. 차례

**3 → 2 → 1 인 까닭.** 문제 3 은 유도가 서 있고 정할 것이 없다. 문제 2 의 한도는 문제 3 을 고친 뒤의 The State 로 재야 한다 — 문제 3 이 The Belt Line 사이만 하는 셈의 기억을 여섯 대씩에서 374 MB 에서 50 MB 로 줄여, 어느 셈이 먼저 한도에 닿나가 바뀐다. 문제 1 은 조사이고 결과를 모른다. 앞의 둘과 기대는 것이 없어 뒤에 둔다.

### Step 1 — 문제 3: 함께 켜면 Field 셋을 두지 않는다 ✅ 완료(2026-11-26)

> **한 것.** 아래 할 일 1 ~ 6 그대로 했다(바꾼 것 없음). 시험 — 타입 검사 0 · 43 파일 491 시험 통과(새 시험은 없고 §6.2 곁 사실의 시험에 *끄면 그대로 센다* 를 더했다).
> **불변이 섰다.** 남은 경우의 수는 모든 시험 판(품목 줄 a · b · c 와 문서의 보기)에서 어느 행도 그대로이고, 고른 하나도 같다. 바꾼 분기가 돌았다 — *한 머신을 나눠 갖는 …* 행의 The State 수가 앞 행과 같아졌다(품목 줄 a 841 → 121 · b 175 → 44 · U11 줄 넷 9,454 → 627). 마지막 셈의 The State 수도 줄었다(U11 줄 넷 62,220 → 58,687).
> **새로 안 것.** 문서 보기의 앱 기본에서 끝까지 지키는 The State 가 26 → 14 가지로 묶이자, 그 가운데 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 의 판정이 갈리는 것이 9 → 12 가지가 됐다(The-Extracting §4.1) — The State 를 묶을수록 이 The Rule 이 The State 위에서 더 안 맞는다. Step 3 의 물음 1 이 읽을 판이다.

- **답하는 물음.** *두 끝에서 같은 차례* 가 켜져 있을 때 *한 머신을 나눠 갖는 …* 의 Field 를 The State 에서 어떻게 빼나?
- **앞에서 받는 것.** §1.3 의 유도.
- **다음에 넘기는 것.** 고친 셈 · 고친 문서와 시험 · Step 2 가 잴 The State.

**할 일.**

1. `state.ts` 의 `stateCtx` — *한 머신을 나눠 갖는 …* 이 켜져 있고 *두 끝에서 같은 차례* 가 꺼져 있을 때만 그 판정과 Field 셋의 갱신을 한다. `keyOf` 는 그대로 — 쓰지 않는 칸은 늘 0 이라 The State 를 가르지 않는다(The-State §8 *`keyOf` 의 열쇠에는 끈 The Rule 의 칸도 든다*).
2. `build.ts` 는 그대로다. The Belt Line 사이를 읽는 The Rule 을 켜 가는 차례에서 *한 머신을 나눠 갖는 …* 차례가 오면 *두 끝에서 같은 차례* 가 이미 켜져 있어, 그 행의 수와 The State 수가 앞 행과 같아진다.
3. `rules.ts` 의 `Counting Method` 는 바꾸지 않는다 — Parameter Table : The Rule Table 의 값은 The Rule 마다 하나이고, *두 끝에서 같은 차례* 를 끄면 다시 The State 로 센다 *(AI 가 정함)*.
4. 화면 — 줄 표의 The Rule Table 아래 설명에 한 문장: *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 은 더 지우는 것이 없어 Field 를 두지 않는다(그래서 두 행의 수가 같다).
5. 시험 — `make.test.ts` 에서 The State 수가 바뀌는 시험을 고치고, 둘을 함께 켠 판에서 두 행의 수(남은 경우 · The State)가 같은지 · 하나라도 끄면 `Previous Machines` 보기의 수(The-State §6.2 의 21 · 217 · 259)가 그대로인지를 더한다.
6. 문서 — The-State §6.2 곁 사실의 끝 문장(*The Rule 을 고치는 일은 이 문서의 일이 아니다*)을 *그래서 둘을 함께 켜면 Field 셋을 The State 에 넣지 않는다* 로 · §7.1 표 아래 한 줄 · §7.2 에 *다른 켠 The Rule 이 판정을 함의하면 그 Field 를 넣지 않는다 — 유도를 그 Field 의 절에 적는다* · The-Extracting §2 의 수(The State 36 · 175 · 441 → 36 · 175 · 390, 끝까지 지키는 The State 26 가지와 판정이 갈리는 9 가지는 다시 센다)와 그 시험 · 줄 표 결정 기록 한 행.

**전제.**

| 전제 | 근거 문장 |
|---|---|
| 함께 켜면 *한 머신을 나눠 갖는 …* 은 더 지우는 것이 없다 | The-State §6.2 곁 사실 — *"끝마다 새 자리의 가장 작은 번호가 바로 앞 자리의 가장 큰 번호 이상이면 둘 다 저절로 선다. (가) 자리 i 와 k(i < k − 1)가 머신 m 을 함께 들르면, m ≤ i 의 가장 큰 번호 ≤ 사이 자리들의 번호 ≤ k 의 가장 작은 번호 ≤ m 이라 사이 자리는 모두 m 만 들른다 — 바로 앞 자리가 m 을 들렀다. (나) 자리 i 가 m · m + 1 을 둘 다 들르면 뒤 자리의 가장 작은 번호가 m + 1 이상이라 m 을 들를 수 없다."* |
| 판정하지 않는 Field 는 The State 에 두지 않는다 | The-State §4.2 — *"**The State** 는 k 자리까지 채운 것 하나를, 켠 The Rule 들이 앞으로 판정하려고 알아야 하는 것만 남겨 줄인 것이다."* |

**불변(기전).** 함께 켜면 *한 머신을 나눠 갖는 …* 이 지우는 경우는 *두 끝에서 같은 차례* 도 지우므로, Result Table : The Remaining Count Table 의 수는 어느 행도 바뀔 수 없다. 답을 꺼낼 때는 같은 차례로 Visit Sequence 를 적고 *끝까지 가나* 만 보므로(The-Extracting §3.2) 고른 하나도 바뀔 수 없다. 하나라도 끄면 새 조건이 타지 않아 지금과 같다. **바꾼 분기가 돌았나**는 Result Table : The Remaining State Count Table 의 *한 머신을 나눠 갖는 …* 행이 *두 끝에서 같은 차례* 행과 같아졌나로 본다.

**관문.** 판정에 쓰이지 않는 Field 가 The State 를 가르는 자리가 없어진다 — Step 2 가 고친 The State 로 한도를 잴 수 있다.

### Step 2 — 문제 2: 짓는 동안 세어 막는다(다음 · 정할 것 둘)

- **답하는 물음.** 기억이 모자라기 전에 멈추고 까닭을 내려면 무엇을 세나?
- **앞에서 받는 것.** Step 1 뒤의 셈.
- **다음에 넘기는 것.** 크기를 세는 셈 · 한도 · 까닭 글.

> **Step 1 뒤 전제를 다시 봤다(2026-11-26).** 기억을 정하는 것(*The State 수 × The Parent-Child Pair 수*)은 그대로다. 달라진 것 — 여섯 대씩에서 The Belt Line 사이만 하는 셈은 14,400 가지 · 53 MB 로 작아져, 먼저 한도에 닿는 것은 마지막 셈(과 그 뒤의 뒤에서부터 세기)이다. 한도를 잴 때 이 둘을 본다.

**방향.**

- `forward` · `backward` 가 The State 를 붙일 때마다 *The State 수 × (The Parent-Child Pair 수 + 1)* 을 세어, 한도를 넘는 순간 멈추고 던진다. 그 수로 세는 까닭 — The State 수만 세면, The Parent-Child Pair 를 들지 않는 셈(The Belt Line 사이만)과 드는 셈(마지막 셈)의 The State 하나 크기가 수백 배 달라 한쪽에 맞춘 한도가 다른 쪽에 맞지 않는다.
- 까닭 글에는 The Belt Line 수 · 몇 자리까지 채웠나 · The State 수 · 한도를 적는다. 길은 지금 것을 그대로 쓴다(던짐 → `makeItemLink` 가 잡아 `stopped` → 화면 *고른 것이 없다 — …*).
- 한도는 Parameter Table : The Count Setting Table 의 새 Field 로 둔다 — `Full Count Limit` · `Build Try Limit` 과 같은 *셈의 한도* 다.
- `MAX_PAIR_SPACE` 는 The Parent-Child Pair 목록을 늘어놓는 한도로 남기고 까닭 글만 하는 일대로 고친다.

**정할 것.**

1. **새 Field 의 이름 — 용어 선정이 필요하다.**
2. **한도의 수 — 모른다.** 브라우저 worker 의 기억 한도를 재지 않았다(§1.2). 정하는 법(제안): 앱을 몰아 기본 판들(문서의 보기 · 품목 줄 a · U11 의 The Belt Line 넷 · 다섯 대씩)을 worker 에서 돌려, 끝까지 가는 가장 큰 크기와 멈추는 크기를 재고 그 사이에서 정한다. 다섯 대씩 판이 지금 브라우저에서 서면 한도는 그것을 막지 않아야 한다 — 서던 것이 서지 않게 되는 것은 고침이 아니다.

**전제.** 기억은 *The State 수 × The State 하나의 크기* 이고, 하나의 크기는 The Parent-Child Pair 수에 비례한다(`state.ts` — The State 의 `m` · `f1` · `f2` 는 길이가 The Parent-Child Pair 수인 배열이고 `keyOf` 가 셋을 잇는다). 문장으로 적힌 곳은 없다 — 코드를 읽어 셈한 것이다 *(AI)*.

**불변(기전).** 한도 아래에서는 새 조건이 던지지 않아 셈이 지금과 같다.

**관문.** 기억이 모자라 멈추는 판이 없어진다 — 멈추면 늘 까닭이 남는다.

### Step 3 — 문제 1: 조사(방향 · 결과를 모른다)

- **답하는 물음.** *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 The State 위에서 지울 수 있나?
- **앞에서 받는 것.** §1.1 의 아는 것 · 실마리 · 모르는 것.
- **다음에 넘기는 것.** 지우는 조건과 그 Field 의 정의, 또는 *모른다* 와 그 까닭.

**물음의 차례.**

1. 판정이 갈리는 The State 들(문서의 보기 판 · U11 등)에서, 갈림이 §1.1 의 실마리(두 The Belt Line 이 나눠 갖는 The parent 의 양의 상한)만으로 설명되나. 설명되는 것과 안 되는 것을 가른다.
2. 그 상한을 The-State §6.3 의 셈(단계 4 · 5 — The parent 몇 대가 받을 수 있는 양의 상한)에 넣을 수 있나. 넣으면 무엇을 기억해야 하나 — 개수로 되나, 상한의 합이 드나.
3. 셋 이상이 나눠 갖는 The parent · The child 쪽.

**끝났다고 알 길.** 둘 가운데 하나다.

- **(가) 조건을 찾았다** — 조건과 그것이 읽는 Field 를 The-State §5 의 물음 넷으로 적고, 판 여럿에서 경우마다 선형 계획법으로 푼 판정과 같고(잣대로만 쓴다 — `Forced Zero Pick` 을 고칠 때와 같은 견줌), The State 수가 지금과 견줄 만하다. → 코드로 옮기는 계획을 따로 세운다.
- **(나) 찾지 못했다** — 갈림을 설명하지 못한 보기를 남기고 *모른다* 와 그 까닭을 적는다. → 알고 둔 예외를 그대로 둘지는 사용자가 정한다.

**하지 않는 것.** `src/` 를 고치지 않는다 — 조사 스크립트는 이 폴더에 둔다.

**전제.** *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* 를 지킨 경우만 이 The Rule 을 판정한다 — 그래서 한 The parent 를 마지막으로 들르지 않는 The Belt Line 은 많아야 하나다(용어 사전 §2 — *"쉬지 않는 팔이 하나면 그 팔이 나머지를 맡아 모든 양이 차례로 정해진다. 둘이면 … 그래서 *많아야 하나를 빼고는* 이다"*).

## 5. 정할 것

1. **Step 2 의 새 Field 이름** — 용어 선정이 필요하다.
2. **Step 2 의 한도의 수** — 브라우저에서 재고 정한다(정하는 법은 Step 2).
3. **Step 3 이 (나) 로 끝나면** 알고 둔 예외를 그대로 둘지.

## 6. 모르는 것

- *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 The State 위에서 지우는 법(§1.1 · Step 3).
- `Build Try Limit` 에 닿아 답이 있는데도 The Belt Line 을 늘린 판이 있었나(§1.1 의 셋째 까닭).
- 브라우저 worker 에서 기억이 모자라면 무엇이 보이나 · worker 의 기억 한도 · 다섯 대씩 판이 지금 브라우저에서 서나(§1.2).
- ~~Step 1 뒤 끝까지 지키는 The State 수~~ — 셌다: 14 가지 가운데 12 가지에서 판정이 갈린다(Step 1 의 *새로 안 것*).
