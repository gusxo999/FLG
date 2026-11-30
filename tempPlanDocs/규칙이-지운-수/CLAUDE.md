> 상태: 완료 — 사용자 결정 대기 (2026-11-30 · Step 1 ~ 5 끝 · 커밋 f1894c9 · 34ae0cb · 6efa871 · Step 5). 남은 것: 아래 *정할 낱말* · 계획서 6.1 의 까닭 · §7 의 AI 판단 셋. 정해지면 이름을 들이고 폴더를 지운다. 초안 1(수): https://claude.ai/artifact/HFgCoTDoMNohrVWDFuK77v · 초안 2(규칙마다 식의 꼴 — 사용자 방향 2026-11-30 *규칙마다 경우의 수를 만드는 식과 이 식이 어떻게 변했는지 표와 설명을 따로*): https://claude.ai/artifact/NS63YFCYKEq24G6whTUZWN 사용자: *"제가 결정해야할 일이 나올때까지 계획을 멈추지말고 진행해주세요."*

# 규칙이 지운 수: 이 작업의 컨텍스트

The Rule 하나를 더했을 때 지워진 경우의 수를, 두 셈의 차가 아니라 식으로 알고 Result Table 로 보인다. 어느 Unit 에서 무엇을 지웠는지, 앞 The Rule 과 겹친 것과 함께여야 지워진 것까지 가른다. 계획서는 [규칙이-지운-수.md](규칙이-지운-수.md).

## 착수 전 반드시 읽을 것

- [The-State.md](../../docs/auto-layout/lineTable/The-State.md): 보는 Unit 넓히기 · The State · 양의 영역. The Transition Table 은 이 셈이 이미 만드는 것에 붙이는 이름이다.
- [The-Extracting.md](../../docs/auto-layout/lineTable/The-Extracting.md) §1 · §3.1: The Rule 을 차례로 켜 가며 센 표, 뒤에서부터 센 수. 지운 수의 식은 앞에서 센 수와 뒤에서 센 수를 함께 쓴다.
- [lineTable-용어사전.md](../../docs/auto-layout/lineTable/lineTable-용어사전.md) §4.2: The Rule Table 의 `Reads` · `Apply Order` · `Counting Method`, Result Table : The Remaining Count Table 의 *지운 수는 앞 행과의 차다*. 새 정의가 들어갈 자리다.
- 코드: [machine.ts](../../src/autoLayout/lineTable/make/machine.ts) 의 `view` · `widen` · `downCounts`, [build.ts](../../src/autoLayout/lineTable/make/build.ts) 의 `countAt`.
- [3판](../split-belt-문제와-도달-가능-영역-배열-문제-정리/split-belt-문제와-도달-가능-영역-배열-문제-정리-3판.md) §2.1 의 철학 한 문단. 이 계획이 채우는 것은 그 가운데 *그 과정(원점, 조건마다 바뀐 식, 지운 것과 그 까닭)이 사람에게 다 보이고* 다.

## 하지 않는 것

- **The Rule 의 판정(`view`)과 `Confirmed Count` 를 바꾸지 않는다.** 이미 센 것을 나누어 보일 뿐이다.
- **`Apply Order` 를 바꾸지 않는다.** 바꾸는 안(A)은 보류 중이다(줄 표 결정 기록 2026-11-27 · [The-Forgetting.md](../../docs/auto-layout/lineTable/The-Forgetting.md) §4). 이 계획이 내는 수는 차례에 기대므로, 차례가 바뀌면 그 수도 바뀐다는 것만 적는다.
- **지운 경우를 늘어놓아 세는 길을 만들지 않는다.** 작은 판에서 늘어놓아 견주는 것은 시험의 잣대로만 쓴다.
- **셈을 빠르게 하는 일 · 답을 고르는 기준(The Goal) · The Small Share Rule 3 다시 켜기.**

## 이름 (사용자 확정 2026-11-30)

| 이름 | 뜻 |
|---|---|
| The Transition Table | Unit 하나를 볼 때 *앞 The State · 그 Unit 의 값 · 뒤 The State* 를 한 행으로 담는 표. 경우의 수는 Unit 차례로 이 표들을 이어 곱한 것이다(수학의 전이 행렬). |
| The Removed Count Table | The Rule 하나를 더했을 때 Unit 하나에서 지워진 경우의 수를 담는 Result Table. |

## 정할 낱말 — 임시로 쓰고, 모든 계획이 끝난 뒤 사용자와 함께 정한다

사용자 2026-11-30: *"결정해야할 낱말은 모든 계획이 끝나고 결정하고싶으니 임시낱말명으로 작업바랍니다."* 그래서 이름 때문에 멈추지 않는다. 아래는 모두 임시이고, 끝날 때 이 표로 묻는다. 앞 수 · 뒤 수는 새 낱말을 두지 않고 기존 말 *앞에서부터 센 수 · 뒤에서부터 센 수* 를 쓴다.

| 임시 낱말 | 뜻 | 쓰인 곳 |
|---|---|---|
| 혼자 켜면 지우는 수 · Field `Alone Removed Count` | 그 The Rule 하나만 켠 셈에서 지워지는 경우의 수 | 계획서 §6 · 코드(Step 2) |
| 함께 지운 수 · Field `Joint Removed Count` | 차례로 지운 것 가운데 그 The Rule 혼자로는 안 지워지는 것의 수 | 계획서 §6 · 코드 |
| 겹친 수 | 혼자 켜면 지우는 경우 가운데 앞 The Rule 들이 먼저 지운 것의 수(쿼리로 나와 Field 가 아니다) | 계획서 §6 · 화면 |
| The Overlap Table | The Rule 마다 위 둘을 담는 Result Table | 계획서 §7 · 코드 |
| Field `Unit` · `Removed Count` | The Removed Count Table 의 칸 — 어느 Unit 인가 · 그 Unit 에서 지워진 수 | 계획서 §7 · 코드 |
| 짝 The State | 두 셈의 The State 를 짝으로 들고 한 번 넓힌 것 | 계획서 §5.4 · 코드 |
| 기억을 바꾸지 않는 The Rule · 기억을 바꾸는 The Rule | 켜도 The State 의 열쇠가 그대로인가로 가른 두 갈래 | 계획서 §5.2 · 용어 사전 §3 The Transition Table 은 이름 없이 풀어 썼다 |
| 코드 이름 `removedOf` · `pairWiden` · `RemovedCountRow` · `OverlapRow` · `RemovedResult` | 위 낱말을 따른 임시 코드 이름 | `make/removed.ts` · `make/types.ts` |

## 이 계획이 쓴 수의 출처

수는 모두 실제 셈(`widen` · `downCounts` · `extractAll`)을 vite-node 스크래치 스크립트로 돌려 얻었다(2026-11-30). 겹친 수와 함께 지운 수는 작은 판(경우 256 개)에서 경우를 늘어놓아 모임으로 견준 잣대다. 셈 코드가 아직 그 수를 내지 않기 때문이다. Step 2 · 3 에서 시험(`make.test.ts`)으로 묶는다.
