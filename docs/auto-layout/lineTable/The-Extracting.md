---
tags: [auto-layout]
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말의 정의.
> **앞 문서:** [[The-State]] — 경우 · The Rule · 자리를 하나씩 붙이며 어긴 것을 지운다 · The State 와 Field 여덟. 이 문서는 그것을 안다고 놓고, 거기서 Field 를 하나씩 본 것을 켠 The Rule 모두로 넓힌다.
> **관련 문서:** [[선형-계획]] — The Amount 를 모르는 수로 놓은 1 차식 부등식. §4.2 는 꺼낸 하나에 이 부등식을 푼다.
> **코드:** [build.ts](../../../src/autoLayout/lineTable/make/build.ts) · [state.ts](../../../src/autoLayout/lineTable/make/state.ts) · [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts)

> **2026-11-27 — `makeItemLink` 는 이 문서대로 꺼내지 않는다.** 줄 표는 머신 하나를 Unit 으로 보는 셈([machine.ts](../../../src/autoLayout/lineTable/make/machine.ts))으로 세고, 뒤에서부터 센 수로 끝까지 가는 Unit 값만 따라 머신 Unit 차례로 꺼낸다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도 그 셈 안에서 판정한다 — §4 의 *The State 위에서 지우지 못하는 것* 은 The Belt Line 하나가 Unit 인 옛 셈의 일이다. 이 문서는 옛 셈의 설명이고, 고치는 일은 계획 `tempPlanDocs/머신-차례-셈/` 의 Step 3 이다.

# The Extracting(임시제목) — 켠 The Rule 을 모두 합친 The State 로 답 하나를 꺼낸다

> **이 문서를 읽어야 하는 때**
> - The Rule 을 여럿 켜면 Field 를 어떻게 합치나 → §1
> - 다 지키는 경우 하나가 어떻게 나오나 · 왜 먼저 고르지 않나 → §3
> - *The Small Share Rule 3* 만 왜 꺼낸 하나에 확인하나 → §4
> - `build.ts` 의 `makeItemLink` · `state.ts` 의 `backward` · `amount.ts` 의 `sharesHold` 를 고칠 때 → §3 · §4 · §5

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** [[The-State]] §1 ~ §6 — 경우 · The Rule · 자리를 하나씩 붙이며 어긴 것을 지운다 · The State 와 그 지킬 것(같은 The State 면 앞으로의 판정이 같다) · Field 여덟(Field 하나씩, 그 The Rule 만 켠 보기로). 보기도 같다 — The parent 2 대 × 16/s · The child 3 대 × 12/s · The Belt Line Cap 15/s · The Belt Line 수 3.
- **다 읽으면 답할 물음.** (1) The Rule 을 다 켜면 Field 를 어떻게 합치고, 합친 The State 는 어떻게 움직이나(§1 · §2). (2) 다 지키는 경우 하나를 먼저 고르지 않고 어떻게 꺼내나(§3). (3) 어디서 The State 만으로 끝나지 않나(§4).

**한 줄 요약.** 켠 The Rule 들의 Field 를 한 The State 에 합친다 — 합쳐도 같은 The State 면 앞으로의 판정이 같고, The State 수는 Field 마다의 가짓수를 곱한 것을 넘지 못한다. 마지막 자리까지 붙여 판정한 뒤 거꾸로 세어, The State 마다 *여기서 끝까지 가서 다 지키는 길이 몇 개인가* 를 단다. 답은 그 수가 0 이 아닌 The State 만 따라 1 자리부터 적어 꺼낸다 — 먼저 고르는 것이 없다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 Field 를 다 합쳐도 같은 The State 안에서 판정이 갈려, 꺼낸 하나에 선형 계획법으로 확인하고 안 되면 다음 것을 꺼낸다 — 이 문서에서 경우를 하나씩 짓는 유일한 곳이다.

**이름.** *The Extracting* 은 임시제목이다(2026-11-24). 하는 일은 용어 사전 §3 에 적었다.

## 1. 합치기 — The State 는 곱을 넘지 못한다

- **물음.** The Rule 을 여럿 켜면 The State 는 어떻게 되나?
- **앞에서 받는 것.** Field 여덟과 저마다 읽는 The Rule([[The-State]] §6 · §7.1).
- **다음에 넘기는 것.** 합친 The State · 지우는 때는 Field 마다 다르다 · 합친 셈의 수.

여러 The Rule 을 켜면 그 The Rule 들이 읽는 Field 를 모은다. 같은 The State 는 모든 Field 가 같은 것이라, The State 수는 Field 마다 될 수 있는 값의 수를 곱한 것을 넘지 못한다.

**합쳐도 셈이 맞는 까닭.** 합친 The State 가 같으면 Field 마다 값이 같다. 그러면 켠 The Rule 하나하나가 [[The-State]] §6 의 근거대로 앞으로 같은 판정을 낸다 — 그래서 합친 The State 도 지킬 것(같은 The State 면 앞으로의 판정이 같다)을 지킨다. 합치기에 새 근거는 필요 없다.

**판정이 함의되는 Field 는 모으지 않는다.** *두 끝에서 같은 차례* 를 함께 켜면 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 는 더 지우는 것이 없어, 그 Field 셋(`Previous Machines` · `Visited Machines` · `Both-Visited Neighbors`)은 두지 않는다([[The-State]] §6.2 곁 사실 · 2026-11-26). 그래서 The Rule 을 다 켠 앱의 기본에서 The State 에 드는 Field 는 다섯이다.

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

`Non-Last Visited Machines` 만 켰을 때 같은 25,476 개가 The State 32 가지에 들었다. Field 가 늘면 같은 The State 의 기준도 는다([[The-State]] §4.3) — 그때는 같은 The State 이던 `{ child: [2, 3], parent: [1, 2] }` 와 `{ child: [2, 1], parent: [1, 2] }` 가, 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 더하면 들르는 The child 가 달라 다른 The State 가 된다.

## 2. 한 경우를 끝까지 — 켠 The Rule 의 Field 가 함께

- **물음.** The Rule 을 다 켜면 Field 가 함께 어떻게 움직이나?
- **앞에서 받는 것.** [[The-State]] §6 의 Field 여덟 · §1 의 합치기.
- **다음에 넘기는 것.** 자리마다의 Field 값 · 어기는 자리를 Field 이름으로 말하는 법 · 끝의 판정.

The Rule 을 다 켠다 — 앱의 기본이고 *이어진 번호* 까지 켠다. 한 자리에 올 수 있는 것은 9 × 4 = 36 가지다. The State 는 1 · 2 · 3 자리까지 36 · 175 · 390 가지(채운 것 36 · 175 · 490 개)이고, 마지막 판정에서 The State 위에서 지우는 The Rule 을 다 지키는 경우가 40 개(The State 14 가지), 그 가운데 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키는 것이 18 개다(§4). 그 18 개 가운데 하나를 따라간다.

```yaml
Belt Line 1: { child: [1],    parent: [1] }
Belt Line 2: { child: [2, 3], parent: [1, 2] }
Belt Line 3: { child: [3],    parent: [2] }
```

**끝마다 있는 Field 둘.** 칸은 *The child 쪽 / The parent 쪽* 이다. *한 머신을 나눠 갖는 …* 의 Field 셋(`Previous Machines` · `Visited Machines` · `Both-Visited Neighbors`)은 두지 않는다 — *두 끝에서 같은 차례* 를 켜서 더 지우는 것이 없다(§1).

| Field | 1 자리까지 | 2 자리까지 | 3 자리까지 |
|---|---|---|---|
| `Non-Last Visited Machines` | 없음 / 없음 | {2} / {1} | {2} / {1} |
| `Previous Bottom Machine` | 1 / 1 | 3 / 2 | 3 / 2 |

**2 자리 — `{ child: [2, 3], parent: [1, 2] }`.**
- `Non-Last Visited Machines` — 이 자리가 들르지만 마지막으로 들르지 않는 머신은 The child 2 와 The parent 1 이다. 둘 다 아직 없으니 지키고 더한다.
- `Previous Bottom Machine` — The child 쪽은 2 에서 시작해 2 ≥ 1, The parent 쪽은 1 에서 시작해 1 ≥ 1 이라 지킨다. The parent 1 을 1 자리와 나눠 갖는다는 뜻이다. 나눠 갖는 것이 바로 앞 자리라 *한 머신을 나눠 갖는 …* 도 저절로 선다.

**3 자리 — `{ child: [3], parent: [2] }`.** 머신 하나씩만 들러 마지막으로 들르지 않는 머신이 없고, 3 ≥ 3 · 2 ≥ 2 다 — 두 Field 를 다 지난다.

같은 자리에 `{ child: [2, 3], parent: [2] }` 를 붙였다면 둘에 걸린다 — The child 2 가 The child 쪽 `Non-Last Visited Machines` 에 있다 · The child 쪽 `Previous Bottom Machine` 이 3 인데 2 에서 시작한다. The Rule 의 문장을 다시 쓰지 않고 Field 이름과 끝만으로 까닭이 말해진다. *한 머신을 나눠 갖는 …* 도 혼자 켜면 이 자리를 막지만(The child 쪽 `Both-Visited Neighbors` 에 2 · 3 이 있다), 다 켜면 *두 끝에서 같은 차례* 가 이미 막는다. 세 The Rule 이 저마다 혼자서도 이 자리를 막는다 — The Rule 을 다 켜면 이 경우의 3 자리에 올 수 있는 것은 `{ child: [3], parent: [2] }` 하나뿐이다.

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

한 행을 따라가면 — (The parent 1 · 2, The child 1). 1 자리는 The parent 1 을 들르지만 싣는 것이 고른 The child 1 뿐이라 세지 않고(0), 2 자리는 고르지 않은 The child 2 · 3 을 싣고(1), 3 자리는 The child 3 을 싣는다(2). 15 × 2 = 30 ≥ 20 이라 넉넉하다. 열다섯이 다 판정이 더 바뀌지 않는 수에 닿아 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 지킨다. `Forced Zero Pick` · `Forced Zero Load` 는 이 보기에서 늘 *없었다* 다([[The-State]] §6.3 단계 5).

## 3. 답 하나를 꺼낸다

- **물음.** 다 지키는 경우 하나를 어떻게 얻나?
- **앞에서 받는 것.** 합친 The State 와 앞에서부터 센 수([[The-State]] §4.2 · 이 문서 §1) · 마지막 판정([[The-State]] §6.3 단계 8).
- **다음에 넘기는 것.** 뒤에서부터 센 수 · 꺼낸 답 하나.

### 3.1 뒤에서부터 센 수

마지막 판정이 끝나면 거꾸로 센다 — 2 자리까지 채운 뒤의 The State 마다 *여기서 3 자리에 무엇을 붙이면 다 지키는 The State 에 닿나* 의 가짓수, 그 앞도 같은 식. 이 수가 0 인 The State 는 끝까지 가도 지키는 길이 없다(§1 의 셈에서 2 자리까지의 431 가지 가운데 339 가지가 끝까지 간다). 앞에서부터 센 수와 뒤에서부터 센 수를 곱해 더하면 다 지키는 경우의 수(9,936)다.

### 3.2 답 하나 — 먼저 고르지 않는다

답을 꺼낼 때는 뒤에서부터 센 수가 0 이 아닌 The State 만 따라, 1 자리부터 Visit Sequence 번호가 작은 것을 적어 나간다(경우에 차례를 매기는 The Goal 은 아직 없다). 자리마다 적는 순간, 그것으로 시작하는 완성된 경우가 몇 개인지 이미 안다 — §1 의 셈에서 1 자리에 `{ child: [1], parent: [1] }` 을 적을 때 그것으로 시작하는 경우가 324 개다. 2 자리에서는 번호가 더 작은 다섯 가지(`{ child: [1], parent: [1] }` 부터 `{ child: [2], parent: [1] }` 까지)를 적지 않는다 — 붙여도 The Rule 을 어기지는 않지만 뒤에서부터 센 수가 0 이다. 보기로 2 자리에도 `{ child: [1], parent: [1] }` 을 붙이면 The parent 2 의 16 을 3 자리 하나가 날라야 하는데 15 까지다. 그래서 2 자리에는 `{ child: [2], parent: [2] }` 를 적고(그것으로 시작하는 경우 14 개), 3 자리에서는 끝까지 가는 14 가지에서만 적는다. 3 자리에 처음 적은 `{ child: [3], parent: [1, 2] }` 까지 채운 경우가 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도 지켜 답이 된다(§4.2).

뜻으로는 다 지키는 경우 가운데 1 자리의 번호부터 차례로 견줘, 앞에서부터 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키는 첫 것이다. 전체가 먼저 정해지고, 1 자리부터 적는 것은 그 하나를 읽어 내는 차례다.

## 4. The State 위에서 지우지 못하는 것 — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*

- **물음.** 왜 이 The Rule 만 꺼낸 하나에 확인하나?
- **앞에서 받는 것.** §1 의 합친 셈 · §3 의 꺼낸 답.
- **다음에 넘기는 것.** 같은 The State 안에서 판정이 갈리는 보기 · 꺼낸 하나에 확인한다.

### 4.1 같은 The State 안에서 판정이 갈린다

> **The Small Share Rule 3:** 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.

The Amount 를 읽으므로 세 The Rule([[The-State]] §6.3)처럼 마지막에 판정할 자리다. 그런데 §1 의 셈(*The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 켠다)에서 끝까지 지킨 The State 24 가지 가운데 21 가지에서, 같은 The State 에 든 경우끼리 이 The Rule 의 판정이 갈렸다(9,936 개 가운데 4,368 개가 지킨다). 같은 The State 면 판정이 같아야 한다는 지킬 것([[The-State]] §4.2)이 서지 않으니, 지금의 Field 로는 The State 위에서 지우지 못한다.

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

**The Rule 을 다 켜도(앱의 기본) 갈린다.** *이어진 번호* 를 비롯한 The Interim Rule 까지 다 켜면 끝까지 지키는 The State 는 14 가지(경우 40 개)이고, 그 가운데 12 가지에서 이 The Rule 의 판정이 갈린다(40 개 가운데 18 개가 지킨다). 켠 The Rule 의 Field 를 다 합쳐도 판정이 정해지지 않는다는 뜻이다. *한 머신을 나눠 갖는 …* 의 Field 셋을 두던 2026-11-26 까지는 26 가지 가운데 9 가지였다 — 판정을 바꾸지 않는 Field 가 빠져 The State 가 묶이자, 이 The Rule 의 판정이 갈리는 The State 가 늘었다. 그 가운데 한 The State 의 두 경우:

```yaml
지키는 경우:
  Belt Line 1: { child: [1],    parent: [1] }
  Belt Line 2: { child: [1, 2], parent: [1, 2] }
  Belt Line 3: { child: [3],    parent: [2] }
어기는 경우:
  Belt Line 1: { child: [1, 2], parent: [1] }
  Belt Line 2: { child: [2],    parent: [1, 2] }
  Belt Line 3: { child: [3],    parent: [2] }
```

어기는 까닭은 이렇다.
- The Belt Line 2 는 The parent 1 을 마지막으로 들르지 않는다. 그래서 The parent 1 이 The Belt Line 2 에서 받는 양이 The Belt Line 1 에서 받는 양보다 작지 않아야 한다 — 16 가운데 8 이상.
- The parent 2 는 The Belt Line 3(The child 3 혼자 싣는다 — 12 까지)에서 다 받지 못해 The Belt Line 2 에서 4 이상을 받는다.
- 그래서 The Belt Line 2 는 12 이상을 날라야 한다. 그런데 The Belt Line 2 에 싣는 The child 2 는 The Belt Line 1 에도 0 보다 많이 실어, The Belt Line 2 에는 12 보다 적게만 싣는다 — 해가 없다.

지키는 경우에는 The Belt Line 2 에 The child 1(6)과 The child 2(8)가 함께 실어 14 를 나른다. 둘을 가른 것은 *The Belt Line 2 에 싣는 머신이 다른 The Belt Line 에도 싣나* 이고, 지금 Field 는 이것을 남기지 않는다.

### 4.2 꺼낸 하나에 확인한다

기억을 늘려 본 시험(용어 사전 §2) — 판정이 갈리지 않게 하려면 자리마다 무엇을 들르는지를 거의 다 기억해야 해서, 같은 The State 에 함께 드는 것이 거의 없었다. 그래서 답을 꺼낼 때 하나씩 확인한다(2026-11-20 결정) — 뒤에서부터 센 수가 0 이 아닌 The State 만 따라 완성된 경우 하나를 꺼낸 뒤, 그 하나의 부등식에 해가 있나를 선형 계획법으로 본다(`amount.ts` 의 `sharesHold`). 없으면 다음 것을 꺼낸다. *먼저 고르지 않는다*(§3.2)가 서지 않는 유일한 곳이고, 정의 문서가 *알고 둔 예외* 로 적은 자리다.

이 보기에서 다 지키는 9,936 개 가운데 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키는 것은 4,368 개이고, 처음 꺼낸 것이 바로 지킨다.

## 5. 구현 위치

| 하는 일 | 파일 | 심볼 |
|---|---|---|
| 합친 The State 를 차리고 앞에서부터 센다 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `stateCtx` · `forward` |
| 뒤에서부터 센다 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `backward` |
| The Rule 마다 남은 수 · 답 하나를 꺼낸다 | [build.ts](../../../src/autoLayout/lineTable/make/build.ts) | `makeItemLink` · `allCandidates` |
| *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 꺼낸 하나에 확인 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `sharesHold` |

## 6. 함정

- **뒤에서부터 센 수는 답을 꺼낼 때 *0 인가* 만 쓰인다.** 꺼내는 답은 수에 기대지 않는다 — The State 마다 수 대신 *남았다* 만 기억해도 같은 답이 나온다. 수는 과정을 보이려고 함께 센다(Result Table : The Remaining Count Table — The Rule 마다 남은 경우의 수).
- **1 자리까지 채운 뒤 같은 The State 에 함께 드는 것이 없어도 셈이 틀린 것이 아니다.** §1 의 셈은 1 자리에서 44 개가 The State 44 가지에 하나씩 든다. 같은 The State 에 함께 드는 것은 2 자리부터 생긴다(자리만 바뀐 것 · 판정이 더 바뀌지 않는 수에서 멈춰 세서 같아진 것).
- **Field 를 더 합친다고 §4 의 The Rule 이 풀리지 않는다.** The Rule 을 다 켜도 판정이 갈린다(§4.1). 풀려면 그 The Rule 이 읽는 것을 남기는 Field 가 따로 있어야 하는데, 기억을 그냥 늘리면 같은 The State 에 함께 드는 것이 거의 없어진다(§4.2).
