> 상태: 승인 대기 (2026-11-30)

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

계획서의 다른 낱말(앞 수 · 뒤 수 · 겹친 수 · 함께 지운 수 · 짝 The State · 두 갈래의 이름)은 임시다. Step 1 에서 용어 사전에 넣을 때 정한다.

## 이 계획이 쓴 수의 출처

수는 모두 실제 셈(`widen` · `downCounts` · `extractAll`)을 vite-node 스크래치 스크립트로 돌려 얻었다(2026-11-30). 겹친 수와 함께 지운 수는 작은 판(경우 256 개)에서 경우를 늘어놓아 모임으로 견준 잣대다. 셈 코드가 아직 그 수를 내지 않기 때문이다. Step 2 · 3 에서 시험(`make.test.ts`)으로 묶는다.
