---
tags: [auto-layout]
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말의 정의(Unit · 보는 Unit 넓히기 · The Frontier 는 §3).
> **관련 문서:** [[선형-계획]] — The Amount 를 모르는 수로 놓은 1 차식 부등식. §8 의 양의 영역은 그 부등식을 머신 하나씩 넣었다 지운 것이다.
> **다음 문서:** [[The-Extracting]] — The Rule 을 차례로 켜 가며 센 수(Result Table 들)와, 뒤에서부터 센 수로 답 하나를 꺼내는 일.
> **코드:** [machine.ts](../../../src/autoLayout/lineTable/make/machine.ts) · [region.ts](../../../src/autoLayout/lineTable/make/region.ts) · [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) · [visit.ts](../../../src/autoLayout/lineTable/make/visit.ts)

# The State — 머신을 하나씩 보며, The Belt Line 마다 기억하는 것만 남겨 어긴 것을 지운다

> **이 문서를 읽어야 하는 때**
> - The State 를 처음 알고 싶을 때 → §0 부터 차례로. 팩토리오만 알면 읽힌다.
> - 왜 The Belt Line 이 아니라 머신을 Unit 으로 보나 → §5(The Frontier)
> - `machine.ts` 의 `machineCtx` · `view` · `widen` 을 고칠 때 → §6 · §7 · §9
> - `region.ts` 를 고칠 때 · 왜 방향 목록이 아니라 부등식인가 → §8
> - The Rule 을 새로 더할 때 → §9.2
> - The Rule 을 차례로 켜 가며 센 수 · 답 하나를 꺼내는 일 → [[The-Extracting]]

**판.** 3판(2026-11-27). 2판(The Belt Line 하나가 Unit 이던 옛 셈 · Field 여덟 · The Parent-Child Pair 마다 센 수)은 커밋 `a520962` 의 이 문서에 있다 — 옛 셈은 머신 여섯 대씩에서 메모리가 모자라 멈췄고, *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 The State 위에서 지우지 못했다. 둘 다 무엇을 Unit 으로 두나에서 왔다(§5).

**앱의 기본은 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 꺼 둔다**(2026-11-27 — 다시 켜는 때는 인서터 운반량을 받아 다루기 시작할 때다. 지금은 인서터를 늘 100/s 로 본다). 셈과 시험은 남아 있어 켜면 그대로 센다([rules.ts](../../../src/autoLayout/lineTable/make/rules.ts)). 이 문서가 그 The Rule 을 켠 판으로 적은 수는 켠 셈의 수다.

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** 팩토리오 — 머신 · 벨트 · 레인 · 인서터.
- **다 읽으면 답할 물음.** (1) 자동 배치는 품목 하나를 나르는 벨트에 대해 무엇을 정하고, 무엇이 그것을 막나(§1 ~ §3). (2) 경우를 늘어놓지 않고 The Rule 을 어기는 경우를 어떻게 지우나(§4). (3) 왜 머신을 Unit 으로 보나(§5). (4) The State 는 무엇을 기억하고, 왜 그것만으로 셈이 맞나(§6 · §7). (5) 양을 어떻게 적나(§8). (6) The Rule 하나를 더할 때 어디를 고치나(§9).

**한 줄 요약.** 경우(모든 The Belt Line 의 두 Visit Sequence)를 머신 Unit 들로 나눈다 — The child 1, 2, …, 그다음 The parent 1, 2, …. Unit 하나를 볼 때 그 머신에서 The Belt Line 마다 하는 일(들르지 않는다 · 하나만 들른다 · 들르기 시작한다 · 가운데 · 끝)을 모두 놓고 어긴 것을 지운다(보는 Unit 넓히기). 머신 하나를 들르는 The Belt Line 은 모두 그 머신 Unit 에서 정해져, 머신을 두고 읽는 The Rule 은 그 머신을 볼 때 판정이 끝난다. 그 머신이 뒤에 남기는 것은 The Belt Line 마다 얼마를 실었나(집었나)뿐이라, The State 는 The Belt Line 마다 두 끝의 상태와 양의 영역만 든다 — 크기를 머신 수가 아니라 The Belt Line 수가 정한다.

## 1. 짓는 것

- **물음.** 자동 배치는 품목 하나를 나르는 벨트에 대해 무엇을 정하나?
- **앞에서 받는 것.** 팩토리오.
- **다음에 넘기는 것.** The child · The parent · The Belt Line · 들른다 · The Amount · The Belt Line Cap · Visit Sequence · 경우.

### 1.1 모듈 · The child · The parent

자동 배치는 같은 레시피의 머신을 세로로 한 줄 세운다. 이 한 줄이 모듈 하나다(용어 사전의 The Machine Column). 품목 하나(예: 톱니바퀴)를 만드는 모듈과 그 품목을 재료로 쓰는 모듈이 있으면, 앞의 것을 자식 모듈, 뒤의 것을 부모 모듈이라 한다. 자식 모듈의 머신을 **The child**, 부모 모듈의 머신을 **The parent** 라 부르고 위에서부터 1, 2, 3 으로 센다 — *The child 2* 는 자식 모듈의 위에서 둘째 머신이다.

### 1.2 The Belt Line · 들른다 · The Amount · The Belt Line Cap

둘 사이는 벨트로 잇는다. 벨트 하나의 레인 하나만 쓰고, 한 줄마다 벨트가 따로다. 이 한 줄이 **The Belt Line** 이다. The Belt Line 은 The child 몇 대 앞을 지나며 그 머신의 인서터가 싣고, The parent 몇 대 앞을 지나며 그 머신의 인서터가 집는다. 앞을 지나며 싣거나 집는 것을 **들른다** 고 한다 — 앞을 지나기만 하고 주고받지 않으면 들르지 않은 것이다. 그래서 들르는 머신은 0 보다 많이 주고받는다.

양은 1 초에 나르는 개수(/s)로 세고 **The Amount** 라 부른다. The Belt Line 하나의 두 끝은 The Amount 가 같다 — The child 들이 실은 합을 The parent 들이 집는다. The Belt Line 하나가 나를 수 있는 가장 많은 The Amount 가 **The Belt Line Cap** 이다 — 고른 벨트 가운데 가장 빠른 것의 운송량 ÷ 2(레인 하나). 벨트가 30/s 이면 15/s 다.

### 1.3 Visit Sequence — 들르는 머신을 들르는 차례대로

The Belt Line 하나는 두 *끝* — The child 쪽 · The parent 쪽 — 에서 들르는 머신을 들르는 차례대로 적는다. 한 끝의 이 목록이 **Visit Sequence** 다.

```yaml
Belt Line 1: { child: [2, 3], parent: [1, 2] }
```

The child 2 다음 The child 3 에서 싣고, The parent 1 다음 The parent 2 에서 집는다. **목록은 들르는 차례이고, 목록에 없는 머신은 들르지 않는다** — `[1, 3]` 은 1 다음 3 이고 The child 2 는 들르지 않는다. 숫자는 머신 번호라 1 부터 세고, 머신 하나만 들러도 `[2]` 처럼 대괄호를 쓴다. 차례가 없는 모음은 `{1, 3}` 으로 써서 가른다. The child 가 셋이면 한 끝의 Visit Sequence 는 11 가지다.

| Visit Sequence | 들르는 머신 (들르는 차례) | 들르지 않는 머신 | 마지막으로 들르는 머신 |
|---|---|---|---|
| `[1]` · `[2]` · `[3]` | 그 하나 | 나머지 둘 | 그 하나 |
| `[1, 2]` · `[2, 1]` | 1, 2 · 2, 1 | 3 | 2 · 1 |
| `[1, 3]` · `[3, 1]` | 1, 3 · 3, 1 | **2** | 3 · 1 |
| `[2, 3]` · `[3, 2]` | 2, 3 · 3, 2 | 1 | 3 · 2 |
| `[1, 2, 3]` · `[3, 2, 1]` | 1, 2, 3 · 3, 2, 1 | 없음 | 3 · 1 |

하나만 들르는 것 3 가지, 둘 이상을 들르는 무리 4 가지마다 차례 2 가지(번호가 커지는 쪽 · 작아지는 쪽)라 3 + 4 × 2 = 11 이다. The parent 가 둘이면 `[1]` · `[2]` · `[1, 2]` · `[2, 1]` 의 4 가지다.

*마지막으로 들르는 머신* 이 중요한 까닭은 게임 사실이다 — 벨트가 먼저 들르는 머신의 인서터가 먼저 싣고 먼저 집는다. 그래서 마지막 머신에는 앞의 머신들이 남긴 자리와 남긴 물건만 온다(§3.1).

### 1.4 경우

**정하는 것.** The parent 가 모두 쉬지 않고 돌도록(받아야 할 The Amount 를 다 받도록), The Belt Line 을 몇 개 두고 The Belt Line 마다 두 끝의 Visit Sequence 를 무엇으로 하나. The Belt Line 수를 정해 두고, 모든 The Belt Line 의 두 Visit Sequence 를 한꺼번에 정한 것 하나를 **경우** 라 한다.

```yaml
Belt Line 1: { child: [2, 3], parent: [1, 2] }
Belt Line 2: { child: [1],    parent: [2] }
Belt Line 3: { child: [3, 1], parent: [1] }
```

## 2. 보기와 The Belt Line 수

- **물음.** 이 문서는 어떤 값으로 셈하고, The Belt Line 은 몇 개인가?
- **앞에서 받는 것.** §1 의 말.
- **다음에 넘기는 것.** 보기의 값 · The Belt Line 수 3 · The Belt Line 하나가 될 수 있는 것 44 가지 · 경우 85,184 개.

**보기 — 이 문서 전체가 쓴다.** The parent 2 대(한 대마다 16/s 를 받는다) · The child 3 대(한 대마다 12/s 까지 낸다) · The Belt Line Cap 15/s. 임시로 거는 The Rule(The Interim Rule — §3.1)은 따로 말하지 않으면 끈다 — 다 켜는 것은 [[The-Extracting]] 이다. 수는 모두 이 보기에서 `machine.ts` · `build.ts` 를 그대로 돌려 얻었고 `make.test.ts` 가 잰다.

**The Belt Line 수 — 식으로 나오는 가장 작은 수에서 시작한다.** The Belt Line 하나는 15 까지 나르고, The parent 는 모두 2 × 16 = 32 를 받아야 한다. 그래서 The Belt Line 수 × 15 ≥ 32 여야 하고, 이것을 지키는 가장 작은 수는 올림(32 ÷ 15) = 3 이다. 앱은 이 수를 식으로 바로 얻는다(Item Link View 의 `Min Belt Line Count`).

| The Belt Line 수 | 하는 일 |
|---|---|
| 1 · 2 | Unit 을 보지 않는다 — 2 × 15 = 30 < 32 라 어떤 경우에서도 The parent 가 다 받지 못한다. 하나씩 따져 버리는 것이 아니라 식이 처음부터 막는다 |
| **3 = 올림(32 ÷ 15)** | 여기서 시작한다. 남는 경우가 있어 여기서 멈춘다 — The Interim Rule 을 끄면 4,368 개, The Rule 을 다 켜면 18 개(앱의 기본은 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 꺼 40 개) |
| 4 | 3 에서 남는 경우가 하나도 없을 때만 간다(`build.ts` 의 `makeItemLink`) |

**경우의 수.** The Belt Line 하나가 될 수 있는 것은 The child 쪽 Visit Sequence 하나와 The parent 쪽 하나 — 11 × 4 = 44 가지다. 셋이면 44 × 44 × 44 = 85,184 개. 이 문서의 셈은 The Belt Line 수가 3 일 때다 — The Belt Line 수가 바뀌는 것은 위 표뿐이다.

## 3. The Rule

- **물음.** 무엇이 경우를 지우나?
- **앞에서 받는 것.** 경우 85,184 개.
- **다음에 넘기는 것.** The Rule 목록(문장은 여기서 한 번 적는다) · The Rule 마다 무엇을 두고 읽나.

### 3.1 목록

경우를 지우는 규칙을 **The Rule** 이라 부른다.

**받은 값만 읽는 둘.**
- *The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다.*
- *The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다.*

**양.**
- *The parent 는 모두 다 받는다* — 앱의 목적.
- *The child 한 대는 낼 수 있는 The Amount 까지.*
- *The Belt Line 하나는 The Belt Line Cap 까지.*

셋과 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 은 그 머신을 볼 때 양의 영역으로 함께 판정한다(§7 · §8).

**들르는 차례 — The Small Share Rule.** 벨트가 먼저 들르는 머신의 인서터가 먼저 집고 먼저 싣는다(게임 사실). 그래서 어떤 머신을 *마지막으로 들르는* The Belt Line 에서는 그 머신의 인서터가 앞이 남긴 것만 주고받아 쉴 수 있고, 그 머신 뒤에도 들를 머신이 있는 The Belt Line 에서는 쉬지 않는다. 쉬지 않는 인서터가 한 머신에 둘이면 나머지를 둘이 어떻게 나눌지를 벨트가 정하지 못하고 인서터끼리 정한다 — 이 프로젝트는 인서터의 나눔에 기대지 않는다. 그리고 한 머신의 같은 종류 인서터는 쉬지 않는 것끼리 같은 양을 옮기고, 쉬는 팔은 덜 옮긴다(게임 사실). 그래서 셋을 둔다(까닭의 전문은 용어 사전 §2).
- **The Small Share Rule 1:** The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다.
- **The Small Share Rule 2:** The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다.
- **The Small Share Rule 3:** 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.

**임시로 거는 셋 — The Interim Rule.** 게임 사실도 앱의 목적도 아니지만, 지금 아는 셈 가운데 가장 나아간 것이라 건다. 화면에서 켜고 끈다.
- *이어진 번호* — 한 Visit Sequence 가 들르는 머신은 번호가 이어진다(`[1, 3]` 이 없어진다).
- *두 끝에서 같은 차례* — The Belt Line k 는 두 끝에서 다 위에서 k 째다. 끝마다, 뒤 The Belt Line 이 들르는 가장 작은 번호는 바로 앞 The Belt Line 이 들른 가장 큰 번호보다 작지 않다(같으면 그 머신을 둘이 나눠 갖는다).
- *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* — 끝마다 둘을 본다. 한 머신을 들르는 The Belt Line 들은 번호가 이어진다(1 과 3 이 들르면 2 도 들른다). 위아래 이웃한 두 머신(m 과 m + 1)을 둘 다 들르는 The Belt Line 은 많아야 하나다. 둘째는 이름에 없지만 같은 The Rule 로 건다(출처 — [조사-방문-순서](../../../tempPlanDocs/줄-표/조사-방문-순서.md) 의 셋째 형태).

The Rule 은 개발하며 는다 — 더할 때 고칠 곳은 §9.2.


### 3.2 무엇을 두고 읽나 — 대부분 머신 하나

The Rule 은 무엇 하나를 두고 읽는다. 그것이 무엇이냐가 §5 에서 Unit 을 무엇으로 두나를 정한다.

| 두고 읽는 것 | The Rule | 판정하는 때(머신이 Unit 일 때) |
|---|---|---|
| 받은 값만 | 받은 값만 읽는 둘 | 경우를 하나도 보기 전 — 식으로 셈 |
| Visit Sequence 하나 | *이어진 번호* | Unit 의 값을 늘어놓을 때 — 들르는 중인 The Belt Line 은 다음 머신을 건너뛰지 않는다 |
| 머신 하나(그 머신을 들르는 The Belt Line 들) | *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* · *The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 그 머신 Unit 을 볼 때 |
| 이웃한 The Belt Line 둘 | *두 끝에서 같은 차례* | 뒤 The Belt Line 이 처음 들르는 머신 Unit 을 볼 때 |
| The Belt Line 하나 | *The Belt Line 하나는 The Belt Line Cap 까지* · *The Belt Line 은 실은 만큼 내준다*(게임 사실) | 늘 — 양의 영역에 든다(§8) |

받은 값만 읽는 둘의 보기 — 3 × 15 = 45 ≥ 32, 3 × 12 = 36 ≥ 32 라 85,184 개가 그대로 남는다. The Belt Line 수가 2 면 2 × 15 = 30 < 32 라 첫째가 경우를 보기 전에 0 을 낸다(§2 의 *식으로 나오는 가장 작은 수*).

## 4. 보는 Unit 넓히기 — Unit 을 하나씩 보며 어긴 것을 지운다

- **물음.** 85,184 개를 늘어놓지 않고 The Rule 을 어기는 경우를 어떻게 지우나?
- **앞에서 받는 것.** 경우와 The Rule(§1 ~ §3).
- **다음에 넘기는 것.** Unit · Unit 의 값 · 지우는 법 · 그 결과가 경우마다 판정한 것과 같은 까닭 · The State 의 정의.

### 4.1 Unit 과 Unit 의 값

경우를 **Unit** 들로 나눈다 — 셈이 한 번에 보는 것이다(용어 사전 §3). 이 문서의 셈은 머신 하나가 Unit 이다. 보는 차례는 The child 1 · 2 · 3, 그다음 The parent 1 · 2 다(The child 먼저가 두 끝을 번갈아 보는 것보다 늘 작았다 — §5.3).

**Unit 의 값** 은 그 머신에서 The Belt Line 마다 하는 일을 정한 한 벌이다. The Belt Line 하나가 한 머신에서 하는 일은 여섯 가지 가운데 하나다.

| 하는 일 | 보기(The child 1 에서) | 그 머신을 마지막으로 들르나 |
|---|---|---|
| 들르지 않는다 | `[2]` · `[2, 3]` | — |
| 이 머신 하나만 들른다 | `[1]` | 예 |
| 번호 차례로 처음 만나고 아래를 더 들른다 — 번호가 커지는 쪽 | `[1, 2]` · `[1, 3]` · `[1, 2, 3]` | 아니오 |
| 번호 차례로 처음 만나고 아래를 더 들른다 — 번호가 작아지는 쪽 | `[2, 1]` · `[3, 1]` · `[3, 2, 1]` | 예(벨트는 이 머신을 마지막에 들른다) |
| 가운데 | `[1, 2, 3]` 의 The child 2 | 아니오 |
| 번호 차례로 마지막에 만난다 | `[1, 2]` 의 The child 2 | 커지는 쪽이면 예 · 작아지는 쪽이면 아니오 |

번호 차례로 보는 까닭 — Visit Sequence 는 들르는 머신을 번호가 커지는 쪽이나 작아지는 쪽으로만 들러서(§1.3), 번호 차례로 보면 *이 머신이 마지막으로 들르는 머신인가* 를 그 머신을 볼 때 안다. 다른 차례로 보면 The Belt Line 마다 들른 머신의 모음을 기억해야 한다.

Visit Sequence 는 들르는 머신의 모음과 들르는 쪽으로 정해지므로 **경우 하나는 Unit 다섯의 값 한 줄과 하나씩 맞는다** — 경우는 그대로 85,184 개이고, 나누는 법만 다르다. The child 1 에서 The Belt Line 셋이 저마다 넷(들르지 않는다 · 하나만 · 커지는 쪽으로 시작 · 작아지는 쪽으로 시작) 가운데 하나를 하니 4 × 4 × 4 = 64 가지다. 그 뒤 Unit 에 올 수 있는 값은 앞에서 무엇을 했나에 따라 다르다 — 이미 끝난 The Belt Line 은 다시 들르지 않고, 들르는 중인 The Belt Line 은 끝이나 가운데가 되거나 건너뛴다.

### 4.2 지우는 법

The child 1 Unit 에 올 수 있는 값을 모두 놓고, 거기에 The child 2 Unit 을 보고, … The parent 2 Unit 까지 본다. **Unit 을 보는 차례는 보는 차례일 뿐이다** — 경우는 다섯 Unit 을 한꺼번에 정한 것이고, 보는 동안 아무것도 고르지 않는다. 도중에는 *본 Unit 들* 과 *아직 보지 않은 Unit 들* 이 있다. Unit 하나를 볼 때마다 그 순간 판정할 수 있는 The Rule 을 판정하고 어긴 것을 지운다. 이 과정이 **보는 Unit 넓히기(The Viewed Unit Widening)** 다.

**보기 — *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* 만 켠다.** The child Unit 셋에서는 읽을 것이 없어 지우지 않는다. The parent 1 Unit 에서 그 머신을 마지막으로 들르지 않는 The Belt Line 이 둘 이상인 값을 지운다.

| 본 Unit | 본 것의 수 | The State 수 |
|---|---|---|
| The child 1 | 64 | 64 |
| The child 2 | 1,331 | 64 |
| The child 3 | 1,331 | 1 |
| The parent 1 | 71,874 | 54 |
| The parent 2 | 58,564 | 1 |

The child 3 까지 본 1,331 개는 11 × 11 × 11 — The Belt Line 마다 The child 쪽 Visit Sequence 가 정해진 가짓수다. 끝의 58,564 는 경우를 다 만들어 하나씩 판정한 수와 같다.

**지운 결과가 경우마다 판정한 것과 같은 까닭.** 둘이다.
- Unit 을 볼 때 판정하는 The Rule 은 이미 본 Unit 만 읽는다. 그래서 어긴 것은 뒤에 무엇을 보아도 어긴 채다 — 일찍 지워도 끝까지 지킬 경우를 지우지 않는다.
- The Rule 을 다 지키는 경우는 어느 Unit 에서도 지워지지 않는다.

### 4.3 The State 와 Field

본 것을 하나씩 들고 가면 위 보기에서 71,874 개를 들어야 한다. 그래서 본 것을 판정이 같은 것끼리 묶고, 묶음마다 든 수만 든다.

**The State** 는 k 째 Unit 까지 본 것 하나를, 켠 The Rule 들이 앞으로 판정하려고 알아야 하는 것만 남겨 줄인 것이다. 남긴 것 하나하나가 **Field** 다. 모든 Field 가 같으면 같은 The State 다.

**지킬 것 — 같은 The State 면 앞으로의 판정이 같다.** 같은 The State 에 든 둘은 뒤 Unit 에 무엇을 보든 켠 The Rule 의 판정이 모두 같아야 한다. 이것이 서야 *The State 와 그 The State 에 든 수* 만 들고 가도 셈이 맞는다. Field 마다 그 근거를 §6 에 적는다.

**The Rule 을 다 꺼도 The State 는 하나가 아니다.** Unit 의 값이 경우의 꼴을 지키려면(끝난 The Belt Line 은 다시 들르지 않는다 · 끝마다 마지막 머신까지 모든 The Belt Line 이 들렀고 끝났다) The Belt Line 마다 두 끝의 상태를 알아야 해서다. 그래서 아무것도 켜지 않아도 The State 는 64 · 64 · 1 · 64 · 1 가지이고, 든 수는 64 · 1,331 · 1,331 · 85,184 · 85,184 다.

**The State 에 든 수 — 앞에서부터 센 수.** The State 에 다는 수이지 The State 가 아니다. 뒤에서부터 센 수는 [[The-Extracting]] §3.

## 5. The Frontier — 무엇을 Unit 으로 두나

- **물음.** 왜 The Belt Line 이 아니라 머신을 Unit 으로 보나?
- **앞에서 받는 것.** The Rule 이 두고 읽는 것(§3.2) · The State 의 정의(§4.3).
- **다음에 넘기는 것.** The Frontier · Unit 마다 The State 가 기억해야 하는 것 · 잰 크기.

### 5.1 The Frontier

The State 가 기억해야 하는 것은 *본 Unit 들과 아직 보지 않은 Unit 들이 둘 다 닿는* 머신이나 The Belt Line 에 대한 것뿐이다 — The Rule 은 머신 하나 · The Belt Line 하나 · 이웃한 The Belt Line 둘을 두고 읽어서, 한쪽만 닿는 것에는 본 쪽이 정해 둔 것을 아직 보지 않은 쪽이 읽을 일이 없다. 둘 다 닿는 것을 **The Frontier** 라 부른다(용어 사전 §3). 무엇이 The Frontier 인가는 Unit 을 무엇으로 두나가 정한다.

**The Belt Line 하나가 Unit 이면(옛 셈) The Frontier 는 머신이다.** 앞의 The Belt Line 과 뒤의 The Belt Line 이 같은 머신을 들를 수 있다. 보기 — The Interim Rule 을 끄고 The Belt Line 1 까지 본 둘.

```yaml
본 것 가:  Belt Line 1: { child: [1], parent: [1] }
본 것 나:  Belt Line 1: { child: [2], parent: [1] }
뒤에 보는 것:
  Belt Line 2: { child: [1], parent: [1, 2] }
  Belt Line 3: { child: [3], parent: [2] }
```

가 는 The parent 1 에 오는 것이 모두 The child 1 이 실은 것이라 많아야 12 — 다 받지 못한다. 나 는 지킨다. 뒤 Unit 이 The child 1 을 다시 들를 수 있어서 앞이 *어느 머신과* 주고받았나가 판정을 가른다. 그래서 옛 셈의 The State 는 머신 무리마다 수를 들었고(The Parent-Child Pair — 머신이 한 대 늘 때마다 두 배), 본 것마다 거의 하나씩 갈렸다(머신 다섯 대씩 · The Belt Line 셋에서 본 것 239,121 개가 The State 235,975 가지). 여섯 대씩에서는 메모리가 모자라 멈췄다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 한 머신을 들르는 The Belt Line 들이 여러 Unit 에 흩어져 The State 위에서 지우지 못했다.

**머신 하나가 Unit 이면 The Frontier 는 The Belt Line 이다.** 머신은 본 쪽에 있거나 아직 보지 않은 쪽에 있지 둘 다에 있지 않다. 머신 하나를 들르는 The Belt Line 은 모두 그 머신 Unit 에서 정해져, 머신을 두고 읽는 The Rule 은 그 머신을 볼 때 판정이 끝나고 그 머신은 다시 나오지 않는다. 그 머신이 뒤에 남기는 것은 *The Belt Line 마다 얼마를 실었나(집었나)* 뿐이다. 위 가 · 나 의 차이도 The child 를 다 본 뒤에는 *누가 실었나* 가 아니라 *The Belt Line 마다 실린 양과 그 사이의 묶임* 으로 남는다(§6.3 보기).

**The Interim Rule 을 켜면** 옛 셈에서도 The Frontier 가 끝마다 머신 하나로 줄었다 — *두 끝에서 같은 차례* 때문에 뒤 The Belt Line 은 앞 The Belt Line 이 끝난 머신보다 위를 들르지 못한다(철회한 계획 *띄엄띄엄한 범위* 의 *경계 머신* 이 이것이다). 그러나 끄면 줄지 않는다. 머신을 Unit 으로 보면 켜든 끄든 The Frontier 는 The Belt Line 을 넘지 않는다.

### 5.2 잰 크기 — 가장 작은 기억

같은 Unit 까지 본 것 가운데 뒤에 무엇을 보아도 판정이 같은 것끼리 묶은 수는 어떤 Field 로도 그보다 작게 묶을 수 없는 수다(*가장 작은 기억*). Unit 의 차례마다 이 수를 셌다(The Rule 을 다 켜고 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 · 표의 수는 Unit 마다 수 가운데 가장 큰 것 · 잰 스크립트는 커밋 `515eb72` 의 `tempPlanDocs/The-State-고칠-것-셋/가장-작은-기억-견줌.ts`).

| 판 (The parent / The child · The Belt Line 수) | The Interim Rule | The Belt Line 이 Unit | 머신이 Unit — The child 먼저 | 머신이 Unit — 두 끝 번갈아 |
|---|---|---|---|---|
| 2 × 12 / 2 × 12 · 3 × 8 / 3 × 8 · 4 × 6 / 4 × 6 · 5 × 4.8 / 5 × 4.8 · 둘 | 끔 | 16 · 44 · 256 · 789 | 7 · 17 · 29 · 47 | 25 · 49 · 156 · 275 |
| 3 × 12 / 3 × 12 · 셋 | 끔 | 540 | 144 | 903 |
| 5 × 7.2 / 5 × 7.2 · 셋 | 켬 | 9 | 22 | 14 |

The Interim Rule 을 켜면 어느 차례든 한두 자릿수다. 끄면 The Belt Line 이 Unit 일 때 머신 한 대마다 세 배쯤 늘고, 머신이 Unit 일 때는 느리게 는다. 두 끝을 번갈아 보면 The Belt Line 마다 두 끝의 상태를 함께 들어야 해 늘 크다 — 그래서 The child 먼저다.

### 5.3 지은 The State 의 크기

이 문서의 The State(§6)로 센 수 — 옛 셈과 견준다(The Rule 을 다 켬 · The State 가 가장 많은 Unit · 화면의 worker 를 브라우저에서 돌린 시간 · 2026-11-27).

| 판 | The Interim Rule | 옛 셈의 The State | 이 셈의 The State | 시간 |
|---|---|---|---|---|
| 5 × 7.2 / 5 × 7.2 · 셋 | 켬 | 235,975 | 102 | 0.6 초 |
| 6 × 6 / 6 × 6 · 셋 | 켬 | 메모리가 모자라 멈춤 | 153 | 0.6 초 |
| 12 × 3 / 12 × 3 · 셋 | 켬 | 셈하지 않음 | 729 | 3.2 초 |
| 4 × 9 / 4 × 9 · 셋 | 끔 | 셈하지 않음 | 2,932 | 22 초 |

**헛일을 덜어 낸 뒤**(2026-11-27 — §7 *마지막 Unit 바로 앞* · §8 의 *늘 같음을 한 꼴로* · *지었다가 버릴 부등식은 짓지 않는다*). 앱의 기본(The Interim Rule 켬 · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 끔)과 The Interim Rule 을 끈 판에서 `makeItemLink` 하나의 시간(node · 같은 컴퓨터 · 앞은 덜어 내기 전). 남은 경우의 수와 꺼낸 답은 모두 같다. The State 가 가장 많은 것은 판마다 9 행 *The child 한 대는 낼 수 있는 The Amount 까지* 다.

| 판(The parent / The child) | The Interim Rule | 답의 The Belt Line 수 | 가장 많은 The State | 덜어 내기 전 | 덜어 낸 뒤 |
|---|---|---|---|---|---|
| 8 × 6 / 8 × 6 | 켬 | 4 | 1,428 | 13.0 초 | 3.3 초 |
| 10 × 6 / 10 × 6 | 켬 | 4 | 2,988 | 30.1 초 | 7.4 초 |
| 12 × 6 / 12 × 6 | 켬 | 5 | 30,495 | 600 초를 넘어 멈춤 | 138 초 |
| 12 × 3 / 12 × 3 | 켬 | 3 | 729 | 2.2 초 | 1.6 초 |
| 2 × 12 / 3 × 9 · The Belt Line Cap 7.5 | 끔 | 4 | 2,364 | 105.6 초 | 4.0 초 |
| 4 × 9 / 4 × 9 | 끔 | 3 | 958 | 8.3 초 | 3.3 초 |
| 3 × 15 / 5 × 9 | 끔 | 3 | 2,223 | 14.9 초 | 3.1 초 |
| 6 × 6 / 6 × 6 | 끔 | 3 | 3,545 | 52.2 초 | 24.0 초 |

**지은 The State 와 꼭 필요한 The State.** 뒤에 무엇을 보아도 판정이 같은 것끼리 묶은 수(§5.2 의 가장 작은 기억과 같은 셈)와 견주면, 앱의 기본 10 × 6 / 10 × 6 의 9 행에서 가장 많은 Unit 이 2,988 대 1,159 다 — 남은 시간은 대부분 9 행이 묻는 것(The Belt Line Cap 을 넣기 전의 양) 자체의 크기다. The Interim Rule 을 끈 2 × 12 / 3 × 9 의 9 행은 2,364 대 278 로, 영역은 모두 다른데 뒤가 그 차이를 읽지 않는다. 그 차이를 영역을 짓지 않고 아는 길은 아직 모른다 — 부분합의 끝 값을 문턱(한 대의 양 · The Belt Line Cap 의 정수 배 합)과 견준 표지로 묶어 보았으나 하나도 묶이지 않았다(2026-11-27 — 조사와 스크립트는 커밋 `6fe3dcf` 의 `tempPlanDocs/헛일-덜기-기억/` · `헛일-덜기-영역-짓기/`).

## 6. The State 가 기억하는 것 — Field 셋

- **물음.** 머신 Unit 을 볼 때 The State 는 무엇을 기억하고, 왜 그것만으로 앞으로의 판정이 같나?
- **앞에서 받는 것.** The Frontier 는 The Belt Line 이다(§5.1).
- **다음에 넘기는 것.** Field 셋의 정의 · 판정이 같은 근거 · 보기.

Field 이름은 임시다 — 용어 선정이 필요하다.

### 6.1 `Visit Status` — The Belt Line 마다 끝마다의 상태

- **묻는 것.** 그 끝에서 이 The Belt Line 은 아직 들르지 않았나, 들르는 중인가(커지는 쪽 · 작아지는 쪽), 끝났나.
- **값.** The Belt Line 마다 끝마다 넷 가운데 하나.
- **읽는 것.** 다음 Unit 에 올 수 있는 값(§4.1) · 그 머신을 마지막으로 들르나(*The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*) · *두 끝에서 같은 차례*(앞 The Belt Line 이 끝났나) · 끝마다 마지막 머신에서 모두 끝났나. The Rule 을 다 꺼도 늘 든다(§4.3).
- **판정이 같은 근거.** 이 The Belt Line 이 뒤 머신에서 할 수 있는 일과 그 머신을 마지막으로 들르나는 들르는 쪽과 *더 들르나* 만으로 정해진다 — 앞에서 어느 머신을 들렀나는 읽지 않는다.
- **버린 차이.** 앞에서 들른 머신의 모음 · 몇 대를 들렀나.

### 6.2 `Previous Machine Visitors` — 바로 앞 머신을 들른 The Belt Line

- **묻는 것.** 같은 끝의 바로 앞 머신을 들른 The Belt Line 은 어느 것인가.
- **읽는 것.** *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 의 둘째(위아래 이웃한 두 머신을 둘 다 들르는 The Belt Line 은 많아야 하나). 이 The Rule 의 첫째(한 머신을 들르는 The Belt Line 은 번호가 이어진다)는 그 머신만 읽어 기억이 필요 없다.
- **두지 않을 때.** *두 끝에서 같은 차례* 를 켜면 이 The Rule 이 어기는 경우는 그것도 어겨(2판 §6.2 곁 사실 — 커밋 `a520962`) 두지 않는다. 앱의 기본에서는 늘 비어 있다.
- **판정이 같은 근거.** 둘째는 바로 앞 머신과 이 머신만 읽는다.

### 6.3 `Amount Region` — The Belt Line 마다의 양이 함께 될 수 있는 곳

- **묻는 것.** 지금까지 본 머신들과 켠 The Rule 을 지키는 양 가운데, The Belt Line 마다의 양은 함께 어디까지 될 수 있나. The child 쪽을 보는 동안은 *실린 양*, The parent 쪽을 보는 동안은 *아직 집히지 않은 양* 이다.
- **값.** The Belt Line 수만큼의 축 위의 부등식들 — 적는 법은 §8.
- **읽는 것.** 양을 읽는 The Rule 넷(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*)과 *The Belt Line 은 실은 만큼 내준다*. 넷 가운데 하나라도 켜면 든다.
- **판정이 같은 근거.** 뒤 머신의 판정이 앞에 대해 읽는 양은 The Belt Line 마다의 양뿐이다 — 앞 머신은 다시 나오지 않고, The Belt Line 하나의 실은 양은 집힌 양과 같아야 한다. 영역이 같으면 뒤에 무엇을 보아도 지키는 양이 있나가 같다.
- **버린 차이.** 어느 머신이 얼마를 실었나(집었나) — 영역의 묶임으로만 남는다.
- **비우는 때.** 마지막 Unit 바로 앞에서는 든 것이 없다 — 마지막 Unit 이 영역에서 읽는 것은 *비어 있지 않음* 뿐이라서다(§7 *마지막 Unit 바로 앞* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 켜면 든다).

**보기 — 머신이 달라도 같은 The State.** The Rule 을 다 켜고 The Interim Rule 만 끈다(*The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 과 양을 읽는 셋). §5.1 의 나 와, 나 에서 Belt Line 1 · 2 의 The child 쪽을 맞바꾼 나′ 를 The child 2 까지 본다. ① · ② · ③ 은 Belt Line 1 · 2 · 3 에 실린 양이다.

```yaml
나:   The child 1 → Belt Line 2 하나만  · The child 2 → Belt Line 1 하나만
나′:  The child 1 → Belt Line 1 하나만  · The child 2 → Belt Line 2 하나만
```

| 본 Unit | 나 의 영역 | 나′ 의 영역 |
|---|---|---|
| The child 1 | ② ≥ 8 · ② ≤ 12 · ① = 0 · ③ = 0 | ① ≥ 8 · ① ≤ 12 · ② = 0 · ③ = 0 |
| The child 2 | ① ≤ 12 · ② ≤ 12 · ① + ② ≥ 20 · ③ = 0 | 같다 |

The child 2 까지 본 뒤 둘은 같은 The State 다 — `Visit Status` 도 같다(Belt Line 1 · 2 는 The child 쪽이 끝났고 Belt Line 3 은 아직). 뒤의 머신(The child 3 · The parent 1 · 2)은 누가 실었나를 읽지 않는다. The Belt Line 이 Unit 인 옛 셈에서는 둘이 다른 The State 여야 했다 — 셋째 The Belt Line 44 가지 가운데 8 가지에서 판정이 갈린다. *① + ② ≥ 20* 은 남은 합에서 온다(§7 — 남은 The child 하나가 12 까지 내니 둘은 32 − 12 = 20 이상).

**보기 — 일찍 지운다.** 가(The child 1 이 Belt Line 1 · 2 에 함께 싣는다)는 The child 1 을 본 뒤 *① + ② ≤ 12* 가 되고, The child 2 를 볼 때 아무도 싣지 않으면 *① + ② + ③ ≥ 20* 과 함께 영역이 빈다 — The child 2 에서 지운다. 옛 셈은 양을 마지막 Unit 을 본 뒤에야 판정했다.

## 7. Unit 하나를 볼 때 판정하는 것

- **물음.** 머신 Unit 하나를 볼 때 켠 The Rule 마다 무엇을 보나?
- **앞에서 받는 것.** Field 셋(§6).
- **다음에 넘기는 것.** The Rule 마다의 판정 · 새 The State.

그 머신을 들르는 The Belt Line 마다 그 머신과 주고받는 양을 모르는 수로 둔다(*몫*). 들르는 머신은 0 보다 많이 주고받으므로 몫은 0 보다 크다(§1.2).

| The Rule | 그 머신을 볼 때 |
|---|---|
| *이어진 번호* | 들르는 중인 The Belt Line 은 이 머신을 건너뛰지 않는다(Unit 의 값을 늘어놓을 때) |
| *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* | 이 머신을 들르는 The Belt Line 가운데 이 머신을 마지막으로 들르지 않는 것이 많아야 하나 |
| *두 끝에서 같은 차례* | The Belt Line b 가 이 머신에서 처음 들르면, b − 1 은 이미 끝났거나 이 머신에서 끝난다 |
| *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* | 이 머신을 들르는 The Belt Line 번호가 이어지고, 바로 앞 머신과 이 머신을 둘 다 들르는 것은 많아야 하나(`Previous Machine Visitors`) |
| *The child 한 대는 낼 수 있는 The Amount 까지* | The child 이면 몫의 합 ≤ 한 대가 내는 양 |
| *The parent 는 모두 다 받는다* | The parent 이면 들르는 The Belt Line 이 있고 몫의 합 = 한 대가 받는 양 |
| *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 이 머신을 마지막으로 들르지 않는 The Belt Line 이 하나 있으면, 그 몫 ≥ 다른 몫 하나하나 |
| *The Belt Line 하나는 The Belt Line Cap 까지* | 실린 양 ≤ The Belt Line Cap(The child 쪽) |
| *The Belt Line 은 실은 만큼 내준다* | The parent 쪽에서 이 머신에서 끝나는 The Belt Line 은 아직 집히지 않은 양이 0, 더 들르는 것은 0 보다 많이 |

**남은 합 — 받은 값에서 나오는 조건.** The parent 가 모두 다 받으면 실린 양의 합은 끝에 The parent 가 받는 합(이 보기 32)과 같다. 그래서 The child 쪽을 보는 동안 실린 양의 합은 32 이하이고, 남은 The child 가 다 내도 모자라지 않을 만큼(32 − 12 × 남은 The child 수) 이상이다. The child 를 다 본 뒤에는 32 와 같고, The parent 쪽에서는 아직 집히지 않은 양의 합이 16 × 남은 The parent 수와 같다. 끝까지 지키는 경우를 하나도 지우지 않고, 뒤에서 어길 것을 일찍 지운다(§6.3 의 가).

Unit 하나를 보면 몫을 영역에 더하고(The child 쪽 — 실린 양 + 몫, The parent 쪽 — 아직 집히지 않은 양 − 몫) 몫을 지운다(§8). 영역이 비면 어긴 것이다.

**마지막 Unit 바로 앞 — 영역을 남기지 않는다**(2026-11-27). 마지막 Unit 은 The parent N(The parent 가 하나면 그것)이다. 끝마다 모든 The Belt Line 이 끝나야 하니 그 머신은 아직 끝나지 않은 The Belt Line 을 모두 들르고 남은 양을 다 집는다 — 지킬 것은 *집은 합 = 한 대가 받는 양* 과 *들르는 The Belt Line 마다 0 보다 많이* 다. 그런데 그 앞 영역의 점은 모두 이미 *끝나지 않은 The Belt Line 의 남은 양의 합 = 한 대분*(남은 합)과 *끝나지 않은 The Belt Line 마다 남은 양 > 0* 을 지킨다. 그래서 영역이 비어 있지만 않으면 마지막 Unit 의 판정은 들르는 상태만으로 정해진다(다른 판정 — *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *두 끝에서 같은 차례* · *한 머신을 나눠 갖는 …* · 모두 끝났나 · 아무도 들르지 않은 The parent — 는 원래 들르는 상태만 읽는다). 그 앞 Unit 을 볼 때는 몫을 넣은 채로 해가 있나만 보고(선형 계획 한 번), 영역은 비운다 — 몫을 지우고 군더더기를 지우는 일이 없어진다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 켜면 마지막 The parent 가 몫끼리 견주어 영역의 모양을 읽으므로 하지 않는다. The parent 가 둘인 판에서는 이 Unit(The parent 1)이 가장 무거웠다 — The Interim Rule 을 끈 The parent 2 × 12/s · The child 3 × 9/s · The Belt Line Cap 7.5/s · The Belt Line 넷에서 양을 읽는 세 행이 78.8 초에서 6 초쯤으로 준다.

**The Rule 마다 잰 수**(이 문서의 보기 · The Interim Rule 을 끈다 · Unit 마다 The State 수는 The child 1 · 2 · 3 · The parent 1 · 2 를 본 뒤).

| 켠 The Rule | 남은 경우 | The State 수 |
|---|---|---|
| 없음 | 85,184 | 64 · 64 · 1 · 64 · 1 |
| *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* | 37,056 | 54 · 63 · 1 · 64 · 1 |
| *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* | 58,564 | 64 · 64 · 1 · 54 · 1 |
| *두 끝에서 같은 차례* | 580 | 10 · 10 · 1 · 10 · 1 |
| *한 머신을 나눠 갖는 …* | 8,954 | 55 · 298 · 1 · 55 · 1 |
| 양을 읽는 셋(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 48,664 | 63 · 459 · 29 · 44 · 1 |
| *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* 와 양을 읽는 셋 | 9,936 | 53 · 294 · 29 · 34 · 1 |
| 위에 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 4,368 | 53 · 384 · 65 · 692 · 1 |
| 모두(The Interim Rule 도 켬) | 18 | 9 · 32 · 20 · 22 · 1 |

남은 경우의 수는 모두 옛 셈과 같다 — 보는 차례만 바뀌었다. The parent 1 뒤의 수가 작은 행(44 · 34)은 위의 *마지막 Unit 바로 앞* 으로 들르는 상태만 든 것이다 — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 켠 행은 영역을 든다. The Rule 이 늘면 The State 가 늘기도 한다(*The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 이 영역에 부등식을 더해 가르는 것이 는다).

## 8. 양의 영역을 적는 법

- **물음.** `Amount Region` 을 무엇으로 적어야 같은 The State 를 정확히 가리나?
- **앞에서 받는 것.** §7 의 몫과 부등식.
- **다음에 넘기는 것.** 정확한 부등식 · 같은 영역을 같은 글로 적는 법 · 방향 목록을 쓰지 않는 까닭.

**정확한 부등식으로 적는다.** 머신 Unit 하나를 볼 때 몫을 모르는 수로 넣어 그 머신의 부등식(§7)을 더한 뒤, 몫을 지운다 — 몫 하나를 지울 때 그 몫이 양쪽에 든 부등식 둘을 더해 몫을 없앤 부등식을 모두 만든다(Fourier–Motzkin). 남는 것은 The Belt Line 마다의 축 위의 부등식이다. 들르는 머신은 0 보다 많이 주고받아, 부등식마다 열림(<) · 닫힘(≤)을 든다 — 둘을 더할 때 하나라도 열리면 열린다.

**지었다가 버릴 부등식은 짓지 않는다**(2026-11-27). 몫을 하나씩 지우면 둘씩 더한 부등식이 곱으로 불어난다 — The Interim Rule 을 끈 The parent 2 × 12/s · The child 3 × 9/s · The Belt Line Cap 7.5/s · The Belt Line 넷의 The parent 1 Unit 에서 값마다 평균 367 개를 지어 군더더기를 지우면 7 개가 남았다. 그래서 부등식마다 처음 부등식 몇 개를 더해 나왔나를 들고 다니며, 몫 k 개를 지운 뒤 처음 부등식 k + 1 개보다 많이를 더해 나올 부등식은 짓지 않는다(Chernikov 규칙). 몫 k 개를 없애는 더하기는 식 k 개를 맞추는 일이라, 그보다 많이를 쓴 더하기는 더 적은 수를 쓴 더하기들의 합으로 나뉘고 그것들은 다 지어진다 — 짓지 않은 것은 지어진 것들이 이미 지키게 한다. 열림 — 짓지 않은 것이 열린 처음 부등식을 썼으면, 그 부등식에 곱한 수가 0 보다 크니 나눈 더하기 가운데 그것을 쓰는 것이 있어 열림도 남는다.

**같은 영역을 같은 글로.** 같은 영역이 다른 부등식으로 적히면 같은 The State 로 묶이지 않는다(남은 경우의 수는 그대로이고 The State 가 늘 뿐이다). 그래서 넷을 한다.
- 군더더기를 지운다 — 방향이 같은 것은 끝이 가장 좁은 하나만 남기고(끝이 같으면 열린 것), 남은 부등식들이 이미 그 끝을 넘지 못하게 하면 지운다(선형 계획법). 열린 것은 남은 것들이 그 끝에 닿지도 못할 때만 지운다.
- 크기를 맞춘다 — 가장 큰 계수의 크기를 1 로.
- 쓰지 않는 축(The child 쪽에서 아직 들르지 않은 The Belt Line · The parent 쪽에서 끝난 The Belt Line — 값이 0)의 계수를 다른 부등식에서 0 으로 맞춘다.
- **늘 같음을 한 꼴로 맞춘다**(2026-11-27). 영역 위에서 가장 작은 값이 끝과 같은 닫힌 부등식은 늘 같음으로 지켜진다 — 영역이 그 평면 위에 있다. 영역이 모든 축으로 펼쳐지지 않으면 군더더기 없는 적기가 하나로 정해지지 않고, 군더더기를 지우는 차례가 어느 것을 남길지 정했다. 보기 — 두 The State 가 모두 *① + ② + ③ = 18* 위에 있고, 하나는 *① + ½② + ½③ < 13.5* 를, 다른 하나는 *① < 9* 를 들었다(평면 위에서 같은 부등식). 그래서 늘 같음들을 기약 행 사다리꼴(같은 평면이면 늘 같은 식)로 맞추고, 각 행의 첫 축을 나머지 부등식에서 지운 뒤(지운 축이 0 이상인 것도 부등식으로 옮긴다) 군더더기를 지운다. 남은 축으로는 영역이 모든 방향으로 펼쳐져 군더더기 없는 적기가 크기를 빼고 하나다(다면체의 알려진 사실 — 면마다 부등식 하나). 남은 합이 정해진 평면(The child 를 다 본 뒤 · The parent 쪽 — 쓰는 축의 합 = 남은 합)도 이 늘 같음의 하나로 맞춘다(옛 셈은 이 평면만 따로 마지막 쓰는 축의 계수를 0 으로 맞췄다).

열림 · 닫힘만 다른 두 영역(예: *① ≥ 12* 와 *① > 12*)은 다른 영역이라 둘로 남는다. 4 × 9 / 4 × 9 · 셋 · 끔(양을 읽는 셋)에서 Unit 마다 The State 수가 열림 · 닫힘까지 같은 영역을 묶은 수와 같다 — 한 Unit 의 541 가지가 505 가지가 됐다.

**방향 목록을 미리 정하지 않는 까닭.** 영역을 몇 방향(예: The Belt Line 마다의 양과 그 합 · 차 — 방향 {−1, 0, 1})의 가장 큰 값으로 적을 수도 있다. 그러나 그 목록이 영역의 면을 다 담는다는 보장이 없다.
- ***The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 이 없으면 넉넉하다** *(수학 사실에 기댄 유도 — g-폴리매트로이드(Frank · Tardos 1988))*. 머신 하나의 몫이 g-폴리매트로이드이고, 영역은 몫을 더하고 The Belt Line Cap · 남은 합 · 0 이상으로 자른 것이라 늘 g-폴리매트로이드다. 그 면의 방향은 모두 {−1, 0, 1} 안에 있다.
- **이 The Rule 이 한 머신에서 The Belt Line 셋 이상을 묶으면 모자란다.** 이 문서의 보기에서 The child 1 을 Belt Line 1(`[1, 2]` — 마지막이 아니다) · 2(`[1]`) · 3(`[1]`)이 함께 들르고 The child 2 를 Belt Line 1 이 들르면, The child 2 까지 본 영역에 *2 × ② + ③ ≤ 12* 와 *② + 2 × ③ ≤ 12* 가 생긴다 — The Belt Line 2 · 3 의 몫이 Belt Line 1 의 몫보다 크지 않고 셋의 합이 12 까지라서다. 면의 방향 (0, 2, 1) 은 {−1, 0, 1} 밖이다. 몫만 더한 영역에서도 될 수 있는 면 방향 28 가지 가운데 15 가지가 밖이고, The Belt Line Cap · 남은 합으로 자르고 The parent 쪽까지 이으면 미리 셀 수 있는 목록이 2,617 가지로 분다.
- **잰 것.** The Belt Line 넷 판(2 × 12 / 3 × 9 · The Belt Line Cap 7.5 · 끔)에서 {−1, 0, 1} 꼴은 실제로 다른 영역을 같은 The State 로 묶었다(한 Unit 에서 48 묶음 — 값 3 까지의 방향에서 끝 값이 갈린다). 남은 경우의 수는 그 판에서 같았지만(31,680), 정확한 부등식은 그런 묶음을 만들 수 없다.

수는 부동소수점이다 — 한 대의 양 · The Belt Line Cap 이 레시피에서 나와 정수 배율로 다 맞출 수 없다. 열쇠는 크기를 맞춘 뒤 10^−6 에서 반올림한다.

## 9. Field 목록 · The Rule 을 더할 때 · 구현 위치

### 9.1 Field 목록

| Field (이름은 임시) | 묻는 것 | 값 | 읽는 The Rule | 코드(`MState`) |
|---|---|---|---|---|
| `Visit Status` | The Belt Line 마다 끝마다 — 아직 · 들르는 중(커지는 쪽 · 작아지는 쪽) · 끝났다 | 넷 가운데 하나 | 늘(경우의 꼴) · *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* · *두 끝에서 같은 차례* | `st` |
| `Previous Machine Visitors` | 같은 끝의 바로 앞 머신을 들른 The Belt Line | The Belt Line 의 모음 | *한 머신을 나눠 갖는 …*(*두 끝에서 같은 차례* 를 끄면) | `prev` |
| `Amount Region` | The Belt Line 마다의 양이 함께 될 수 있는 곳 | 축 위의 부등식들(열림 · 닫힘) | 양을 읽는 넷 · *The Belt Line 은 실은 만큼 내준다* | `ineqs` |

### 9.2 The Rule 하나를 더할 때 고치는 곳

1. **§3.1 의 목록에 문장 한 행**, §3.2 의 표에 무엇을 두고 읽나 · 판정하는 때.
2. **머신 하나를 두고 읽으면** 그 머신 Unit 을 볼 때 판정한다(`machine.ts` 의 `view`) — 기억이 필요 없거나 `Visit Status` 로 된다. 양을 읽으면 그 머신의 몫 위의 부등식으로 쓴다 — `Amount Region` 이 받는다.
3. **머신 둘 이상을 함께 읽으면**(바로 앞 머신 등) 그 머신들이 The Frontier 에 무엇을 남기나를 새 Field 로 둔다 — 근거를 §6 에 적는다. 다른 켠 The Rule 이 판정을 함의하면 함께 켠 판에서는 두지 않는다(`Previous Machine Visitors` 처럼).
4. **코드** — `rules.ts` 의 `ruleTable` · `machine.ts` 의 `MachineRules` · `view` · `keyOf` · `build.ts` 의 `BY_STATE`.
5. **시험** — `make.test.ts` 에 그 The Rule 만 켠 남은 경우의 수(경우마다 판정한 수와 같은지).

### 9.3 구현 위치

| 하는 일 | 파일 | 심볼 |
|---|---|---|
| The Rule 목록 · 세는 법 | [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) | `ruleTable` |
| Visit Sequence | [visit.ts](../../../src/autoLayout/lineTable/make/visit.ts) | `visitSequences` |
| Unit · Unit 의 값 · Unit 하나를 본다 · 열쇠 | [machine.ts](../../../src/autoLayout/lineTable/make/machine.ts) | `machineCtx` · `view` · `valuesAt` · `keyOf` |
| 앞에서부터 센다 · The State Count Limit | [machine.ts](../../../src/autoLayout/lineTable/make/machine.ts) | `widen` |
| 양의 영역 — 몫 지우기 · 군더더기 · 한 가지로 적기 · 열쇠 | [region.ts](../../../src/autoLayout/lineTable/make/region.ts) | `eliminateAll` · `reduce` · `canonical` · `keyOfIneqs` |
| 뒤에서부터 센다 · 답 하나를 꺼낸다 | [[The-Extracting]] §5 | |

## 10. 함정

- **Unit 을 보는 차례를 *먼저 고르는 차례* 로 읽지 않는다.** 보는 동안 아무것도 고르지 않는다. 답을 꺼낼 때는 끝까지 가는 것만 적는다([[The-Extracting]] §3).
- **The State 수는 경우 수가 아니다.** The State 수는 셈하는 양을, 든 수는 남은 경우를 말한다.
- **The Rule 을 다 꺼도 The State 는 하나가 아니다** — `Visit Status` 는 경우의 꼴을 지키려고 늘 든다(§4.3).
- **The Rule 을 켜는 차례마다 셈을 다시 돌린다.** Result Table : The Remaining Count Table 의 행 하나가 셈 한 번이다([[The-Extracting]] §1). 행마다 The State 의 뜻이 다르다 — 켠 The Rule 이 다르기 때문이다.
- **2 판까지의 수와 섞지 않는다.** 남은 경우의 수는 같지만, The State 수 · *자리* · Field 여덟 · The Parent-Child Pair 는 The Belt Line 이 Unit 인 옛 셈의 말이다(커밋 `a520962`).
- **마지막 Unit 바로 앞의 The State 는 영역이 비어 있다**(§7). 그 Unit 의 The State 수는 들르는 상태의 가짓수다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 켜면 영역을 든다 — 두 판의 수를 견주지 않는다.
- **남은 합은 The Rule 이 아니다.** 받은 값에서 나오는 조건이라 Result Table 에 행이 없다. 남은 경우의 수를 바꾸지 않고 일찍 지우게만 한다.
