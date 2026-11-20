---
tags: [auto-layout]
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말(Visit Sequence · The Rule · The Interim Rule · The State · The Small Share Rule)의 정의. The State 의 뜻 넷은 사전 §3 에 있고, 이 문서는 그 뜻을 The Rule 하나씩 예시로 따라간다
> **관련 문서:** [[선형-계획]] — The Amount 를 모르는 수로 놓은 1 차식 부등식. §8 은 그 부등식의 *해가 있나* 를 경우마다 셈하지 않고 The State 로 판정하는 길이다
> **코드:** [state.ts](../../../src/autoLayout/lineTable/make/state.ts) · [build.ts](../../../src/autoLayout/lineTable/make/build.ts) · [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) · [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts)

# The State — 켠 The Rule 마다 남기는 값을 나란히 놓은 것

> **이 문서를 읽어야 하는 때**
> - The State 를 처음 알고 싶을 때 → §1 부터 차례로 읽는다. 절마다 새 생각이 하나씩 들어온다(§2 의 표)
> - `state.ts` 의 `stateCtx` · `step` · `judge` · `keyOf` · `forward` · `backward` 를 고칠 때 → §4 ~ §8 의 *기억하는 값* 과 §9 의 코드 표
> - The Rule 을 새로 더하며 *이것을 The State 로 셀 수 있나* 를 따질 때 → §3 의 다섯 물음 · §10
> - *경우를 하나씩 만들어 세면 되지 않나* 는 생각이 들 때 → §1

## 0. 한 줄 요약

The Belt Line 을 1 번부터 하나씩 더하며, 켠 The Rule 마다 *앞으로 판정하려면 지금까지 더한 The Belt Line 에서 알아야 하는 값* 만 남긴다. 그 값들을 나란히 놓은 한 벌이 The State 다. The State 가 같은 덜 지은 경우들은 뒤에 무엇을 더하든 판정이 같으므로, 하나씩 들지 않고 *The State 하나와 그 안에 든 수* 로 묶어 든다. 어기면 묶음째 지운다. The Rule 하나만 켠 The State 는 작다 — 복잡해 보이는 것은 여럿을 함께 켰을 때뿐이고, 그때도 조각을 나란히 놓은 것일 뿐이다. The Small Share Rule 3 하나만 이렇게 세지 못해 고를 때 하나씩 확인한다.

## 보기 — 이 문서 전체가 쓰는 것

The parent 2 대(한 대마다 12/s 를 받는다) · The child 3 대(한 대마다 10/s 까지 낸다) · The Belt Line Cap 15/s · The Belt Line 셋. The Interim Rule 은 따로 말하지 않으면 끈다. The Belt Line 수를 셋으로 정해 센 것은 묶음이 잘 보이게 고른 것이다 — 앱은 가장 적은 수 둘(올림(24 ÷ 15))에서 이미 남는 경우가 있어(272 개) 거기서 멈춘다(`make.test.ts` 가 같은 값을 *셋을 억지로* 센다). 수는 모두 이 보기에서 셈해 얻었다 *(AI 2026-11-20 — `state.ts` 와 같은 셈을 스크래치로 돌렸다)*.

Option Table : The Visit Sequence Table 에 있는 Visit Sequence 는 이렇다. `2 to 3` 은 The child 2 를 들르고 이어 The child 3 을 들른다는 뜻이다. The Interim Rule 을 꺼서 사이 머신을 건너뛰는 `1 to 3` 도 있다.

| 끝 | Visit Sequence |
|---|---|
| The child (11 가지) | 1 · 2 · 3 · 1 to 2 · 2 to 1 · 1 to 3 · 3 to 1 · 2 to 3 · 3 to 2 · 1 to 2 to 3 · 3 to 2 to 1 |
| The parent (4 가지) | 1 · 2 · 1 to 2 · 2 to 1 |

The Belt Line 하나는 The child 쪽 Visit Sequence 하나와 The parent 쪽 Visit Sequence 하나를 고른다 — **고름** 하나다. 11 × 4 = 44 가지. **경우** 하나는 The Belt Line 셋이 저마다 고름 하나를 고른 것이다.

```yaml
Belt Line 1: { child: 2 to 3, parent: 1 to 2 }
Belt Line 2: { child: 1,      parent: 2 }
Belt Line 3: { child: 3 to 1, parent: 1 }
```

경우는 44 × 44 × 44 = 85,184 개다.

## 1. 경우를 하나씩 만들지 않으려고 — The Belt Line 을 하나씩 더한다

줄 표는 경우를 하나씩 늘어놓아 세지 않는다(제약 전파 — 사용자 2026-11-15 · 옛 이름 SQL 쿼리 철학). 그래서 The Belt Line 1 만 고른 것을 먼저 다루고, 거기에 The Belt Line 2 를 더하고, 다시 The Belt Line 3 을 더한다. The Belt Line 1 부터 k 까지만 고른 것을 **덜 지은 경우** 라고 풀어 쓴다. `Belt Line 1: { child: 2 to 3, parent: 1 to 2 }` 하나만 고른 것이 덜 지은 경우 하나다.

The Belt Line 을 하나 더할 때마다 그 순간 판정할 수 있는 The Rule 을 판정하고, 어긴 덜 지은 경우를 지운다(The Rule 은 읽는 값이 처음 다 갖춰지는 자리에 건다 — 철학). 다만 덜 지은 경우를 하나씩 들고 가면 The Belt Line 2 까지만 해도 1,936 개이고, 끝에서는 85,184 개를 다 만든다. The State 는 이것을 피하려고 둔다.

## 2. The Rule 은 읽는 것으로 넷으로 갈린다 — 둘은 기억이 필요 없다

The Rule 은 판정하려고 무엇을 읽나로 넷으로 갈린다(사전 §3 · Parameter Table : The Rule Table 의 `Reads`). 앞의 둘은 The Belt Line 여럿을 함께 읽지 않으므로 지금까지 더한 것을 기억할 까닭이 없다.

| 읽는 것 | The Rule | 판정하는 때 | 기억 |
|---|---|---|---|
| Parameter Table 만 | The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다 · The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다 | 경우를 하나도 만들기 전 | 없다 |
| Visit Sequence 하나 | 이어진 번호 — 한 Visit Sequence 가 들르는 머신은 번호가 이어진다 (The Interim Rule) | Option Table : The Visit Sequence Table 을 만들 때 — 행을 지운다 | 없다 |
| The Belt Line 사이 | The Small Share Rule 1 · 2 · 두 끝에서 같은 차례 · 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 | The Belt Line 을 더할 때 | **있다** — §4 ~ §7 |
| The Amount | The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Belt Line 하나는 The Belt Line Cap 까지 | 마지막 The Belt Line 을 더한 뒤 | **있다** — §8 |
| The Amount | The Small Share Rule 3 | 고를 때 하나씩 | 세지 못한다 — §10 |

**보기.**
- The Belt Line 수 × The Belt Line Cap = 3 × 15 = 45 ≥ 24 = The parent 가 받는 The Amount 의 합. The child 가 낼 수 있는 The Amount 의 합 = 3 × 10 = 30 ≥ 24. 둘 다 지키므로 85,184 개가 그대로 남는다. 하나라도 어기면 경우를 만들기 전에 0 이다. 수 몇 개를 견주는 식이라 세는 법이 *식으로 셈* 이다.
- 이어진 번호를 켜면 The child 쪽에서 `1 to 3` · `3 to 1` 이 행째 지워져 9 가지가 남는다(The parent 쪽은 머신이 둘이라 지울 것이 없다). The Belt Line 하나의 고름은 9 × 4 = 36, 경우는 36 × 36 × 36 = 46,656 — 곱으로 센다. 이것도 *식으로 셈* 이다.

The State 가 필요한 것은 아래 셋째 · 넷째 줄 — The Belt Line 여럿을 함께 읽는 The Rule — 뿐이다.

**이 문서의 차례 — 절마다 새 생각 하나.**

| 절 | 다루는 The Rule | 새로 들어오는 생각 |
|---|---|---|
| §3 | 없음 | 묶음 — The State 하나와 그 안에 든 수 |
| §4 | The Small Share Rule 2 | 기억 — 머신마다 있나 없나 |
| §5 | The Small Share Rule 1 | §4 를 머신 셋으로 되풀이 |
| §6 | 두 끝에서 같은 차례 | 읽는 값과 기억하는 값이 다르다 |
| §7 | 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 | 기억이 값 여럿으로 된다 |
| §8 | The Amount 를 읽는 셋 | 판정을 바꾸지 않는 차이는 버린다 · 마지막에 판정한다 |
| §9 | 여럿을 함께 | 합치기 — 조각을 나란히 놓는다 |
| §10 | The Small Share Rule 3 | 기억으로 세지 못하는 The Rule |

## 3. 아무것도 기억하지 않을 때 — The State 는 하나다

**The State 의 정의**(사전 §3). 덜 지은 경우 하나에 대해, 앞으로 판정할 The Rule 들이 지금까지 더한 The Belt Line 에서 읽을 값을 모두 모은 한 벌.

The Belt Line 여럿을 읽는 The Rule 을 하나도 켜지 않으면 앞으로 읽을 값이 없다. 한 벌이 비어 있으니 모든 덜 지은 경우의 The State 가 같다 — The State 는 하나다.

| 차례 | 덜 지은 경우 | The State 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 | 1 |
| The Belt Line 2 를 더한 뒤 | 1,936 | 1 |
| The Belt Line 3 을 더한 뒤 | 85,184 | 1 |

**묶음.** 덜 지은 경우를 하나씩 들지 않고 *The State 하나와 그 The State 에 든 덜 지은 경우의 수* 만 든다. 이것이 묶는다는 뜻이다. 여기서는 묶음이 늘 하나이고 든 수만 44 → 1,936 → 85,184 로 는다. 든 수는 *앞에서부터 센 수* 라고 부른다(사전 §3 — The State 에 다는 수이지 The State 가 아니다).

**The Rule 마다 같은 다섯 물음으로 적는다.** 아래 §4 ~ §8 은 The Rule 하나만 켜고 이 물음에 답한다. 다섯 물음은 사전 §3 의 The State 의 뜻 넷과 맞물린다.

1. **문장 · 읽는 것 · 판정하는 때** — The Rule 을 풀어 쓴 문장. 판정하려고 무엇을 읽나. 더할 때 판정하나, 마지막에 판정하나.
2. **기억하는 값** — 정확히 무엇인가. 될 수 있는 값 전부.
3. **판정이 같은 근거** — 같은 기억이면 뒤에 무엇을 고르든 판정이 같은 까닭(사전 §3 의 뜻 3 — 이것이 서야 묶어도 셈이 맞는다).
4. **버린 차이** — 무엇을 기억하지 않나, 왜 판정이 그대로인가(사전 §3 의 뜻 4).
5. **보기** — 같은 묶음에 드는 덜 지은 경우 둘 · 그 묶음을 지우는 고름 · 그 The Rule 만 켰을 때의 수.

## 4. 기억이 처음 생긴다 — The Small Share Rule 2

**① 문장 · 읽는 것 · 판정하는 때.**

> **The Small Share Rule 2:** The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다.

The parent 하나가 집는 The Belt Line 은 그 The parent 를 들르는 The Belt Line 이다. *많아야 하나를 빼고는 모두 마지막으로 들른다* 는 *마지막으로 들르지 않는 것이 많아야 하나* 와 같다. 그래서 세는 꼴로 이렇게 쓸 수 있다.

> The parent 머신마다, 그 머신을 들르지만 마지막으로 들르지는 않는 The Belt Line 은 많아야 하나다.

읽는 것은 새 The Belt Line 의 The parent 쪽 Visit Sequence 와, 앞 The Belt Line 들의 The parent 쪽 Visit Sequence 다. 새 The Belt Line 을 더하는 순간 판정한다 — 그때 읽는 값이 처음 다 갖춰진다.

**② 기억하는 값.** 먼저 Visit Sequence 하나만 보면 정해지는 것이 있다.

| The parent 쪽 Visit Sequence | 들르지만 마지막으로 들르지는 않는 The parent |
|---|---|
| 1 · 2 | 없음 — 하나만 들르면 그 머신이 마지막이다 |
| 1 to 2 | The parent 1 |
| 2 to 1 | The parent 2 |

The Small Share Rule 2 가 기억하는 값은 이것이다.

> 지금까지 더한 The Belt Line 가운데, 들르지만 마지막으로 들르지는 않는 The Belt Line 이 이미 하나 있는 The parent 들의 모음.

될 수 있는 값은 The parent 번호의 모음 4 가지 — 없음 · {1} · {2} · {1, 2}. 판정은 이렇다. 새 The Belt Line 이 들르지만 마지막으로 들르지는 않는 The parent 가 기억에 이미 있으면, 그런 The Belt Line 이 둘이 되어 어긴다. 아니면 지키고, 그 The parent 를 기억에 더한다.

머신마다 *몇 개* 가 아니라 *있나 없나* 만 기억한다. 둘이 되는 순간 어겨 지워지므로, 살아 있는 덜 지은 경우에서 그 수는 늘 0 이나 1 이다.

**③ 판정이 같은 근거.** 두 덜 지은 경우의 기억이 같다고 하자.
1. 다음 The Belt Line 을 더할 때의 판정은 그 The Belt Line 의 Visit Sequence 와 기억만 읽는다. 기억이 같으니 판정이 같다.
2. 지켰다면 새 기억은 옛 기억에 그 The Belt Line 의 *들르지만 마지막으로 들르지는 않는 The parent* 를 더한 것이다. 옛 기억이 같으니 새 기억도 같다.
3. 그 다음 The Belt Line 에서도 1 · 2 가 그대로 선다.

**④ 버린 차이.** The child 쪽 Visit Sequence 전부 · 어느 The Belt Line 이 기억에 넣었나 · 그런 The Belt Line 이 몇 개였나(0 과 1 만 가린다). 셋 다 이 The Rule 의 판정이 읽지 않는다.

**⑤ 보기.**

```yaml
덜 지은 경우 가:  Belt Line 1: { child: 1,      parent: 1 to 2 }
덜 지은 경우 나:  Belt Line 1: { child: 2 to 3, parent: 1 to 2 }
```

The Belt Line 은 다르지만 The parent 쪽이 둘 다 `1 to 2` 라 기억이 둘 다 {1} 이다. The Belt Line 2 · 3 의 고름 44 × 44 = 1,936 가지 모두에서 가 와 나 의 판정이 같았다(둘 다 지킨 것 968 · 둘 다 어긴 것 968 · 다른 것 0).

**The Belt Line 1 을 더한 뒤 — 44 개가 3 묶음.**

| 기억 | 그렇게 되는 고름 | 든 수 |
|---|---|---|
| 없음 | The parent 쪽 `1` · `2` × The child 쪽 11 가지 | 22 |
| {1} | The parent 쪽 `1 to 2` × The child 쪽 11 가지 | 11 |
| {2} | The parent 쪽 `2 to 1` × The child 쪽 11 가지 | 11 |

**The Belt Line 2 를 더할 때 지우는 법.** 묶음 {1} 에 든 11 개에, The parent 1 을 들르지만 마지막으로 들르지는 않는 고름 — The parent 쪽 `1 to 2` 인 11 가지 — 을 더하면 어긴다. 하나하나를 만들지 않고 11 × 11 = 121 개를 지운다. 묶음 {2} 에서도 `2 to 1` 로 121 개. 모두 242 개를 지워 1,936 − 242 = 1,694 개가 남는다.

**지키는 고름은 새 묶음으로 간다 — 같은 새 묶음에 닿는 것끼리 수를 더한다.** 묶음 없음 에 `1 to 2` 를 더한 것과, 묶음 {1} 에 `1` 이나 `2` 를 더한 것은 모두 {1} 에 닿는다. 다른 길로 왔어도 같은 묶음이다.

| 차례 | 남은 덜 지은 경우 | 묶음 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 | 3 |
| The Belt Line 2 를 더한 뒤 | 1,694 (없음 484 · {1} 484 · {2} 484 · {1, 2} 242) | 4 |
| The Belt Line 3 을 더한 뒤 | 58,564 | 4 |

묶음은 기억이 될 수 있는 값 4 가지를 넘지 못한다 — The Belt Line 을 몇 개 더하든 그렇다. 셈하는 양은 The Belt Line 마다 많아야 4 묶음 × 44 고름 = 176 번의 판정이다.

## 5. 같은 꼴을 머신 셋으로 — The Small Share Rule 1

**① 문장 · 읽는 것 · 판정하는 때.**

> **The Small Share Rule 1:** The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다.

§4 와 같은 꼴이다 — The child 머신마다, 그 머신을 들르지만 마지막으로 들르지는 않는 The Belt Line 은 많아야 하나다. 새 The Belt Line 을 더하는 순간 판정한다.

**② 기억하는 값.**

| The child 쪽 Visit Sequence | 들르지만 마지막으로 들르지는 않는 The child |
|---|---|
| 1 · 2 · 3 | 없음 |
| 1 to 2 · 1 to 3 | The child 1 |
| 2 to 1 · 2 to 3 | The child 2 |
| 3 to 1 · 3 to 2 | The child 3 |
| 1 to 2 to 3 | The child 1 · 2 |
| 3 to 2 to 1 | The child 3 · 2 |

기억하는 값은 *들르지만 마지막으로 들르지는 않는 The Belt Line 이 이미 하나 있는 The child 들의 모음* 이다. The child 가 셋이라 될 수 있는 값은 8 가지 — 없음 · {1} · {2} · {3} · {1, 2} · {1, 3} · {2, 3} · {1, 2, 3}.

**③ 판정이 같은 근거 · ④ 버린 차이.** §4 와 같다. 버리는 것은 The parent 쪽 전부 · 어느 The Belt Line 이 넣었나 · 개수.

**⑤ 보기.** `{ child: 2 to 3, parent: 1 }` 과 `{ child: 2 to 1, parent: 1 }` 은 The child 3 을 들르나 The child 1 을 들르나가 다르지만 기억이 둘 다 {2} 다. 묶음 {2} 에 다음 The Belt Line 을 더할 때, The child 2 를 들르지만 마지막으로 들르지는 않는 The child 쪽 Visit Sequence — `2 to 1` · `2 to 3` · `1 to 2 to 3` · `3 to 2 to 1` 의 4 가지 — 에 The parent 쪽 4 가지를 곱한 16 고름이 어긴다.

| 차례 | 남은 덜 지은 경우 | 묶음 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 (없음 12 · {1} 8 · {2} 8 · {3} 8 · {1, 2} 4 · {2, 3} 4) | 6 |
| The Belt Line 2 를 더한 뒤 | 1,424 | 8 |
| The Belt Line 3 을 더한 뒤 | 37,056 | 8 |

The Belt Line 1 하나로는 {1, 3} 과 {1, 2, 3} 이 나올 수 없어(그런 Visit Sequence 가 없다) 6 묶음이고, The Belt Line 2 부터 8 가지가 다 나온다.

## 6. 읽는 값과 기억하는 값이 다르다 — 두 끝에서 같은 차례

**① 문장 · 읽는 것 · 판정하는 때.**

> **두 끝에서 같은 차례** (The Interim Rule) — The Belt Line k 는 두 끝에서 다 위에서 k 째다.

머신 번호는 위에서부터 센 자리다. The Belt Line 들이 The child 끝에서도 The parent 끝에서도 같은 차례로 위에서 아래로 놓인다는 뜻이다. 판정은 끝마다 이렇다 — *새 The Belt Line 이 들르는 가장 작은 번호가, 바로 앞 The Belt Line 이 들른 가장 큰 번호보다 작지 않다*(같으면 그 머신을 두 The Belt Line 이 나눠 갖는다). 새 The Belt Line 을 더하는 순간 판정한다.

**② 기억하는 값.** 끝마다 *바로 앞 The Belt Line 이 들른 가장 큰 번호* 하나 — 번호 둘이다. 될 수 있는 값은 The child 끝 1 · 2 · 3 × The parent 끝 1 · 2 = 6 가지.

**새 생각 — 읽는 값과 기억하는 값이 다르다.** 판정은 두 The Belt Line 의 Visit Sequence 를 다 읽는다(앞 것의 가장 큰 번호 · 새 것의 가장 작은 번호). 그래도 기억하는 것은 번호 둘뿐이다. 앞으로의 판정이 앞 The Belt Line 에서 그 번호 말고는 읽지 않기 때문이다.

**③ 판정이 같은 근거.** 판정은 기억한 번호와 새 The Belt Line 만 읽는다. 지키면 새 기억은 새 The Belt Line 의 가장 큰 번호이고, 옛 기억과 상관없다. *바로 앞* 하나만 기억해도 되는 까닭 — 새 The Belt Line 의 가장 작은 번호가 앞 것의 가장 큰 번호 이상이니, 새 것의 가장 큰 번호도 그 이상이다. 그래서 바로 앞 The Belt Line 의 가장 큰 번호가 곧 지금까지의 가장 큰 번호다.

**④ 버린 차이.** 가장 큰 번호 말고는 전부 — 들른 다른 머신 · 들르는 차례 · 그 앞의 The Belt Line 들.

**⑤ 보기.** The Belt Line 1 을 `{ child: 1 to 2, parent: 1 }` · `{ child: 2 to 1, parent: 1 }` · `{ child: 2, parent: 1 }` 가운데 무엇으로 고르든 기억은 (The child 끝 2, The parent 끝 1) 이다 — 세 덜 지은 경우가 한 묶음이다. 셋 모두 다음 The Belt Line 이 The child 끝에서 2 번 머신부터 들러야 한다. 그래서 The child 1 을 들르는 Visit Sequence — `1` · `1 to 2` · `2 to 1` · `1 to 3` · `3 to 1` · `1 to 2 to 3` · `3 to 2 to 1` 의 7 가지 — 에 The parent 쪽 4 가지를 곱한 28 고름이 어긴다.

| 차례 | 남은 덜 지은 경우 | 묶음 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 | 6 |
| The Belt Line 2 를 더한 뒤 | 210 | 6 |
| The Belt Line 3 을 더한 뒤 | 580 | 6 |

## 7. 기억이 값 여럿으로 — 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다

**① 문장 · 읽는 것 · 판정하는 때.**

> **한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다** (The Interim Rule).

판정은 끝마다 둘이다. 둘째는 이름에 없지만 같은 The Rule 로 건다 — 출처는 [조사-방문-순서](../../../tempPlanDocs/줄-표/조사-방문-순서.md) 의 셋째 형태 *한 머신을 나눠 갖는 줄들은 그 차례에서 이어진 줄들이고, 위아래 이웃한 두 머신이 함께 갖는 줄은 많아야 하나다*.

- 새 The Belt Line 이 앞에서 이미 들른 머신을 들르면, 그 머신을 바로 앞 The Belt Line 도 들렀어야 한다 — 나눠 갖는 The Belt Line 은 번호가 이어진다.
- 위아래 이웃한 두 머신(번호 m 과 m + 1)을 둘 다 들르는 The Belt Line 은 많아야 하나다.

새 The Belt Line 을 더하는 순간 판정한다.

**② 기억하는 값.** 끝마다 셋.

| 값 | 쓰는 판정 |
|---|---|
| (가) 바로 앞 The Belt Line 이 들른 머신들 | 첫째 |
| (나) 지금까지 들른 머신들 | 첫째 — (나) 에 있고 (가) 에 없는 머신을 새 The Belt Line 이 들르면 어긴다 |
| (다) 한 The Belt Line 이 둘 다 들른 이웃 머신 짝 | 둘째 — 새 The Belt Line 이 둘 다 들르는 이웃 짝이 (다) 에 있으면 어긴다 |

**새 생각 — 기억이 값 여럿으로 된다.** §4 ~ §6 은 끝마다 값 하나였다. 여기는 끝마다 셋이고, 셋이 모두 같아야 같은 기억이다. 될 수 있는 값을 이 보기에서 세어 보니 The child 끝 37 가지 · The parent 끝 7 가지, 함께 37 × 7 = 259 가지였다(The Belt Line 을 여덟까지 더해도 늘지 않았다).

**③ 판정이 같은 근거.** 판정은 (가) · (나) · (다) 와 새 The Belt Line 만 읽는다. 지키면 새 (가) 는 새 The Belt Line 이 들른 머신들, 새 (나) 와 (다) 는 옛것에 새 The Belt Line 의 것을 더한 것이다 — 옛 기억과 새 The Belt Line 만으로 정해진다.

**④ 버린 차이.** The Belt Line 하나 안에서 들르는 차례(이 The Rule 은 들르는 머신만 읽는다) · 바로 앞이 아닌 The Belt Line 이 각각 무엇을 들렀나.

**⑤ 보기.**

```yaml
덜 지은 경우 가:
  Belt Line 1: { child: 1,      parent: 1 }
  Belt Line 2: { child: 2 to 3, parent: 2 }
덜 지은 경우 나:
  Belt Line 1: { child: 1,      parent: 1 }
  Belt Line 2: { child: 3 to 2, parent: 2 }
```

둘 다 The child 끝 (가) {2, 3} · (나) {1, 2, 3} · (다) {2 · 3}, The parent 끝 (가) {2} · (나) {1, 2} · (다) 없음 — 한 묶음이다. The Belt Line 3 을 The parent 쪽 `2` 와 함께 더해 보면:
- The child 쪽 `1` — The child 1 은 (나) 에 있고 (가) 에 없다. The Belt Line 1 과 3 이 The child 1 을 나눠 갖는데 번호가 이어지지 않는다 → 어긴다.
- The child 쪽 `2 to 3` — 이웃 짝 2 · 3 을 둘 다 들르는데 (다) 에 이미 있다 → 어긴다.
- The child 쪽 `3` 이나 `2` — 지킨다.

| 차례 | 남은 덜 지은 경우 | 묶음 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 | 21 |
| The Belt Line 2 를 더한 뒤 | 1,116 | 217 |
| The Belt Line 3 을 더한 뒤 | 8,954 | 259 |

## 8. 판정을 바꾸지 않는 차이는 버린다 — The Amount 를 읽는 셋

**① 문장 · 읽는 것 · 판정하는 때.**

> The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Belt Line 하나는 The Belt Line Cap 까지.

경우 하나를 정하면 머신마다 The Belt Line 마다 주고받는 The Amount 가 모르는 수가 되고, 셋은 그 수들의 1 차식 부등식이 된다. 셋이 함께 판정하는 것은 그 부등식들에 **해**(모르는 수 전부에 값을 하나씩 정한 한 벌로 식을 모두 참으로 만드는 것)가 있나다([[선형-계획]]). 경우마다 해를 찾으면 경우를 하나씩 따지는 것이 되므로, The Belt Line 을 더하며 셀 수 있는 값으로 판정해야 한다.

**판정에 필요한 값을 찾는 길.** The parent 무리 하나(The parent 몇 대)와 The child 무리 하나(The child 몇 대, 없어도 된다)를 고른다.
1. The parent 무리가 받아야 할 The Amount = 12 × (The parent 무리의 대 수).
2. The parent 무리로 오는 물건은 The parent 무리의 머신을 들르는 The Belt Line 으로만 온다. 그 The Belt Line 들은 둘로 갈린다.
   - 들르는 The child 가 모두 The child 무리 안에 있는 것 — 위의 물건은 모두 The child 무리가 실은 것이라 합해도 10 × (The child 무리의 대 수) 이하다.
   - The child 무리 밖의 The child 도 들르는 것 — 하나하나가 15 이하다.
3. 그래서 해가 있으려면 — 받아야 할 The Amount ≤ 10 × (The child 무리의 대 수) + 15 × (뒤쪽 The Belt Line 의 수).
4. 거꾸로 모든 무리 짝에서 3 이 참이면 해가 있다 — 최대 흐름 · 최소 자르기라는 수학 정리가 보장한다(게임 사실이 아니다). 단서 — 들르는 머신은 0 보다 많이 주고받아야 해서, 3 이 등호로 딱 맞는 짝에는 표시 둘을 더 둔다.

The parent 1 과 The child 1 로 보면 — The parent 1 은 12 를 받아야 하는데 The child 1 은 10 까지만 낸다. 그러므로 2 이상은 *The parent 1 을 들르고 The child 1 이 아닌 The child 도 들르는 The Belt Line* 으로 와야 한다. 그런 The Belt Line 이 하나도 없으면 해가 없고, 하나 있으면 15 를 나를 수 있어 넉넉하다.

판정은 **마지막 The Belt Line 을 더한 뒤에만** 한다. 그 전에는 뒤의 The Belt Line 이 센 수를 아직 늘릴 수 있어, 지금 모자란 짝이 끝내 모자랄지 모른다.

**② 기억하는 값.** 무리 짝마다 *The parent 무리의 머신을 들르면서 The child 무리 밖의 The child 도 들르는 The Belt Line 의 수* — 아래에서 *무리 짝의 센 수* 라고 풀어 쓴다 — 와 표시 둘(그 짝이 딱 맞을 때 몫 하나가 0 이 되어야 하는 The Belt Line 이 있었나).

무리 짝은 이 보기에서 15 개다. The parent 무리 3 가지({1} · {2} · {1, 2}) × The child 무리 8 가지 = 24 짝 가운데, The child 무리만으로 이미 다 낼 수 있는 짝(10 × The child 무리의 대 수 ≥ 받아야 할 것)은 어길 수 없으니 뺀다. The parent 무리가 하나인 것은 The child 무리가 없음 · {1} · {2} · {3} 인 4 짝씩(8 짝), The parent 무리가 {1, 2} 인 것은 The child 무리가 셋 다인 것만 빠진 7 짝. 이 보기에는 등호가 딱 맞는 짝(받아야 할 것 − The child 무리가 낼 수 있는 것이 0 이거나 15 의 배수)이 없어 표시는 늘 0 이다.

**새 생각 — 멈춰 센다.** 15 × (무리 짝의 센 수) 가 *받아야 할 것 − The child 무리가 낼 수 있는 것* 이상이 되면 더 늘어도 판정이 같다. 그래서 그 수에서 멈춘다. 멈추는 수는 (The parent 무리 {1, 2}, The child 무리 없음) 만 2(받아야 할 것 24)이고 나머지는 모두 1 이다. 그래서 무리 짝의 센 수는 0 이나 1(한 짝만 0 · 1 · 2)이다.

**③ 판정이 같은 근거.** 무리 짝의 센 수는 The Belt Line 마다 0 이나 1 을 더한 합이고, 더하는 것은 그 The Belt Line 이 들르는 머신만으로 정해진다. 멈춘 수에 더해도 다시 멈추는 수에서 자른다. 판정은 무리 짝의 센 수와 표시만 읽는다.

**④ 버린 차이.** 셋이다.
- **The Belt Line 하나 안에서 들르는 차례** — 셋은 들르는 머신만 읽는다(사전 §3 의 *차례를 뺀 경우*).
- **The Belt Line 의 차례** — 합은 더한 차례를 담지 않는다.
- **멈추는 수를 넘은 것** — 판정을 바꾸지 않는다.

멈춰 세서 같아진 보기:

```yaml
덜 지은 경우 마:
  Belt Line 1: { child: 1, parent: 1 }
  Belt Line 2: { child: 1, parent: 1 to 2 }
덜 지은 경우 바:
  Belt Line 1: { child: 1, parent: 2 }
  Belt Line 2: { child: 1, parent: 1 to 2 }
```

The parent 무리 {1} 이 든 짝 셋(The child 무리 없음 · {2} · {3})은 센 수가 마 2 · 바 1, The parent 무리 {2} 가 든 짝 셋은 마 1 · 바 2 다. 여섯 짝 모두 멈추는 수 1 에서 멈춰 1 이 되고, 나머지 짝도 같아 한 묶음이다.

**⑤ 보기.** The Belt Line 1 을 더한 뒤 44 개가 21 묶음이다 — The child 쪽이 들르는 머신의 모음 7 가지 × The parent 쪽 3 가지. `{ child: 2 to 3, parent: 1 to 2 }` 와 `{ child: 3 to 2, parent: 2 to 1 }` 은 차례만 달라 한 묶음이다.

| 차례 | 덜 지은 경우 | 묶음 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 | 21 |
| The Belt Line 2 를 더한 뒤 | 1,936 | 45 |
| The Belt Line 3 을 더한 뒤 | 85,184 | 45 |

더하는 동안에는 지우지 않는다. 마지막 판정 —

| 판정 | 묶음 수 | 경우 수 |
|---|---|---|
| The parent 는 모두 다 받는다를 어긴다 | 14 | 2,662 |
| The child 한 대는 낼 수 있는 The Amount 까지를 어긴다 | 30 | 17,226 |
| The Belt Line 하나는 The Belt Line Cap 까지를 어긴다 | 0 | 0 |
| 셋 다 지킨다 | **1** | **65,296** |

지키는 묶음은 하나뿐이다. 지키려면 모든 무리 짝의 센 수가 멈추는 수에 닿아야 해서, 지키는 것끼리는 값이 모두 같다.

## 9. 합치기 — The State 는 조각을 나란히 놓은 것

**The State 는 켠 The Rule 들이 저마다 기억하는 값을 나란히 놓은 것이다.** 같은 묶음은 조각이 하나도 빠짐없이 같은 것이다. 그래서 The State 수는 조각마다 될 수 있는 값의 수를 곱한 것을 넘지 못한다.

| 켠 The Rule | The State 수 (The Belt Line 3 을 더한 뒤) | 곱 |
|---|---|---|
| The Small Share Rule 1 | 8 | |
| The Small Share Rule 2 | 4 | |
| The Small Share Rule 1 · 2 | 32 | 8 × 4 = 32 |
| The Amount 를 읽는 셋 | 45 | |
| The Small Share Rule 1 · 2 · The Amount 를 읽는 셋 | 488 | 32 × 45 = 1,440 이하 |

**지우는 때는 조각마다 다르다.** The Belt Line 을 더할 때 켠 The Belt Line 사이를 읽는 The Rule 을 모두 판정하고, 하나라도 어기면 그 고름은 새 묶음으로 가지 않는다(모두 지켜야 하니 판정하는 차례는 결과를 바꾸지 않는다. Result Table : The Remaining Count Table 의 The Rule 마다 남은 수는 `build.ts` 가 `Apply Order` 차례로 하나씩 더 켜며 센다). The Amount 를 읽는 셋은 마지막에 판정한다. The Small Share Rule 1 · 2 와 The Amount 를 읽는 셋을 함께 켜면:

| 차례 | 덜 지은 경우 | 묶음 수 |
|---|---|---|
| The Belt Line 1 을 더한 뒤 | 44 | 44 |
| The Belt Line 2 를 더한 뒤 | 1,246 | 288 |
| The Belt Line 3 을 더한 뒤 | 25,476 | 488 |
| 마지막 판정에서 셋 다 지킨 것 | **15,048** | **31** |

The Small Share Rule 1 · 2 만 켰을 때는 같은 25,476 개가 32 묶음이었다. 켠 The Rule 이 읽는 값이 늘면 묶는 기준도 는다 — 둘만 켜면 한 묶음이던 `{ child: 2 to 3, parent: 1 to 2 }` 와 `{ child: 2 to 1, parent: 1 to 2 }` 가, 셋을 더하면 들르는 The child 가 달라 다른 묶음이 된다.

**뒤에서부터 센 수.** 마지막 판정이 끝나면 거꾸로 센다 — The Belt Line 2 를 더한 뒤의 묶음마다 *여기서 무엇을 더하면 셋 다 지키는 묶음에 닿나* 의 가짓수, 그 앞도 같은 식. 이 수가 0 인 묶음은 끝까지 가도 지키는 길이 없다(위 셈에서 The Belt Line 2 뒤 288 묶음 가운데 283 이 살아 있다). 앞에서부터 센 수와 뒤에서부터 센 수를 곱해 더하면 다 지키는 경우의 수(15,048)다. Split Belt Candidate 하나를 고를 때는 살아 있는 묶음만 따라가므로 막다른 데로 가지 않는다.

**코드에서.** `stateCtx` 가 켠 The Rule 의 조각만 담은 The State 를 차리고, `step` 이 고름 하나를 더해 판정하고 새 The State 를 내며, `keyOf` 가 조각을 이어 붙인 열쇠로 묶는다. `forward` 가 앞에서부터, `backward` 가 뒤에서부터 센다.

| The Rule | `State` 의 칸 |
|---|---|
| 두 끝에서 같은 차례 | `cMax` · `pMax` |
| 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 | `prevC` · `prevP` (가) · `seenC` · `seenP` (나) · `pairC` · `pairP` (다) |
| The Small Share Rule 1 · 2 | `nlC` · `nlP` |
| The Amount 를 읽는 셋 | `m` (무리 짝의 센 수) · `f1` · `f2` (표시 둘) — `judge` 가 마지막에 판정 |

## 10. 기억으로 세지 못하는 The Rule — The Small Share Rule 3

> **The Small Share Rule 3:** 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.

The Amount 를 읽으므로 §8 처럼 마지막에 판정할 자리다. 그런데 §9 의 31 묶음 가운데 23 묶음에서, 같은 묶음 안의 경우끼리 판정이 갈렸다. 같은 The State 면 판정이 같아야 한다는 뜻 3(§3 의 물음 3)이 서지 않으니 이 기억으로는 셀 수 없다.

```yaml
지키는 경우:
  Belt Line 1: { child: 1,      parent: 1 }
  Belt Line 2: { child: 1,      parent: 2 }
  Belt Line 3: { child: 2 to 3, parent: 1 to 2 }
어기는 경우:   # Belt Line 2 만 다르다
  Belt Line 2: { child: 1,      parent: 1 }
```

두 경우는 The Belt Line 2 를 더한 뒤에는 다른 묶음이었다가, The Belt Line 3 을 더하며 같은 묶음이 된다 — The parent 무리 {2} 가 든 짝 셋이 어기는 경우는 0 에서 1 로 오르고, 지키는 경우는 이미 멈추는 수 1 이라 그대로다. 어기는 까닭은 이렇다. The parent 2 는 The Belt Line 3 에서만 받아 12 를 받으니, The Belt Line 3 에서 The parent 1 이 받는 것은 3 이하다. The parent 1 은 The Belt Line 1 · 2 에서 9 이상을 받아 둘 가운데 하나는 4.5 이상이다. The Belt Line 3 은 The parent 1 을 마지막으로 들르지 않으므로 The Small Share Rule 3 은 3 이하가 4.5 이상보다 작지 않기를 요구한다. 이 차이(The parent 1 이 몇 개의 The Belt Line 에서 받나 · The Belt Line 3 을 The parent 2 와 나눠 쓰나)는 무리 짝의 센 수(3 과 2)에 남아 있다가 멈춰 셀 때 버려졌다.

기억을 늘려 본 시험(사전 §2) — 판정이 갈리지 않게 하려면 The Belt Line 마다 무엇을 들르는지를 거의 다 기억해야 해서 묶음이 거의 생기지 않았다. 그래서 고를 때 하나씩 확인한다(2026-11-20 결정) — 살아 있는 묶음만 따라 하나를 지은 뒤 그 하나의 부등식에 해가 있나를 선형 계획법으로 본다(`amount.ts` 의 `sharesHold`). Parameter Table : The Rule Table 에서 세는 법이 *하나씩 확인* 인 유일한 행이고, 철학(경우를 늘어놓아 세지 않는다)에 아직 못 미친 자리다.

## 11. 구현 위치

| 단계 | 파일 | 심볼 |
|---|---|---|
| The Rule 목록 · 세는 법 | [rules.ts](../../../src/autoLayout/lineTable/make/rules.ts) | `ruleTable` · `RuleRow.countingMethod` |
| Visit Sequence 와 고름 | [visit.ts](../../../src/autoLayout/lineTable/make/visit.ts) · [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `visitSequences` · `LineOption` |
| The State 를 차리고 더하고 판정한다 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `stateCtx` · `StateRules` · `step` · `judge` · `keyOf` |
| 앞에서부터 · 뒤에서부터 센다 | [state.ts](../../../src/autoLayout/lineTable/make/state.ts) | `forward` · `backward` |
| The Rule 마다 남은 수 · 하나를 짓는다 | [build.ts](../../../src/autoLayout/lineTable/make/build.ts) | `makeItemLink` · `allCandidates` |
| The Small Share Rule 3 을 하나씩 확인 | [amount.ts](../../../src/autoLayout/lineTable/make/amount.ts) | `sharesHold` |

## 12. 함정

- **The State 수는 경우 수가 아니다.** §8 에서 지키는 The State 는 1 가지지만 그 안의 경우는 65,296 개다. 묶음 수는 셈하는 양을, 든 수는 남은 경우를 말한다.
- **같은 The Rule 의 The State 꼴이 보기에 따라 바뀐다.** 무리 짝의 수와 멈추는 수는 머신 수 · The Amount · The Belt Line Cap 에서 나온다. 이 보기의 *짝 15 개 · 멈추는 수 1 과 2* 를 일반 사실로 읽지 않는다(기본값에서는 짝 41 개 — 사전 §3).
- **`keyOf` 의 열쇠에는 끈 The Rule 의 칸도 든다.** 끈 The Rule 의 칸은 늘 0 이라 묶음을 가르지 않는다. 열쇠가 길다고 기억이 많은 것이 아니다.
- **The Belt Line 1 을 더한 뒤 묶음이 하나도 안 생겨도 셈이 틀린 것이 아니다.** §9 의 셈은 The Belt Line 1 에서 44 개가 44 묶음이다 — 고름이 다르면 기억이 다 다르다. 묶음은 The Belt Line 2 부터 생긴다(The Belt Line 의 차례만 다른 것 · 멈춰 세서 같아진 것).
