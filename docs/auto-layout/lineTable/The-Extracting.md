---
tags: [auto-layout]
education: education/auto-layout/lineTable/The-Extracting-교육.md
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말의 정의.
> **앞 문서:** [[The-State]] — 경우 · The Rule · 보는 Unit 넓히기(머신 하나가 Unit) · The Frontier · The State 와 Field 셋 · 양의 영역. 이 문서는 그것을 안다고 놓는다.
> **관련 문서:** [[선형-계획]] — The Amount 를 모르는 수로 놓은 1 차식 부등식. 꺼낸 하나의 두 범위 표를 이것으로 셈한다.
> **코드:** [build.ts](../../../src/autoLayout/lineTable/make/build.ts) · [machine.ts](../../../src/autoLayout/lineTable/make/machine.ts) · [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts)

# The Extracting(임시제목) — The Rule 을 차례로 켜 가며 세고, 답 하나를 꺼낸다

> **이 문서를 읽어야 하는 때**
> - 처음 알고 싶을 때 → [[The-Extracting-교육]](교육용 — 팩토리오를 몰라도 읽힌다)
> - Result Table : The Remaining Count Table · The Remaining State Count Table 의 수가 어떻게 나오나 → §1
> - 행과 행의 차가 어느 Unit 에서 지워졌나 · 앞 The Rule 과 겹친 것 · 함께여야 지워진 것 → §1.1
> - The Rule 을 다 켜면 한 경우가 Unit 마다 어떻게 움직이나 → §2
> - 다 지키는 경우 하나가 어떻게 나오나 · 왜 먼저 고르지 않나 → §3
> - *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 어디서 판정하나 · 옛 셈은 왜 못 했나 → §4
> - `build.ts` 의 `makeItemLink` · `allCandidates`, `machine.ts` 의 `downCounts` · `extractOne` 을 고칠 때 → §3 · §5

**판.** 2026-11-27 고쳐 씀 — 머신 하나가 Unit 인 셈(The-State 3판)으로. 옛 글(The Belt Line 하나가 Unit · Field 를 합치기 · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 꺼낸 하나에 확인)은 커밋 `a520962` 의 이 문서에 있다.

**앱의 기본은 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 꺼 둔다**(2026-11-27 — 다시 켜는 때는 인서터 운반량을 받아 다루기 시작할 때다. 지금은 인서터를 늘 100/s 로 본다). 셈과 시험은 남아 있어 켜면 그대로 센다([rules.ts](../../../src/autoLayout/lineTable/make/rules.ts)). §1 의 표와 §2 ~ §4 의 보기는 그 The Rule 까지 켠 수다. 끈 앱의 기본은 §1 표의 10 행(40)에서 끝나고, 꺼낸 답은 같지만 The Amount 가 셋 다 8 ~ 12 로 움직인다(`make.test.ts` 의 *앱의 기본* describe).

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
| 4 *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* | 37,056 / 20,928 | 64 / 64 |
| 5 *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* | 25,476 / 14,388 | 63 / 54 |
| 6 *두 끝에서 같은 차례* | (끔) / 490 | — / 10 |
| 7 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* | (끔) / 490 | — / 10 |
| 8 *The parent 는 모두 다 받는다* | 24,318 / 392 | 63 / 10 |
| 9 *The child 한 대는 낼 수 있는 The Amount 까지* | 15,048 / 104 | 303 / 27 |
| 10 *The Belt Line 하나는 The Belt Line Cap 까지* | 9,936 / 40 | 294 / 24 |
| 11 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 4,368 / 18 | 692 / 32 |

`Confirmed Count` 는 옛 셈과 같다 — 경우와 The Rule 은 그대로이고 보는 차례만 바뀌었다. 다만 11 행은 옛 셈이 앞 행이 4,000 을 넘으면 다 세지 못해 *1(하나 이상)* 로 적던 자리다. 행 7 이 행 6 과 같은 것은 *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 이 더 지우는 것이 없어서다([[The-State]] §6.2).

**몫은 차례로 매긴다(2026-11-30).** 행이 그 The Rule 까지 다 지키는 수라, 한 경우는 그것을 처음 지우는 The Rule 의 행에서만 빠진다. 행과 행의 차는 *그 The Rule 을 더했을 때 지워진 수* 다. 행 7 의 0 도 *한 머신을 나눠 갖는 …* 이 지울 것이 없어서가 아니다 — 혼자 켜면 76,230 개를 지우는데(The Interim Rule 켬 열의 모든 경우 85,184 개에서), 행 6 까지가 모두 먼저 지웠다. 정의는 [[lineTable-용어사전]] §4.2 *Result Table : The Remaining Count Table*.

### 1.1 지운 수를 Unit 마다 나누고, 겹친 것과 함께 지운 것을 가른다 (2026-11-30 · 낱말은 임시)

- **물음.** 행과 행의 차는 *어느 Unit 에서* 지워졌나? 그 The Rule 혼자라면 얼마를 지우고, 그 가운데 앞 The Rule 이 먼저 지운 것은 얼마이며, 차 가운데 그 The Rule 혼자로는 안 지워지는 것은 얼마인가?
- **앞에서 받는 것.** 행마다의 셈(위) · 뒤에서부터 센 수(§3.1) · The Transition Table([[lineTable-용어사전]] §3).
- **다음에 넘기는 것.** Result Table : The Removed Count Table · The Overlap Table(임시) — 화면이 따로 부른다.

**Unit 마다 나누기 — 짝 넓히기.** 앞 행의 셈(A)과 이 행의 셈(B)의 The State 를 짝으로 들고 A 의 값으로 Unit 을 하나씩 본다(짝 The State · 임시). A 를 지키는 값이 B 를 처음 어기면 *그 짝에 든 수 × A 의 뒤 The State 에서 뒤에서부터 센 수* 를 그 Unit 의 지운 수에 더한다. 한 경우는 처음 어긴 Unit 에서만 세므로 겹치지 않고, 한 The Rule 의 Unit 마다의 합은 앞 행 − 이 행이다. 켜도 The State 가 그대로인 The Rule 은 짝의 두 열쇠가 늘 같아 *새 셈의 앞에서부터 센 수 × 옛 셈의 뒤에서부터 센 수* 가 된다. 곱셈식으로 보면 a × b 에서 a 와 b 를 1 씩 줄일 때 ab − (a − 1)(b − 1) = 1 × b + (a − 1) × 1 이다 — 앞은 새 수, 뒤는 옛 수를 곱한다.

**혼자 · 겹침 · 함께.** *혼자 켜면 지우는 수* 는 그 The Rule 하나만 켠 셈이다. *함께 지운 수* 는 (앞 The Rule 들과 그 The Rule 혼자를 둘 다 지키는 수) − 이 행 — 같은 짝 넓히기로 센다. *겹친 수* = 혼자 켜면 지우는 수 − (앞 행 − 이 행 − 함께 지운 수) 로 쿼리로 나온다. 함께 지운 수는 The Amount 를 읽는 The Rule 끼리만 0 이 아니다 — 다른 The Rule 은 경우 하나의 Unit 값만 읽어 판정이 다른 The Rule 과 상관없다.

보기 — 위 표의 *끔* 열(모든 경우 85,184 개):

| 행 · The Rule | 앞 행 − 이 행 | Unit 마다(The child 1 · 2 · 3 · The parent 1 · 2) | 혼자 켜면 지우는 수 | 겹친 수 | 함께 지운 수 |
|---|---|---|---|---|---|
| 4 *The Small Share Rule 1* | 48,128 | 15,552 · 21,312 · 11,264 · 0 · 0 | 48,128 | 0 | 0 |
| 5 *The Small Share Rule 2* | 11,580 | 0 · 0 · 0 · 5,790 · 5,790 | 26,620 | 15,040 | 0 |
| 8 *The parent 는 모두 다 받는다* | 1,158 | 0 · 0 · 0 · 1,158 · 0 | 2,662 | 1,504 | 0 |
| 9 *The child 한 대는 낼 수 있는 The Amount 까지* | 9,270 | 1,848 · 1,806 · 1,764 · 3,852 · 0 | 0 | 0 | 9,270 |
| 10 *The Belt Line 하나는 The Belt Line Cap 까지* | 5,112 | 0 · 192 · 384 · 4,536 · 0 | 0 | 0 | 5,112 |

- 5 행의 차 11,580 은 *The Small Share Rule 2* 가 지울 수 있는 것의 일부다. 혼자면 26,620 개를 지우는데 15,040 개는 *The Small Share Rule 1* 이 먼저 지웠다.
- 9 · 10 행은 혼자서 하나도 못 지운다. 위쪽 한계만 걸어, *The parent 는 모두 다 받는다* 가 합을 정하지 않으면 조금씩 실어 늘 지킬 수 있다 *(AI 유도 — `machine.ts` 의 `view` 가 두 The Rule 에 위쪽 한계만 넣는다)*. 그래서 두 행의 차는 모두 함께 지운 것이다 — 표의 *9 행이 9,270 개를 지웠다* 는 그 The Rule 하나의 일이 아니다.

**`makeItemLink` 에 넣지 않는다.** The Amount 를 읽는 The Rule 을 혼자 켠 셈은 영역이 넓어 느린 판이 있다 — 6 × 6 판(The parent · The child 6 대 × 6/s · The Belt Line 셋)에서 *The child 한 대는 …* 혼자는 The State 42,460 가지 · 276 초, 같은 판의 차례 셈은 0.15 초다(2026-11-30). 그래서 `removedOf` 를 따로 두고, 줄 표 화면이 접은 표를 펼칠 때만 부른다(`UI/components/lineTable/removed.worker.ts`). 한도(State Count Limit · 시간)에 걸린 The Rule 은 The Overlap Table 에 행이 없고 까닭을 낸다.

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
| The Rule 을 차례로 켜 가며 센다 · 답 하나 · 두 범위 표 | [build.ts](../../../src/autoLayout/lineTable/make/build.ts) | `makeItemLink` · `countAt` |
| 다 지키는 것을 모두 늘어놓는다(시험 · 진단) | [build.ts](../../../src/autoLayout/lineTable/make/build.ts) | `allCandidates` |
| 지운 수를 Unit 마다 · 혼자 켜면 지우는 수 · 함께 지운 수(§1.1 · 이름은 임시) | [removed.ts](../../../src/autoLayout/lineTable/make/removed.ts) | `removedOf` · `pairWiden` |
| 앞에서부터 센다 · 개발용 시간 한도를 넘으면 멈춘다(한도의 수는 build.ts 의 `DEV_TIME_LIMIT_MS`) | [machine.ts](../../../src/autoLayout/lineTable/make/machine.ts) | `widen` |
| 뒤에서부터 센다 · 답 하나를 꺼낸다 · Unit 값 한 줄 → Visit Sequence | [machine.ts](../../../src/autoLayout/lineTable/make/machine.ts) | `downCounts` · `extractOne` · `extractAll` · `linesOf` |
| 꺼낸 하나의 두 범위 표(The range of Amount Table · The Cumulative Table) — 셈에서 켠 The Rule 만 식에 넣는다 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `rangesOf` |
| 경우 하나에 선형 계획법 — 시험의 잣대 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `sharesHold` |

## 6. 함정

- **뒤에서부터 센 수는 답을 꺼낼 때 *0 인가* 만 쓰인다.** 꺼내는 답은 수에 기대지 않는다. 수는 과정을 보이려고 함께 센다.
- **`State Count` 는 마지막 Unit 의 수가 아니다.** 마지막 Unit 뒤에는 모든 The Belt Line 이 끝나 한두 가지뿐이라, 가장 많은 Unit 의 수를 적는다(옛 셈은 마지막 자리의 수였다).
- **행마다 셈을 다시 돌린다.** 한 행의 The State 와 다른 행의 The State 는 켠 The Rule 이 달라 뜻이 다르다 — 행 사이에서 The State 수를 빼거나 견주지 않는다.
- **두 범위 표의 식은 셈에서 켠 The Rule 과 같아야 한다.** 끈 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 식에 넣으면 그것을 어기는 답의 범위가 비었다(2026-11-27 고침 — `rangesOf` 의 `shares`).
- **답이 옛 셈과 다르다고 틀린 것이 아니다.** 다 지키는 경우의 모음은 같고, 그 가운데 첫 것을 읽는 차례가 달라졌다(§3.2).
