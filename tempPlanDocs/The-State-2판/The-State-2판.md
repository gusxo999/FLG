# The State 2판 — The Rule 이 늘어도 뼈대가 그대로인 The-State.md

> 계획서 — 상태는 [CLAUDE.md](CLAUDE.md) 첫 줄. *1판* 은 지금의 [The-State](../../docs/auto-layout/lineTable/The-State.md)(2026-11-22 판)이고, 이 계획은 1판을 고치지 않는다(사용자 2026-11-23). 이 계획서는 1판을 읽지 않은 사람, 팩토리오만 아는 사람이 읽게 썼다(사용자 2026-11-24).

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** 팩토리오 — 머신 · 벨트 · 레인 · 인서터. 이 저장소의 코드 · 문서 · 푸는 방식은 모른다.
- **다 읽으면 답할 수 있는 물음.** 무엇을 셈하나(§1) · The State 를 설명하는 글의 무엇이 막혀 있나(§2) · 어떻게 푸나(§3) · 2판은 어떤 차례로 쓰나(§4) · 무엇이 아직 정해지지 않았나(§9).
- **이 계획이 끝나면.** 2판이 1판 자리(`docs/auto-layout/lineTable/The-State.md`)에 들어가 있고, 1판은 git 기록에만 있다. 2판은 1판 없이 읽히고, *The Rule 하나를 더할 때 고치는 곳* 이 적혀 있다.

## 1. 무엇을 셈하나

물음의 사슬 — 무엇을 짓나(1.1) → 무엇을 지켜야 하나(1.2) → 왜 하나씩 지어 보지 않나(1.3) → 대신 어떻게 세나(1.4).

### 1.1 짓는 것

자동 배치는 같은 레시피의 머신을 세로로 한 줄 세운다. 이 한 줄이 모듈 하나다. 품목 하나(예: 톱니바퀴)를 만드는 모듈과 그 품목을 재료로 쓰는 모듈이 있으면, 앞의 것을 자식 모듈, 뒤의 것을 부모 모듈이라 한다. 자식 모듈의 머신을 **The child**, 부모 모듈의 머신을 **The parent** 라 부르고 위에서부터 1, 2, 3 으로 센다 — *The child 2* 는 자식 모듈의 위에서 둘째 머신이다.

둘 사이는 벨트로 잇는다. 벨트 하나의 레인 하나만 쓰고 벨트마다 따로 둔다. 이 한 줄이 **The Belt Line** 이다. The Belt Line 은 The child 몇 대 앞을 지나며 그 머신의 인서터가 싣고, The parent 몇 대 앞을 지나며 그 머신의 인서터가 집는다. 그렇게 앞을 지나며 싣거나 집는 것을 *들른다* 고 한다 — 앞을 지나기만 하고 주고받지 않으면 들르지 않은 것이다.

양은 1 초에 나르는 개수(/s)로 세고 **The Amount** 라 부른다. The Belt Line 하나가 나를 수 있는 가장 많은 The Amount 가 **The Belt Line Cap** 이다 — 고른 벨트의 운송량 ÷ 2(레인 하나). 벨트가 30/s 이면 15/s 다.

The Belt Line 하나는 두 끝에서 들르는 머신을 들르는 차례대로 적는다. 한 끝의 이 목록이 **Visit Sequence** 다.

```yaml
Belt Line 2: { child: 2 to 3, parent: 1 to 2 }
```

The child 2 다음 The child 3 에서 싣고, The parent 1 다음 The parent 2 에서 집는다는 뜻이다. `to` 는 들르는 차례이지 사이의 번호가 아니다 — `1 to 3` 은 1 다음 3 이고, The child 2 는 들르지 않는다.

**정하는 것.** The parent 가 모두 쉬지 않고 돌도록(받아야 할 The Amount 를 다 받도록) The Belt Line 을 몇 개 두고, The Belt Line 마다 두 끝의 Visit Sequence 를 무엇으로 하나. 모든 The Belt Line 의 Visit Sequence 를 한꺼번에 정한 것 하나를 *경우* 라 한다.

**이 계획서의 보기.** The parent 2 대가 한 대에 16/s 를 받고, The child 3 대가 한 대에 12/s 까지 낸다. The Belt Line Cap 은 15/s. The parent 가 받는 합 32/s 를 15/s 씩 나르려면 The Belt Line 은 적어도 올림(32 ÷ 15) = 3 개다.

### 1.2 지킬 것 — The Rule

경우를 지우는 규칙을 **The Rule** 이라 부른다. 지금 있는 것은 셋으로 갈린다.

- **양.** *The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*.
- **들르는 차례.** 벨트가 먼저 들르는 머신의 인서터가 먼저 집고 먼저 싣는다(게임 사실). 그래서 어떤 머신을 *마지막으로 들르는* The Belt Line 에서는 그 머신의 인서터가 앞이 남긴 것만 주고받아 쉴 수 있고, 그 머신 뒤에도 들를 머신이 있는 The Belt Line 에서는 쉬지 않는다. 쉬지 않는 인서터가 한 머신에 둘이면 나머지를 둘이 어떻게 나눌지를 벨트가 정하지 못한다 — 이 프로젝트는 그 나눔을 인서터끼리 정하게 두지 않는다. 그래서 셋을 둔다.
  - The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다.
  - The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다.
  - The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.
- **임시로 거는 것(The Interim Rule).** 게임 사실도 앱의 목적도 아니지만, 지금 아는 셈 가운데 가장 나아간 것이라 건다. 화면에서 켜고 끈다.
  - *이어진 번호* — 한 끝이 들르는 머신 번호가 건너뛰지 않는다.
  - *두 끝에서 같은 차례* — 두 끝 모두에서, 뒤 자리의 The Belt Line 은 바로 앞 자리가 들른 가장 아래 머신보다 위의 머신을 들르지 않는다.
  - *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* — 한 머신을 여러 The Belt Line 이 들르면, 그 The Belt Line 들의 자리 번호가 이어진다.

The Rule 은 개발하면서 는다.

### 1.3 하나씩 지어 보지 않는 까닭

보기에서 한 자리에 올 수 있는 The Belt Line 은 The child 쪽 Visit Sequence 11 가지 × The parent 쪽 4 가지 = 44 가지이고, 세 자리면 경우가 44³ = 85,184 개다. 머신이 양쪽에 넷씩이면 한 자리에 26 × 26 = 676 가지, 네 자리면 2 천억 개가 넘는다. 경우를 하나씩 만들어 The Rule 마다 따지면 머신이 조금만 늘어도 끝나지 않는다.

### 1.4 늘어놓지 않고 세는 법 — The State

The Belt Line 1 자리에 올 수 있는 것을 모두 놓고, 2 자리 · 3 자리를 차례로 붙이며 센다. 자리 차례는 세는 차례일 뿐이다 — 경우는 모든 자리를 한꺼번에 정한 것이고, 세는 동안 아무것도 고르지 않고 The Rule 을 어긴 것만 지운다.

k 자리까지 채운 것을 하나하나 들고 가지 않는다. 켠 The Rule 들이 *앞으로 판정하려고 알아야 하는 것* 만 남기고, 남긴 것이 같은 것끼리 하나로 묶어 *몇 가지가 들었나* 만 든다. 남긴 것이 **The State** 다. The State 는 기억하는 것 여럿으로 되고, 그 하나하나를 **Field** 라 부른다(표로 그리면 열 하나 — Field 이름은 늘 영어).

보기 — 1 자리에 `{ child: 1 to 2, parent: 1 }` 을 놓은 것과 `{ child: 1 to 3, parent: 1 }` 을 놓은 것. *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* 가 앞으로 판정하려고 알아야 하는 것은 *마지막으로 들르지 않는 The Belt Line 이 이미 있는 The child 는 어느 것인가* 뿐이고, 둘 다 The child 1 이다. 그래서 이 The Rule 만 켜면 둘은 같은 The State 다 — 뒤 자리에 무엇을 붙이든 판정이 같다. 다른 The Rule 도 켜면 기억할 것이 늘어 둘이 갈릴 수 있다(§2.5).

끝에는 모든 The Rule 을 지키는 경우 하나를 꺼내 다음 단계(벨트를 실제 칸에 놓는 일)로 넘긴다. 끝까지 갈 수 있다고 셈이 말한 The State 만 따라 꺼내므로, 꺼낸 뒤에 되나를 보지 않는다. 이 방식을 이 저장소는 **제약 전파** 라 부른다 — 경우를 늘어놓지 않고, The Rule 마다 그 The Rule 이 읽는 정보가 처음 다 갖춰지는 자리에서 어기는 것을 한꺼번에 지운다([정의 3판](../split-belt-문제와-도달-가능-영역-배열-문제-정리/split-belt-문제와-도달-가능-영역-배열-문제-정리-3판.md) §2.1).

예외 하나 — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 The Belt Line 마다 The Amount 를 어떻게 나누나를 읽어 The State 로 세지 못한다. 꺼낸 하나에 부등식으로 확인한다.

## 2. 푸는 문제 — The State 를 설명하는 글이 막혀 있다

물음의 사슬 — The State 가 기억하는 것을 글은 무엇으로 가리키나(2.1) → 그래서 글이 어떻게 짜였나(2.2) → The Rule 이 늘면 무슨 일이 생기나(2.3) → The Rule 과 기억하는 것은 맞물리나(2.4) → 오늘 이미 어디서 보이나(2.5).

**한 문장으로.** The State 가 기억하는 것(Field)에 이름이 없어서 글이 The Rule 을 단위로 짜였고, The Rule 이 늘수록 같은 문장 · 같은 표가 되풀이되며, 읽는 사람이 *지금 The State 가 무엇을 기억하나* 에 한 곳에서 답을 얻지 못한다.

### 2.1 기억하는 것에 이름이 없다

1판은 Field 를 가리킬 때 그 Field 를 읽는 The Rule 의 문장을 쓴다. Field 를 나란히 둔 표의 머리 칸 하나가 *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다 가 기억하는 값* 이다. 1판에서 The Small Share Rule 의 세 문장이 저마다 11 ~ 13 번, 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 늘어놓은 괄호가 8 번 나온다(2026-11-23 셈). The Small Share Rule 을 늘 문장으로 쓰는 규칙(사용자 2026-11-20)이 문제인 것이 아니다 — 표의 열에 든 것은 The Rule 이 아니라 그 The Rule 이 기억하는 것이라, The Rule 의 문장이 그 자리에 올 까닭이 없다.

이름이 없었던 까닭은 셋이 겹친 것이다(2026-11-23 사용자 물음에 답한 것).

1. **Field 는 The Rule 을 거쳐서만 정의됐다.** 용어 사전의 The State 정의가 *그 The Rule 이 판정하려면 알아야 하는 것 — 그것이 그 The Rule 의 Field 다* 이다. The Rule 의 문장이 먼저 정해졌고(2026-11-19 ~ 20), The State 는 그것을 셀 수단으로 뒤에 들어왔다.
2. **다른 길이 쓰는 법에 막혀 있었다.** 코드의 이름(`nlC` · `cMax` …)은 기호라 쓰지 않고, AI 가 이름을 지으면 합의 전 새 용어다. 남은 길이 The Rule 을 가리키는 것이었다.
3. **뼈대가 빈자리를 끝까지 드러내지 않았다.** 절마다 The Rule 하나만 켜면 기억하는 것이 하나뿐이라 절 제목으로 충분했다. Field 여럿을 한 표에 나란히 두는 합치는 절에서 처음으로 서로 가를 이름이 필요해졌다.

### 2.2 그래서 The Rule 이 뼈대가 됐다

1판은 The Rule 하나에 절 하나로 짰다 — 절마다 The Rule 하나만 켜고 그 The Rule 이 무엇을 기억하나 · 같은 The State 면 왜 판정이 같나 · 보기를 적고, 끝 절에서 합친다. 처음 배우는 차례로는 맞는다. 절마다 기억하는 것의 새 꼴이 하나씩 나오기 때문이다 — 머신마다 있나 없나 · 바로 앞 자리의 것 · 지금까지의 모음 · The Parent-Child Pair(§3.3)마다 센 수 · 셀 수 없음.

### 2.3 The Rule 이 늘면

- **이미 있는 꼴을 쓰는 새 The Rule 은 배우는 차례에 자리가 없다.** 절을 하나 더 두면 같은 설명이 되풀이되고(1판에 이미 하나 있다 — The child 쪽을 다룬 절은 The parent 쪽을 다룬 절을 머신 셋으로 되풀이한 것이다), 두지 않으면 그 The Rule 을 적을 곳이 없다.
- **고칠 곳이 흩어진다.** The Rule 하나를 더하면 1판에서 새 절 하나 · 처음의 표 둘 · 합치는 절의 표 셋 · 구현 위치 절 · 시험을 고친다.
- **이름이 없어 합친 표마다 문장이 는다**(2.1).
- **The Rule 이 아닌 생각은 절이 없다.** *같은 The State 의 뜻은 켠 The Rule 에 매인다*(2.5)가 그렇다 — 1판은 이것을 합치는 절의 한 문장에만 적었다.

### 2.4 The Rule 과 기억하는 것은 하나씩 맞지 않는다

용어 사전은 *Field 는 켠 The Rule 마다 하나* 라 정의한다(2026-11-20). 코드(`make/state.ts`)를 보면 맞지 않는다.

| The Rule | 기억하는 것 | 코드 |
|---|---|---|
| *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* | 같은 물음 하나 — 머신마다 *마지막으로 들르지 않는 The Belt Line 이 이미 있나* — 를 앞의 것은 The child 쪽, 뒤의 것은 The parent 쪽에 묻는다 | `nlC` · `nlP` |
| 두 끝에서 같은 차례 | 바로 앞 자리가 들른 가장 아래 머신 — 끝마다 | `cMax` · `pMax` |
| 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 | 셋 — 바로 앞 자리가 들른 머신 · 지금까지 들른 머신 · 둘 다 들린 위아래 이웃 — 끝마다 | `prevC` · `prevP` · `seenC` · `seenP` · `pairC` · `pairP` |
| 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) | 셋을 셋이 함께 쓴다 — The Parent-Child Pair 마다 센 수 하나 · *있었나* 둘 | `m` · `f1` · `f2` |
| *이어진 번호* · 받은 값만 읽는 둘 | 없음 — Visit Sequence 하나나 받은 값만 읽어 처음에 판정한다 | — |
| *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* | 없음 — 셀 수 없다 | — |

The Rule 둘이 물음 하나를 나눠 쓰고, The Rule 하나가 물음 셋을 쓰고, The Rule 셋이 물음 셋을 함께 쓴다. 그래서 이름보다 먼저 *무엇에 이름을 붙이나* — Field 의 단위 — 를 정해야 한다(§3.3).

### 2.5 오늘 이미 보이는 것

- **사용자가 1판을 읽으며 물은 넷**(2026-11-21 ~ 23) — The Parent-Child Pair 가 왜 생기나 · 자리 표가 The Belt Line 수를 1 에서 시작한 것처럼 보인다 · 같은 The State 에 든 둘은 얼마나 같나 · `1 to 3` 에서 The child 2 는 왜 *들르지만 마지막으로 들르지 않는 The child* 가 아닌가. 넷 다 *정의는 있는데 쓰는 자리에 없다* 꼴이다. 뼈대가 The Rule 마다라, 같은 정의를 쓰는 절이 The Rule 수만큼 생긴다.
- **같은 The State 의 뜻은 켠 The Rule 에 매인다.** 1 자리에 `{ child: 1 to 2, parent: 1 }` 과 `{ child: 1 to 3, parent: 1 }` 을 두고 2 · 3 자리에 올 수 있는 1,936 가지를 다 붙이면, 둘의 판정이 갈린 것이 *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* 만 켜면 0 · *두 끝에서 같은 차례* 만 켜면 42 · *한 머신을 나눠 갖는 …* 만 켜면 360 · 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) 만 켜면 224 · 다 켜면 10 이다(`state.ts` 를 그대로 돌린 스크래치 셈 · 2026-11-23). 1판은 절마다 The Rule 하나만 켜고 *같은 The State 다* 라고 말해, 읽는 사람이 이 매임을 볼 곳이 없다.
- **`to` 의 뜻이 기록 안에서 바뀌었다.** 2026-11-12 줄 표 결정 기록은 *처음과 끝 — 사이의 머신까지 정해진다* 이고, 2026-11-20 부터의 용어 사전은 *들르는 머신을 차례대로 다 적는다 — `1 to 3` 은 2 를 들르지 않는다* 다. *이어진 번호* 를 끌 수 있게 되며 건너뛰는 Visit Sequence 가 생긴 것이 까닭으로 보인다 *(AI 추정 — 바꾼다고 적은 문장은 못 찾았다)*. 1판은 *이어진 번호* 를 끈 보기를 써서, 옛 뜻으로 읽으면 틀리는 Visit Sequence 가 표마다 나온다.
- **같은 사실이 세 곳에 있다.** The Rule 마다 무엇을 기억하나가 용어 사전 §3 의 표 · 1판 · `state.ts` 머리 주석에 있고, 보기도 둘이다(사전 The parent 3 대 × 12/s · 1판 The parent 2 대 × 16/s). The Rule 이 늘면 세 곳을 함께 고쳐야 한다([docs/CLAUDE.md](../../docs/CLAUDE.md) Q4).
- **세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*) 의 절이 문서의 4 분의 1 이 넘는다**(1판 38,758 자 가운데 10,295 자). 그 앞부분(모르는 수를 둔다 · 식으로 쓴다 · 해가 있나를 묻는다)은 [[선형-계획]] §3 과 같은 사실을 다른 보기로 적은 것이다(§9 의 정할 것 3).

## 3. 어떻게 푸나

### 3.1 1판을 두고 2판을 새로 쓴다 (정함 2026-11-23)

문제가 문장이 아니라 뼈대에 있다. 제자리에서 고치면 절 · 번호 · 수가 한꺼번에 바뀌는 동안 문서가 반쯤 옛 꼴로 남는다. 1판은 수가 시험(`make.test.ts`)에 묶여 있어 2판을 쓰는 동안 잣대로 쓸 수 있다.

### 3.2 뼈대를 기억하는 것의 꼴로 (정함 2026-11-23)

절은 *기억하는 것의 꼴* 하나씩이고, 그 꼴을 쓰는 The Rule 은 절 안의 행이다. 2.1 ~ 2.5 의 뿌리가 *The Rule 이 뼈대다* 하나라서다. 꼴은 The Rule 보다 천천히 는다.

> **초안을 쓰며 꼴을 다시 갈랐다(Step 2 · 2026-11-24).** 처음에는 1판의 절을 따라 *머신마다 있나 없나 · 바로 앞 자리의 것 · 지금까지의 모음* 으로 갈랐다. 그런데 꼴을 나누는 까닭은 *판정이 같은 근거를 꼴마다 한 번 적는다* 이고, 근거는 *새 값이 무엇에서 정해지나* 에 달려 있다. `Non-Last Visited Machines` 는 `Visited Machines` 와 같이 옛 값에 새 자리의 것을 더해 가므로 근거가 같다. 그래서 아래 셋으로 다시 갈랐다.

| 꼴 (임시제목) | 새 값이 무엇에서 정해지나 | Field |
|---|---|---|
| 지금까지 쌓인 모음 | 옛 값과 새 자리 — 옛 값에 새 자리의 것을 더한다 | `Non-Last Visited Machines` · `Visited Machines` · `Both-Visited Neighbors` |
| 바로 앞 자리의 것 | 새 자리만 — 옛 값은 버린다 | `Previous Bottom Machine` · `Previous Machines` |
| The Parent-Child Pair 마다 센 수 | 옛 값과 새 자리 — 맞으면 1 을 더하고 판정이 더 바뀌지 않는 수에서 멈춘다 | `Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load` |
| 셀 수 없는 것 | — | 없음 |

### 3.3 기억하는 것마다 이름 — Field 여덟 (정함 2026-11-24)

- **The Parent-Child Pair**(사용자 확정 — 옛 짝(임시용어)). The parent 를 하나 이상, The child 를 0 개 이상 고른 것. 정의는 [용어 사전](../../docs/auto-layout/lineTable/lineTable-용어사전.md) §3.
- **단위 — 기억하는 것마다 하나, 끝(The child 쪽 · The parent 쪽)은 가르지 않는다 → 여덟.** 2판은 읽는 글이라 판정 문장이 Field 마다 한 번이게 했다. 코드는 셈하는 꼴로 끝마다 값을 따로 둔다(열셋) — §3.5 로 둘이 규칙과 맞는다. 늘어놓았던 다른 단위 둘(The Rule 마다 다섯 · 코드의 값마다 열셋)은 판정 문장을 값 안에서 다시 가르거나 끝마다 두 번 써야 했다.
- **정의를 고쳤다** — 용어 사전 §3 의 The State: *Field 는 켠 The Rule 마다 하나* → *Field 는 기억하는 것마다 하나 — 켠 The Rule 이 그것을 읽으면 든다*.
- **이름 여덟** — `Non-Last Visited Machines` · `Previous Bottom Machine` · `Previous Machines` · `Visited Machines` · `Both-Visited Neighbors` · `Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load`. 묻는 것 · 값 · 읽는 The Rule · 코드는 [2판](../../docs/auto-layout/lineTable/The-State.md) §9.1 한 곳에 있다(용어 사전 §3 의 표에는 이름만 더했다 — Step 3 에서 2판으로 옮긴다).
- **이름을 정하며 걸린 것.** `Parent-Child Pair Line Count` 는 *Line Count* 만으로 경우마다 정해 두는 The Belt Line 수와 갈리지 않아 무엇의 수인지를 앞에 붙였다. `Forced Zero Pick` · `Forced Zero Load` 는 이름에 Pair 가 없어 그대로다. `Both-Visited Neighbors` 의 다른 후보 `Covered Neighbor Pairs` 는 The Parent-Child Pair 와 낱말이 겹쳐 버렸다.

### 3.4 이름이 쓰이는 보기

2026-11-23 대화에서 보인 보기는 2판 초안 §7(The Rule 을 다 켜고 한 경우를 자리마다 Field 여덟으로 따라간다)과 §6.3 단계 5(`Forced Zero Pick` · `Forced Zero Load` 의 따로 둔 보기)에 들어갔다. 수는 `make.test.ts` 가 잰다.

### 3.5 표의 꼴은 목적이 정한다 (정함 2026-11-24)

사용자 제안 *"SQL 을 하려는게 아니니까, 모든 The table 들은 목적(사용자가 보기쉽게 or 계산용)에 따라 자유로운 형태를 가져도 좋다"* 에 AI 가 찬성하고, 제약 전파가 요구하는 셋 — 이름 하나에 뜻 하나 · 표마다 정의(목적 · 행 하나 · Field) · 셈한 값은 읽는 것과 셈하는 법을 적는다 — 은 남겼다. 정규화에서만 나온 규칙(값 하나는 목록이 아니다 · 행마다 Field 마다 값 하나 · Field 수가 The Belt Line 수를 따라 늘지 않는다 · 쿼리로 나오는 Field 를 두지 않는다 · 정규화한 것만 The Table · 가독성 표는 The Table 이 아니다)은 거뒀다. 까닭 · 대가 · 범위의 전문은 용어 사전 §1.5 *표의 꼴은 목적이 정한다* 에 있고, 줄 표 결정 기록 2026-11-24 행에 남겼다. 이 계획에서 바뀐 것 — §3.3 의 단위가 규칙과 맞고, 기다리던 *The State 를 담는 Result Table 의 꼴* 이 없어졌다.

## 4. 2판의 차례 — 1판 없이 읽힌다

절마다 *물음 · 앞에서 받는 것 · 다음에 넘기는 것* 을 머리에 둔다. 읽는 사람은 팩토리오만 안다. 꼴의 이름이 정해지지 않은 절 제목은 *(임시제목)* 이다. 초안은 이 차례로 썼다.

| 절 | 물음 | 앞에서 받는 것 | 다음에 넘기는 것 |
|---|---|---|---|
| 0 출발점과 도착점 | 이 문서를 읽으면 무엇에 답하나 | 팩토리오 | 물음 넷 · 한 줄 요약 |
| 1 짓는 것 | 무엇을 정하나 | 팩토리오 | The child · The parent · The Belt Line · 들른다 · The Amount · The Belt Line Cap · Visit Sequence(들르는 머신 · 들르지 않는 머신 · 마지막 머신의 표) · 경우 |
| 2 보기와 The Belt Line 수 | 어떤 값으로, 몇 개의 The Belt Line 으로 세나 | 1 | 보기의 값 · 올림(32 ÷ 15) = 3 · 44 가지 · 85,184 개 |
| 3 The Rule | 무엇이 경우를 지우나 | 2 | The Rule 목록(문장은 여기서 한 번) · 읽는 것에 따라 넷 · 판정하는 때 |
| 4 The State | 늘어놓지 않고 어떻게 세나 | 3 | 자리를 붙이며 센다 · The State 와 Field · 앞에서부터 센 수 · 같은 The State 의 뜻은 켠 The Rule 에 매인다(잰 수의 표) |
| 5 기억이 맞는지 보는 법 | 어떤 것을 기억해야 셈이 맞나 | 4 | 물음 넷 — 무엇을 기억하나 · 판정이 같은 근거(꼴마다 한 번) · 버린 차이 · 보기 |
| 6 기억하는 것 — Field 여덟 | Field 마다 무엇을 묻고 누가 읽고 왜 판정이 같나 | 3 · 5 | 6.1 지금까지 쌓인 모음 · 6.2 바로 앞 자리의 것(곁 사실 — *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 은 더 지우지 않는다) · 6.3 The Parent-Child Pair 마다 센 수(여덟 단계 · 따로 둔 보기) · 6.4 셀 수 없는 것 |
| 7 한 경우를 끝까지 | The Rule 을 다 켜면 Field 여덟이 함께 어떻게 움직이나 | 6 | 자리마다의 Field 값 · 어기는 자리를 Field 이름으로 말하는 법 · `Parent-Child Pair Line Count` 15 개 |
| 8 답 하나를 꺼낸다 | 다 지키는 하나를 어떻게 얻나 | 4 · 6 | 합치기 · 뒤에서부터 센 수 · 먼저 고르지 않는다 · 꺼낸 하나에 확인 |
| 9 Field 목록과 고치는 곳 | 새 The Rule 을 어디에 적고 무엇을 고치나 | 6 | Field 목록 한 곳(코드의 값과 잇는다) · 고칠 곳 · 구현 위치 |
| 10 함정 | 어디서 잘못 읽기 쉬운가 | 전부 | `to` 의 뜻 · 같은 The State 의 매임 · Field 와 코드의 값 |

## 5. 안 푸는 것

- **The Rule 을 더하거나 바꾸지 않는다.** 2판은 지금 있는 The Rule 만 적는다. §10 의 곁 발견도 적기만 한다.
- **1판을 고치지 않는다**(사용자 2026-11-23). 2판이 1판 자리에 들 때 1판은 지운다(git 에 남는다).
- **코드를 고치지 않는다** — 시험(`make.test.ts`)에 2판의 새 수를 더하는 것만 한다. `state.ts` 머리의 옛 말(*The parent 무리 S* · *표시 둘* · *The Amount 를 읽는 The Rule 셋* · *Field 는 켠 The Rule 마다 하나*)을 고칠지는 따로 기다리는 결정이다.
- ***The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 The State 로 세는 길을 찾지 않는다.**
- **이름을 이 계획이 정하지 않는다.** 정하지 않은 것(꼴의 이름 · 단계 제목)은 2판에서도 *(임시제목)* 으로 둔다. 정한 이름은 그때 용어 사전에 올린다.
- **Visit Sequence 의 적는 꼴과 보기를 바꾸지 않는다.**

## 6. 열리는 문

- The Rule 하나를 더할 때 고칠 곳이 2판 §9.2 에 적혀 있다 — 대개 Field 목록의 한 칸이나 한 행과 시험 하나, 꼴이 새로울 때만 절 하나. [한-자식-부모-여럿](../한-자식-부모-여럿/CLAUDE.md) 계획이 The Rule · The State 를 넓힐 때 이 자리에 붙는다.
- 정한 Field 이름은 코드의 값 이름을 고칠 때 그대로 쓸 수 있다(코드를 고치는 일은 이 계획 밖이다).

## 7. 끝났다고 알 길

1. **읽힘.** §2.5 의 네 물음마다, 2판에서 그 물음이 생기는 자리를 대면 거기 답이 있다 — The Parent-Child Pair 가 왜 생기나(초안 §6.3 단계 4) · 자리 표의 행(§2 끝 문단) · 같은 The State 에 든 둘은 얼마나 같나(§4.3) · `1 to 3` 의 The child 2(§1.3 의 표 · §6.1 의 표 아래). 사용자가 읽고 같은 꼴의 물음이 다시 나오면 그 자리를 고친다.
2. **늘어남.** 2판 §9.2 대로, 이미 있는 The Rule 하나(*The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다*)를 2판에서 빼고 다시 적어 본다. 그 목록 밖을 고쳐야 하면 뼈대가 아직 The Rule 에 매여 있다. *(AI 2026-11-24 — 초안에서 해 보면 §3.1 의 문장 한 행 · §3.2 의 한 칸 · §6 의 꼴 표 한 칸 · §6.1 `Non-Last Visited Machines` 의 *읽는 The Rule* · §9.1 의 한 칸이다. 그 밖에 §4.3 · §8.1 의 표에 이 The Rule 을 켠 행이 있다 — 보기의 표라 §9.2 에 *그 The Rule 을 켠 보기의 표* 를 더할지 사용자가 읽을 때 본다.)*
3. **수.** 2판의 수는 모두 `make.test.ts` 가 잰다 — 1판에 없던 수(§4.3 의 갈린 수 · §6.1 두 끝 · §6.2 곁 사실 · §7)는 2026-11-24 에 더했다.
4. **한 곳.** The Rule 마다 무엇을 기억하나가 2판 §9.1 한 곳에 있고, 용어 사전 §3 은 그곳을 가리킨다(Step 3).

## 8. 단계

계획은 다음 한 단계만 확정한다(tempPlanDocs 규칙). Step 3 은 방향이다.

### Step 0 — 이 계획을 정한다 ✅ (2026-11-23)

### Step 1 — 단위 · 이름 · 2판의 차례를 굳힌다 ✅ (2026-11-24)

The Parent-Child Pair · 이름 여덟 · 단위(끝을 가르지 않는다) · 표의 꼴 규칙(§3.5) · 2판의 차례(§4). 꼴의 이름과 단계 제목은 *(임시제목)* 으로 둔다.

### Step 2 — 2판 본문 ✅ (2026-11-24)

- **한 것(2026-11-24).** [2판](../../docs/auto-layout/lineTable/The-State.md) 를 §4 의 차례로 다 썼다. 1판에 없던 수를 `make.test.ts` 에 더했다. 꼴을 다시 갈랐다(§3.2 의 상자).
- **남은 것 없음.** 끝났다고 알 길 2(§7)에서 나온 *보기의 표* 는 2판 §9.2 의 여섯째로 더했다. 사용자가 읽고 나오는 것은 2판(docs)을 바로 고친다.
- **전제.** 1판의 수가 코드와 같다 — 근거: `make.test.ts` 머리 *끝의 describe 는 docs/auto-layout/lineTable/The-State.md 의 보기 … 에서 문서가 적은 수를 잰다*.
- **불변.** 1판 · 코드(시험 밖)를 고치지 않는다.
- **관문.** 사용자가 초안을 받으면 Step 3 이 열린다.

### Step 3 — 바꿔 넣기 ✅ (2026-11-24 — 폴더 지우기만 남음)

> **착수해 보니 1판이 git 에 없었다.** 계획은 *1판은 git 기록에만 있다* 를 전제했는데, 1판의 2026-11-21 ~ 22 고친 것과 이 폴더 전체가 커밋되지 않았다. 그래서 1판을 이 폴더의 `1판.md` 로 남기고, 폴더는 사용자가 커밋한 뒤 지운다. 했던 일 — 인용을 셌다(`rg -F "The-State"`) · 2판을 넣었다 · 용어 사전 §2 · §3 의 [[The-State]] 절 번호와 §3 의 표 · 보기를 고쳤다 · `make.test.ts` 시험 이름 · README · `src/autoLayout/CLAUDE.md` · 줄 표 결정 기록 한 행.

(아래는 처음 적은 방향이다.)

인용을 먼저 센다(`rg -F "The-State"` — docs/CLAUDE.md). 초안을 `docs/auto-layout/lineTable/The-State.md` 자리에 넣고(맨 위 *초안* 줄을 지운다) 1판은 지운다. 용어 사전 §3 의 *지금 The Rule 들이 기억하는 값* 표와 그 보기는 2판 §9.1 로 옮기고 사전에는 뜻과 링크만 남긴다(Q4). 용어 사전 §2 · §3 이 [[The-State]] 의 절 번호(§4 · §5 · §8 · §10)를 가리키는 곳 · `make.test.ts` 시험 이름의 절 번호 · README 의 줄 · 줄 표 결정 기록 한 행을 맞추고 이 폴더를 지운다.

## 9. 정할 것

1. ~~뼈대를 기억하는 것의 꼴로 짜나~~ — **짠다**(사용자 2026-11-23).
2. ~~Field 에 이름을 두나~~ — **둔다**(사용자 2026-11-23).
3. ~~1판 §8 의 단계 1 ~ 3 과 [[선형-계획]] §3 이 같은 사실이다~~ — **단계는 여덟 그대로 두고, 1 ~ 3 은 이 보기의 경우와 식만 짧게 적고 일반 꼴은 선형-계획 §3 을 가리킨다**(AI 가 정함 2026-11-24 — 사용자 *"계획을 진행해주시고"*). 까닭: 2026-11-21 의 *여덟 단계를 자세히* 와 2026-11-24 의 *1판 없이 · 팩토리오만 아는 사람이* 는 둘 다 *다른 문서로 건너가지 않고 따라온다* 를 바란다. 1 ~ 3 에 이 보기의 식(표 하나)이 있으면 건너가지 않아도 따라오고, 일반 꼴과 푸는 법은 선형-계획 한 곳에 남는다(Q4). 맞서던 것(자세히)은 The State 의 일인 단계 4 ~ 8 이 그대로 자세해서 풀린다 — 사용자가 읽고 뒤집을 수 있다.
4. ~~Field 의 단위와 이름~~ — **기억하는 것마다 하나 · 끝은 가르지 않는다 · 여덟**(사용자 2026-11-24).
5. ~~표의 꼴 규칙~~ — **목적이 정한다 · 셋은 남긴다**(사용자 2026-11-24).

2판을 이 폴더에서 쓰고 다 쓰면 바꿔 넣는 것(Step 2 · 3)은 묻지 않고 정했다 — docs 에 `The-State-2판.md` 를 나란히 두면 같은 사실이 두 곳에 생기고(Q4), 계획서가 아닌 글이 *현재* 둘이 된다(tempPlanDocs 규칙).

## 10. 곁 발견 — *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 는 더 지우는 것이 없다

*(AI — 증명과 셈 · 2026-11-23)* 2판 초안 §6.2 끝의 *곁 사실* 에 적었고 `make.test.ts` 가 잰다 — *두 끝에서 같은 차례* 만 켠 수와 둘을 함께 켠 수가 같고(44 · 210 · 580), 함께 켜면 The State 만 6 가지에서 90 가지로 갈린다. The Rule 을 바꾸는 것은 이 계획 밖이다.
