---
tags: [auto-layout]
education: education/auto-layout/lineTable/The-Extracting-교육.md
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말의 정의.
> **앞 문서:** [[The-State]] — 경우 · The Rule · 보는 Unit 넓히기(머신 하나가 Unit) · The Frontier · The State 와 Field 셋 · 양의 영역. 이 문서는 그것을 안다고 놓는다.
> **관련 문서:** [[선형-계획]] — The Amount 를 모르는 수로 놓은 1 차식 부등식. 꺼낸 하나의 두 범위 표를 이것으로 셈한다.
> **코드:** [build.ts](../../../src/autoLayout/lineTable/ruler/build.ts) · [machine.ts](../../../src/autoLayout/lineTable/ruler/machine.ts) · [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts)
> **상태(2026-12-07):** 앱은 이 문서의 셈을 부르지 않는다 — 경우의 수 식 초안 1 의 뼈대([make/build.ts](../../../src/autoLayout/lineTable/make/build.ts) 의 `makeItemLink`)로 바꿨고, 이 셈은 시험 전용 잣대 `lineTable/ruler/` 로 옮겼다(식의 값을 대조하는 시험 · 배열 시험만 부른다). 셈과 수는 그대로라 이 문서는 잣대의 설명으로 읽는다. 왜 바꿨나는 `tempPlanDocs/경우의-수-식/CLAUDE.md` 의 2026-12-07 결정.

# The Extracting(임시제목) — The Rule 을 차례로 켜 가며 세고, 답 하나를 꺼낸다

> **이 문서를 읽어야 하는 때**
> - 처음 알고 싶을 때 → [[The-Extracting-교육]](교육용 — 팩토리오를 몰라도 읽힌다)
> - Result Table : The Remaining Count Table · The Remaining State Count Table 의 수가 어떻게 나오나 → §1
> - The Rule 을 다 켜면 한 경우가 Unit 마다 어떻게 움직이나 → §2
> - 다 지키는 경우 하나가 어떻게 나오나 · 왜 먼저 고르지 않나 → §3
> - *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 어디서 판정하나 · 옛 셈은 왜 못 했나 → §4
> - `build.ts` 의 `countItemLink` · `allCandidates`, `machine.ts` 의 `downCounts` · `extractOne` 을 고칠 때 → §3 · §5

**판.** 2026-11-27 고쳐 씀 — 머신 하나가 Unit 인 셈(The-State 3판)으로. 옛 글(The Belt Line 하나가 Unit · Field 를 합치기 · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 꺼낸 하나에 확인)은 커밋 `a520962` 의 이 문서에 있다.

**앱의 기본은 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 꺼 둔다**(2026-11-27 — 켜나는 따로 판단한다 · [[lineTable-용어사전]] *The Small Share Rule* 의 *켜나*). 셈과 시험은 남아 있어 켜면 그대로 센다([rules.ts](../../../src/autoLayout/lineTable/ruler/rules.ts)). §1 의 표와 §2 ~ §4 의 보기는 그 The Rule 까지 켠 수다. 끈 앱의 기본은 §1 표의 10 행(40)에서 끝나고, 꺼낸 답은 같지만 The Amount 가 셋 다 8 ~ 12 로 움직인다(`ruler/ruler.test.ts` 의 *앱의 기본* describe).

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** [[The-State]] 전체 — 보기도 같다: The parent 2 대 × 16/s · The child 3 대 × 12/s · The Belt Line Cap 15/s · The Belt Line 수 3.
- **다 읽으면 답할 물음.** (1) Result Table 들의 수가 어떻게 나오나(§1). (2) The Rule 을 다 켠 한 경우가 Unit 마다 어떻게 움직이나(§2). (3) 다 지키는 경우 하나를 먼저 고르지 않고 어떻게 꺼내나(§3). (4) *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 어디서 판정하나(§4).

**한 줄 요약.** The Rule 을 `Apply Order` 로 하나씩 더 켜며 보는 Unit 넓히기를 다시 돌린다 — 한 번 돌릴 때마다 Result Table 의 행 하나다. The Rule 을 다 켠 셈에서 거꾸로 세어, The State 마다 *여기서 끝까지 가서 다 지키는 길이 몇 개인가* 를 단다. 답은 그 수가 0 이 아닌 The State 만 따라 The child 1 Unit 부터 적어 꺼낸다 — 먼저 고르는 것이 없다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도 그 머신을 볼 때 판정해, 경우를 하나씩 지어 보는 곳이 없다.

**이름.** *The Extracting* 은 임시제목이다(2026-11-24). 하는 일은 용어 사전 §3 에 적었다.

## 1. The Rule 을 차례로 켜 가며 센다

- **물음.** Result Table : The Remaining Count Table 과 The Remaining State Count Table 의 행은 어떻게 나오나?
- **앞에서 받는 것.** 보는 Unit 넓히기 · The Rule 마다 잰 수([[The-State]] §7).
- **다음에 넘기는 것.** The Rule 을 다 켠 셈 — 답을 꺼내는 데 쓴다.

The Rule 은 `Apply Order` 로 하나씩 더 켠다. 받은 값만 읽는 둘과 *이어진 번호* 는 식으로 센다(곱셈). 나머지는 켠 것까지로 보는 Unit 넓히기를 다시 돌려, 끝까지 지키는 경우의 수를 `Confirmed Count` 에, The State 가 가장 많은 Unit 의 The State 수를 `State Count` 에 적는다. 앞에서 0 이 되면 뒤 행도 0 이다.

| `Apply Order` · The Rule | `Confirmed Count` — 끔 / 켬 | `State Count` — 끔 / 켬 |
|---|---|---|
| 1 *The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다* | 85,184 / 85,184 | — |
| 2 *The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다* | 85,184 / 85,184 | — |
| 3 *이어진 번호* | (끔) / 46,656 | — |
| 4 *두 끝에서 같은 차례* | (끔) / 520 | — / 10 |
| 5 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* | (끔) / 520 | — / 10 |
| 6 *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* | 37,056 / 490 | 64 / 10 |
| 7 *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* | 25,476 / 490 | 63 / 10 |
| 8 *The parent 는 모두 다 받는다* | 24,318 / 392 | 63 / 10 |
| 9 *The child 한 대는 낼 수 있는 The Amount 까지* | 15,048 / 104 | 303 / 27 |
| 10 *The Belt Line 하나는 The Belt Line Cap 까지* | 9,936 / 40 | 294 / 24 |
| 11 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 4,368 / 18 | 692 / 32 |

`Confirmed Count` 는 옛 셈과 같다 — 경우와 The Rule 은 그대로이고 보는 차례만 바뀌었다. 다만 11 행은 옛 셈이 앞 행이 4,000 을 넘으면 다 세지 못해 *1(하나 이상)* 로 적던 자리다. 행 5 가 행 4 와 같은 것은 *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 이 더 지우는 것이 없어서다([[The-State]] §6.2).

**차례(2026-12-07).** `Apply Order` 는 한 자리 안에서 The Interim Rule 을 앞에 둔다(그 전에는 뒤에 — 2026-11-18). 그래서 켬 칸의 4 ~ 7 행이 바뀌었다 — 옛 차례에서는 4 *The Small Share Rule 1* 20,928 · 5 *The Small Share Rule 2* 14,388 · 6 *두 끝에서 같은 차례* 490 · 7 490 이었고 `State Count` 는 64 · 54 · 10 · 10 이었다. 7 행부터는 옛 차례와 같다 — 그 행까지 켠 The Rule 이 같아서다. 끔 칸은 The Interim Rule 이 꺼져 차례가 바뀌어도 수가 그대로다. 까닭은 [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) 머리말.

## 2. 한 경우를 끝까지 — The Rule 을 다 켜고

- **물음.** The Rule 을 다 켜면 한 경우는 Unit 마다 어떻게 움직이나?
- **앞에서 받는 것.** Field 셋([[The-State]] §6) · Unit 을 볼 때 판정하는 것(§7).
- **다음에 넘기는 것.** Unit 마다 The State · 양이 하나로 정해지는 모습.

The Rule 을 다 켠 셈(*The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지)에서 §3 이 꺼내는 답이다.

```yaml
Belt Line 1: { child: [1], parent: [1] }
Belt Line 2: { child: [2], parent: [1, 2] }
Belt Line 3: { child: [3], parent: [2] }
```

① · ② · ③ 은 The Belt Line 1 · 2 · 3 의 양이다 — The child 쪽을 보는 동안은 실린 양, The parent 쪽을 보는 동안은 아직 집히지 않은 양.

| 본 Unit | Unit 의 값 | `Visit Status` 에서 바뀐 것 | `Amount Region` |
|---|---|---|---|
| The child 1 | Belt Line 1 이 하나만 들른다 | Belt Line 1 의 The child 쪽 끝났다 | 8 ≤ ① ≤ 12 · ② = ③ = 0 |
| The child 2 | Belt Line 2 가 하나만 들른다 | Belt Line 2 의 The child 쪽 끝났다 | ① ≤ 12 · ② ≤ 12 · ① + ② ≥ 20 · ③ = 0 |
| The child 3 | Belt Line 3 이 하나만 들른다 | Belt Line 3 의 The child 쪽 끝났다 | ① ≤ 12 · ② ≤ 12 · ① + ② ≥ 20 · ① + ② + ③ = 32 |
| The parent 1 | Belt Line 1 이 하나만 · Belt Line 2 가 커지는 쪽으로 시작 | Belt Line 1 끝났다 · Belt Line 2 의 The parent 쪽 들르는 중 | ② = 4 · ② + ③ = 16 · ① = 0 |
| The parent 2 | Belt Line 2 가 끝 · Belt Line 3 이 하나만 | 모두 끝났다 | 모두 0 |

**The child 1 의 *① ≥ 8*** 은 남은 합이다 — 남은 The child 둘이 다 내도 24 라 32 − 24 = 8 은 Belt Line 1 이 실어야 한다. **The parent 1** 에서 양이 하나로 정해진다. Belt Line 1 은 여기서 끝나 실린 양을 다 주고, Belt Line 2 는 이 머신을 마지막으로 들르지 않아 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 가 *Belt Line 2 에서 받는 양 ≥ Belt Line 1 에서 받는 양 = ①* 을 건다. 둘의 합이 16 이니 ① ≤ 8, 앞의 ① ≥ 8 과 함께 ① = 8. 그러면 ② 는 20 − 8 = 12 이상이고 12 까지라 12, The parent 1 에 8 을 주고 4 가 남는다. ③ 은 16 − 4 = 12. 그래서 The Amount 는 8 · 12 · 12 하나뿐이다.

## 3. 답 하나를 꺼낸다

- **물음.** 다 지키는 경우 하나를 어떻게 얻나?
- **앞에서 받는 것.** The Rule 을 다 켠 셈(§1) — Unit 마다 The State 와 앞에서부터 센 수, The State 마다 다음 Unit 의 값과 닿는 The State.
- **다음에 넘기는 것.** 뒤에서부터 센 수 · 꺼낸 답 하나.

### 3.1 뒤에서부터 센 수

마지막 Unit(The parent 2)을 본 뒤의 The State 는 모두 끝까지 지킨 것이라 1 을 단다. 그 앞 Unit 의 The State 마다 *다음 Unit 에 올 수 있는 값들이 닿는 The State 의 수를 더한 것* 을 단다 — 여기서 끝까지 가서 다 지키는 뒤 Unit 값의 가짓수다. 0 인 The State 는 어긴 것이 아니어도 끝까지 가는 길이 없다. 앱의 기본에서 수가 0 이 아닌 The State 는 Unit 마다 1 · 5 · 15 · 15 · 15 · 1 가지이고, 처음 The State 의 수가 18 — 다 지키는 경우의 수다.

### 3.2 답 하나 — 먼저 고르지 않는다

뒤에서부터 센 수가 0 이 아닌 The State 만 따라, The child 1 Unit 부터 값을 적어 나간다. Unit 마다 값을 보는 차례는 The Belt Line 1 부터, The Belt Line 마다 *이것 하나만 → 들르지 않는다 → 커지는 쪽으로 시작 → 작아지는 쪽으로 시작*, 들르는 중이면 *여기서 끝 → 건너뛴다 → 가운데* 다 — 옛 차례(Visit Sequence 번호가 작은 값부터)를 머신마다 따른 것이다. 경우에 차례를 매기는 The Goal 은 아직 없다.

| Unit | 값을 보는 차례와 그 값으로 가서 끝까지 가는 수 | 적은 값 |
|---|---|---|
| The child 1 | (1 · 1 · 1) 0 · (1 · 1 · 0) 0 · … · **(1 · 0 · 0) 6** · (1 · 커짐 · 0) 4 · (1 · 작아짐 · 0) 4 · (커짐 · 0 · 0) 3 · (작아짐 · 0 · 0) 1 | Belt Line 1 하나만 |
| The child 2 | (0 · 1 · 1) 0 · **(0 · 1 · 0) 2** · (0 · 1 · 커짐) 0 · (0 · 1 · 작아짐) 1 · (0 · 커짐 · 0) 2 · (0 · 작아짐 · 0) 1 | Belt Line 2 하나만 |
| The child 3 | **(0 · 0 · 1) 2** | Belt Line 3 하나만 |
| The parent 1 | **(1 · 커짐 · 0) 1** · (1 · 작아짐 · 0) 1 | Belt Line 1 하나만 · Belt Line 2 커지는 쪽으로 시작 |
| The parent 2 | **(0 · 끝 · 1) 1** | Belt Line 2 끝 · Belt Line 3 하나만 |

칸의 (가 · 나 · 다) 는 Belt Line 1 · 2 · 3 이 그 머신에서 하는 일이다(1 하나만 · 0 들르지 않는다 · 커짐 · 작아짐 · 끝). 수가 0 인 값은 그 Unit 에서 어기지는 않아도 끝까지 가는 길이 없는 것이다(보기로 The child 1 에서 Belt Line 1 · 2 가 함께 들르는 (1 · 1 · 0)).

자리마다 적는 순간, 그것으로 시작하는 완성된 경우가 몇 개인지 이미 안다 — The child 1 에 *Belt Line 1 하나만* 을 적을 때 6 개다. 뜻으로는 다 지키는 18 개 가운데 위 차례로 견줘 첫 것이다. 전체가 먼저 정해지고, Unit 차례로 적는 것은 그 하나를 읽어 내는 차례다.

옛 셈은 The Belt Line 1 의 두 끝을 다 정한 뒤 The Belt Line 2 로 갔다. 머신 차례는 The child 쪽을 모든 The Belt Line 에 대해 먼저 정해서, 같은 차례를 따라도 꺼낸 하나가 다를 수 있다 — 품목 줄 c(U11 · The parent 3 × 15/s · The child 5 × 9/s · The Belt Line 넷)에서 Belt Line 2 가 옛 `[1, 2] → [1, 2]` 에서 `[2, 3] → [2, 1]` 이 됐다. 이 보기와 품목 줄 a 에서는 같다.

`allCandidates`(시험 · 진단용 — 다 지키는 것을 모두 늘어놓는다)는 옛 차례(The Belt Line 1 부터 The child 쪽 · The parent 쪽 Visit Sequence 번호가 작은 것부터)로 줄 세운다.

## 4. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* — 그 머신을 볼 때 판정한다

- **물음.** 이 The Rule 은 어디서 판정하고, 옛 셈은 왜 못 했나?
- **앞에서 받는 것.** The Frontier([[The-State]] §5) · 양의 영역(§8).
- **다음에 넘기는 것.** 옛 셈이 같은 The State 에 넣던 두 경우를 이 셈이 가르는 보기.

이 The Rule 은 한 머신에서 그 머신을 들르는 모든 The Belt Line 과 주고받는 양을 읽는다. 머신 Unit 을 볼 때 그 양(몫)이 다 있어, 몫 위의 부등식(*마지막으로 들르지 않는 것의 몫 ≥ 다른 몫 하나하나*)으로 양의 영역에 넣는다. 영역이 비면 어긴 것이다.

**옛 셈은 못 했다.** The Belt Line 하나가 Unit 이면 한 머신을 들르는 The Belt Line 들이 여러 Unit 에 흩어지고, 그 The Belt Line 들이 그 머신과 주고받는 양은 어느 Field 에도 남지 않았다. 그래서 같은 The State 안에서 판정이 갈렸고(The Rule 을 다 켠 판에서 끝까지 지키는 The State 14 가지 가운데 12 가지), 답을 꺼낸 뒤 하나씩 선형 계획법으로 확인했다 — 정의 3판 §2.1 의 *알고 둔 예외* 였다. 앞 행이 4,000 을 넘으면 다 세지도 못했다.

**보기 — 옛 셈이 같은 The State 에 넣던 두 경우.** The Rule 을 다 켬.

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

이 셈에서 둘은 The child 1 부터 다른 The State 다 — 지키는 경우는 Belt Line 2 가 The child 1 을 마지막으로 들르지 않아 *① ≤ ②*(Belt Line 1 의 몫이 Belt Line 2 의 몫보다 크지 않다)가 영역에 든다. 어기는 경우는 The parent 1 을 볼 때 영역이 빈다.
- Belt Line 1 은 The parent 1 에서 끝나 실린 양을 다 준다 — ① ≥ 8(남은 합).
- Belt Line 2 는 The parent 1 을 마지막으로 들르지 않아, 거기서 주는 양이 ① 이상이다 — 8 이상.
- Belt Line 2 에 싣는 The child 2 는 Belt Line 1 에도 0 보다 많이 실어 ② < 12. 그래서 Belt Line 2 에 남아 The parent 2 로 가는 양은 4 보다 적다.
- The parent 2 는 16 을 받아야 하는데 Belt Line 3(The child 3 혼자 — 12 까지)과 합해도 모자란다 — 영역이 빈다.

이 The Rule 을 끄면 두 경우는 The parent 1 을 본 뒤 같은 영역이 된다(*4 ≤ ② ≤ 8 · ② + ③ = 16*) — 옛 셈이 같은 The State 에 넣은 것과 같은 꼴이다. 켜면 그 전에 갈리거나 지워진다.

## 5. 구현 위치

| 하는 일 | 파일 | 심볼 |
|---|---|---|
| The Rule 을 차례로 켜 가며 센다 · 답 하나 · 두 범위 표 | [build.ts](../../../src/autoLayout/lineTable/ruler/build.ts) | `countItemLink` · `countAt` |
| 다 지키는 것을 모두 늘어놓는다(시험 · 진단) | [build.ts](../../../src/autoLayout/lineTable/ruler/build.ts) | `allCandidates` |
| 앞에서부터 센다 · 개발용 시간 한도를 넘으면 멈춘다(한도의 수는 build.ts 의 `DEV_TIME_LIMIT_MS`) | [machine.ts](../../../src/autoLayout/lineTable/ruler/machine.ts) | `widen` |
| 뒤에서부터 센다 · 답 하나를 꺼낸다 · Unit 값 한 줄 → Visit Sequence | [machine.ts](../../../src/autoLayout/lineTable/ruler/machine.ts) | `downCounts` · `extractOne` · `extractAll` · `linesOf` |
| 꺼낸 하나의 두 범위 표(The range of Amount Table · The Cumulative Table) — 셈에서 켠 The Rule 만 식에 넣는다 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `rangesOf` |
| 경우 하나에 선형 계획법 — 시험의 잣대 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `sharesHold` |

## 6. 함정

- **뒤에서부터 센 수는 답을 꺼낼 때 *0 인가* 만 쓰인다.** 꺼내는 답은 수에 기대지 않는다. 수는 과정을 보이려고 함께 센다.
- **`State Count` 는 마지막 Unit 의 수가 아니다.** 마지막 Unit 뒤에는 모든 The Belt Line 이 끝나 한두 가지뿐이라, 가장 많은 Unit 의 수를 적는다(옛 셈은 마지막 자리의 수였다).
- **행마다 셈을 다시 돌린다.** 한 행의 The State 와 다른 행의 The State 는 켠 The Rule 이 달라 뜻이 다르다 — 행 사이에서 The State 수를 빼거나 견주지 않는다.
- **두 범위 표의 식은 셈에서 켠 The Rule 과 같아야 한다.** 끈 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 식에 넣으면 그것을 어기는 답의 범위가 비었다(2026-11-27 고침 — `rangesOf` 의 `shares`).
- **답이 옛 셈과 다르다고 틀린 것이 아니다.** 다 지키는 경우의 모음은 같고, 그 가운데 첫 것을 읽는 차례가 달라졌다(§3.2).
