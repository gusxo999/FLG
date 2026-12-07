---
tags: [auto-layout]
education: education/auto-layout/lineTable/The-Forgetting-교육.md
---

> **부모 문서:** [[lineTable-용어사전]] — 이 문서가 쓰는 말의 정의.
> **앞 문서:** [[The-State]] — The State 는 앞으로 판정하려고 알아야 하는 것만 든다(§4.3 · §6) · 가장 작은 기억(§5.2) · Unit 을 볼 때 판정하는 것 · 남은 합(§7). 이 문서는 그것을 안다고 놓는다.
> **짝 문서:** [[The-Region-Building]] — 영역을 어떻게 짓고 적나에서 헛일을 덜어 낸다. 이 문서는 The State 가 무엇을 기억하나에서 덜어 낸다.
> **코드:** [machine.ts](../../../src/autoLayout/lineTable/ruler/machine.ts) 의 `machineCtx` · `view`(`feasOnlyAt`)
> **상태(2026-12-07):** 앱은 이 문서의 셈을 부르지 않는다 — 경우의 수 식 초안 1 의 뼈대([make/build.ts](../../../src/autoLayout/lineTable/make/build.ts) 의 `makeItemLink`)로 바꿨고, 이 셈은 시험 전용 잣대 `lineTable/ruler/` 로 옮겼다(식의 값을 대조하는 시험 · 배열 시험만 부른다). 셈과 수는 그대로라 이 문서는 잣대의 설명으로 읽는다. 왜 바꿨나는 `tempPlanDocs/경우의-수-식/CLAUDE.md` 의 2026-12-07 결정.

# The Forgetting(임시제목) — 뒤의 판정이 가르지 않는 차이를 The State 에서 잊는다

> **이 문서를 읽어야 하는 때**
> - 처음 알고 싶을 때 → [[The-Forgetting-교육]](교육용 — 팩토리오를 몰라도 읽힌다)
> - 마지막 Unit 바로 앞의 The State 에 왜 영역이 없나 → §2
> - `machine.ts` 의 `feasOnlyAt` 을 고치거나, The Small Share Rule 3 을 다시 켤 때 → §2
> - The State 수가 가장 작은 기억보다 몇 배인 까닭과, 줄이는 길을 찾을 때 → §1 · §3
> - 앱의 기본 큰 판이 왜 아직 오래 걸리나 → §4

**판.** 2026-11-27 처음 씀. 이름 *The Forgetting* 은 임시제목이다 — 용어 선정이 필요하다. 짝 문서와 함께 *남은 경우의 수와 꺼낸 답을 바꾸지 않고 결과에 쓰이지 않는 일을 덜어 낸다*(대화에서 *헛일 덜기* 로 불렀다 — 임시).

## 0. 출발점과 도착점

- **읽는 사람이 아는 것.** [[The-State]] — The State 는 `Visit Status` · `Previous Machine Visitors` · `Amount Region` 을 든다. 들르는 상태가 같아도 영역이 다르면 다른 The State 다. *가장 작은 기억* 은 같은 Unit 까지 본 것 가운데 뒤에 무엇을 보아도 판정이 같은 것끼리 묶은 수로, 어떤 Field 로도 그보다 작게 묶을 수 없다(§5.2).
- **다 읽으면 답할 물음.** (1) 지은 The State 가 가장 작은 기억의 몇 배이고, 그 차이는 무엇인가(§1). (2) 어디서는 영역을 확실히 잊어도 되고, 왜인가(§2). (3) 나머지에서 잊는 길은 무엇을 시험했고 왜 안 됐나(§3). (4) 그래서 남은 시간은 어디서 오나(§4).
- **한 줄 요약.** 마지막 Unit 바로 앞에서는 영역 대신 *해가 있다* 만 남긴다 — 마지막 Unit 의 판정은 들르는 상태와 영역이 비어 있지 않음만 읽기 때문이다(The Small Share Rule 3 을 끈 때). 그 밖에서 뒤가 가르지 않는 차이를 영역을 짓지 않고 아는 길은 아직 모른다.

## 1. 지은 The State 와 가장 작은 기억

- **물음.** The State 는 정말 앞으로 판정하려고 알아야 하는 것만 드나?
- **앞에서 받는 것.** [[The-State]] §5.2 — 가장 작은 기억의 정의와 잰 수.
- **다음에 넘기는 것.** 차이의 크기 · 그것이 *같은 영역을 다르게 적은 것* 이 아니라는 확인.

가장 작은 기억은 뒤에서부터 묶어 센다 — 마지막 Unit 뒤의 The State 는 모두 하나로 보고, 그 앞 Unit 의 The State 는 *다음 Unit 에 올 수 있는 값마다 닿는 묶음* 이 같으면 하나로 본다.

*느린 판* — The parent 2 대 × 12/s · The child 3 대 × 9/s · The Belt Line Cap 7.5/s · The Belt Line 넷 · The Interim Rule 끔. Result Table : The Remaining Count Table 의 두 행을 Unit 마다 쟀다(§2 를 들이기 전).

| 행 | 본 Unit → | The child 1 | The child 2 | The child 3 | The parent 1 |
|---|---|---|---|---|---|
| 9 *The child 한 대는 낼 수 있는 The Amount 까지* | 지은 The State | 188 | **2,364** | 246 | **3,394** |
| | 가장 작은 기억 | 170 | **278** | 42 | **70** |
| 10 *The Belt Line 하나는 The Belt Line Cap 까지* | 지은 The State | 188 | 1,589 | 15 | 919 |
| | 가장 작은 기억 | 120 | 94 | 7 | 54 |

이 차이는 같은 영역을 다르게 적어서가 아니다 — 9 행의 The State 는 들르는 상태가 같은 것끼리 영역을 열림 · 닫힘까지 견주어도 모두 다르다(2,364 → 2,364). 영역은 정말 다른데 뒤의 판정이 그 차이를 읽지 않는다. 같은 영역을 다르게 적은 것은 [[The-Region-Building]] §4 가 묶는다.

## 2. 마지막 Unit 바로 앞 — 영역을 남기지 않는다

- **물음.** 어디서는 영역의 차이를 확실히 잊어도 되나?
- **앞에서 받는 것.** §1 · [[The-State]] §7(Unit 을 볼 때 판정하는 것 · 남은 합) · §8(합이 정해진 평면).
- **다음에 넘기는 것.** 마지막 Unit 바로 앞에서는 해가 있나만 남긴다는 것과 그 근거 · 잰 것.

**보기.** 느린 판에서 The parent 1 을 본 뒤 남은 Unit 은 The parent 2 하나다. 끝마다 모든 The Belt Line 이 끝나야 하니 The parent 2 는 아직 끝나지 않은 The Belt Line 을 모두 들르고 남은 양을 다 집는다. 그런데 The parent 1 을 본 뒤의 영역은 어느 점이든 *남은 양의 합 = 12*(남은 합)와 *끝나지 않은 The Belt Line 마다 남은 양 > 0* 을 이미 지킨다. 그러니 The parent 2 는 어느 점에서든 남은 양을 그대로 집으면 다 받는다 — 영역의 모양은 아무것도 가르지 않는다. 그래도 옛 셈은 이 Unit 뒤를 3,394 가지로 갈라 두었다(들르는 상태는 187 가지).

**일반 꼴 — 유도.**
1. 마지막 Unit 은 The parent N 이다(The parent 가 하나면 그것).
2. 그 Unit 에서 판정하는 것 가운데 *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *두 끝에서 같은 차례* · *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* · *끝마다 모든 The Belt Line 이 끝났다* · *아무도 들르지 않은 The parent 는 다 받지 못한다* 는 들르는 상태와 바로 앞 머신을 들른 The Belt Line 만 읽는다.
3. 양 — 마지막 The parent 는 끝나지 않은 The Belt Line 을 모두 들르고 남은 양을 다 집는다. 지킬 것은 *집은 합 = 한 대가 받는 양*(*The parent 는 모두 다 받는다*)과 *들르는 The Belt Line 마다 0 보다 많이* 둘이다.
4. 그 앞 영역의 점은 모두 이미 *끝나지 않은 The Belt Line 의 남은 양의 합 = 한 대분*(합이 정해진 평면 — [[The-State]] §7 · §8)과 *끝나지 않은 The Belt Line 마다 남은 양 > 0*(들르는 중이면 남은 양 > 0 · 아직 들르지 않았으면 실린 양 > 0 — 들르는 머신은 0 보다 많이 주고받는다)을 지킨다. 그래서 그 점마다 3 을 다 지킨다.
5. 그러니 영역이 비어 있지만 않으면 마지막 Unit 의 판정은 들르는 상태만으로 정해진다. *The parent 는 모두 다 받는다* 를 끈 행에서는 합의 조건이 없어 더 쉽다.
6. 그래서 그 앞 Unit(The parent N − 1 — The parent 가 하나면 마지막 The child)을 볼 때는 몫을 넣은 채로 *해가 있나* 만 보고(선형 계획 한 번), 영역은 비운다. 몫을 지우고 군더더기를 지우고 한 가지로 적는 일([[The-Region-Building]])이 그 Unit 에서 없어진다.

**하지 않는 때.** *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 켜면 마지막 The parent 가 몫끼리 견주어 영역의 모양을 읽는다 — 4 가 모자라 하지 않는다. 지금 앱의 기본은 이 The Rule 을 끈다(켜나는 따로 판단한다 · [[lineTable-용어사전]] *켜나*).

**잰 것.**
- **결과가 같다.** 무작위 판 40 개 × The Interim Rule 끔 · 켬 × 이 The Rule 끔 · 켬 × 양을 읽는 행 — 556 셈에서 끝까지 지키는 경우의 수와 꺼낸 답이 들이기 전 셈과 같았다. The State 수가 다른 자리는 *끝에서 첫째 Unit 뒤 · 이 The Rule 을 끈 셈* 뿐이었다(96 셈) — 이 걸음이 바꾸는 곳 그대로다.
- **The State 수.** 느린 판 9 행의 The parent 1 뒤가 3,394 → 187(들르는 상태의 가짓수). 이 문서의 보기 판([[The-State]] §7 의 표)은 The parent 1 뒤가 304 → 44 · 236 → 34.
- **시간.** 들이기 전 셈의 사본에 이 걸음만 켜서(양을 읽는 세 행의 합 · 다른 셈과 함께 돌아 대략) — 느린 판 78.8 → 5.9 초, 같은 판에서 The Belt Line Cap 만 15/s 인 판 348.0 → 6.7 초. The parent 가 둘이면 The parent 1 이 마지막 Unit 바로 앞이고, 그 Unit 이 가장 무거웠다([[The-Region-Building]] §1). The parent 가 셋 이상이면 더 앞의 Unit 은 그대로라 덜 빨라진다.

## 3. 그 밖에서 잊는 길 — 아직 모른다

- **물음.** The child 쪽 Unit 들에서 영역의 어떤 차이를 뒤가 가르지 않나? 그것을 영역을 짓지 않고 알 수 있나?
- **앞에서 받는 것.** §1 의 표(The child 2 뒤 2,364 대 278) · §2 의 유도의 꼴(남은 Unit 이 영역에서 무엇을 읽나를 따졌다).
- **다음에 넘기는 것.** 시험한 길과 왜 안 됐나 · 남은 후보.

**시험한 것 — 문턱 표지.** 영역 대신, 쓰는 축의 부분합(The Belt Line 몇 개의 양의 합)마다 영역 위의 가장 작고 큰 값이 문턱들 사이 어디에 놓이나(끝에 닿으면 열림 · 닫힘과 함께)로 The State 를 묶었다.
- 근거로 삼으려던 유도 — The Small Share Rule 3 을 끄면 영역은 g-폴리매트로이드다([[The-State]] §8). 뒤 Unit 들이 끝까지 지키나는 영역과 *뒤가 지킬 수 있는 곳* 이 만나나이고, 두 g-폴리매트로이드가 만나나는 부분합의 끝 값끼리의 견줌으로 정해진다(Frank 의 정리). 뒤가 지킬 수 있는 곳의 끝 값이 한 대의 양 · The Belt Line Cap 의 정수 배 합(k × 한 대가 받는 양 ± m × The Belt Line Cap ± i × 한 대가 내는 양)이면, 그 문턱들과의 견줌만 같으면 뒤가 같다.
- 결과 — 판 여섯(이 문서의 보기 · 느린 판 · 4 × 9 / 4 × 9 · U11 의 The Interim Rule 끔 · 6 × 6 과 8 × 6 의 앱 기본) × 양을 읽는 행 셋에서 **하나도 묶지 못했다.** 문턱을 켠 The Rule 의 수만으로, 한쪽 부호만으로 줄여도(판 셋) 그대로였다. 영역들의 부분합 끝 값이 문턱 사이에서도 서로 달랐다.
- 왜 안 됐나 — 뒤가 읽는 것은 부분합 하나하나가 아니라 그 묶음이다. 유도의 빈 곳도 그대로다 — *뒤가 지킬 수 있는 곳* 이 g-폴리매트로이드이고 끝 값이 저 꼴인지는 세우지 못했다.

**남은 후보(시험하지 않았다).**
- **끝까지 가려면 꼭 지켜야 하는 조건을 더 찾아 영역을 그 안으로 줄인다.** 남은 합이 그런 조건이다([[The-State]] §7) — 그 밖의 점은 어떤 뒤를 놓아도 끝까지 가지 못하니 지워도 셈이 같고, 그 밖에서만 다르던 The State 들이 하나가 된다.
- **남은 Unit 들이 읽는 것만으로 영역을 적는다.** §2 는 마지막 Unit 이 *비어 있지 않음* 만 읽는다는 것을 썼다. 더 앞의 Unit 에서 남은 Unit 들이 무엇을 읽나(남은 The child 가 더 실을 수 있는 양 · The parent 마다 집을 양)를 유도할 수 있으면, 그것으로 영역을 거칠게 적는다.
- 버린 것 — 지은 The State 들을 나중에 뒤가 같은 것끼리 묶기(가장 작은 기억을 세는 셈이 하는 일). 이미 지은 뒤라 셈 시간이 줄지 않는다.

**이 길이 얼마나 줄 수 있나.** The Interim Rule 을 끈 판은 크다(느린 판 9 행 8.5 배). 앱의 기본은 작다 — §4.

## 4. 남은 시간은 어디서 오나

- **물음.** 짝 문서와 §2 를 다 들인 뒤에도 오래 걸리는 판은 무엇이 크나?
- **앞에서 받는 것.** §1 · §3 · [[The-State]] §5.3 의 시간.
- **다음에 넘기는 것.** 남은 것의 정체 · 그것을 피하는 길(보류).

The State 가 가장 많은 행은 판마다 9 행 *The child 한 대는 낼 수 있는 The Amount 까지* 다. Result Table : The Remaining Count Table 은 행마다 셈을 다시 돌리고, 9 행은 The Belt Line Cap 을 넣기 전이라 영역이 크다.
- **앱의 기본 10 × 6 / 10 × 6 · The Belt Line 넷** — 9 행의 가장 많은 Unit 이 지은 2,988 대 가장 작은 기억 1,159(2.6 배). 마지막 행(Cap 까지)은 372 대 2 지만 이미 빠르다. 남은 시간은 대부분 헛일이 아니라 9 행이 묻는 것 자체의 크기다.
- **앱의 기본 12 × 6 / 12 × 6 · The Belt Line 다섯** — 138 초 가운데 9 행이 128 초, The State 30,495 가지(State Count Limit 50,000 의 6 할).
- **U11(The parent 3 × 15/s · The child 5 × 9/s) · The Belt Line 넷 · The Interim Rule 끔** — 9 행이 217 초 · 가장 많은 Unit 69,327 가지로 State Count Limit 을 넘는다. `countItemLink` 는 이 판에서 The Belt Line 셋에서 답해 넷까지 가지 않는다.

**피하는 길 — `Apply Order` 바꾸기(A · 보류).** 양을 읽는 셋 가운데 *The Belt Line 하나는 The Belt Line Cap 까지* 를 *The child 한 대는 낼 수 있는 The Amount 까지* 앞에 두면 9 행이 Cap 안에서 센다. 앱의 기본 12 × 6 / 12 × 6 에서 양을 읽는 세 행이 132.6 초 → **4.1 초**(가장 많은 The State 30,495 → 2,028 · 마지막 수 1,296 같음). 대가 — 9 · 10 행이 다른 물음이 되고, The Belt Line Cap 이 넉넉한 판에서는 Cap 이 영역을 줄여 주지 못해 덜 준다. 사용자가 보류했다(줄 표 결정 기록 2026-11-27).

## 5. 구현 위치

| 하는 일 | 파일 | 심볼 |
|---|---|---|
| 마지막 Unit 바로 앞의 Unit — 몫을 넣은 채로 해가 있나만, 영역은 비운다(§2) | [machine.ts](../../../src/autoLayout/lineTable/ruler/machine.ts) | `machineCtx` 의 `feasOnlyAt` · `view` |
| 시험 — 마지막 Unit 앞의 The State 는 영역이 비고 들르는 상태마다 하나 · The Small Share Rule 3 을 켜면 영역을 든다 | [ruler.test.ts](../../../src/autoLayout/lineTable/ruler/ruler.test.ts) | *§7 마지막 Unit 바로 앞* |

조사 스크립트(가장 작은 기억 · 문턱 표지는 그 뒤의 시험)는 커밋 `6fe3dcf` 의 `tempPlanDocs/헛일-덜기-기억/` · `헛일-덜기-영역-짓기/` 에 있다.

## 6. 함정

- **마지막 Unit 바로 앞의 The State 수는 들르는 상태의 가짓수다.** The Small Share Rule 3 을 켠 판은 영역을 들어 수가 크다 — 두 판의 The State 수를 견주지 않는다.
- **The State 수를 가장 작은 기억과 견줄 때 같은 셈인지 본다.** 가장 작은 기억은 행마다(켠 The Rule 마다) 다르다. 9 행의 수를 10 행의 수와 견주지 않는다.
- **같은 영역을 묶는 것과 뒤가 같은 것을 묶는 것은 다르다.** 앞의 것은 [[The-Region-Building]] §4 로 늘 맞고, 뒤의 것은 유도가 서야 한다 — 영역이 다른 The State 를 묶으면서 근거가 없으면 남은 경우의 수가 틀린다.
