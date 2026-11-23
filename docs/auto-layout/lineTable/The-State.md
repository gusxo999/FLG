---
tags: [auto-layout]
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말의 정의.
> **관련 문서:** [[선형-계획]] — The Amount 를 모르는 수로 놓은 1 차식 부등식. §6.3 은 그 부등식에 *해가 있나* 를 경우마다 풀지 않고 The State 로 판정하는 길이다.
> **코드:** [state.ts](../../../src/autoLayout/lineTable/make/state.ts) · [build.ts](../../../src/autoLayout/lineTable/make/build.ts) · [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) · [visit.ts](../../../src/autoLayout/lineTable/make/visit.ts) · [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts)

# The State — 경우를 늘어놓지 않고, 기억하는 것만 남겨 센다

> **이 문서를 읽어야 하는 때**
> - The State 를 처음 알고 싶을 때 → §0 부터 차례로. 팩토리오만 알면 읽힌다.
> - `state.ts` 의 `stateCtx` · `step` · `judge` · `keyOf` · `forward` · `backward` 를 고칠 때 → §6 의 Field 와 §9 의 표
> - The Rule 을 새로 더할 때 → §5 의 물음 넷 · §9 의 *The Rule 하나를 더할 때 고치는 곳*
> - *같은 The State 면 무엇이 같나* 싶을 때 → §4.3 · *`[1, 3]` 은 The child 2 를 들르나* 싶을 때 → §1.3

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** 팩토리오 — 머신 · 벨트 · 레인 · 인서터.
- **다 읽으면 답할 물음.** (1) 자동 배치는 품목 하나를 나르는 벨트에 대해 무엇을 정하고, 무엇이 그것을 막나(§1 ~ §3). (2) 경우를 늘어놓지 않고 어떻게 세나 — The State 는 무엇을 기억하나(§4 · §6). (3) 왜 그것만 기억해도 셈이 맞나(§5 · §6). (4) The Rule 하나를 더할 때 어디를 고치나(§9).

**한 줄 요약.** The Belt Line 수는 식으로 나오는 가장 작은 수에서 시작한다. 그 수만큼의 자리를 한꺼번에 채운 것이 경우인데, 경우를 하나씩 만들지 않고 자리를 차례로 붙이며 센다. 이때 채운 것을 하나하나 들고 가지 않고, 켠 The Rule 들이 앞으로 판정하려고 알아야 하는 것만 남긴다 — 그것이 The State 이고, 그 하나하나가 Field 다. Field 는 여덟이고 셋으로 갈린다 — 옛 값에 새 자리의 것을 더해 가는 것 · 바로 앞 자리의 것만 두는 것 · The Parent-Child Pair 마다 센 수. The State 가 같은 것들은 뒤에 무엇을 붙이든 판정이 같으므로 The State 마다 든 수만 들고 간다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 하나만 The State 로 세지 못해, 꺼낸 답 하나에 확인한다.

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

The child 2 다음 The child 3 에서 싣고, The parent 1 다음 The parent 2 에서 집는다. **목록은 들르는 차례이고, 목록에 없는 머신은 들르지 않는다** — `[1, 3]` 은 1 다음 3 이고 The child 2 는 들르지 않는다. 숫자는 머신 번호라 1 부터 세고, 머신 하나만 들러도 `[2]` 처럼 대괄호를 쓴다. 차례가 없는 모음(§6 의 Field 값)은 `{1, 3}` 으로 써서 가른다. The child 가 셋이면 한 끝의 Visit Sequence 는 11 가지다.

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

- **물음.** 이 문서는 어떤 값으로 세고, The Belt Line 은 몇 개인가?
- **앞에서 받는 것.** §1 의 말.
- **다음에 넘기는 것.** 보기의 값 · The Belt Line 수 3 · 한 자리에 올 수 있는 것 44 가지 · 경우 85,184 개.

**보기 — 이 문서 전체가 쓴다.** The parent 2 대(한 대마다 16/s 를 받는다) · The child 3 대(한 대마다 12/s 까지 낸다) · The Belt Line Cap 15/s. 임시로 거는 The Rule(The Interim Rule — §3.1)은 따로 말하지 않으면 끈다 — §7 만 다 켠다. 수는 모두 이 보기에서 `state.ts` · `build.ts` 를 그대로 돌려 얻었고 `make.test.ts` 가 잰다.

**The Belt Line 수 — 식으로 나오는 가장 작은 수에서 시작한다.** The Belt Line 하나는 15 까지 나르고, The parent 는 모두 2 × 16 = 32 를 받아야 한다. 그래서 The Belt Line 수 × 15 ≥ 32 여야 하고, 이것을 지키는 가장 작은 수는 올림(32 ÷ 15) = 3 이다. 앱은 이 수를 식으로 바로 얻는다(Item Link View 의 `Min Belt Line Count`).

| The Belt Line 수 | 하는 일 |
|---|---|
| 1 · 2 | 세지 않는다 — 2 × 15 = 30 < 32 라 어떤 경우에서도 The parent 가 다 받지 못한다. 하나씩 따져 버리는 것이 아니라 식이 처음부터 막는다 |
| **3 = 올림(32 ÷ 15)** | 여기서 시작한다. 남는 경우가 있어 여기서 멈춘다 — The Interim Rule 을 끄면 4,368 개, 다 켜는 앱의 기본으로 18 개 |
| 4 | 3 에서 남는 경우가 하나도 없을 때만 간다(`build.ts` 의 `makeItemLink`) |

**경우의 수.** 한 자리에 올 수 있는 것은 The child 쪽 Visit Sequence 하나와 The parent 쪽 하나 — 11 × 4 = 44 가지다. 세 자리면 44 × 44 × 44 = 85,184 개. 이 문서의 표에 나오는 *1 자리까지 · 2 자리까지 · 3 자리까지* 는 세 자리 가운데 몇 자리를 채웠나이지, The Belt Line 수가 1 · 2 · 3 이라는 뜻이 아니다. The Belt Line 수가 바뀌는 것은 위 표뿐이다.

## 3. The Rule

- **물음.** 무엇이 경우를 지우나?
- **앞에서 받는 것.** 경우 85,184 개.
- **다음에 넘기는 것.** The Rule 목록(문장은 여기서 한 번 적는다) · 읽는 것에 따라 넷 · 판정하는 때 · 기억이 필요한 것.

### 3.1 목록

경우를 지우는 규칙을 **The Rule** 이라 부른다.

**받은 값만 읽는 둘.**
- *The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다.*
- *The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다.*

**양.**
- *The parent 는 모두 다 받는다* — 앱의 목적.
- *The child 한 대는 낼 수 있는 The Amount 까지.*
- *The Belt Line 하나는 The Belt Line Cap 까지.*

셋은 늘 함께 판정한다(§6.3).

**들르는 차례 — The Small Share Rule.** 벨트가 먼저 들르는 머신의 인서터가 먼저 집고 먼저 싣는다(게임 사실). 그래서 어떤 머신을 *마지막으로 들르는* The Belt Line 에서는 그 머신의 인서터가 앞이 남긴 것만 주고받아 쉴 수 있고, 그 머신 뒤에도 들를 머신이 있는 The Belt Line 에서는 쉬지 않는다. 쉬지 않는 인서터가 한 머신에 둘이면 나머지를 둘이 어떻게 나눌지를 벨트가 정하지 못하고 인서터끼리 정한다 — 이 프로젝트는 인서터의 나눔에 기대지 않는다. 그리고 한 머신의 같은 종류 인서터는 쉬지 않는 것끼리 같은 양을 옮기고, 쉬는 팔은 덜 옮긴다(게임 사실). 그래서 셋을 둔다(까닭의 전문은 용어 사전 §2).
- **The Small Share Rule 1:** The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다.
- **The Small Share Rule 2:** The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다.
- **The Small Share Rule 3:** 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.

**임시로 거는 셋 — The Interim Rule.** 게임 사실도 앱의 목적도 아니지만, 지금 아는 셈 가운데 가장 나아간 것이라 건다. 화면에서 켜고 끈다.
- *이어진 번호* — 한 Visit Sequence 가 들르는 머신은 번호가 이어진다(`[1, 3]` 이 없어진다).
- *두 끝에서 같은 차례* — The Belt Line k 는 두 끝에서 다 위에서 k 째다. 끝마다, 뒤 자리의 The Belt Line 이 들르는 가장 작은 번호는 바로 앞 자리가 들른 가장 큰 번호보다 작지 않다(같으면 그 머신을 둘이 나눠 갖는다).
- *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* — 끝마다 둘을 본다. 앞 자리들이 이미 들른 머신을 새 자리가 들르면 바로 앞 자리도 그 머신을 들렀어야 한다. 위아래 이웃한 두 머신(m 과 m + 1)을 둘 다 들르는 The Belt Line 은 많아야 하나다. 둘째는 이름에 없지만 같은 The Rule 로 건다(출처 — [조사-방문-순서](../../../tempPlanDocs/줄-표/조사-방문-순서.md) 의 셋째 형태).

The Rule 은 개발하며 는다 — 더할 때 고칠 곳은 §9.

### 3.2 읽는 것으로 넷 — 둘은 기억이 필요 없다

The Rule 은 판정하려고 무엇을 읽나로 넷으로 갈린다. The Rule 은 그것이 읽는 값이 처음 다 갖춰지는 자리에서 판정한다.

| 읽는 것 | The Rule | 판정하는 때 | 기억(Field) |
|---|---|---|---|
| 받은 값만 | 받은 값만 읽는 둘 | 경우를 하나도 만들기 전 | 없다 |
| Visit Sequence 하나 | *이어진 번호* | Visit Sequence 를 늘어놓을 때 — 그 Visit Sequence 를 늘어놓지 않는다 | 없다 |
| The Belt Line 사이 | *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *두 끝에서 같은 차례* · *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* | 자리를 붙일 때 | **있다** — §6.1 · §6.2 |
| The Amount | 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 마지막 자리를 붙인 뒤 | **있다** — §6.3 |
| The Amount | *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 답을 꺼낼 때 하나씩 | 세지 못한다 — §6.4 |

### 3.3 기억이 필요 없는 둘의 보기

- 3 × 15 = 45 ≥ 32, 3 × 12 = 36 ≥ 32 — 받은 값만 읽는 둘을 다 지켜 85,184 개가 그대로 남는다. The Belt Line 수가 2 면 2 × 15 = 30 < 32 라 첫째가 경우를 만들기 전에 0 을 낸다 — §2 의 *식으로 나오는 가장 작은 수* 가 여기서 나온다.
- *이어진 번호* 를 켜면 The child 쪽에서 `[1, 3]` · `[3, 1]` 이 없어져 9 가지가 남는다(The parent 쪽은 머신이 둘이라 없어지는 것이 없다). 한 자리에 올 수 있는 것은 9 × 4 = 36, 경우는 36³ = 46,656 — 곱으로 센다.

The State 가 필요한 것은 The Belt Line 여럿을 함께 읽는 셋째 · 넷째 줄뿐이다.

## 4. The State

- **물음.** 85,184 개를 늘어놓지 않고 어떻게 세나?
- **앞에서 받는 것.** The Rule 과 판정하는 때(§3).
- **다음에 넘기는 것.** 자리를 붙이며 센다 · The State 와 Field · 앞에서부터 센 수 · *같은 The State 의 뜻은 켠 The Rule 에 매인다*.

### 4.1 자리를 하나씩 붙이며 센다

The Belt Line 1 자리에 올 수 있는 것 44 가지를 모두 놓고, 거기에 2 자리를 붙이고, 다시 3 자리를 붙인다. **자리 차례는 세는 차례일 뿐이다** — 경우는 세 자리를 한꺼번에 정한 것이고, 세는 동안 어느 자리의 것도 먼저 고르지 않는다. 버리는 것은 The Rule 을 어긴 것뿐이다. 그래서 세어 얻은 결과는 모든 자리를 한꺼번에 놓고 경우마다 판정한 것과 같다(§4.2 의 *같은 The State 면 뒤에 무엇을 붙여도 판정이 같다* 가 이것을 보장한다).

세는 도중에는 *The Belt Line 1 자리부터 k 자리까지 채운 것* 이 생긴다 — 이 문서는 이름을 두지 않고 *k 자리까지 채운 것* 이라 쓴다. 자리를 붙일 때마다 그 순간 판정할 수 있는 The Rule 을 판정하고 어긴 것을 지운다. 다만 채운 것을 하나씩 들고 가면 2 자리까지만 해도 1,936 개이고, 끝에서는 85,184 개를 다 만든다. The State 는 이것을 피하려고 둔다.

### 4.2 The State 와 Field

**The State** 는 k 자리까지 채운 것 하나를, 켠 The Rule 들이 앞으로 판정하려고 알아야 하는 것만 남겨 줄인 것이다. 남긴 것 하나하나를 **Field** 라 부른다. Field 는 *기억하는 것* 마다 하나이고, 켠 The Rule 이 그것을 읽으면 The State 에 든다 — 끝만 다른 같은 물음을 읽는 The Rule 둘은 Field 하나를 쓰고, The Rule 하나가 Field 셋을 읽기도 한다. Field 이름은 늘 영어다. 모든 Field 가 같으면 같은 The State 다.

**지킬 것 — 같은 The State 면 앞으로의 판정이 같다.** 같은 The State 에 든 둘은 뒤 자리에 무엇을 붙이든 켠 The Rule 의 판정이 모두 같아야 한다. 이것이 서야 *The State 와 그 The State 에 든 수* 만 들고 가도 셈이 맞는다. Field 마다 그 근거를 §6 에 적는다.

**아무것도 켜지 않으면 The State 는 하나다.** The Belt Line 여럿을 읽는 The Rule 을 하나도 켜지 않으면 Field 가 없다. Field 가 없는 The State 는 하나뿐이니 채운 것이 무엇이든 같은 The State 다.

| 채운 자리 (The Belt Line 수 3) | 채운 것의 수 | The State 수 |
|---|---|---|
| 1 자리까지 | 44 | 1 |
| 2 자리까지 | 1,936 | 1 |
| 3 자리까지 — 경우를 다 채움 | 85,184 | 1 |

**The State 에 든 수 — 앞에서부터 센 수.** 채운 것을 하나씩 들지 않고 The State 마다 든 수만 든다. 여기서는 The State 가 늘 하나이고 든 수만 44 → 1,936 → 85,184 로 는다. 든 수는 The State 에 다는 수이지 The State 가 아니다. 뒤에서부터 센 수는 §8.2.

### 4.3 같은 The State 의 뜻은 켠 The Rule 에 매인다

같은 The State 는 *모든 경우에서 같다* 가 아니라 *켠 The Rule 의 판정이 앞으로 하나도 다르지 않다* 는 뜻이다. 켠 The Rule 이 바뀌면 남길 것(Field)이 바뀌어 같은 The State 의 기준도 바뀐다.

1 자리에 `{ child: [1, 2], parent: [1] }` 을 놓은 것(가)과 `{ child: [1, 3], parent: [1] }` 을 놓은 것(나)을 견준다. 2 · 3 자리에 올 수 있는 1,936 가지를 다 붙여 판정이 갈린 수다(*이어진 번호* 는 끈다 — 나 가 있어야 한다).

| 켠 The Rule | 같은 The State 인가 | 판정이 갈린 것 (1,936 가지 가운데) |
|---|---|---|
| *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* 만 | 같다 — 둘 다 The child 쪽 `Non-Last Visited Machines` 가 {1} | 0 |
| *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* 만 | 같다 — The parent 쪽이 같다 | 0 |
| *두 끝에서 같은 차례* 만 | 다르다 — The child 쪽 `Previous Bottom Machine` 이 2 · 3 | 42 |
| *한 머신을 나눠 갖는 …* 만 | 다르다 — The child 쪽 `Previous Machines` · `Visited Machines` 가 {1, 2} · {1, 3} | 360 |
| 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)만 | 다르다 — `Parent-Child Pair Line Count` 몇 개 | 224 |
| 다 켠다 | 다르다 | 10 |

The Rule 하나만 켜고 *같은 The State 다* 라고 말하는 곳(§6 의 보기)은 늘 *그 The Rule 만 켰을 때* 의 말이다.

## 5. 기억이 맞는지 보는 법 — 물음 넷

- **물음.** 어떤 것을 기억해야 셈이 맞나?
- **앞에서 받는 것.** The State 와 그 지킬 것(§4.2).
- **다음에 넘기는 것.** Field 하나마다 답할 물음 넷.

Field 하나를 둘 때 이 넷에 답한다. §6 의 Field 마다 이 차례로 적었다.

1. **무엇을 기억하나** — Field 의 이름 · 묻는 것 · 될 수 있는 값 전부. 그 Field 를 읽는 The Rule 과 판정하는 때(자리를 붙일 때 · 마지막 자리를 붙인 뒤).
2. **판정이 같은 근거** — 같은 값이면 뒤에 무엇을 붙이든 판정이 같은 까닭. 근거는 Field 의 *꼴* — 새 값이 무엇에서 정해지나 — 에 달려 있어, 꼴마다 한 번 적는다.
3. **버린 차이** — 무엇을 기억하지 않나, 왜 판정이 그대로인가.
4. **보기** — 같은 값에 드는 채운 것 둘 · 그 값에서 다음 자리에 붙이면 어기는 것 · 수.

## 6. 기억하는 것 — Field 여덟

- **물음.** Field 마다 무엇을 묻고, 누가 읽고, 왜 그것만으로 판정이 같나?
- **앞에서 받는 것.** §3 의 The Rule · §5 의 물음 넷.
- **다음에 넘기는 것.** Field 여덟의 정의 · 꼴마다 근거 · 보기.

Field 는 새 값이 무엇에서 정해지나로 셋으로 갈린다. 이것이 판정이 같은 근거를 정한다.

| 꼴 (임시제목) | 새 값이 무엇에서 정해지나 | Field | 읽는 The Rule |
|---|---|---|---|
| §6.1 지금까지 쌓인 모음 | 옛 값과 새 자리 — 옛 값에 새 자리의 것을 더한다 | `Non-Last Visited Machines` · `Visited Machines` · `Both-Visited Neighbors` | *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *한 머신을 나눠 갖는 …* |
| §6.2 바로 앞 자리의 것 | 새 자리만 — 옛 값은 버린다 | `Previous Bottom Machine` · `Previous Machines` | *두 끝에서 같은 차례* · *한 머신을 나눠 갖는 …* |
| §6.3 The Parent-Child Pair 마다 센 수 | 옛 값과 새 자리 — 맞으면 1 을 더하고 판정이 더 바뀌지 않는 수에서 멈춘다 · *있었다* 는 한 번 있으면 계속 | `Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load` | 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) |
| §6.4 셀 수 없는 것 | — | 없음 | *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* |

끝마다 있는 Field(앞의 다섯)는 이름에 끝을 넣지 않는다. 값이 끝마다 하나씩 있고, 문장이 *The child 쪽 `Visited Machines`* 처럼 끝을 말한다.

### 6.1 지금까지 쌓인 모음(임시제목)

**판정이 같은 근거 — 이 꼴의 Field 셋에 한 번.** 채운 것 둘의 값이 같다고 하자.
1. 다음 자리를 붙일 때의 판정은 그 자리의 Visit Sequence 와 Field 의 값만 읽는다. 값이 같으니 판정이 같다.
2. 지켰다면 새 값은 옛 값에 *그 자리에서 정해지는 것* 을 더한 것이다. 옛 값이 같으니 새 값도 같다.
3. 그 다음 자리에서도 1 · 2 가 그대로 선다.

#### `Non-Last Visited Machines`

**① 무엇을 기억하나.**
- **묻는 것.** 지금까지 채운 자리 가운데, 이 머신을 들르지만 마지막으로 들르지 않는 The Belt Line 이 이미 있는 머신은 어느 것인가.
- **값.** 끝마다 머신 번호의 모음. The parent 쪽은 없음 · {1} · {2} · {1, 2} 의 4 가지, The child 쪽은 8 가지.
- **읽는 The Rule.** The child 쪽은 *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다*, The parent 쪽은 *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다*. *많아야 하나를 빼고는 모두 마지막으로 들른다* 는 *마지막으로 들르지 않는 것이 많아야 하나* 와 같다.
- **판정 — 자리를 붙일 때.** 새 자리가 한 끝에서 들르지만 마지막으로 들르지 않는 머신이 그 끝의 `Non-Last Visited Machines` 에 있으면, 그런 The Belt Line 이 둘이 되어 어긴다. 아니면 지키고 그 머신들을 더한다.

Visit Sequence 하나만 보면 *들르지만 마지막으로 들르지 않는 머신* 이 정해진다.

| Visit Sequence | 들르지만 마지막으로 들르지 않는 머신 |
|---|---|
| `[1]` · `[2]` · `[3]` | 없음 — 하나만 들르면 그 머신이 마지막이다 |
| `[1, 2]` · `[1, 3]` | 1 |
| `[2, 1]` · `[2, 3]` | 2 |
| `[3, 1]` · `[3, 2]` | 3 |
| `[1, 2, 3]` | 1 · 2 |
| `[3, 2, 1]` | 3 · 2 |

`[1, 3]` 에서 The child 2 는 들르지 않는 머신이라(§1.3) 이 표에 나오지 않는다.

**③ 버린 차이.** 다른 끝 전부 · 어느 자리가 넣었나 · 그런 The Belt Line 이 몇 개였나. 머신마다 *몇 개* 가 아니라 *있나 없나* 만 기억한다 — 둘이 되는 순간 어겨 지워지므로 남아 있는 채운 것에서 그 수는 늘 0 이나 1 이다.

**④ 보기 — The parent 쪽만 켠다.**

```yaml
채운 것 가:  Belt Line 1: { child: [1],    parent: [1, 2] }
채운 것 나:  Belt Line 1: { child: [2, 3], parent: [1, 2] }
```

1 자리에 온 것은 다르지만 The parent 쪽이 둘 다 `[1, 2]` 라 The parent 쪽 `Non-Last Visited Machines` 가 둘 다 {1} 이다 — 같은 The State 다. 2 · 3 자리에 올 수 있는 1,936 가지 모두에서 가 와 나 의 판정이 같았다(둘 다 지킨 것 968 · 둘 다 어긴 것 968).

1 자리까지 채운 뒤 44 개가 The State 3 가지에 나뉘어 든다.

| The parent 쪽 `Non-Last Visited Machines` | 1 자리에 온 것 | 든 수 |
|---|---|---|
| 없음 | The parent 쪽 `[1]` · `[2]` × The child 쪽 11 가지 | 22 |
| {1} | The parent 쪽 `[1, 2]` × The child 쪽 11 가지 | 11 |
| {2} | The parent 쪽 `[2, 1]` × The child 쪽 11 가지 | 11 |

2 자리를 붙일 때 — {1} 에 든 11 개에 The parent 쪽이 `[1, 2]` 인 11 가지를 붙이면 어긴다. 하나하나를 만들지 않고 11 × 11 = 121 개를 한꺼번에 지운다. {2} 에서도 `[2, 1]` 로 121 개. 1,936 − 242 = 1,694 개가 남는다. 지킨 것은 새 The State 로 가고, 같은 새 The State 에 닿는 것끼리 수를 더한다 — 없음 에 `[1, 2]` 를 붙인 것과 {1} 에 `[1]` 이나 `[2]` 를 붙인 것은 모두 {1} 에 닿는다.

| 켠 끝 | The State 수 (1 · 2 · 3 자리까지) | 채운 것의 수 (1 · 2 · 3 자리까지) |
|---|---|---|
| The parent 쪽만 | 3 · 4 · 4 | 44 · 1,694 (없음 484 · {1} 484 · {2} 484 · {1, 2} 242) · 58,564 |
| The child 쪽만 | 6 · 8 · 8 | 44 (없음 12 · {1} 8 · {2} 8 · {3} 8 · {1, 2} 4 · {2, 3} 4) · 1,424 · 37,056 |
| 두 끝 | 18 · 32 · 32 | 44 · 1,246 · 25,476 |

The State 수는 값이 될 수 있는 가짓수를 넘지 못한다 — The parent 쪽 4, The child 쪽 8, 두 끝 4 × 8 = 32. 자리를 몇 개 붙이든 그렇다. The child 쪽이 1 자리에서 6 가지인 것은 {1, 3} 과 {1, 2, 3} 이 Visit Sequence 하나로는 나오지 않아서다.

#### `Visited Machines` · `Both-Visited Neighbors`

**① 무엇을 기억하나.**
- **`Visited Machines`** — 지금까지 채운 자리들이 들른 머신은 어느 것인가. 끝마다 머신 번호의 모음.
- **`Both-Visited Neighbors`** — 한 자리의 The Belt Line 이 둘 다 들른 위아래 이웃 머신은 어느 것인가. 끝마다 이웃 둘의 모음 — {2 · 3} 은 어느 한 자리가 머신 2 와 3 을 둘 다 들렀다는 뜻이다.
- **읽는 The Rule.** 둘 다 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다*. 이 The Rule 은 §6.2 의 `Previous Machines` 도 함께 읽어서, 판정과 보기는 §6.2 에 적는다.

**③ 버린 차이.** 한 자리 안에서 들르는 차례(이 The Rule 은 들르는 머신만 읽는다) · 어느 자리가 넣었나.

### 6.2 바로 앞 자리의 것(임시제목)

**판정이 같은 근거 — 이 꼴의 Field 둘에 한 번.** 판정은 Field 의 값과 새 자리만 읽는다. 지키면 새 값은 *새 자리에서 정해지는 것* 이고, 옛 값과 상관없다. 그래서 같은 값이면 판정이 같고, 다음 값도 새 자리만으로 같다.

#### `Previous Bottom Machine`

**① 무엇을 기억하나.**
- **묻는 것.** 바로 앞 자리의 The Belt Line 이 들른 가장 아래 머신(가장 큰 번호)은 몇째인가.
- **값.** 끝마다 머신 번호 하나 — The child 쪽 1 · 2 · 3 × The parent 쪽 1 · 2 = 6 가지.
- **읽는 The Rule.** *두 끝에서 같은 차례*.
- **판정 — 자리를 붙일 때.** 끝마다, 새 자리가 들르는 가장 작은 번호가 그 끝의 `Previous Bottom Machine` 보다 작으면 어긴다.

**새 생각 — 읽는 것과 기억하는 것이 다르다.** 판정은 두 자리의 Visit Sequence 를 다 읽는다(앞 자리의 가장 큰 번호 · 새 자리의 가장 작은 번호). 그래도 기억하는 것은 번호 둘뿐이다. 앞으로의 판정이 앞 자리에서 그 번호 말고는 읽지 않기 때문이다.

**② 바로 앞 하나로 되는 까닭.** 새 자리의 가장 작은 번호가 앞 자리의 가장 큰 번호 이상이니, 새 자리의 가장 큰 번호도 그 이상이다. 그래서 바로 앞 자리의 가장 큰 번호가 곧 지금까지의 가장 큰 번호다.

**③ 버린 차이.** 가장 큰 번호 말고는 전부 — 들른 다른 머신 · 들르는 차례 · 그 앞의 자리들.

**④ 보기 — 이 The Rule 만 켠다.** 1 자리에 `{ child: [1, 2], parent: [1] }` · `{ child: [2, 1], parent: [1] }` · `{ child: [2], parent: [1] }` 가운데 무엇이 오든 `Previous Bottom Machine` 은 The child 쪽 2 · The parent 쪽 1 이다 — 셋이 같은 The State 다. 셋 모두 다음 자리가 The child 쪽에서 2 번 머신부터 들러야 해서, The child 1 을 들르는 Visit Sequence 7 가지(`[1]` · `[1, 2]` · `[2, 1]` · `[1, 3]` · `[3, 1]` · `[1, 2, 3]` · `[3, 2, 1]`)에 The parent 쪽 4 가지를 곱한 28 가지가 어긴다.

| 채운 자리 | 채운 것의 수 | The State 수 |
|---|---|---|
| 1 자리까지 | 44 | 6 |
| 2 자리까지 | 210 | 6 |
| 3 자리까지 | 580 | 6 |

#### `Previous Machines` — 그리고 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 의 판정

**① 무엇을 기억하나.**
- **묻는 것.** 바로 앞 자리의 The Belt Line 이 들른 머신은 어느 것인가.
- **값.** 끝마다 머신 번호의 모음.
- **읽는 The Rule.** *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* — §6.1 의 `Visited Machines` · `Both-Visited Neighbors` 와 함께 읽는다.
- **판정 — 자리를 붙일 때, 끝마다 둘.**
  - 새 자리가 들르는 머신이 그 끝의 `Visited Machines` 에 있고 `Previous Machines` 에 없으면 어긴다 — 그 머신을 나눠 갖는 The Belt Line 의 번호가 이어지지 않는다.
  - 새 자리가 둘 다 들르는 이웃 둘이 그 끝의 `Both-Visited Neighbors` 에 있으면 어긴다.

**③ 버린 차이.** 한 자리 안에서 들르는 차례(이 The Rule 은 들르는 머신만 읽는다) · 바로 앞이 아닌 자리가 저마다 무엇을 들렀나(그것은 `Visited Machines` 에 모음으로만 남는다).

세 Field 가 모두 같아야 이 The Rule 에서 같은 The State 다. 될 수 있는 값을 이 보기에서 세면 The child 쪽 37 가지 · The parent 쪽 7 가지, 함께 37 × 7 = 259 가지였다(자리를 여덟까지 붙여도 늘지 않았다).

**④ 보기 — 이 The Rule 만 켠다.**

```yaml
채운 것 가:
  Belt Line 1: { child: [1],    parent: [1] }
  Belt Line 2: { child: [2, 3], parent: [2] }
채운 것 나:
  Belt Line 1: { child: [1],    parent: [1] }
  Belt Line 2: { child: [3, 2], parent: [2] }
```

둘 다 The child 쪽 `Previous Machines` {2, 3} · `Visited Machines` {1, 2, 3} · `Both-Visited Neighbors` {2 · 3}, The parent 쪽 {2} · {1, 2} · 없음 이다 — 같은 The State 다. 3 자리에 The parent 쪽 `[2]` 와 함께 붙여 보면:
- The child 쪽 `[1]` — The child 1 은 `Visited Machines` 에 있고 `Previous Machines` 에 없다 → 어긴다.
- The child 쪽 `[2, 3]` — 이웃 둘 2 · 3 이 `Both-Visited Neighbors` 에 있다 → 어긴다.
- The child 쪽 `[3]` 이나 `[2]` — 지킨다.

| 채운 자리 | 채운 것의 수 | The State 수 |
|---|---|---|
| 1 자리까지 | 44 | 21 |
| 2 자리까지 | 1,116 | 217 |
| 3 자리까지 | 8,954 | 259 |

**곁 사실 — *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 은 더 지우는 것이 없다.** 끝마다 새 자리의 가장 작은 번호가 바로 앞 자리의 가장 큰 번호 이상이면 둘 다 저절로 선다. (가) 자리 i 와 k(i < k − 1)가 머신 m 을 함께 들르면, m ≤ i 의 가장 큰 번호 ≤ 사이 자리들의 번호 ≤ k 의 가장 작은 번호 ≤ m 이라 사이 자리는 모두 m 만 들른다 — 바로 앞 자리가 m 을 들렀다. (나) 자리 i 가 m · m + 1 을 둘 다 들르면 뒤 자리의 가장 작은 번호가 m + 1 이상이라 m 을 들를 수 없다. 셈도 같다 — *두 끝에서 같은 차례* 만 켜면 44 · 210 · 580, 둘을 함께 켜도 44 · 210 · 580 이다(*이어진 번호* 를 켜면 둘 다 36 · 182 · 520). 다만 함께 켜면 판정을 바꾸지 않는 `Previous Machines` · `Visited Machines` · `Both-Visited Neighbors` 가 The State 를 가른다 — 3 자리까지 6 가지가 90 가지가 된다. The Rule 을 고치는 일은 이 문서의 일이 아니다.

### 6.3 The Parent-Child Pair 마다 센 수(임시제목)

§6.1 · §6.2 의 The Rule 은 Visit Sequence 만 읽어 자리를 붙일 때 바로 판정했다. 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)은 머신마다 The Belt Line 과 주고받는 양을 읽는데, 그 양은 경우에 들어 있지 않다. 그래서 여덟 단계를 밟는다. 단계 1 ~ 3 은 경우 하나가 세 The Rule 을 지킨다는 것이 무슨 뜻인지를 정하고, 단계 4 ~ 5 는 그 뜻을 양을 몰라도 판정하는 시험으로 바꾸고, 단계 6 ~ 8 은 그 시험을 자리를 붙이며 셀 수 있게 만든다. 단계 제목은 임시제목이다.

#### 단계 1 — 모르는 수를 둔다(임시제목)

- **물음.** 세 The Rule 이 말하는 양은 어디에 있나?
- **앞에서 받는 것.** 경우 하나.
- **다음에 넘기는 것.** 모르는 수의 목록.

경우를 정하면 The Belt Line 이 들르는 머신 하나마다 *그 머신이 그 The Belt Line 과 주고받는 양* 이 모르는 수 하나가 된다. 아래 경우의 모르는 수는 여덟이다 — The Belt Line 1 에 둘, 2 에 둘, 3 에 넷. 뜻을 정하는 일이지 셈하는 법이 아니다 — 경우마다 이렇게 하지 않는다(단계 4 부터 갈음한다). 일반 꼴은 [[선형-계획]] §3.

```yaml
Belt Line 1: { child: [1],    parent: [1] }
Belt Line 2: { child: [1],    parent: [2] }
Belt Line 3: { child: [2, 3], parent: [1, 2] }
```

#### 단계 2 — The Rule 을 모르는 수의 식으로 쓴다(임시제목)

- **물음.** 세 The Rule 을 지킨다는 것은 모르는 수에 대해 무엇이 참이라는 뜻인가?
- **앞에서 받는 것.** 모르는 수 여덟.
- **다음에 넘기는 것.** 식의 목록.

| 무엇 | 이 경우의 식 |
|---|---|
| The Belt Line 은 실은 만큼 내준다 (게임 사실) | The Belt Line 마다, The child 들이 실은 합 = The parent 들이 집은 합 |
| *The parent 는 모두 다 받는다* | The parent 마다 여러 The Belt Line 에서 집은 합 = 16 |
| *The child 한 대는 낼 수 있는 The Amount 까지* | The child 마다 여러 The Belt Line 에 실은 합 ≤ 12 |
| *The Belt Line 하나는 The Belt Line Cap 까지* | The Belt Line 마다 나르는 양 ≤ 15 |
| 들르는 머신은 0 보다 많이 주고받는다 (들르다의 뜻) | 모르는 수마다 0 보다 크다 |

#### 단계 3 — 물음을 정한다: 식을 모두 참으로 만드는 값이 있나(임시제목)

- **물음.** 이 경우를 남길까, 지울까?
- **앞에서 받는 것.** 식의 목록.
- **다음에 넘기는 것.** *해가 있나* 라는 물음과, 그 물음을 경우마다 셈하면 안 된다는 조건.

모르는 수 여덟에 값을 하나씩 정한 한 벌이 식을 모두 참으로 만들면 그 한 벌을 **해** 라 한다. 해가 있으면 이 경우는 세 The Rule 을 지키고, 없으면 지운다. 해를 찾는 셈(선형 계획법 — [[선형-계획]])이 있지만 경우마다 돌리면 경우를 하나씩 따지게 된다. 그래서 다음 단계부터 같은 물음을 모르는 수 없이 답하는 길을 만든다.

#### 단계 4 — The parent 몇 대가 받을 수 있는 양의 상한을 세운다(임시제목)

- **물음.** 모르는 수를 풀지 않고 *이 경우는 해가 없다* 를 알아낼 수 있나?
- **앞에서 받는 것.** 단계 2 의 식이 말하는 사실 셋 — The parent 는 16 씩 받아야 하고, The child 는 12 씩까지 내고, The Belt Line 은 15 까지 나른다.
- **다음에 넘기는 것.** The Parent-Child Pair 하나마다 *양의 상한* 하나.

길은 이렇다. The parent 몇 대가 받을 수 있는 양의 상한(이보다 많이 받을 수는 없다는 한계)을 세우고, 그 상한이 받아야 할 양보다 작으면 해가 없다. 이 상한은 어느 The Belt Line 이 어느 머신을 들르나만 보면 셀 수 있어, 모르는 수를 풀 필요가 없다.

**가장 쉬운 상한.** The parent 1 이 받는 물건은 The parent 1 을 들르는 The Belt Line 으로만 온다. 그 The Belt Line 하나하나는 15 까지 나르므로, The parent 1 이 받을 수 있는 양의 상한은 15 × (The parent 1 을 들르는 The Belt Line 의 수) 다.

**이 상한이 너무 넉넉할 때 — 보기 A.**

```yaml
Belt Line 1: { child: [1], parent: [1] }
Belt Line 2: { child: [1], parent: [1, 2] }
Belt Line 3: { child: [2], parent: [2] }
```

The parent 1 을 들르는 The Belt Line 은 1 · 2 둘이라 위 상한은 30 이고 16 은 넉넉해 보인다. 그런데 The Belt Line 1 · 2 에 싣는 머신은 The child 1 뿐이고, The child 1 은 12 까지만 낸다. 두 The Belt Line 의 진짜 한계는 15 + 15 가 아니라 합해서 12 다 — 해가 없다. 이것을 잡으려면 어떤 The Belt Line 은 15 대신 그 위에 싣는 The child 의 생산량으로 막는 셈이 있어야 한다.

**The child 를 고르는 셈.** The child 몇 대를 고르고 The Belt Line 을 둘로 나눈다.
- *싣는 The child 가 모두 고른 The child 가운데 있는 The Belt Line* — 그 위의 물건은 모두 고른 The child 들이 실은 것이라, 이런 The Belt Line 이 몇 개든 합해서 12 × (고른 The child 대수) 를 넘지 못한다.
- *고르지 않은 The child 도 싣는 The Belt Line* — 생산량으로 막을 수 없으니 하나마다 15.

그래서 고른 The parent 들이 받을 수 있는 양의 상한은

> 12 × (고른 The child 대수) + 15 × (고른 The parent 를 들르면서 고르지 않은 The child 도 싣는 The Belt Line 의 수)

보기 A 에서 The parent 1 과 The child 1 을 고르면 The Belt Line 1 · 2 는 앞쪽이라 양의 상한이 12 + 15 × 0 = 12 < 16 — 해가 없다는 것이 드러난다. The child 를 어떻게 고르든 이 상한은 참이지만, 어떻게 골라야 가장 빡빡한지는 경우마다 다르다. 그래서 모든 고르는 법을 본다.

**The parent 를 여러 대 고르는 까닭 — 보기 B.**

```yaml
Belt Line 1: { child: [1],    parent: [1] }
Belt Line 2: { child: [1, 2], parent: [1, 2] }
Belt Line 3: { child: [2],    parent: [2] }
```

The child 3 을 들르는 The Belt Line 이 없어 물건은 The child 1 · 2 에게서 합해 24 까지만 온다. The parent 를 한 대씩 고르면 모든 상한이 넉넉하다 — 어느 한 대든 24 가운데 16 을 받을 수 있다. 두 대를 함께 고르고 The child 1 · 2 를 고르면 받아야 할 양 32 에 양의 상한 24 + 15 × 0 = 24 이다. 둘이 같은 The child 들을 나눠 쓰는 모자람은 함께 골라야 보인다.

**The Parent-Child Pair.** 그래서 시험 하나는 *The parent 몇 대(한 대 이상)와 The child 몇 대(0 대도 된다)를 고른 것* 이다 — 이것을 **The Parent-Child Pair** 라 부른다. *Pair* 는 The parent 무리와 The child 무리의 짝이라, 하나를 가리킬 때는 고른 것을 함께 적는다 — *The Parent-Child Pair (The parent 1 · 2, The child 1)*. 이 보기에서 3 × 8 = 24 개다. 목록은 받은 값만으로 정해져, The Belt Line 수를 정하기 전에 이미 있다.

**상한이지 최댓값이 아니다.** 보기 B 에서 The Parent-Child Pair (The parent 1, The child 없음) 의 양의 상한은 15 × 2 = 30 이지만 The parent 1 이 실제로 받을 수 있는 가장 큰 양은 24 다 — (The parent 1, The child 1 · 2) 의 양의 상한이 그 값이다. 같은 The parent 를 고른 The Parent-Child Pair 들 가운데 가장 작은 양의 상한만 실제 최댓값과 같다.

#### 단계 5 — 모든 The Parent-Child Pair 의 양의 상한이 넉넉하면 해가 있다(임시제목)

- **물음.** 단계 4 의 시험을 모두 통과하면 이 경우를 남겨도 되나?
- **앞에서 받는 것.** The Parent-Child Pair 마다 양의 상한.
- **다음에 넘기는 것.** *해가 있다 = 모든 The Parent-Child Pair 가 넉넉하다* — 이제 모르는 수가 필요 없다. 그리고 양의 상한이 꼭 같을 때의 단서.

단계 4 가 준 것은 한쪽뿐이다 — 하나라도 모자라면 해가 없다. 모두 넉넉할 때 해가 정말 있는지는 최대 흐름 · 최소 자르기라는 수학 정리가 보장한다(게임 사실이 아니다). 그래서 단계 3 의 물음 *해가 있나* 는 *모든 The Parent-Child Pair 에서 양의 상한 ≥ 받아야 할 양인가* 와 같은 물음이 된다.

**단서 — 양의 상한이 받아야 할 양과 꼭 같을 때.** 그 The Parent-Child Pair 에서는 양이 남김없이 꼭 맞게 흘러야 해서, 들르는 머신 가운데 0 만 주고받아야 하는 것이 생길 수 있다. 들르는 머신은 0 보다 많이 주고받아야 하므로 그런 경우는 해가 없다. 0 이어야 하는 것이 *집는 양* 인가 *싣는 양* 인가에 따라 둘을 기억한다.

- **`Forced Zero Pick`** — The Parent-Child Pair 마다, *고른 The child 만 싣고, 고른 The parent 를 들르면서 고르지 않은 The parent 도 들르는* The Belt Line 이 있었나. 꼭 맞으면 그 The Belt Line 의 물건은 모두 고른 The parent 에게 가야 해서, 그 고르지 않은 The parent 가 집는 양이 0 이어야 한다.
- **`Forced Zero Load`** — The Parent-Child Pair 마다, *고른 The child 가 싣는데, 고른 The parent 를 들르지 않거나 고르지 않은 The child 도 싣는* The Belt Line 이 있었나. 꼭 맞으면 고른 The child 의 물건은 모두 고른 The parent 에게 가고 고르지 않은 The child 의 몫이 그 The Belt Line 을 다 채워야 해서, 그 고른 The child 가 싣는 양이 0 이어야 한다.

값은 둘 다 The Parent-Child Pair 마다 *있었다 · 없었다* 이고, 양의 상한이 꼭 같아질 수 있는 The Parent-Child Pair 에만 쓴다. 이 문서의 보기에는 그런 The Parent-Child Pair 가 없다 — 받아야 할 양 − 12 × (고른 The child 대수) 가 16 · 4 · 32 · 20 · 8 가운데 하나이고, 0 이거나 15 의 배수인 것이 없다. 그래서 보기를 따로 둔다.

**따로 둔 보기.** The parent 2 대 × 15/s · The child 2 대 × 15/s · The Belt Line Cap 15/s · The Belt Line 수 2(= 올림(30 ÷ 15)). The Parent-Child Pair (The parent 1, The child 1) 은 받아야 할 15 에서 고른 The child 1 이 낼 수 있는 15 를 빼면 0 이라, 15 × `Parent-Child Pair Line Count`(단계 7) 와 꼭 같아질 수 있다.

| 경우 | (The parent 1, The child 1) 의 `Parent-Child Pair Line Count` | `Forced Zero Pick` | `Forced Zero Load` | 판정 |
|---|---|---|---|---|
| `{ child: [1], parent: [1, 2] }` · `{ child: [2], parent: [2] }` | 0 — 15 × 0 = 0, 꼭 같다 | 있었다 | 없었다 | 어긴다 — The parent 1 의 15 는 1 자리로만 오고 거기엔 The child 1 의 15 만 실려, 같은 자리를 들르는 The parent 2 가 집는 양이 0 이어야 한다 |
| `{ child: [1], parent: [1] }` · `{ child: [1, 2], parent: [2] }` | 0 — 꼭 같다 | 없었다 | 있었다 | 어긴다 — The child 1 의 15 가 다 1 자리로 가야 해, 2 자리에 싣는 양이 0 이어야 한다 |
| `{ child: [1], parent: [1] }` · `{ child: [2], parent: [2] }` | 0 — 꼭 같다 | 없었다 | 없었다 | 지킨다 |

#### 단계 6 — 어길 수 없는 The Parent-Child Pair 를 뺀다(임시제목)

- **물음.** 24 개를 다 볼 필요가 있나?
- **앞에서 받는 것.** The Parent-Child Pair 24 개.
- **다음에 넘기는 것.** 볼 The Parent-Child Pair 15 개.

고른 The child 들의 생산량만으로 받아야 할 양을 다 내는 것 — 12 × (고른 The child 대수) > 16 × (고른 The parent 대수) — 은 어떤 경우에서도 넉넉하다(꼭 같은 것은 단계 5 의 단서 때문에 남긴다). 이것을 빼면 15 개가 남는다. The parent 를 한 대 고른 것은 The child 를 0 대나 1 대 고른 4 개씩(The parent 1 · 2 에 각각), 두 대 고른 것은 The child 를 셋 다 고른 것만 빠져 7 개다. 이 목록도 받은 값만으로 정해진다.

#### 단계 7 — 자리를 붙일 때마다 센다(임시제목)

- **물음.** 경우를 다 만들지 않고, 자리를 붙이며 단계 5 의 시험을 준비할 수 있나?
- **앞에서 받는 것.** 볼 The Parent-Child Pair 15 개와 양의 상한의 식.
- **다음에 넘기는 것.** `Parent-Child Pair Line Count` — The State 의 Field.

양의 상한의 식에서 경우에 따라 달라지는 것은 하나뿐이다. 그것을 Field 로 둔다.

- **`Parent-Child Pair Line Count`** — The Parent-Child Pair 마다, 그 경우의 The Belt Line 가운데 고른 The parent 를 들르면서 고르지 않은 The child 도 싣는 것은 몇 개인가. 값은 0 부터 판정이 더 바뀌지 않는 수까지. The Belt Line 수(경우가 가진 The Belt Line 의 개수)와 다른 수다 — 이름에 The Parent-Child Pair 를 붙인 까닭이다.

The Belt Line 하나가 이 조건에 맞나는 그 The Belt Line 이 들르는 머신만 보면 정해진다. 그래서 자리를 하나 붙일 때마다, The Parent-Child Pair 마다 그 자리가 맞으면 1 을 더한다 — 앞 자리들을 다시 볼 필요가 없다. `Forced Zero Pick` · `Forced Zero Load` 도 같다 — 그 자리가 조건에 맞으면 *있었다* 가 되고 계속 *있었다* 다.

**새 생각 — 판정이 더 바뀌지 않는 수에서 멈춰 센다.** 15 × (센 수) ≥ 받아야 할 양 − 12 × (고른 The child 대수) 가 되면 수가 더 늘어도 판정이 같다. 그래서 그 수에서 멈춘다. 그 수는 (받아야 할 양 − 12 × (고른 The child 대수)) ÷ 15 를 올림한 수다(양의 상한이 꼭 같아질 수 있는 The Parent-Child Pair 는 하나 더 — 꼭 같을 때와 넘칠 때가 판정이 다르기 때문이다).

| The Parent-Child Pair | 받아야 할 양 − 12 × (고른 The child 대수) | 판정이 더 바뀌지 않는 수 | 개수 |
|---|---|---|---|
| The parent 한 대 · The child 없음 | 16 | 2 | 2 |
| The parent 한 대 · The child 한 대 | 4 | 1 | 6 |
| The parent 두 대 · The child 없음 | 32 | 3 | 1 |
| The parent 두 대 · The child 한 대 | 20 | 2 | 3 |
| The parent 두 대 · The child 두 대 | 8 | 1 | 3 |

#### 단계 8 — 마지막 자리를 붙인 뒤 판정하고 어긴 The Rule 을 가린다(임시제목)

- **물음.** 이 The State 에 든 경우들을 남길까, 지울까? 지운다면 어느 The Rule 때문인가?
- **앞에서 받는 것.** 마지막 자리까지 붙인 뒤의 `Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load`.
- **다음에 넘기는 것.** The State 마다 판정 — 이것으로 뒤에서부터 세고 답 하나를 꺼낸다(§8).

판정은 마지막 자리를 붙인 뒤에만 한다. 그 전에는 뒤의 자리가 센 수를 아직 늘릴 수 있어, 지금 모자란 The Parent-Child Pair 가 끝내 모자랄지 모른다. 모든 The Parent-Child Pair 가 넉넉하면 남기고, 하나라도 모자라면 지운다. 모자란 모양이 어긴 The Rule 을 말한다 — 위에서부터 처음 맞는 줄로 센다.

| 모자란 모양 | 어긴 The Rule |
|---|---|
| (The parent 한 대, The child 없음) 의 `Parent-Child Pair Line Count` 가 0 — 그 The parent 를 들르는 The Belt Line 이 없다 | *The parent 는 모두 다 받는다* |
| `Parent-Child Pair Line Count` 가 0 인데 받아야 할 양이 고른 The child 가 낼 수 있는 양보다 많다(보기 A · B), 또는 꼭 같은데 `Forced Zero Pick` · `Forced Zero Load` 가운데 하나가 *있었다* | *The child 한 대는 낼 수 있는 The Amount 까지* |
| 센 수는 있지만 15 × (센 수) 가 모자란다, 또는 꼭 같은데 `Forced Zero Pick` · `Forced Zero Load` 가운데 하나가 *있었다* (보기 — `{ child: [1], parent: [1] }` · `{ child: [2], parent: [1] }` · `{ child: [2, 3], parent: [2] }` 는 The parent 2 를 들르는 The Belt Line 이 하나뿐이라 (The parent 2, The child 없음) 에서 15 × 1 < 16) | *The Belt Line 하나는 The Belt Line Cap 까지* |

남는 경우가 하나도 없으면 The Belt Line 수에 1 을 더해 다시 센다.

#### 물음 넷으로 다시 보면

**① 무엇을 기억하나.** `Parent-Child Pair Line Count`(단계 7) · `Forced Zero Pick` · `Forced Zero Load`(단계 5). 셋 다 The Parent-Child Pair 마다 값이 하나다. 판정은 마지막 자리를 붙인 뒤.

**② 판정이 같은 근거.** 센 수는 자리마다 0 이나 1 을 더한 합이고, 더하는 것은 그 자리의 The Belt Line 이 들르는 머신만으로 정해진다. *있었다* 도 그렇다. 판정이 더 바뀌지 않는 수에서 잘라도 단계 5 의 시험은 같은 답을 낸다. 판정은 이 셋만 읽는다.

**③ 버린 차이.** 셋이다.
- **한 자리 안에서 들르는 차례** — 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)은 들르는 머신만 읽는다.
- **어느 자리에 왔나** — 합은 더한 자리를 담지 않는다. 자리만 바뀐 채운 것은 같은 The State 가 된다.
- **판정이 더 바뀌지 않는 수를 넘은 것** — 판정을 바꾸지 않는다.

판정이 더 바뀌지 않는 수에서 멈춰 세서 같아진 보기:

```yaml
채운 것 마:
  Belt Line 1: { child: [1, 2],    parent: [1] }
  Belt Line 2: { child: [3],       parent: [1] }
채운 것 바:
  Belt Line 1: { child: [1, 2, 3], parent: [1] }
  Belt Line 2: { child: [3],       parent: [1] }
```

The Belt Line 1 이 The child 3 도 들르나가 다르다. 15 개 가운데 센 수가 다른 것은 (The parent 1 · 2, The child 1 · 2) 하나뿐이다 — 고르지 않은 The child 3 도 싣는 The Belt Line 이 마 는 2 자리 하나라 1, 바 는 1 · 2 자리 둘이라 2 다. 이 The Parent-Child Pair 의 판정이 더 바뀌지 않는 수는 1 이라(32 − 12 × 2 = 8 은 15 하나로 넉넉하다) 둘 다 1 에서 멈추고, 나머지는 센 수가 처음부터 같아 같은 The State 다.

**④ 보기 — 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)만 켠다.** 1 자리까지 채운 뒤 44 개가 The State 21 가지에 나뉘어 든다 — The child 쪽이 들르는 머신의 모음 7 가지 × The parent 쪽 3 가지. `{ child: [2, 3], parent: [1, 2] }` 와 `{ child: [3, 2], parent: [2, 1] }` 은 차례만 달라 같은 The State 다.

| 채운 자리 | 채운 것의 수 | The State 수 |
|---|---|---|
| 1 자리까지 | 44 | 21 |
| 2 자리까지 | 1,936 | 150 |
| 3 자리까지 | 85,184 | 176 |

자리를 붙이는 동안에는 지우지 않는다. 마지막 판정(단계 8):

| 판정 | The State 수 | 경우 수 |
|---|---|---|
| *The parent 는 모두 다 받는다* 를 어긴다 | 32 | 2,662 |
| *The child 한 대는 낼 수 있는 The Amount 까지* 를 어긴다 | 132 | 17,226 |
| *The Belt Line 하나는 The Belt Line Cap 까지* 를 어긴다 | 11 | 16,632 |
| 셋 다 지킨다 | **1** | **48,664** |

지키는 The State 는 하나뿐이다. 지키려면 모든 `Parent-Child Pair Line Count` 가 판정이 더 바뀌지 않는 수에 닿아야 해서, 지키는 것끼리는 값이 모두 같다.

### 6.4 셀 수 없는 것 — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*

> **The Small Share Rule 3:** 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.

The Amount 를 읽으므로 §6.3 처럼 마지막에 판정할 자리다. 그런데 §8.1 의 셈(*The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 켠다)에서 끝까지 지킨 The State 24 가지 가운데 21 가지에서, 같은 The State 에 든 경우끼리 이 The Rule 의 판정이 갈렸다(9,936 개 가운데 4,368 개가 지킨다). 같은 The State 면 판정이 같아야 한다는 지킬 것(§4.2)이 서지 않으니, 지금의 Field 로는 셀 수 없다.

```yaml
지키는 경우:
  Belt Line 1: { child: [3],    parent: [1] }
  Belt Line 2: { child: [2],    parent: [2] }
  Belt Line 3: { child: [1, 2], parent: [1, 2] }
어기는 경우:   # Belt Line 2 만 다르다
  Belt Line 2: { child: [1],    parent: [2] }
```

두 경우는 2 자리까지 채운 뒤에는 다른 The State 였다가, 3 자리를 붙이며 같은 The State 가 된다. 보기로 (The parent 2, The child 1) 의 `Parent-Child Pair Line Count` 는 — 2 자리까지 채운 뒤 지키는 경우는 1(2 자리에 The child 2 가 싣는다), 어기는 경우는 0 이다. 3 자리(The child 2 도 싣는다)를 붙이면 어기는 경우는 1 로 오르고, 지키는 경우는 이미 판정이 더 바뀌지 않는 수 1 이라 그대로다. 센 수가 갈린 The Parent-Child Pair 여섯이 모두 이렇게 — 한쪽이 오르는 동안 다른 쪽은 이미 멈춰 있어 — 같아진다.

어기는 까닭은 이렇다.
- The parent 1 은 The Belt Line 1 과 3 에서 받는다. The Belt Line 3 은 The parent 1 을 마지막으로 들르지 않는다(The parent 2 를 더 들른다). 그래서 The Belt Line 3 에서 받는 양이 1 에서 받는 양보다 작지 않아야 한다. 둘을 합해 16 이니 3 에서 8 이상을 받는다.
- The child 1 은 The Belt Line 2 와 3 에 싣는다. The Belt Line 3 은 The child 1 을 마지막으로 들르지 않는다(The child 2 를 더 들른다). 같은 까닭으로 3 에 싣는 양이 2 에 싣는 양보다 작지 않다. 둘을 합해 12 까지이니 2 에 싣는 양은 6 이하다.
- The parent 2 는 The Belt Line 2 와 3 에서 16 을 받는다. 2 에서 6 이하이니 3 에서 10 이상을 받는다.
- The Belt Line 3 이 나르는 양은 8 + 10 = 18 이상인데 The Belt Line Cap 은 15 다 — 해가 없다.

지키는 경우에는 The Belt Line 2 에 The child 2 가 싣는다. The child 2 는 The Belt Line 2 · 3 이 둘 다 마지막으로 들르는 머신이라(3 의 `[1, 2]` 는 The child 2 에서 끝난다) 둘째 줄의 요구가 없다. 그래서 2 에 11 을 실을 수 있고, 3 은 8 + 5 = 13 을 나른다. 이 차이(2 에 싣는 머신을 3 이 마지막으로 들르나)는 `Parent-Child Pair Line Count` 에 남아 있다가, 판정이 더 바뀌지 않는 수에서 멈춰 셀 때 버려졌다.

기억을 늘려 본 시험(용어 사전 §2) — 판정이 갈리지 않게 하려면 자리마다 무엇을 들르는지를 거의 다 기억해야 해서, 같은 The State 에 함께 드는 것이 거의 없었다. 그래서 답을 꺼낼 때 하나씩 확인한다(2026-11-20 결정) — 뒤에서부터 센 수가 0 이 아닌 The State 만 따라 완성된 경우 하나를 꺼낸 뒤, 그 하나의 부등식에 해가 있나를 선형 계획법으로 본다(`amount.ts` 의 `sharesHold`). 없으면 다음 것을 꺼낸다. *먼저 고르지 않는다*(§8.3)가 서지 않는 유일한 곳이고, 정의 문서가 *알고 둔 예외* 로 적은 자리다.

## 7. 한 경우를 끝까지 — Field 여덟이 함께

- **물음.** The Rule 을 다 켜면 Field 여덟이 함께 어떻게 움직이나?
- **앞에서 받는 것.** §6 의 Field 여덟.
- **다음에 넘기는 것.** 자리마다의 Field 값 · 어기는 자리를 Field 이름으로 말하는 법 · 끝의 판정.

The Rule 을 다 켠다 — 앱의 기본이고 *이어진 번호* 까지 켠다. 한 자리에 올 수 있는 것은 9 × 4 = 36 가지다. The State 는 1 · 2 · 3 자리까지 36 · 175 · 441 가지(채운 것 36 · 175 · 490 개)이고, 마지막 판정에서 셀 수 있는 The Rule 을 다 지키는 경우가 40 개(The State 26 가지), 그 가운데 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키는 것이 18 개다. 그 18 개 가운데 하나를 따라간다.

```yaml
Belt Line 1: { child: [1],    parent: [1] }
Belt Line 2: { child: [2, 3], parent: [1, 2] }
Belt Line 3: { child: [3],    parent: [2] }
```

**끝마다 있는 Field 다섯.** 칸은 *The child 쪽 / The parent 쪽* 이다.

| Field | 1 자리까지 | 2 자리까지 | 3 자리까지 |
|---|---|---|---|
| `Non-Last Visited Machines` | 없음 / 없음 | {2} / {1} | {2} / {1} |
| `Previous Bottom Machine` | 1 / 1 | 3 / 2 | 3 / 2 |
| `Previous Machines` | {1} / {1} | {2, 3} / {1, 2} | {3} / {2} |
| `Visited Machines` | {1} / {1} | {1, 2, 3} / {1, 2} | {1, 2, 3} / {1, 2} |
| `Both-Visited Neighbors` | 없음 / 없음 | {2 · 3} / {1 · 2} | {2 · 3} / {1 · 2} |

**2 자리 — `{ child: [2, 3], parent: [1, 2] }`.**
- `Non-Last Visited Machines` — 이 자리가 들르지만 마지막으로 들르지 않는 머신은 The child 2 와 The parent 1 이다. 둘 다 아직 없으니 지키고 더한다.
- `Previous Bottom Machine` — The child 쪽은 2 에서 시작해 2 ≥ 1, The parent 쪽은 1 에서 시작해 1 ≥ 1 이라 지킨다. The parent 1 을 1 자리와 나눠 갖는다는 뜻이다.
- `Previous Machines` · `Visited Machines` — 이 자리가 들르는 머신 가운데 이미 들린 것은 The parent 1 하나이고, 1 이 `Previous Machines` 에 있으니 지킨다.
- `Both-Visited Neighbors` — 이웃 2 · 3 과 1 · 2 를 둘 다 들르는데 아직 없으니 지키고 더한다.

**3 자리 — `{ child: [3], parent: [2] }`.** 머신 하나씩만 들러 마지막으로 들르지 않는 머신이 없고, 3 ≥ 3 · 2 ≥ 2 이며, The child 3 과 The parent 2 는 `Previous Machines` 에 있고, 이웃 둘을 들르지 않는다 — 다섯 Field 를 다 지난다.

같은 자리에 `{ child: [2, 3], parent: [2] }` 를 붙였다면 셋에 걸린다 — The child 2 가 The child 쪽 `Non-Last Visited Machines` 에 있다 · The child 쪽 `Previous Bottom Machine` 이 3 인데 2 에서 시작한다 · The child 쪽 `Both-Visited Neighbors` 에 2 · 3 이 있다. The Rule 의 문장을 다시 쓰지 않고 Field 이름과 끝만으로 까닭이 말해진다. 세 The Rule 이 저마다 혼자서도 이 자리를 막는다 — The Rule 을 다 켜면 이 경우의 3 자리에 올 수 있는 것은 `{ child: [3], parent: [2] }` 하나뿐이다.

**The Parent-Child Pair 마다의 Field 셋.** 끝의 판정은 `Parent-Child Pair Line Count` 15 개로 한다. 칸은 자리마다의 센 수다.

| 고른 The parent | 고른 The child | 받아야 할 양 − 12 × (고른 The child 대수) | 판정이 더 바뀌지 않는 수 | 1 자리까지 | 2 자리까지 | 3 자리까지 |
|---|---|---|---|---|---|---|
| 1 | 없음 | 16 | 2 | 1 | 2 | 2 |
| 1 | 1 | 4 | 1 | 0 | 1 | 1 |
| 1 | 2 | 4 | 1 | 1 | 1 | 1 |
| 1 | 3 | 4 | 1 | 1 | 1 | 1 |
| 2 | 없음 | 16 | 2 | 0 | 1 | 2 |
| 2 | 1 | 4 | 1 | 0 | 1 | 1 |
| 2 | 2 | 4 | 1 | 0 | 1 | 1 |
| 2 | 3 | 4 | 1 | 0 | 1 | 1 |
| 1 · 2 | 없음 | 32 | 3 | 1 | 2 | 3 |
| 1 · 2 | 1 | 20 | 2 | 0 | 1 | 2 |
| 1 · 2 | 2 | 20 | 2 | 1 | 2 | 2 |
| 1 · 2 | 1 · 2 | 8 | 1 | 0 | 1 | 1 |
| 1 · 2 | 3 | 20 | 2 | 1 | 2 | 2 |
| 1 · 2 | 1 · 3 | 8 | 1 | 0 | 1 | 1 |
| 1 · 2 | 2 · 3 | 8 | 1 | 1 | 1 | 1 |

한 행을 따라가면 — (The parent 1 · 2, The child 1). 1 자리는 The parent 1 을 들르지만 싣는 것이 고른 The child 1 뿐이라 세지 않고(0), 2 자리는 고르지 않은 The child 2 · 3 을 싣고(1), 3 자리는 The child 3 을 싣는다(2). 15 × 2 = 30 ≥ 20 이라 넉넉하다. 열다섯이 다 판정이 더 바뀌지 않는 수에 닿아 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 지킨다. `Forced Zero Pick` · `Forced Zero Load` 는 이 보기에서 늘 *없었다* 다(§6.3 단계 5).

## 8. 답 하나를 꺼낸다

- **물음.** 다 지키는 경우 하나를 어떻게 얻나?
- **앞에서 받는 것.** The State 와 앞에서부터 센 수(§4) · Field 의 판정(§6).
- **다음에 넘기는 것.** 뒤에서부터 센 수 · 답 하나.

### 8.1 합치기 — The State 는 곱을 넘지 못한다

여러 The Rule 을 켜면 그 The Rule 들이 읽는 Field 를 모은다. 같은 The State 는 모든 Field 가 같은 것이라, The State 수는 Field 마다 될 수 있는 값의 수를 곱한 것을 넘지 못한다.

| 켠 The Rule | The State 수 (3 자리까지) | 곱 |
|---|---|---|
| *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* | 8 | |
| *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* | 4 | |
| 위 둘 — `Non-Last Visited Machines` 두 끝 | 32 | 8 × 4 = 32 |
| 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 176 | |
| 위 둘과 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 1,156 | 32 × 176 = 5,632 이하 |

**지우는 때는 Field 마다 다르다.** 자리를 붙일 때 The Belt Line 사이를 읽는 The Rule 을 모두 판정하고, 하나라도 어기면 그 자리에 붙인 것은 새 The State 로 가지 않는다(모두 지켜야 하니 판정하는 차례는 결과를 바꾸지 않는다). 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)은 마지막에 판정한다. 위 표의 마지막 줄처럼 켜면:

| 채운 자리 | 채운 것의 수 | The State 수 |
|---|---|---|
| 1 자리까지 | 44 | 44 |
| 2 자리까지 | 1,246 | 431 |
| 3 자리까지 | 25,476 | 1,156 |
| 마지막 판정에서 셋 다 지킨 것 | **9,936** | **24** |

`Non-Last Visited Machines` 만 켰을 때 같은 25,476 개가 The State 32 가지에 들었다. Field 가 늘면 같은 The State 의 기준도 는다(§4.3) — 그때는 같은 The State 이던 `{ child: [2, 3], parent: [1, 2] }` 와 `{ child: [2, 1], parent: [1, 2] }` 가, 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 더하면 들르는 The child 가 달라 다른 The State 가 된다.

### 8.2 뒤에서부터 센 수

마지막 판정이 끝나면 거꾸로 센다 — 2 자리까지 채운 뒤의 The State 마다 *여기서 3 자리에 무엇을 붙이면 다 지키는 The State 에 닿나* 의 가짓수, 그 앞도 같은 식. 이 수가 0 인 The State 는 끝까지 가도 지키는 길이 없다(위 셈에서 2 자리까지의 431 가지 가운데 339 가지가 끝까지 간다). 앞에서부터 센 수와 뒤에서부터 센 수를 곱해 더하면 다 지키는 경우의 수(9,936)다.

### 8.3 답 하나 — 먼저 고르지 않는다

답을 꺼낼 때는 뒤에서부터 센 수가 0 이 아닌 The State 만 따라, 1 자리부터 Visit Sequence 번호가 작은 것을 적어 나간다(경우에 차례를 매기는 The Goal 은 아직 없다). 자리마다 적는 순간, 그것으로 시작하는 완성된 경우가 몇 개인지 이미 안다 — 위 셈에서 1 자리에 `{ child: [1], parent: [1] }` 을 적을 때 그것으로 시작하는 경우가 324 개다. 2 자리에서는 번호가 더 작은 다섯 가지(`{ child: [1], parent: [1] }` 부터 `{ child: [2], parent: [1] }` 까지)를 적지 않는다 — 붙여도 The Rule 을 어기지는 않지만 뒤에서부터 센 수가 0 이다. 보기로 2 자리에도 `{ child: [1], parent: [1] }` 을 붙이면 The parent 2 의 16 을 3 자리 하나가 날라야 하는데 15 까지다. 그래서 2 자리에는 `{ child: [2], parent: [2] }` 를 적고(그것으로 시작하는 경우 14 개), 3 자리에서는 끝까지 가는 14 가지에서만 적는다. 3 자리에 처음 적은 `{ child: [3], parent: [1, 2] }` 까지 채운 경우가 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도 지켜 답이 된다(§8.4).

뜻으로는 다 지키는 경우 가운데 1 자리의 번호부터 차례로 견줘, 앞에서부터 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키는 첫 것이다. 전체가 먼저 정해지고, 1 자리부터 적는 것은 그 하나를 읽어 내는 차례다.

### 8.4 꺼낸 하나에 확인한다

꺼낸 하나의 부등식에 해가 있나를 선형 계획법으로 본다(`sharesHold`). 없으면 다음 것을 꺼낸다(§6.4). 이 보기에서 다 지키는 9,936 개 가운데 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키는 것은 4,368 개이고, 처음 꺼낸 것이 바로 지킨다.

## 9. Field 목록과 The Rule 을 더할 때 고치는 곳

- **물음.** 새 The Rule 을 어디에 적고 무엇을 고치나?
- **앞에서 받는 것.** §6 의 Field.
- **다음에 넘기는 것.** Field 목록 한 곳 · 고칠 곳 목록 · 구현 위치.

### 9.1 Field 목록

이 문서의 Field 는 끝을 가르지 않은 여덟이다(읽는 글이라 판정 문장이 Field 마다 한 번이게). 코드는 셈하는 꼴로 끝마다 값을 따로 둔다 — 목적이 다른 두 꼴이고, 이 표가 둘을 잇는다(용어 사전 §1.5 *표의 꼴은 목적이 정한다*).

| Field | 묻는 것 | 값 | 꼴 | 읽는 The Rule | 판정하는 때 | 코드 (`State`) |
|---|---|---|---|---|---|---|
| `Non-Last Visited Machines` | 지금까지 채운 자리 가운데, 이 머신을 들르지만 마지막으로 들르지 않는 The Belt Line 이 이미 있는 머신은 어느 것인가 | 끝마다 머신 번호의 모음 | §6.1 | *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* (The child 쪽) · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* (The parent 쪽) | 자리를 붙일 때 | `nlC` · `nlP` |
| `Visited Machines` | 지금까지 채운 자리들이 들른 머신은 어느 것인가 | 끝마다 머신 번호의 모음 | §6.1 | *한 머신을 나눠 갖는 …* | 자리를 붙일 때 | `seenC` · `seenP` |
| `Both-Visited Neighbors` | 한 자리의 The Belt Line 이 둘 다 들른 위아래 이웃 머신은 어느 것인가 | 끝마다 이웃 둘(위 머신 번호 m)의 모음 | §6.1 | *한 머신을 나눠 갖는 …* | 자리를 붙일 때 | `pairC` · `pairP` |
| `Previous Bottom Machine` | 바로 앞 자리의 The Belt Line 이 들른 가장 아래 머신(가장 큰 번호)은 몇째인가 | 끝마다 머신 번호 하나 | §6.2 | *두 끝에서 같은 차례* | 자리를 붙일 때 | `cMax` · `pMax` |
| `Previous Machines` | 바로 앞 자리의 The Belt Line 이 들른 머신은 어느 것인가 | 끝마다 머신 번호의 모음 | §6.2 | *한 머신을 나눠 갖는 …* | 자리를 붙일 때 | `prevC` · `prevP` |
| `Parent-Child Pair Line Count` | The Parent-Child Pair 마다, 고른 The parent 를 들르면서 고르지 않은 The child 도 싣는 The Belt Line 은 몇 개인가 | The Parent-Child Pair 마다 0 ~ 판정이 더 바뀌지 않는 수 | §6.3 | 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 마지막 자리를 붙인 뒤 | `m` |
| `Forced Zero Pick` | The Parent-Child Pair 마다, 고른 The child 만 싣고 고른 The parent 를 들르면서 고르지 않은 The parent 도 들르는 The Belt Line 이 있었나 | The Parent-Child Pair 마다 있었다 · 없었다 | §6.3 | 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 마지막 자리를 붙인 뒤 | `f1` |
| `Forced Zero Load` | The Parent-Child Pair 마다, 고른 The child 가 싣는데 고른 The parent 를 들르지 않거나 고르지 않은 The child 도 싣는 The Belt Line 이 있었나 | The Parent-Child Pair 마다 있었다 · 없었다 | §6.3 | 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 마지막 자리를 붙인 뒤 | `f2` |

Field 가 없는 The Rule — 받은 값만 읽는 둘 · *이어진 번호*(§3.2) · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*(§6.4).

### 9.2 The Rule 하나를 더할 때 고치는 곳

1. **§3.1 의 목록에 문장 한 행**, §3.2 의 표에 읽는 것과 판정하는 때.
2. **그 The Rule 이 읽는 것이 이미 있는 Field 면** §9.1 의 *읽는 The Rule* 칸에 더한다. 새 Field 면 §9.1 에 행을 더하고, 그 Field 의 꼴이 §6.1 ~ §6.3 가운데 하나면 그 절에 Field 정의와 보기를 더한다 — 근거는 꼴에 이미 적혀 있다. 꼴이 새로우면 §6 에 절을 하나 두고 근거를 적는다.
3. **세지 못하면** §6.4 에 적는다 — 같은 The State 에서 판정이 갈리는 보기와 함께.
4. **코드** — `rules.ts` 의 `ruleTable` · `state.ts` 의 `State` · `StateRules` · `step` 또는 `judge` · `keyOf`.
5. **시험** — `make.test.ts` 에 그 The Rule 만 켠 The State 수.
6. **보기의 표** — 그 The Rule 을 켠 행이 있는 표(§4.3 · §8.1)에 행을 더하거나 고친다. 수는 시험이 잰다.

### 9.3 구현 위치

| 하는 일 | 파일 | 심볼 |
|---|---|---|
| The Rule 목록 · 세는 법 | [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) | `ruleTable` · `RuleRow.countingMethod` |
| Visit Sequence 와 한 자리에 올 수 있는 것 | [visit.ts](../../../src/autoLayout/lineTable/make/visit.ts) · [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `visitSequences` · `LineOption` |
| The State 를 차리고 자리를 붙이고 판정한다 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `stateCtx` · `StateRules` · `step` · `judge` · `keyOf` |
| The Parent-Child Pair 의 목록과 판정이 더 바뀌지 않는 수 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `Pair` · `capAt` |
| 앞에서부터 · 뒤에서부터 센다 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `forward` · `backward` |
| The Rule 마다 남은 수 · 답 하나를 꺼낸다 | [build.ts](../../../src/autoLayout/lineTable/make/build.ts) | `makeItemLink` · `allCandidates` |
| *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 하나씩 확인 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `sharesHold` |

## 10. 함정

- **옛 기록의 `1 to 3` 은 두 뜻이다.** 2026-11-24 까지 Visit Sequence 는 `to` 로 이어 적었다(`2 to 1`). 2026-11-12 의 줄 표 결정 기록은 *처음과 끝 — 사이의 머신까지 정해진다* 로, 2026-11-20 부터의 용어 사전은 *들르는 머신을 다 적는다* 로 읽었고, 화면의 줄 기록은 `[1, 2, 3]` 과 `[1, 3]` 을 둘 다 `1 to 3` 으로 적었다. 옛 기록의 `X to Y` 는 앞뒤 글로 어느 뜻인지 가린다 — 지금 꼴은 `[1, 3]`(§1.3).
- **The State 수는 경우 수가 아니다.** §6.3 에서 지키는 The State 는 1 가지지만 그 안의 경우는 48,664 개다. The State 수는 셈하는 양을, 든 수는 남은 경우를 말한다.
- **같은 The State 는 켠 The Rule 에 매인다.** The Rule 하나만 켠 보기의 *같은 The State 다* 는 그 The Rule 만 켰을 때의 말이다(§4.3).
- **Field 의 꼴이 보기에 따라 바뀐다.** The Parent-Child Pair 의 수와 판정이 더 바뀌지 않는 수는 머신 수 · The Amount · The Belt Line Cap 에서 나온다. 이 보기의 *15 개 · 1 · 2 · 3* 을 일반 사실로 읽지 않는다(기본값 The parent 3 대 × 12/s · The child 3 대 × 12/s 에서는 41 개).
- **코드의 값은 Field 와 하나씩 맞지 않는다.** Field 여덟에 코드의 값이 열셋이다 — 끝마다 따로 두는 것은 셈하는 꼴이다(§9.1).
- **`keyOf` 의 열쇠에는 끈 The Rule 의 칸도 든다.** 끈 The Rule 의 칸은 늘 0 이라 같은 The State 를 가르지 않는다. 열쇠가 길다고 Field 가 많은 것이 아니다.
- **1 자리까지 채운 뒤 같은 The State 에 함께 드는 것이 없어도 셈이 틀린 것이 아니다.** §8.1 의 셈은 1 자리에서 44 개가 The State 44 가지에 하나씩 든다. 같은 The State 에 함께 드는 것은 2 자리부터 생긴다(자리만 바뀐 것 · 판정이 더 바뀌지 않는 수에서 멈춰 세서 같아진 것).
- **자리 차례를 *먼저 고르는 차례* 로 읽지 않는다.** 세는 동안에는 아무것도 고르지 않고, 답을 꺼낼 때는 끝까지 가는 것만 적는다(§4.1 · §8.3). 예외는 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 하나다(§6.4).
