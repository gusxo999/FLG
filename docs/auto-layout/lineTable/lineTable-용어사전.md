---
tags: [glossary, auto-layout]
aliases: [The Belt Line Table 용어 사전, 줄 표 용어, 흐름 2 용어]
---

> **짝 사전:** [[용어사전]] — 그 밖의 모든 말(지금 배치 코드 · 흐름 1). 용어 사전은 지금 주제 둘로 나눈다 — *The Belt Line Table* 과 *그 밖* (사용자 2026-11-17).

# The Belt Line Table 의 용어 사전

> **이 문서를 읽어야 하는 때**
> - split belt · 줄 표 · 도달 가능 영역 배열(흐름 2)을 말하거나 쓸 때 — 코드 `src/autoLayout/lineTable/` · 계획 `tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/` · `tempPlanDocs/줄-표/` · `tempPlanDocs/도달-가능-영역-배열/`
> - 문서에서 `The` 로 시작하는 영어 이름을 만났을 때
> - 옛 문서의 *줄 · 걸친 머신 · 작은 몫* 같은 말을 읽을 때 → §5
> - 새 이름을 짓거나 새 표를 만들려 할 때 → §1 을 먼저

**왜 여기 두나** *(AI · 2026-11-17)*. 흐름 2 의 코드는 모두 `src/autoLayout/lineTable/` 안에 있고, 이 폴더가 그 거울이다 — 그 코드를 건드리면 `src/autoLayout/CLAUDE.md` 가 이리로 안내한다. 계획 폴더(`tempPlanDocs/`)는 일이 끝나면 지우므로 오래 쓸 말을 두지 않는다. 계획 폴더 셋의 `CLAUDE.md` 는 *착수 전 읽을 것* 의 첫 줄로 이 문서를 가리킨다.

**항목의 상태.** **합의**(사용자가 좋다고 했다) · **제안**(AI 가 냈고 사용자가 고칠 것을 짚지 않았다 — 쓰되, 고치자는 말이 나오면 고친다) · **정하는 중**.

## 0. 한 줄 요약

우리가 정의한 말은 영어로 쓰고 앞에 The 를 붙인다. 게임 명사와 일상어는 한국어로 쓴다. 이름은 정의에 *고른 것* 이 들 때만 두고, 이미 정한 이름의 셈뿐이면 풀어 쓴다.

## 1. 쓰는 법

### 1.1 영어와 한국어를 가르는 물음

*팩토리오를 아는 사람이 정의 문서 없이 읽어도 같은 뜻으로 읽나?*

- **예이면 한국어로 둔다.** 머신 · 벨트 · 레인 · 인서터 · 지하벨트 · 레시피 · 품목 · 팔.
- **아니오이면 영어 이름을 둔다.** 영어는 *정의를 찾아 읽어야 하는 말* 이라는 표시다.

(사용자 2026-11-17 *"'우리만 아는 정의된 용어'와 '명사'를 영어로 통해 구분하도록 합시다"*)

**Field 이름은 늘 영어다**(사용자 2026-11-20 *"영어로 맞춰주세요"*). Field 이름은 이름표라(§1.2) 이 물음을 걸지 않는다 — `Recipe` · `Machine` · `Item` 도 영어로 쓴다. 문장 속에서는 이 물음대로 레시피 · 머신 · 품목이다. 대가 *(AI)* — Field 이름만 보고는 정의한 말인지 팩토리오 낱말인지 가르지 못한다. 가르는 것은 Field 의 *묻는 것* 이 맡는다.

### 1.2 The

정의한 이름 앞에는 The 를 붙인다(사용자 2026-11-17 *"명사들에 다 The 를 붙여주세요"*). 다만 **하나를 가리키는 이름에만** 붙인다 — 아래 마지막 규칙(사용자 2026-11-18). 자리 규칙은 넷이다 *(AI — 사용자 결정에서 따라 나온 것)*.

- **기록 · 코드 · 표의 머리에는 붙이지 않는다.** 문장이 아니라 이름표이기 때문이다. 문장에서는 *The Belt Line 1 은 …* 으로 쓴다.
  ```yaml
  Belt Line 1: { child: [1, 2], parent: [2, 1], Amount: 12 }
  ```
- **이름 안에 두 번 넣지 않는다.** The Belt Line Cap · The range of Amount.
- **수는 이름 뒤에 둔다.** *The Belt Line 둘*. 이 · 그 가 겹치는 곳은 번호로 쓴다(The Belt Line 2).
- **여럿이어도 이름은 하나다.** *The Table 셋* · *The Table 들* 로 쓰고 *The Tables* 로 쓰지 않는다. 이름은 그 종류를 가리키고 하나하나가 그 종류의 하나다 — The Belt Line 이 여럿이어도 이름이 하나인 것과 같다. 쓰는 꼴이 둘이면 찾기와 *정한 말은 줄여 쓰지 않는다* 가 흔들린다 *(AI — 사용자 2026-11-17 *"The Tables 라고 해야겠죠? 잘 모르겠네요"* 에 위 규칙으로 답함)*.
- **종류를 가리키는 말에는 The 를 붙이지 않는다.** Field · Parameter Table · Option Table · Result Table. 영어에서 대문자 The 는 *The Hague · The Beatles* 처럼 하나뿐인 것의 이름에 붙는 관사이고, 종류는 여럿에 붙는 일반 명사라서 *The Field* 는 영어 화자에게 대문자를 잘못 쓴 관사로 읽힌다. 복수는 *The Fields* 가 아니라 *Fields* 로 쓴다. 정의한 말이라는 표시는 **대문자로 시작하는 것**이 맡는다 — 명세 · 계약서의 정의한 용어와 같다. 앞의 관사는 평소처럼 소문자로 쓴다(*each Field of the Table*). 예: *The Value Table 에는 `이름` · `수` · `출처` 라는 Field 가 있다* = The Value Table has Fields named `이름`, `수`, … *(사용자 2026-11-18 *"영어화자입장에선 The 를 빼서 Field 라고만 해야되지않나요"* · AI 가 위 까닭으로 권함 · 사용자 *"네 고쳐주세요"*)*.

### 1.3 이름을 둘지 말지

**정의에 고른 것이 드는가를 묻는다.** 고른 것은 설계 결정 · 게임 사실 · 앱의 목적, 또는 경계를 어디에 긋느냐다.

- **들면 이름을 둔다.** 낱말만 보고는 그 고른 것을 알 수 없어서, 이름이 정의를 찾아 읽게 하는 표시가 된다. 예: The Machine Column — 같은 레시피만 · 세로로 붙여 · 모듈 하나에 하나 · 위에서부터 센 번호가 모두 설계 결정이고, *기둥* 이라는 낱말은 그 가운데 아무것도 말하지 않는다.
- **이미 정한 이름의 셈(합 · 차 · 나눗셈 · 목록의 몇째 · 모두)뿐이면 이름을 두지 않고 풀어 쓴다.** 이름을 두면 풀어 쓴 말의 줄임말이 되어, 읽는 사람이 무엇의 줄임말인지 따로 외워야 한다. 번호 · 약칭을 풀어 쓰고 정한 말을 줄여 쓰지 않는 것과 같은 까닭이다. 예: *The parent 가 받는 The Amount 의 합* 에 Total Demand 라는 이름을 두지 않는다.

(사용자 2026-11-17 — *받는 합 · 남는 몫* 에 영어 이름을 두자 *"굳이 따로 불러야 되나 · 왜 의문이 생기는지 보기만 해도 아시지 않겠습니까"*, *"기둥은 무조건 따로 불러야 한다는 게 명확하지 않습니까"*. 기준은 AI 가 세웠고 사용자가 그 결과를 *"풀어 쓴 말 전부 좋습니다"*)

### 1.4 새 이름은 합의한 뒤에 쓴다

합의 전에는 지금 말이나 풀어 쓴 말을 쓴다.

### 1.5 표를 말하는 법 — 정하는 중

**까닭.** 지금 *표* 라고 불리는 것들은 하는 일과 모양이 제각각이다 — 데이터를 담는 표 · 여러 표를 보이는 화면(줄 표) · 될 수 있는 값을 늘어놓은 화면(판) · 문서 속의 표 · 머신 × 줄의 셈 판(옛 할당 표). 같은 데이터도 *행 하나* 를 무엇으로 두느냐에 따라 행 수와 Field 가 달라진다(§4.1 의 보기). 그래서 어느 표인지 · 행 하나가 무엇인지 · 어떤 Field 가 있는지를 모르면 *그 표의 `child`* 같은 말이 뜻을 갖지 못한다(사용자 2026-11-17 *"현재 표라고 불리는 것들의 역할과 형태가 자유분방하기 때문"*).

**규칙(제안 — 사용자의 *표를 말할 땐 표의 정의 · 표에 어떤 attribute 가 있는지 항상 함께 말한다* 를 AI 가 셋으로 다듬음 · 정규화를 정한 뒤 2026-11-17 다시 세움).**

*모양이 제각각* 은 정의가 맡는다 — 꼴은 목적이 정하므로(아래 *표의 꼴은 목적이 정한다* · 2026-11-24), 정의 없이는 *그 표의 `child`* 가 뜻을 갖지 못한다. 그 밖에 규칙이 필요한 까닭은 둘이다. *표* 라고 불리는 것 가운데 The Table 이 아닌 것이 남아 있고(줄 표 · 문서 속의 표), 하나의 것이 여러 The Table 에 나뉜다(고른 The Split Belt Candidate 하나는 The Belt Line 마다의 행과, 그 행이 가리키는 The Visit Sequence Table 의 행과, 두 범위 표의 행에 나뉜다).

1. **사전에 정의가 있는 것만 The Table 이라고 부른다.** 정의는 한 꼴로 적는다 — 이름 · 목적(보는 표 · 셈하는 표) · 행 하나는 무엇 하나인가 · Field 목록(이름 · 묻는 것 · 값의 종류) · 행을 가르는 Field · 다른 The Table 과 잇는 Field · 만드는 곳과 읽는 곳 · 셈해서 만드는 것이면 읽는 것과 셈하는 법. *정규화한* 은 2026-11-17 에 넣었다가(사용자 *"좋습니다"*) 2026-11-24 에 뺐고 *목적* 을 더했다(아래). *잇는 Field* 는 제안 — 정하는 중.
2. **글에서 The Table 을 말할 때는 이름으로 부르고, 그 글(답 하나 · 문서 하나)에서 처음 말할 때 행 하나가 무엇인지와 Field 를 함께 적는다.** 여러 The Table 에 나뉜 것을 말할 때는 어느 The Table 들을 어느 Field 로 잇는지 적는다. 말할 때마다 다 적지 않는 까닭 — 같은 정의가 한 글에 여러 번 생기면 글이 길어지고, 고칠 때 서로 어긋난다.
3. **문서 속의 표는 The Table 이 아니다** — 일상어 *표* 이고, 그 열은 *칸* 이라고 부른다. 화면은 여러 The Table 을 보이는 것이다. 가독성을 위한 표는 정의가 있으면 The Table 이다 — 목적이 *보는 표* 다(2026-11-24 — 옛 *화면 · 가독성을 위한 표는 The Table 이 아니다*).

**표의 꼴은 목적이 정한다(합의 2026-11-24 — 사용자 제안 *"저희가 SQL 을 하려는게 아니니까, 모든 The table 들은 목적(사용자가 보기쉽게 or 계산용)에 따라 자유로운 형태를 가져도 좋다고 생각합니다"* · AI 판단 · 사용자 *"네좋습니다"*).** 정규화(2026-11-17)는 셈을 SQL 로 보던 때의 규칙이다. 그때의 까닭 *옛 꼴로는 The Rule 이 읽는 것을 Field 로 적을 수 없다* 는 제약 전파의 *규칙 옆에 그 규칙이 보는 정보를 적는다*(정의 3판 §2.1 의 1.6)를 지키는 수단이었다. 그 뒤 SQL 로 표를 읽는 곳이 없어졌고(2026-11-20 `sql.ts` 를 걷었다), 셈은 제 꼴을 쓴다(`make/visit.ts` 의 `VisitSequence` 는 Visit Sequence 하나를 한 덩이로 든다 — 정규화한 행 `VisitSequenceRow` 를 읽는 곳은 시험뿐이다). The State 의 Field 는 값이 머신 번호의 모음이다.

  - **남기는 셋 — 제약 전파에서 나온다. 이름이 있는 모든 데이터(The Table · The State 의 Field · 화면의 표)에 건다.**
    1. **이름 하나에 뜻 하나** — 같은 이름은 어느 표 · 문서에서든 같은 것을 묻는다(§4.1). 1.6 의 *이 규칙은 이 정보를 본다* 를 이름으로 적기 때문이다. 그 거꾸로(*같은 물음은 Field 하나로*)는 목적이 정한다.
    2. **표마다 정의가 있다** — 목적 · 행 하나 · Field(위 규칙 1). 2026-11-17 의 처음 문제(*그 표의 `child`* 가 뜻을 갖지 못한다)를 푼 것은 정의였고, 꼴이 자유로우면 정의가 더 필요하다.
    3. **셈한 값은 읽는 것과 셈하는 법을 적는다** — 보는 표는 셈하는 쪽에서 만든다. 같은 데이터에 꼴이 둘이면 어느 쪽이 출처인지 적는다. 정의 3판 §2.1 의 1.9(*과정이 사람에게 다 보인다*) · docs/CLAUDE.md 의 Q4(같은 사실이 두 곳이면 어긋난다).
  - **거둔 것 — 정규화에서만 나왔다.** 값 하나는 목록이 아니다 · 행 하나는 Field 하나에 값을 꼭 하나 · Field 수가 The Belt Line 수를 따라 늘지 않는다 · 쿼리로 나오는 Field 를 두지 않는다 · 정규화한 것만 The Table · 가독성을 위한 표는 The Table 이 아니다.
  - **그대로인 것.** *무엇을 담나* 를 정한 규칙(행은 정상적인 것만 · `id` 를 두지 않는다 · 표가 담는 단위는 Visit Sequence)과 종류 셋(§4.1.1 — 행 하나가 무엇을 말하나)은 꼴의 물음이 아니다. 종류와 목적은 다른 축이다. 이미 정규화한 §4.2 의 표는 되돌리지 않는다 — 틀린 꼴이 아니다.
  - **대가.** 표의 꼴이 다시 제각각이 된다 — 규칙 1 · 2(정의 · 처음 말할 때 함께 적기)가 맡는다. 같은 데이터의 꼴이 둘 생길 수 있다 — 남기는 것 3 이 맡는다. 옛 대가(*정규화한* 을 넣지 않으면 *모양이 제각각* 이 되돌아온다 — 2026-11-17)는 이 둘로 갈음한다. The Value Table 은 더는 *정규화 전* 이라는 결함이 아니고, 목적을 적을 표다.

**정하는 중인 것 — *잇는 Field* 를 꼴에 넣나.** `id` 를 두지 않기로 해(§4.2) 잇는 것이 바뀌었다. 고른 하나의 `Belt Line` 은 두 범위 표의 `Belt Line` · `첫 Belt Line` ~ `마지막 Belt Line` 과 잇고, `child` · `parent` 는 The Visit Sequence Table 의 `끝` · `Visit Sequence` 와 잇는다. 적어 보면 셋이 드러난다 — 뒤의 것은 이름이 맞지 않는다(§4.1 *같은 이름 = 같은 물음*) · 고른 하나가 아직 The Table 로 정의되지 않았다 · 품목(두 모듈 사이의 연결)이 여럿이면 어느 품목의 것인지를 말하는 Field 가 어느 표에도 없다. *(2026-11-20 — 셋 다 풀렸다. `끝` 은 `Module` 로 갈음했고, 고른 하나는 Result Table : The Chosen Split Belt Candidate Table 로 정의했으며, 품목은 `Item Link` 로 가른다 — §4.2.)*

## 2. The Belt Line 과 머신 — 흐름 2 가 짓는 것

### The Machine Column

- **뜻.** 같은 레시피의 머신을 위에서 아래로 붙여 세운 것. 모듈 하나에 하나다. 머신 번호는 위에서부터 1, 2, 3 … 으로 센다.
- **정의에 든 고른 것.** 같은 레시피만 모은다 · 세로로 붙여 세운다 · 모듈 하나에 하나 · 번호는 위에서부터 — 넷 다 설계 결정이다.
- **옛 말.** 기둥(정의 3판 §0.1). [[용어사전]] 의 *기둥 (column)* 은 클러스터를 쌓은 형태라 다른 것이다.
- **상태.** 합의 2026-11-17.

### The child · The parent

- **뜻.** The child 는 그 품목을 만드는 머신, The parent 는 그 품목을 재료로 쓰는 머신이다. *The child 2* 는 The child 가운데 위에서 둘째 머신이다.
- **이름표로 쓸 때.** 기록의 키와 표의 머리는 `child` · `parent` 로 쓴다.
- **옛 말.** 자식 · 부모. 이름표 child · parent 는 2026-11-14 에 정했다(옛 From · To).
- **상태.** 합의.

### The Face

- **뜻.** The Machine Column 의 한 옆. 지금 범위에서 The parent 는 동쪽 The Face 로 받고 서쪽 The Face 로 내보내며, The child 는 서쪽 The Face 로 내보낸다. The Belt Line 하나는 The child 의 내보내는 The Face 에서 시작해 The parent 의 받는 The Face 에서 끝난다.
- **정의에 든 고른 것.** 어느 옆으로 받고 내나(지금 코드).
- **풀어 쓰는 말.** *인서터가 설 수 있는 칸*(옛 인서터 칸) — 머신 크기 · 팔 길이 · 유체 연결이 정하는 수라 이름을 두지 않는다.
- **옛 말.** 면 · 받는 면 · 주는 면(정의 3판 §0.1).
- **상태.** 제안 2026-11-17.

### The Belt Line

- **뜻.** 품목 하나를 The child 들에서 The parent 들로 나르는 벨트 하나. 레인 하나만 쓰고, The Belt Line 마다 벨트가 따로다. The child 들이 싣고 The parent 들이 집는다. 무엇을 싣고 누가 집는지는 두 끝의 Visit Sequence 가 적는다.
- **정의에 든 고른 것.** 품목 하나만 싣는다 · 레인 하나만 쓴다 · The Belt Line 마다 벨트가 따로다(정의 3판의 결정).
- **조심할 곳.** 이름에 Belt 가 들어 있어 나르는 양을 *벨트 운송량* 으로 읽기 쉽다. 벨트는 레인 둘이라 The Belt Line 의 두 배를 나른다. 상한은 늘 The Belt Line Cap 으로 부른다.
- **게임 낱말과.** 레인은 게임 명사이고 Visit Sequence 가 없어 다른 것이다. 팩토리오 API 의 transport line(*"One line on a transport belt"*)은 벨트 한 칸의 레인 하나다.
- **코드.** `line` · `LineRow` · `lineCount`.
- **옛 말.** 줄. [[용어사전]] 의 *벨트 줄 (belt line)* 과 같은 실물을 가리키지만 모델이 다르다(§6).
- **상태.** 합의 2026-11-17.

### The Belt Line Cap

- **뜻.** The Belt Line 하나가 나를 수 있는 가장 많은 The Amount. 고른 벨트 가운데 가장 빠른 것의 운송량 ÷ 2 다. 시험 키트(벨트 30/s)에서는 15/s 지만, 고정된 수가 아니라 고른 벨트에 따른다.
- **정의에 든 고른 것.** 고른 벨트 가운데 가장 빠른 것 · 레인 하나라서 ÷ 2.
- **코드.** `lineCap`.
- **옛 말.** 줄 상한.
- **상태.** 합의 2026-11-17.

### The Child Visit Sequence · The Parent Visit Sequence

- **뜻.** The Child Visit Sequence 는 이 The Belt Line 에 싣는 The child 들을, 벨트가 들르는 차례대로 적은 목록이다. *들른다* 는 벨트가 그 머신 앞을 지나며 그 머신의 인서터가 이 The Belt Line 에 싣는다는 뜻이다 — 앞을 지나기만 하고 싣지 않는 머신은 목록에 없다. The Parent Visit Sequence 는 같은 꼴로, 이 The Belt Line 에서 집는 The parent 들이다.
- **적는 꼴(2026-11-24).** 머신 번호를 들르는 차례대로 대괄호 한 쌍 안에 쉼표로 늘어놓는다. 머신 하나만 들러도 대괄호를 쓴다. 목록에 없는 머신은 들르지 않는다.
  - `[2, 1]` — The child 2 를 먼저, The child 1 을 나중에 들른다.
  - `[1, 3]` — 1 다음에 3. 2 는 들르지 않는다.
  - `[1, 2, 3]` — 셋을 차례로.
  - `[2]` — 하나만.
- **후보 안의 자리를 부르는 법(합의 2026-12-16 — 사용자 *"사전 이름으로"*).** The Split Belt Candidate 하나에는 The Belt Line 마다 The Child Visit Sequence · The Parent Visit Sequence 가 하나씩 있다(줄 L 개면 2L 개). 그 하나를 가리킬 때는 *줄 2 의 The Child Visit Sequence* 처럼 줄 번호와 이 이름으로 부른다. 표에서는 행 *줄 2* · 열 *The child 쪽* 이 그것이다. *칸* 이라고 줄여 부르지 않는다 — 칸은 이미 땅의 타일(*인서터가 설 수 있는 칸*) · 문서 속 표의 열(§1.5) · 행의 값 자리(§4.1 *칸이 비어도 되나*)를 뜻하고, 팩토리오를 아는 사람은 먼저 타일로 읽는다. 2026-12-16 하루 *칸* 으로 부른 글(걸음 3 의 화면 주석 · The Rule Book §3 · 계획 *후보 집합으로 보이기*)은 이 이름으로 고쳤다.
  - **까닭** *(AI 권함 · 사용자 2026-11-24 *"네 … 진행바랍니다"*)*. 1 부터 센다 — 숫자는 배열의 자리가 아니라 머신의 이름이다(The child 2 = 위에서 둘째 · The Machine Column). 대괄호 한 쌍 — Visit Sequence 하나가 목록 하나이고, The Rule 은 그 목록을 통째로 읽는다(마지막 머신 = 목록의 끝). 대괄호가 없으면 The Belt Line Record(YAML)에서 쉼표가 항목을 갈라 깨진다 — `{ child: [1, 3], parent: [2] }` 는 YAML 이 목록으로 읽는다. 차례가 없는 모음(The State 의 Field 값)은 `{1, 3}` 으로 써서 가른다. 코드의 값(`LineRow.child`)과 같은 꼴이다.
  - **옛 꼴 `2 to 1` · `1 to 3`(2026-11-12 ~ 11-24).** `to` 가 2026-11-12 줄 표 결정 기록에서는 *처음과 끝 — 사이의 머신까지 정해진다*, 2026-11-20 부터 이 사전에서는 *들르는 머신을 다 적는다* 였고, 화면의 줄 기록(`record.ts` 의 `orderText`)은 2026-11-24 까지 `[1, 2, 3]` 과 `[1, 3]` 을 둘 다 `1 to 3` 으로 적었다. 옛 기록의 `X to Y` 는 앞뒤 글로 어느 뜻인지 가린다.
- **가짓수.** 머신이 셋이면 한 끝에 11 가지다. 하나만 들르는 것이 3 가지, 둘 이상을 들르는 무리 4 가지마다 차례가 2 가지(번호가 커지는 쪽 · 작아지는 쪽)라 3 + 4 × 2 = 11. 머신이 넷이면 4 + 11 × 2 = 26.
- **정의에 든 고른 것.** 한 끝에서 정하는 것을 *어느 머신을 들르나 · 어떤 차례로* 로 골랐다. 그 끝에서 주고받는 The Amount 는 The Split Belt Candidate 가 The range of Amount 로 함께 담는다.
- **Visit 를 넣은 까닭.** Sequence 만으로는 무슨 차례인지 열려 있어 머신 번호 차례로 읽기 쉽다 — `[2, 1]` 은 들르는 차례로 읽어야 한다. Visit 가 그것과, 목록에 드는 머신이 *주고받는 머신뿐* 이라는 것을 함께 말한다. 줄 표 계획 폴더의 조사 *방문 순서* 와 같은 말이다 *(AI)*.
- **풀어 쓰는 말 — 마지막 머신 · 첫 머신 · 앞의 머신들.**
  - *The Child Visit Sequence 의 마지막 머신* (옛 하류 끝) — 벨트가 마지막으로 들르는 머신.
  - *첫 머신* (옛 상류 끝) · *그 머신보다 앞의 머신들* (옛 상류).
  - 마지막 머신이 중요한 까닭은 게임 사실이다 — 벨트가 먼저 들르는 머신의 인서터가 먼저 싣고 먼저 집는다. 그래서 마지막 머신에는 앞의 머신들이 남긴 자리와 남긴 물건만 온다.
  - 목록의 몇째일 뿐이라 이름을 두지 않는다. 풀어 쓰면 *머신* 이라는 것과 *무엇의 마지막인가* 가 함께 보인다(사용자 2026-11-17 *좋습니다*).
- **코드.** `LineRow.child` · `LineRow.parent` — 들르는 차례대로 적은 머신 번호 배열. 기록의 키는 `child` · `parent`.
- **옛 말.** child 가 벨트에 올리는 법 · parent 가 벨트에서 가져가는 법(2026-11-15) · From · To(2026-11-12 ~ 11-14) · 하류 끝 · 상류 끝.
- **상태.** 합의 2026-11-17 — Sequence 로 부르는 것(사용자 *"1,2,3 은 좋고"*), Visit 를 넣은 이름(사용자 제안 · AI 판단 *좋다*).

### The Straddling Machine

- **뜻.** 머신 하나와 그 머신의 품목 하나(받는 재료든 내는 출력이든)를 놓고 정한다. 그 품목을 *꼭 쓰는 The Belt Line 수* 보다 많은 The Belt Line 과 주고받는 머신이다. 꼭 쓰는 수는 그 품목의 The Amount ÷ The Belt Line Cap 을 올림한 수다.
  - 그 품목의 The Amount 가 The Belt Line Cap 이하이면 꼭 쓰는 수가 1 이다. The Belt Line 둘 이상과 주고받으면 The Straddling Machine 이다.
  - 넘으면 꼭 쓰는 수가 2 이상이다. 예: The parent 한 대가 20/s 를 받고 The Belt Line Cap 이 15/s 이면 꼭 쓰는 수가 2 다. The Belt Line 둘과만 주고받으면 The Straddling Machine 이 아니고, 셋과 주고받으면 The Straddling Machine 이다.
- **쓰는 꼴.** *The parent 2 는 철판의 The Straddling Machine 이다* — 품목마다 정해진다.
- **정의에 든 고른 것.** 경계 — 어쩔 수 없이 나눈 것은 세지 않고 고른 나눔만 센다. 어쩔 수 없는 나눔은 줄일 수 없어, 목표 *The Straddling Machine 수가 적은 것*(정의 3판의 *걸친 머신 수의 합*)이 셀 것이 아니다.
- **이 이름을 쓰지 않는 곳.** The Small Share Rule 은 *The Belt Line 둘 이상과 주고받는 머신 모두* 에 걸린다. 꼭 쓰는 수만큼만 써도 몫이 같은 몫보다 적을 수 있기 때문이다 — 20/s 의 The parent 가 The Belt Line 둘에서 15 와 5 를 받으면, 5 는 같은 몫 20 ÷ 2 = 10 보다 적다. 그래서 그 Rule 은 이 이름 대신 풀어 쓴다.
- **코드.** `straddlesOf` · `straddles` — 지금은 옛 뜻(두 줄과 주고받는 머신)으로 센다. 고칠 때 이 정의를 따른다.
- **옛 말.** 걸침 · 걸친 머신(정의 3판 §0.2 — 한 품목을 두 줄과 주고받는 머신). 뜻이 좁아졌다.
- **상태.** 합의 2026-11-17 — 고른 나눔이라는 뜻은 사용자, 꼭 쓰는 수로 넓힌 꼴은 AI 제안.

### The Amount

- **뜻.** 1 초에 나르는 개수(/s). 품목 하나의 양은 모두 이것으로 센다. The Belt Line 하나의 두 끝은 The Amount 가 같다 — The child 들이 싣는 합이 The parent 들이 집는 합이다.
- **옛 말.** 양 · 줄의 양.
- **상태.** 합의(사용자 말).

### The range of Amount

- **뜻.** The Split Belt Candidate 하나가 허락하는, The Belt Line 마다의 The Amount 가 될 수 있는 범위. 비어 있을 수 있다 — 빈 것은 양을 읽는 세 The Rule 이 지운다(2026-12-16 The Split Belt Candidate 를 넓힌 뒤). **배치 전에 셈한 것이다** — 게임에서 그 안의 어느 값이 되는지, 머신이 다 도는지는 배치한 뒤 가동률 검사가 잰다.
- **쓰는 법.** 이 뜻의 범위를 말할 때는 꼭 Amount 를 함께 쓴다.
- **셈하는 법.** [[선형-계획]] — 머신마다 The Belt Line 마다 주고받는 The Amount 를 모르는 수로 놓은 1 차식 부등식에서 가장 작은 값 · 가장 큰 값을 내고, 끝 값 자체가 되나를 따로 본다.
- **상태.** 합의 2026-11-15.

### 띄엄띄엄한 범위 · 이산값

- **띄엄띄엄한 범위.** 이어진 값(The Amount · The Belt Line 1 부터 차례로 더한 The Amount)이 될 수 있는 곳이 한 토막이 아닌 것. 0 ~ 16 에서 14 ~ 15 가 The Rule 에 어긋나 지워지면 0 < x < 14 · 15 < x ≤ 16 이다.
- **이산값(Discrete value).** 두 값 사이에 다른 값이 없는 값 — Visit Sequence · 머신 번호. `[1]` 과 `[2, 1]` 사이에는 아무것도 없어 범위로 적을 수부터 없다. 둘은 다루는 법이 달라 따로 부른다 — 이산값은 범위로 적지 못하고, 띄엄띄엄한 범위는 토막의 목록으로 적는다.
- **어디서 생기나** *(유도 · 잰 것 2026-11-26)*. 모든 The Belt Line 의 Visit Sequence 를 정한 경우 하나 안에서는 한 토막이다 — The Amount 를 읽는 The Rule 이 모두 1 차 부등식이고, 1 차 부등식 하나는 한쪽을 지울 뿐 가운데를 지우지 않는다. 토막은 이산값이 다른 경우들을 모아 볼 때만 생긴다. 보기 — The parent 2 × 16/s · The child 3 × 12/s · The Belt Line Cap 15/s · The Belt Line 셋에서 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 까지 지키면 The Belt Line 1 의 The Amount 가 2 ~ 8 · 9 ~ 15 로 갈린다. 2 자리의 The Parent Visit Sequence 가 `[1, 2]` 인가 `[2, 1]` 인가에서 갈린다. 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)까지만 지키면 잰 다섯 판 모두 한 토막이었다.
- **적는 법.** 정하지 않았다. 토막마다 그것을 만든 이산값을 붙이면 정확히 적히지만, 경우마다 두면 늘어놓는 것과 같다. 이것을 잰 계획 *띄엄띄엄한 범위*(2026-11-25 ~ 26)는 철회했다(줄 표 결정 기록 2026-11-26).
- **옛 말.** 줄 표 계획서 어긋난 곳 5 · 정의 3판 내력의 *띄엄띄엄한 값 · 가짓수* 는 이산값을 뜻했다.
- **상태.** 띄엄띄엄한 범위는 사용자의 말(2026-11-25 · 뜻은 2026-11-26) · 이산값은 사용자가 일단 정한 이름(2026-11-26).

### 풀어 쓰는 말 — 양과 차례

이미 정한 이름의 셈뿐이라 이름을 두지 않는다(§1.3 · 사용자 2026-11-17 *"풀어 쓴 말 전부 좋습니다"*).

| 쓰는 말 | 뜻 · 덧붙임 | 옛 말 |
|---|---|---|
| The parent 가 받는 The Amount 의 합 | The parent 수 × The parent 한 대가 받는 The Amount. The parent 는 모두 쉬지 않고 돌아야 한다(앱의 목적) | 받는 합 |
| The child 가 낼 수 있는 The Amount 의 합 | The child 수 × The child 한 대가 낼 수 있는 The Amount | 자식이 낼 수 있는 합 |
| 두 합의 차 | 위 둘의 차. *어느 The child 든 이만큼 덜 돌아도 된다* 는 정의가 아니라 Rule 이다(정의 3판 U10) | 남는 몫 |
| 그 머신이 꼭 쓰는 The Belt Line 수 | 머신 한 대의 The Amount ÷ The Belt Line Cap 을 올림한 수 | 머신 한 대가 꼭 쓰는 줄 수 |
| 그 머신의 The Amount ÷ 인서터 수 (같은 몫) | 한 머신이 그 품목에 쓰는 인서터가 같은 종류이면, 막힌 인서터가 없을 때 인서터마다 옮기는 몫이다(게임 사실 — 막힌 팔의 남은 몫은 다른 팔로 간다) | 같은 몫 |
| The Belt Line 1 부터 차례로 더한 The Amount | The Cumulative Table 에서 `첫 Belt Line` 이 1 인 행이다. 화면의 이름표 `Cumulative` 는 그대로 둔다 | 품목 누적 양 |
| 머신마다 The Belt Line 마다 주고받는 The Amount | The Amount 를 읽는 The Rule 의 부등식이 모르는 수로 놓는 것 | 할당 · 할당 표 |
| 하나로 정해지는 The Amount 의 합 | The Belt Line 몇 개의 The Amount 를 더한 값이 하나로 정해지는 곳 | 늘 같은 합 |
| The Child Visit Sequence 의 마지막 머신 · 첫 머신 · 그 머신보다 앞의 머신들 | 위 Visit Sequence 항목 | 하류 끝 · 상류 끝 · 상류 |

### The Small Share · The Small Share Rule

- **뜻.** **The Small Share** — 머신이 The Belt Line 하나와 주고받는 The Amount 가 그 머신의 같은 몫(그 머신의 The Amount ÷ 인서터 수 — 위 표)보다 적은 것. 그 몫이 생기려면 그 The Belt Line 에 자리나 물건이 그만큼만 남아 있어야 한다. **The Small Share Rule** 은 The Small Share 가 어느 The Belt Line 에 생겨도 되나를 정하는 The Rule 셋이다(2026-11-16 에 The Belt Line 수와 상관없이 넓혔다). 들르다는 The Child Visit Sequence 항목의 뜻 그대로다 — 벨트가 그 머신 앞을 지나며 그 머신의 인서터가 이 The Belt Line 에 싣거나 집는다.
- **부르는 꼴(2026-11-20 합의).** 이름 뒤에 풀어 쓴 문장을 붙인다 — `The Small Share Rule 3: 머신 하나와 …`. 문장의 차례(*셋째 문장*)로 부르지 않는다(사용자 *"'작은몫 Rule3: (풀어서설명)' 이라는 방식으로씁시다"*). 2026-11-19 에는 짧은 이름 없이 문장들로 부르기로 했었다(사용자 *"문장들로 불러주세요"*) *(AI 해석 — 바꾼 까닭은 말해지지 않았다: 그 뒤 AI 가 *셋째 문장* 을 이름처럼 써서, 어느 The Rule 의 셋째인지가 말에서 빠졌다)*. AI 가 초안에서 쓰던 *몫 견주기* 는 합의 없이 지은 말이라 2026-11-19 에 거뒀다. **2026-11-20 — 늘 쌍점 뒤에 문장을 붙인다**(사용자 *"The small share rule1: OOO 이런식으로"* — 번호만 쓰지 않는다). 문장 속에서는 이름과 문장을 *…* 로 감싸고 조사를 그 뒤에 띄어 붙인다 — *The Small Share Rule 3: … 작지 않다* 는 · *The Small Share Rule 1: … 들른다* · *The Small Share Rule 2: … 들른다* 와.
  - **The Small Share Rule 1:** *The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다.* — 들르는 차례만 읽는다.
  - **The Small Share Rule 2:** *The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다.* — 들르는 차례만 읽는다. 1 과 까닭이 같아 한 문장으로 쓸 수 있지만, 싣는 쪽과 집는 쪽이 따로 보이게 둘로 나눴다(사용자 2026-11-19).
  - **The Small Share Rule 3:** *머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다.* — The Amount 를 읽는다. 같으면 된다 — 정확히 반은 어느 쪽으로 읽어도 된다(정의 3판 U9).
- **영어 이름(AI 권함 · 사용자 합의 2026-11-20).** *Small Share* — 한국어 *작은 몫* 을 그대로 옮겨 크기로 가리키는 것이 같고, 옛 문서를 그대로 바꿔 읽을 수 있다. 버린 후보 — Lesser Share(드문 말) · Leftover Share(생기는 까닭을 이름에 넣어 The Belt Line 위에 남은 물건과 헷갈린다) · Minor Share(*중요하지 않은 몫* 으로도 읽힌다).
- **The State 위에서 지우나.** 셋 다 지운다(2026-11-27 — 머신 하나를 Unit 으로 보면 그 머신을 볼 때 3 이 읽는 몫이 다 있다 · §3 *Unit · 보는 Unit 넓히기*). The Belt Line 하나가 Unit 이던 옛 셈([[The-State]] §6.1 · [[The-Extracting]] §4)은 3 을 지우지 못해 답을 꺼낼 때 하나씩 확인했다 — 아래 두 문단은 그때의 기록이다.
- **켜나(2026-11-27).** 앱의 기본은 3 을 꺼 둔다. 켤 때를 처음에는 *인서터 운반량을 받아 다루기 시작할 때* 로 적었다(사용자 — 그때 인서터를 늘 100/s 로 봤다). 2026-12-03 사용자가 그 말은 지금 상황에 맞지 않는다고 했다(*"그 말은 지금상황에서 적용될 필요는없는것같네요"*). 같은 날 운반량이 값 표에 들어왔지만 까닭은 *The Small Share Rule 1* 의 어긋남이고 — 두 줄에 싣는 머신의 나눔이 팔 운반량 안에서만 움직인다 — 그것만으로 3 을 켜지 않는다. 켜나는 3 의 까닭으로 따로 판단한다. 1 · 2 는 늘 켠다. 끄면 3 을 어기는 답이 남는다 — 품목 줄 U11(The parent 3 × 15/s · The child 5 × 9/s)은 The Belt Line 셋으로 답하고(켜면 셋에서 다 지웠다), 그 답은 The child 2 가 The Belt Line 1 에 6 이상 · The Belt Line 2 에 3 이하를 싣는다(`ruler/ruler.test.ts` 의 *앱의 기본* describe).
- **옛 말.** 작은 몫 · 작은 몫 Rule 의 첫째 · 둘째 · 셋째 문장.
- **상태.** 합의 2026-11-20.

**고친 까닭(2026-11-19).** 옛 문장은 *마지막 머신이 아닌 The Belt Line* 처럼 머신을 가리키는 말(마지막 머신)로 The Belt Line 을 꾸몄다(사용자 지적). The Belt Line 쪽에서는 *그 머신을 마지막으로 들르다* 로 쓴다. *가장 크다* 는 같은 경우를 빼서 *작지 않다* 로 고쳤다. *몫* 은 *그 머신이 그 The Belt Line 과 주고받는 The Amount* 로 풀어 썼다 — 이름을 둘 말이 아니다(§1.3).

**까닭 — 세 문장이 나오는 길** *(AI 2026-11-19 — 정의 3판 R18 의 요구 *적은 몫을 벨트 위의 차례가 정하게 한다* 에서 이어 붙인 단계. 기록에 이 단계 그대로 적힌 곳은 없다)*.
1. 벨트가 먼저 들르는 머신의 인서터가 먼저 집거나 싣는다(게임 사실). 그래서 그 머신을 마지막으로 들르는 The Belt Line 에는 앞이 남긴 물건(싣는 쪽은 자리)만 오고, 그 팔은 쉴 수 있다. 얼마를 주고받나는 벨트 위의 차례가 정한다.
2. 그 머신을 마지막으로 들르지 않는 The Belt Line 은 그 머신 뒤에도 물건을 나르니, 그 팔은 쉬지 않는다.
3. 쉬지 않는 팔이 하나면 그 팔이 나머지를 맡아 모든 양이 차례로 정해진다. 둘이면 나머지를 두 팔이 어떻게 나누나를 벨트가 정하지 못하고 인서터끼리 정한다 — 인서터에게 양을 시킬 수 없고, 프로젝트는 인서터의 나눔에 기대지 않는다. 그래서 *많아야 하나를 빼고는* 이다(*The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다*).
4. 한 머신의 같은 종류 인서터들은 쉬지 않는 것끼리 같은 양을 옮기고, 쉬는 팔은 덜 옮긴다 — 쉬는 팔이 못 옮긴 양은 다른 팔로 간다(게임 사실). 그래서 쉬지 않는 팔의 양이 가장 많다(*The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*).
5. 걸린 가정 — 그 머신이 The Belt Line 하나에 인서터를 하나만 둔다(정의 3판 R9). 팔의 양이 곧 그 The Belt Line 과 주고받는 The Amount 인 것은 이때뿐이다. 시험 키트의 인서터가 100/s 라 지금은 가려져 있다. 운반량이 다른 팔이 섞이면 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 운반량으로 나눈 값끼리 견주는 꼴이 되어야 한다.
6. 셋 다 지켜도 게임이 계획한 범위 안에서 나눈다는 보장은 없다. 그리고 **필요한 조건도 아니다**(2026-12-03 고침 — 옛 문장은 *필요한 조건이다*). *The Small Share Rule 1* 이 지우는 경우 가운데 받는 머신이 모두 100% 인 판이 있다 — 두 The Belt Line 이 다 The child [1, 2, 3] 을 들러 The child 1 · 2 가 둘 다 지나가도, 두 The Belt Line 을 다 마지막으로 들르는 The child 3 이 나눔의 어긋남을 받아 낸다(정의 폴더 `놓기/지나가는-줄-둘-가-*` · 손 계산 · 가동률 검사 세 셈 · 게임 확인 안 함). 까닭 3 은 *인서터끼리 정한다* 에서 *지운다* 로 넘어가며 *그 몫이 하나의 값이어야 한다* 를 깔고 있고, 그 전제가 안 맞는 판에서는 서는 경우를 지운다. 그래서 세 문장은 받는 머신 100% 의 대리다(줄 표 결정 기록 2026-11-13 · 배치-2-문제 §5).

**The State 위에서 지우지 못하는 것(2026-11-19 확인) — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*.** *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* 와 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)까지 지킨 경우를 지금의 The State 로 묶으면, 한 The State 안에서 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 의 판정이 갈린다 — The parent 2 × 12/s · The child 3 × 10/s · The Belt Line Cap 15/s · The Belt Line 셋에서 The State 31 가지 가운데 23 가지, 기본값에서 1,900 가지 가운데 498 가지. 무엇을 더하면 판정이 정해지는지는 모른다.

**그래서 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 는 답을 꺼낼 때 하나씩 확인한다(2026-11-20 결정 — 사용자 *"가 로 진행해주세요"*).** The State 로 끝까지 갈 수 있는 경우만 따라 하나를 지은 뒤, 그 하나의 연립 부등식에 해가 있나를 선형 계획법으로 확인한다. 아니면 다음 하나를 짓는다. Parameter Table : The Rule 에서 이 The Rule 의 세는 법은 *하나씩 확인* 이고, 철학(경우를 늘어놓아 세지 않는다)에 아직 못 미친 자리로 늘 보인다. 기억하는 값을 늘려 본 시험 *(AI 2026-11-20 — 위 첫 보기, 첫째 문장 둘과 세 The Rule(The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Belt Line 하나는 The Belt Line Cap 까지)까지 지킨 15,048 개 가운데 The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다 까지 지킨 것 10,152 개)*:

| 무엇을 기억하나 | 묶음 수 | *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 의 판정이 갈리는 묶음 |
|---|---|---|
| 지금의 The State (멈춰 센 수) | 31 | 23 |
| 멈추지 않고 센 수 | 1,240 | 108 |
| The Belt Line 마다 들르는 머신과 마지막 머신 (The Belt Line 의 차례는 무시) | 2,532 | 0 |

판정이 갈리지 않게 하려면 The Belt Line 마다 무엇을 들르는지를 거의 다 기억해야 해서, 묶음이 거의 생기지 않는다 *(AI 판단, 보기 하나에서)*. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 The Parent-Child Pair 의 부등식(최대 흐름 · 최소 자르기)처럼 다시 쓸 수 있는지 조사하는 일은 **하나의 품목 기능을 다 지은 뒤, 하나씩 확인하는 셈이 느리다고 드러날 때** 다시 꺼낸다. *(2026-11-27 — 머신 하나를 Unit 으로 보는 셈이 풀었다. 부등식을 따로 세우지 않고, 그 머신을 볼 때 그 몫의 부등식을 양의 영역에 넣는다 — [[The-State]] §7 · §8.)*

### The Share Deviation · The Share Deviation Rule

- **뜻.** **The Share Deviation** — 두 The Belt Line 이상에 싣는 머신이 한 The Belt Line 에 계획한 The Amount 와, 그 머신의 팔들이 실제로 그 The Belt Line 에 싣는 양의 차이. 팔들은 반 근처로 나누고, 그 머신 자리에서 붐비는 The Belt Line 을 피해 치우친다(게임 사실에서 유도 — 계획 `tempPlanDocs/The-Share-Deviation-Rule/` 조건.md §2 · §3). 그래서 계획한 몫이 하나의 값이어도 실제 몫은 팔 운반량이 허락하는 범위 안 어디든 될 수 있다. **The Share Deviation Rule** 은 The Share Deviation 이 놓일 수 있는 범위를 계산하는 틀을 짜고, 나눔이 그 범위 어디에 있어도 모든 The parent 가 다 받는가를 The Rule 이 읽는 값에 대한 조건으로 적는 일반 규칙이다. 읽는 값이 다 갖춰지는 곳에서 어기는 범위를 지운다(2026-12-04 사용자 *"네, 다시 세우기"*). 옛 뜻은 *The Small Share Rule 1 을 어긴 경우 가운데 모든 The parent 가 다 받는 경우를 가려 남기는 The Rule 둘* 이었는데, 판에서 뽑은 조건이라 남는 몫 0 · 두 줄 · 받는 쪽 한 줄에서만 섰다. 일반 규칙은 짓는 중이다.
- **부르는 꼴.** *The Small Share Rule* 과 같다 — 이름 뒤에 쌍점과 풀어 쓴 문장을 붙인다. 번호는 지우는 차례다(1 은 들르는 차례만 읽고, 2 는 The Amount 까지 읽는다).
  - **옛 꼴(2026-12-03 · 다시 짓는다) — The Share Deviation Rule 1:** *The Small Share Rule 1 을 어긴 The child 가 마지막으로 들르지 않는 The Belt Line 마다, 그 The Belt Line 이 마지막으로 들르는 The child 가 다른 The Belt Line 에도 싣거나, 그 The Belt Line 이 들르는 The parent 가운데 다른 The Belt Line 에서도 집는 것이 있다.* — 들르는 차례만 읽는다. 2 를 갖춘 경우는 늘 1 을 갖춘다(The Share Deviation 이 빠져나갈 머신이 없으면 The Amount 와 상관없이 막힌다). 그래서 1 은 2 가 지울 경우의 일부를 Visit Sequence 를 고를 때 일찍 지운다.
  - **옛 꼴(2026-12-03 · 다시 짓는다) — The Share Deviation Rule 2:** *The Small Share Rule 1 을 어긴 The child 의 팔들이 운반량이 허락하는 범위 어디로 나누어도, 그 The Share Deviation 은 다른 The Belt Line 으로 돌려져 지워지고 모든 The parent 가 다 받는다.* — Visit Sequence · The Amount · The Belt Line Cap · 팔 운반량을 읽는다. 판정하는 절차는 아직 계획 안에 있다(조건.md §5 · §16 — 두 줄이면 줄마다 *위 머신들이 가장 많이 실어도 꼭 실어야 하는 몫의 자리가 남는다* 는 부등식 하나 · 사용자 확인 전).
- **함께 정한 The Rule — *팔 하나는 운반량까지*.** 머신이 The Belt Line 하나와 주고받는 The Amount 는 그 The Belt Line 을 맡는 팔 하나의 운반량을 넘지 않는다. *The child 한 대는 낼 수 있는 The Amount 까지* 와 같은 꼴의 양 규칙이라 풀어 쓴 문장으로 부른다(위 *The Rule 의 이름*). 줄마다 팔이 하나라는 것(정의 3판 C5)이 이름에 숨어 있다. 정의 3판의 범위 R9(줄 하나의 몫을 인서터 하나가 나른다)를 가정에서 The Rule 로 옮긴 것이다. *The Small Share Rule 1* 의 까닭 1 도 이것에 기댄다 — 마지막으로 들르는 The Belt Line 의 몫을 벨트가 정하려면 그 머신의 다른 팔이 나머지를 다 날라야 한다.
- **영어 이름(AI 권함 · 사용자 합의 2026-12-03 *"네 이 이름으로 해주세요"*).** *Share Deviation* — 몫을 Share 로 부르는 *The Small Share* 와 낱말이 맞고, 무엇이 어긋나나(몫)가 이름에 든다. 버린 후보 — Gap(인서터가 기다리는 벨트의 틈과 겹친다) · Split Deviation(split belt 와 겹친다) · Drift(시간에 따라 흘러가는 것으로 읽힌다) · Deviation 하나만(무엇이 어긋나나가 빠진다) · *The Small Share Rule 4 · 5*(새 The Rule 로 따로 본다는 방향과 어긋난다 — 사용자 2026-12-03 *"인서터 운반량이 포함된 상황을 고려하는 규칙들은 다 새로운규칙으로 간주"*) · The Absorbing Rule(받아 내는 머신이라는 기전의 이름이라, 받는 쪽 기전이 더해지면 낡는다).
- **아직 코드에 없다.** 계획 `The-Share-Deviation-Rule` 이 짓는다. 옛 꼴의 판단은 그 폴더의 조건.md §14(*The Small Share Rule 1* 과의 관계) · §15(The State 로 보면) · §16(두 줄 꼴의 부등식)에 있다.
- **옛 말.** 어긴 것을 남기는 조건 · 어긋남이 닫힌다(→ The Share Deviation Rule 2) · 출구가 있다(→ The Share Deviation Rule 1) · 팔이 나른다(→ 팔 하나는 운반량까지) · 어긋남(→ The Share Deviation). 모두 2026-12-03 의 임시 이름이다.
- **상태.** 이름 합의 2026-12-03. 뜻을 일반 규칙으로 다시 세움 2026-12-04. 틀 · 조건은 계획 안.

## 3. 셈 — 경우를 세고 지우는 것

줄 표는 경우를 하나씩 늘어놓아 세지 않는다. 모든 경우가 어떻게 만들어지는지 알고, The Rule 마다 지우는 범위를 식으로 알아 지운다. 셈은 경우가 아니라 The State 위에서 한다. 셀 수 있는 것은 지어 보고서 알지 않는다. 끝에는 사용자가 정한 기준에 가장 맞는 것 하나를 The Arrangement 에 넘긴다(**제약 전파** — 사용자 2026-11-15 · 11-16 · 이름은 2026-11-20, 옛 이름 *SQL 쿼리 철학*). 이 끝 문장은 2026-12-23 에 *되는 것 하나* 에서 바꿨고, 여기서 사용자는 앱을 쓰는 사람이다. 지금은 과도기라 해 보고 나서야 아는 찾기(골라 지어 보고 못 되면 다음)를 두지 않는다 — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 의 하나씩 확인(§2)은 알고 둔 예외였다 — 2026-11-27 부터 머신 하나를 Unit 으로 보는 셈이 The State 위에서 지워 예외가 닫혔다(정의 3판 §2.1 의 4 도 닫았다). 정의 전문(늘 지향하는 것 · 과도기 · 나중 · 예외)과 이름을 바꾼 까닭은 [정의 3판](../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/split-belt-문제와-도달-가능-영역-배열-문제-정리-3판.md) §2.1 · §2.3 에 있다.

- **제약 전파 — 철학의 이름**(합의 2026-11-20 — 사용자 *제약 전파 좋습니다*). 제약 풀이의 두 일 가운데 *제약 전파*(제약마다 그 제약을 어기게 되는 값을 범위에서 한꺼번에 지운다)를 가리킨다. 다른 하나인 *탐색*(값을 하나 넣어 보고 막히면 되돌아간다)은 과도기에 두지 않는다. 버린 이름 — SQL 쿼리 철학(행을 다 늘어놓고 행마다 따지는 것으로 읽혔다) · 제약 프로그래밍(탐색을 당연한 일로 들여온다) · 스도쿠 원칙(빗댄 말). SQL 의 말은 표를 담는 데(§4) 그대로 쓴다.

### 경우 — 일상어

- **뜻.** *경우의 수* 의 그 경우다. 일상어(수학 말)라 이름을 두지 않는다. 줄 표가 세는 경우 하나는 **모든 The Belt Line 의 The Child Visit Sequence 와 The Parent Visit Sequence 를 하나씩 고른 것** 이다. The Belt Line 수는 셈마다 정해 두고 센다.
- **보기.** The child · The parent 가 셋씩이면 한 끝에 11 가지, The Belt Line 하나에 11 × 11 = 121 가지, The Belt Line 셋이면 121 × 121 × 121 = 1,771,561 가지다. 이것이 *모든 경우* 다.
- **풀어 쓰는 말.**
  - *모든 경우* (옛 원점).
  - *차례를 뺀 경우* (옛 머신 묶음 — 셈의 단위) — 경우에서 들르는 차례를 빼고, The Belt Line 마다 두 끝이 들르는 머신들만 남긴 것. 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)은 차례를 읽지 않아 차례를 뺀 경우가 같으면 판정이 같다. 그래서 셈의 단위가 된다. 줄 표 초안 6 화면의 *따진 머신 묶음 784 개* 가 이것이다.
  - *The Belt Line 한 끝이 들르는 머신들* (옛 머신 묶음 — 한 끝).
  - *경우들* — 경우 여럿을 함께 가리킬 때(옛 *공간* · 철학 1.3 의 옛 *경우의 공간*). *경우의 수* 는 센 수에만 쓴다(사용자 2026-12-15 *"공간 경우들 좋습니다"* — *경우의 수들* 은 센 수 여럿으로 읽힌다).
- **The Split Belt Candidate 와(2026-12-16).** 경우 하나는 The Split Belt Candidate 하나와 같다(§3 *The Split Belt Candidate* — 그날 넓혔다). 하나 · 여럿을 가리킬 때는 그 이름을 쓰고, *경우* 는 *경우의 수* 안에서 쓴다. 그 전의 글에 있는 *모든 경우* · *경우들* 은 *모든 The Split Belt Candidate* · *The Split Belt Candidate 들* 로 읽는다.
- **상태.** 합의 2026-11-17(풀어 쓴 말).

### Unit · 보는 Unit 넓히기(The Viewed Unit Widening)

- **뜻.** **Unit** 은 셈이 한 번에 보는 것이다. 경우를 Unit 들로 나누고, Unit 하나를 볼 때 그 Unit 에 올 수 있는 값을 모두 놓고 The Rule 을 어긴 것을 지운다. 경우는 모든 Unit 에 값을 하나씩 둔 것이다. 이 일을 Unit 하나씩 되풀이하는 셈의 과정이 **보는 Unit 넓히기(The Viewed Unit Widening)** 다. 도중에는 *본 Unit 들* 과 *아직 보지 않은 Unit 들* 이 있다.
- **보기.** 잣대의 셈(`ruler/machine.ts` · [[The-State]] 3판 — 2026-12-07 앱에서 빠져 시험 전용)은 머신 하나가 Unit 이다 — 값은 The Belt Line 마다 그 머신에서 하는 일(들르지 않는다 · 하나만 들른다 · 처음 만나고 더 들른다 등). 옛 셈(2026-11-26 까지 · 옛 `make/state.ts` — 걷었다)은 The Belt Line 하나가 Unit 이었다 — 값은 그 The Belt Line 의 The Child Visit Sequence 하나와 The Parent Visit Sequence 하나.
- **정의에 든 고른 것.** 경우를 무엇으로 나누나 — 같은 경우의 수를 세도 Unit 이 다르면 The State 가 기억해야 하는 것이 다르다.
- **영어 · 한국어.** 한국어 *자리* 는 팩토리오를 아는 사람이 판 위의 머신 자리로 읽어 영어로 뒀다. Unit 은 종류를 가리키는 말이라 The 를 붙이지 않는다(§1.2 — Field 와 같다). 버린 이름 — Slot(배치 코드의 `slotIndex` 와 겹친다) · Stage(위저드 단계 `ValueStage` · 계획서의 Step 과 겹친다). 과정의 이름은 하나뿐인 일이라 The 를 붙인다(The Extracting 과 같다).
- **옛 말.** 자리 · *The Belt Line k 자리* · *자리를 하나씩 붙인다* · *k 자리까지 채운 것*. 2026-11-27 에 [[The-State]](3판) · [[The-Extracting]] 을 새 말로 고쳐 썼다.
- **상태.** 합의 2026-11-27(사용자 *"'보는 Unit 넓히기' 라고 합시다"* · *"자리의 새이름 Unit 좋습니다"* — 영어 이름 The Viewed Unit Widening 은 사용자가 AI 에게 맡겼다).

### The Frontier

- **뜻.** 보는 Unit 넓히기의 도중에, 본 Unit 들과 아직 보지 않은 Unit 들이 **둘 다 닿는** 머신이나 The Belt Line. The State 가 기억해야 하는 것(앞으로 판정하려고 알아야 하는 것)은 늘 The Frontier 에 대한 것이다 — The Rule 은 머신 하나 · The Belt Line 하나 · 이웃한 The Belt Line 둘을 두고 읽어서, 한쪽만 닿는 것에는 앞이 정해 둔 것을 뒤가 읽을 일이 없다.
- **보기.** The Belt Line 하나가 Unit 이면(옛 셈) 앞의 The Belt Line 과 뒤의 The Belt Line 이 같은 머신을 들를 수 있어 The Frontier 는 머신이다 — The State 가 머신 무리마다(The Parent-Child Pair) 수를 들어야 했던 까닭이다. *두 끝에서 같은 차례* 를 켜면 끝마다 앞 Unit 이 끝난 머신 하나로 준다(철회한 계획 *띄엄띄엄한 범위* 의 *경계 머신*). 머신 하나가 Unit 이면 The Frontier 는 The Belt Line 이다 — The State 가 The Belt Line 마다 상태와 양의 영역을 든다.
- **정의에 든 고른 것.** *둘 다 닿는* 것만 — The State 의 크기를 정하는 것이 무엇인가의 경계.
- **쓰는 곳.** Field 를 정할 때(뒤가 The Frontier 에 대해 무엇을 읽나) · Field 가 넘치거나 모자란지 볼 때 · Unit 을 무엇으로 둘지 정할 때.
- **이름.** 컴퓨터 과학의 frontier 기반 탐색이 처리한 쪽과 처리하지 않은 쪽이 함께 닿는 것을 frontier 라 부른다. 사용자가 처음 낸 *전체 Unit 읽기* 는 쓰지 않았다 — *전체* 가 반대쪽(본 것 전부)을 가리키고, 읽히는 값 자체는 이미 The State 의 정의다 *(AI 판단 — 사용자가 이름을 정했다)*. *본 Unit 들과 아직 보지 않은 Unit 들이 함께 읽는 것* 에는 따로 이름을 두지 않는다.
- **상태.** 합의 2026-11-27(사용자 *"용어 The Frontier 라고 하겠습니다"*).

### The Requirement · The Rule · The Goal

- **뜻.** The Requirement 는 경우를 지우거나 차례를 매길 때 쓰는 규칙이다. 하는 일로 둘로 갈린다.
  - **The Rule** — 어기는 경우를 지운다(정의 3판의 *지킬 것*).
  - **The Goal** — 지우지 않고 차례를 매긴다(정의 3판의 *목표*).
- **정의에 든 고른 것.** 지우는 것과 차례를 매기는 것의 가름. 둘을 *거르기* 한 이름으로 묶었다가 목표를 빼기로 적은 일이 있었다(정의 3판 §0.4).
- **The Rule 의 이름.** 저마다 그 내용을 풀어 쓴 한국어 문장으로 부르고, 안에 든 용어만 영어로 쓴다. 예: *The Belt Line 하나는 The Belt Line Cap 까지* · *The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지*.
- **읽는 것에 따라 넷으로 나눠 건다** (옛 단계 0 ~ 3). The Rule 은 그것이 읽는 값이 처음 다 갖춰지는 자리에 건다.
  - The Value Table 만 읽는 The Rule
  - The Belt Line 하나를 읽는 The Rule
  - The Belt Line 사이를 읽는 The Rule
  - The Amount 를 읽는 The Rule

  정의 3판의 *단계*(split belt 할당량 계산 · 배열 등)와 섞이지 않게 번호로 부르지 않는다.
- **풀어 쓰는 말.** *The Rule 이 판정하려고 읽는 값* (옛 읽는 값).
- **옛 말.** 요구 · 지킬 것 · 목표(정의 3판) · 규칙(줄 표 초안).
- **상태.** 제안 2026-11-17.

### The Interim Rule

- **뜻.** 게임 사실도 앱의 목적도 아닌데, 지금 아는 셈 가운데 가장 나아간 것이라 임시로 거는 The Rule. 지금은 둘이다 — *이어진 번호* · *두 끝에서 같은 차례*(앱은 뜻마다 *한 끝에서 겹치지 않는다* · *두 끝 사이에서 교차하지 않는다* · *번호만 다른 것은 하나로* 세 걸음으로 건다). 셋째이던 *한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다* 는 둘째를 지키면 늘 지켜 지우는 것이 없어 2026-12-20 에 걷었다(유도 — [The Rule Book](The-Rule-Book/lineNumber.html) 6.5). 앱은 늘 켠다(2026-12-07 — 이 성질들은 작은 공간을 만드는 법이라, 스위치로 두면 끈 꼴이 공간의 기본 뜻이 된다. 끈 꼴은 정의하지 않고, 시험 전용 잣대 `ruler/rules.ts` 에서만 끈다).
- **빈 곳.** 무엇이 되면 거두는지가 아직 정해지지 않았다.
- **옛 말.** 과도기 규칙.
- **상태.** 제안 2026-11-17 · 늘 켠다 2026-12-07(경우의 수 식에 반영).

### The State

- **뜻(2026-11-27 — 머신이 Unit 인 셈으로).** 보는 Unit 넓히기에서 *k 째 Unit 까지 본 것* 하나를, 켠 The Rule 들이 앞으로 판정하려고 알아야 하는 것만 남겨 줄인 **행 하나**. 남긴 것 하나하나가 Field 이고, 모든 Field 가 같으면 같은 The State 다. 넷으로 정한다.
  1. **무엇의 The State 인가.** 경우가 아니라 *k 째 Unit 까지 본 것* 의 것이다. Unit 을 보는 차례는 보는 차례일 뿐이다 — 경우는 모든 Unit 을 한꺼번에 정한 것이고, 보는 동안 아무것도 고르지 않고 The Rule 을 어긴 것만 지운다(사용자 2026-11-20 *"여러 The Belt Line 들은 이론적으로 한번에 정해져야"*).
  2. **무엇을 기억하나.** The Frontier(본 Unit 들과 아직 보지 않은 Unit 들이 둘 다 닿는 것)에 대해 아직 보지 않은 Unit 들이 읽는 것만. 머신이 Unit 이면 The Frontier 는 The Belt Line 이라, Field 는 둘이다 — `Visit Status` · `Amount Region`(이름은 임시 — 용어 선정 대기 · [[The-State]] §6 · §9.1).
  3. **지킬 것 — 같은 The State 면 앞으로의 판정이 같다.** 같은 The State 에 든 둘은 뒤 Unit 에 무엇을 보든 켠 The Rule 의 판정이 모두 같아야 한다. Field 마다 그 근거를 [[The-State]] §6 에 적는다.
  4. **판정을 바꾸지 않는 차이는 버린다.** 3 을 지키는 안에서 기억하는 값을 줄인다 — 다른 켠 The Rule 이 판정을 함의하는 Field 는 두지 않는다.
- **예시로 따라가기 — [[The-State]](3판) · [[The-Extracting]].** 팩토리오만 아는 사람이 읽게, 보기 하나(The parent 2 대 × 16/s · The child 3 대 × 12/s · The Belt Line Cap 15/s)로 처음부터 따라간다.
- **The State 에 다는 수(The State 가 아니다).** 앞에서부터 센 수 — 이 The State 에 든 *k 째 Unit 까지 본 것* 의 가짓수. 뒤에서부터 센 수 — 이 The State 에서 끝까지 가서 The Rule 을 다 지키는 뒤 Unit 값의 가짓수.
- **The State 위에서 지우는 The Rule.** 받은 값만 읽는 둘과 *이어진 번호* 를 뺀 모든 The Rule — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도(2026-11-27). 옛 셈은 이 The Rule 을 지우지 못해 답을 꺼낸 뒤 하나씩 확인했다.
- **바로잡은 것.** 2026-11-17 오전의 뜻 *한 The Rule 이 판정하려고 읽는 값들의 한 벌* 은 셋이 모자랐다 — 무엇의 The State 인지 · *읽는* 값과 *기억하는* 값이 다르다는 것 · 같은 The State 의 판정이 같다는 것은 *뒤에 무엇을 보든* 이어야 한다는 것.
- **경우와 섞지 않는다.** 경우는 *무엇을 셀까* 이고 The State 는 *판정하려고 무엇을 기억할까* 다(사용자 2026-11-16 *"셈은 경우가 아니라 상태 위에서"*).
- **옛 뜻(2026-11-17 ~ 11-26).** *The Belt Line k 자리까지 채운 것* 의 행 — Field 여덟(`Non-Last Visited Machines` · `Visited Machines` · `Both-Visited Neighbors` · `Previous Bottom Machine` · `Previous Machines` · `Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load` — 이름 합의 2026-11-24). The Belt Line 이 Unit 이라 The Frontier 가 머신이었고, 머신 여섯 대씩에서 메모리가 모자랐다. 설명은 커밋 `a520962` 의 [[The-State]] 2판.
- **옛 말.** 상태.
- **상태.** 이름은 제안 2026-11-17. 뜻은 2026-11-27 에 머신이 Unit 인 셈으로 바꿨다(사용자 *"step 2 진행해주세요"* · *"네 step 3 진행해주세요"*).

### The Extracting(임시제목)

- **뜻(2026-11-27).** The Rule 을 `Apply Order` 로 차례로 켜 가며 보는 Unit 넓히기를 다시 돌려 Result Table 들의 행을 내고, The Rule 을 다 켠 셈에서 거꾸로 세어 끝까지 갈 수 있는 The State 만 따라 The child 1 Unit 부터 적어 답 하나(The Split Belt Candidate)를 꺼내는 일. 옛 셈은 The State 위에서 지우지 못하던 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 를 꺼낸 하나에 확인했다. 처음 보는 사람용 설명은 [[The-Extracting]].
- **The State 와 가르는 곳.** The State 는 Unit 을 보며 무엇을 기억하나(Field 와 그것만으로 판정이 같은 근거)이고, The Extracting 은 그 셈으로 Result Table 들을 내고 답을 꺼내는 일이다. 문서도 둘로 나눴다 — [[The-State]] · [[The-Extracting]](사용자 2026-11-24 — 새 문서의 경계 *"네 좋습니다"*).
- **이름.** 임시제목(사용자 2026-11-24 *"the ~~ing 이라고 임시제목을 짓겠습니다"* — *Extracting* 은 AI 권함, *답을 꺼낸다* 의 꺼내기). 사용자가 처음 *조합* 으로 부른 일이다. *조합* 은 쓰지 않았다 — 이 일에서 *조합* 은 *자리마다 하나씩 정한 것의 짝*(경우)이나 *Field 값의 짝*(The State 의 행)으로 읽히고, 경우의 수를 세는 글에서는 수학의 조합(n 개에서 순서 없이 r 개를 고르는 수)으로 읽힌다 *(AI 판단 — 사용자가 새 이름을 정했다)*. 품목 여럿 쪽의 *조합*(§4.6)은 그대로다.
- **상태.** 임시제목 2026-11-24.

### The Region Building(임시제목)

- **뜻(2026-11-27).** 머신 Unit 하나를 볼 때 `Amount Region`(양의 영역)을 짓고 적는 법에서, 남은 경우의 수와 꺼낸 답을 바꾸지 않고 헛일을 덜어 낸 것 — 몫 k 개를 지운 뒤 처음 부등식 k + 1 개보다 많이를 더해 나올 부등식은 짓지 않고(Chernikov 규칙), 방향이 같은 부등식은 가장 좁은 것 하나만 남기며, 영역이 늘 지키는 같음(늘 같음)을 기약 행 사다리꼴로 맞춰 같은 영역을 한 가지로 적는다. 문서 [[The-Region-Building]].
- **The State · The Forgetting 과 가르는 곳.** The State 는 무엇을 기억하나, The Region Building 은 그중 영역을 어떻게 짓고 적나, The Forgetting 은 기억할 것을 줄이나다. 앞의 것은 영역(점의 모음)을 바꾸지 않고, The Forgetting 은 다른 영역을 같은 The State 로 묶기도 한다(유도가 설 때만).
- **이름.** 임시제목 — 용어 선정이 필요하다(사용자 2026-11-27 *"제목은 임시 제목으로 적당히 영어이름으로 구분해서 정의바랍니다"* — *Region Building* 은 AI 권함). 대화에서는 *B* · *영역 짓기의 헛일 덜기* 로 불렀다. The Forgetting 과 함께 *헛일 덜기*(The Waste Reduction · 임시)로 묶어 불렀다.
- **상태.** 임시제목 2026-11-27.

### The Forgetting(임시제목)

- **뜻(2026-11-27).** The State 가 뒤에 남은 Unit 들의 판정이 가르지 않는 차이를 기억하지 않게 하는 것. 지금 하는 것은 하나 — 마지막 Unit 바로 앞에서는 영역 대신 *해가 있다* 만 남긴다(마지막 Unit 의 판정은 들르는 상태와 영역이 비어 있지 않음만 읽는다 · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 을 켜면 하지 않는다). 그 밖에서 잊는 길은 아직 모른다. 문서 [[The-Forgetting]].
- **가장 작은 기억과.** 가장 작은 기억(The-State §5.2)은 잊을 수 있는 끝이다 — 지은 The State 가 그 몇 배인가가 The Forgetting 이 줄일 몫이다(The Interim Rule 을 끈 느린 판 8 행 8.5 배 · 앱의 기본 10 × 6 8 행 2.6 배).
- **이름.** 임시제목 — 용어 선정이 필요하다(*Forgetting* 은 AI 권함 — The State 문서가 쓰는 *뒤가 가르지 않는 차이를 잊는다* 에서). 대화에서는 *C* · *기억 덜기* 로 불렀다.
- **상태.** 임시제목 2026-11-27.

### The Parent-Child Pair

- **뜻.** The parent 를 하나 이상, The child 를 0 개 이상 고른 것. 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)을 The State 로 판정할 때 이것마다 부등식 하나를 본다 — 고른 The parent 들이 받아야 할 The Amount 의 합은, 고른 The child 들이 낼 수 있는 The Amount 의 합과, *고른 The parent 를 들르면서 고르지 않은 The child 도 싣는 The Belt Line* 마다 많아야 The Belt Line Cap 으로만 채워진다. 이 부등식이 모든 The Parent-Child Pair 에 참이면 머신마다 The Belt Line 마다 주고받는 The Amount 를 나눌 수 있다(최대 흐름 · 최소 자르기 정리 — [[The-State]] §6.3).
- **두는 것만.** 받아야 할 합이 고른 The child 들이 낼 수 있는 합보다 작으면 부등식이 늘 참이라 두지 않는다. 보기 — The parent 2 대 × 16/s · The child 3 대 × 12/s 이면 고를 수 있는 3 × 8 = 24 가지 가운데 15 가지를 둔다.
- **조심할 곳.** *Pair* 는 The parent 무리와 The child 무리의 짝이다 — The parent 하나와 The child 하나로 읽기 쉽다. 그래서 하나를 가리킬 때는 고른 것을 함께 적는다: *The Parent-Child Pair (The parent 1 · 2, The child 3)* · *(The parent 1, The child 없음)*.
- **코드.** 옛 `Pair`(옛 `make/state.ts`) — 2026-11-27 에 걷었다. 머신이 Unit 인 셈은 양을 머신마다 몫으로 넣어 영역에 적어, 머신 무리마다의 부등식을 세지 않는다([[The-State]] §8). 이 말은 옛 셈의 설명(커밋 `a520962` 의 [[The-State]] 2판)과 날짜 박힌 기록에만 남는다.
- **옛 말.** 무리 짝 · 짝(임시용어 — 2026-11-21 ~ 11-24).
- **상태.** 합의 2026-11-24(사용자 *"짝(임시용어)의 영어 이름 -> Parent-Child Pair 로 확정하겠습니다"* · AI 확인 — 다른 이름과 겹치지 않는다). 셈에서 걷음 2026-11-27.

### The Split Belt Candidate

- **뜻.** 모든 The Belt Line 마다 The Child Visit Sequence 와 The Parent Visit Sequence 를 하나씩 고른 것. The Belt Line 수는 셈마다 정해 둔다. The Rule 은 The Split Belt Candidate 들을 받아 그 가운데 일부를 낸다 — 입력도 출력도 The Split Belt Candidate 들이다(2026-12-16 넓힘 · 그 전의 뜻은 아래 *옛 뜻*).
- **풀어 쓰는 말** (이름을 두지 않는다 — §1.3).
  - *모든 The Split Belt Candidate* — 처음 늘어놓은 전부(옛 *모든 경우* · 원점).
  - *걸음 k 까지 남은 The Split Belt Candidate 들* — `Apply Order` 의 k 째 The Rule 까지 지난 것.
  - *모든 The Rule 을 지나 남은 The Split Belt Candidate 들* — The Interim Rule 이 켜져 있으면 그것도 지난 것이다. The Arrangement 에 넘기는 하나는 이 가운데서 고르고, 고른 것은 Result Table : The Chosen Split Belt Candidate Table 에 적는다(§4.2).
- **The range of Amount 와.** The Split Belt Candidate 마다 셈하는 값이다. 비어 있는 것도 있는데, 양을 읽는 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)이 지우는 것이 바로 그것이다. 무엇이 The Split Belt Candidate 인가는 Visit Sequence 만으로 정해진다.
- **경우와.** 같은 것을 가리킨다. 하나 · 여럿을 가리킬 때는 이 이름을 쓰고, *경우* 는 *경우의 수* (센 수) 안에서 쓴다(§3 *경우*).
- **넓힌 까닭** *(2026-12-16)*. 사람들은 The Rule 을 *큰 집합의 후보들을 받아 그 부분 집합의 후보들을 내는 것* 으로 안다. 규칙 사이를 오가는 것을 다른 말(*경우들*)로 부르면, 화면이 사람이 아는 단위에서 멀어진다 — 걸음 4 의 화면이 두 줄이 같이 맡는 머신으로 값을 나누자, 그것이 후보의 어느 칸인지 보이지 않아 이해시키기 어려워진 데서 드러났다. 사전도 이미 두 뜻으로 쓰고 있었다: 이 항목은 *모든 The Rule 을 지나 남은 경우*, §4.2 의 2026-11-17 결정 기록은 *The Belt Line 을 The Belt Line 수만큼 고른 것* 이었다. 넓히면 뒤의 뜻 하나로 모인다.
- **대가.** 일상어 *후보*(아직 뽑힐 수 있는 것)와 조금 어긋난다 — 모든 The Split Belt Candidate 에는 처음부터 될 수 없는 것도 섞여 있다. *뽑을 대상으로 늘어놓은 것* 으로 읽는다(2026-10-30 철학 — 후보를 줄로 늘어놓고 요구로 뽑는다). 그리고 2026-12-16 전의 글은 이 이름을 옛 뜻으로 쓴다.
- **옛 뜻(2026-11-17 ~ 12-16).** 모든 The Rule 을 지나 남은 경우. 그 경우가 허락하는 The range of Amount 를 함께 담는다 — 지금 말로 *모든 The Rule 을 지나 남은 The Split Belt Candidate* 와 그 The range of Amount 다.
- **정의 3판과.** 정의 3판은 *줄을 짓는 데 필요한 정보가 같고 The Small Share Rule 이 허락하는 할당 표 전부* 로 정의한다. 짓는 정보가 곧 The Split Belt Candidate 이고, 머신마다 The Belt Line 마다 주고받는 The Amount 를 하나라도 나눌 수 있으면 위의 세 The Rule 을 지난 것이다. 그래서 정의 3판의 것은 *세 The Rule 과 The Small Share Rule 을 지나 남은 The Split Belt Candidate* 다 *(AI)*.
- **쓰는 법.** 줄여서 *Candidate* · *후보* 라고 쓰지 않는다 — 도달 가능 영역 배열도 *후보* 라는 낱말을 쓴다.
- **옛 말.** split belt 후보. *후보 = 할당 표 하나* 라는 정의 3판의 뜻은 버렸다.
- **상태.** 제안 2026-11-17 · 넓힘 합의 2026-12-16(사용자 *"넓힌다"*).

### 함께 들르는 머신 — 풀어 쓰는 말

- **뜻.** 한 끝에서 The Belt Line 둘 이상의 Visit Sequence 에 든 머신이다. The child 쪽과 The parent 쪽은 따로 본다. 들르는 차례와 The Amount 는 보지 않는다. 줄 둘만 놓고 볼 때는 *두 The Belt Line 이 함께 들르는 머신* 이라고 쓴다.
- **생기는 곳.** 모든 The Split Belt Candidate 를 만드는 법이다 — The Belt Line 마다 Visit Sequence 를 따로 고르므로 두 줄이 같은 머신을 고를 수 있다. The Rule 은 지우기만 하므로 이것을 새로 만들지 않는다. 그래서 정의를 어느 The Rule 이 아니라 여기에 둔다.
  - The Belt Line 이 그 끝의 머신보다 많으면 모든 The Split Belt Candidate 에 하나는 있다. 아니면 줄들이 고른 것에 따라 있거나 없다.
  - The parent 한 대가 받는 The Amount 가 The Belt Line Cap 보다 크면, 그 The parent 를 줄 하나만 들르는 The Split Belt Candidate 도 만들어지지만 The Amount 를 읽는 The Rule 들이 지운다.
- **대상으로 삼는 The Rule.** *한 끝에서 겹치지 않는다*(`Apply Order` 4)와 The Small Share Rule 1 · 2 · 3 이다. 이 머신이 없으면 넷은 아무것도 지우지 않는다. 네 The Rule 은 이 머신이 고른 나눔인지 어쩔 수 없는 나눔인지 가리지 않는다.
- **The Straddling Machine 과.** The Straddling Machine(§2)은 함께 들르는 머신 가운데 꼭 쓰는 The Belt Line 수보다 많은 줄과 주고받는 것만이다. 그것은 The Amount 를 읽어야 알 수 있고, 함께 들르는 머신은 Visit Sequence 만으로 안다.
- **이름을 두지 않는 까닭.** 이미 정한 이름(Visit Sequence)의 셈뿐이라 풀어 쓴다(§1.3). *나눠 갖는 머신* 으로 부르지 않는다 — 나누는 것은 The Amount 인데 이 말은 The Amount 를 보지 않는다.
- **같은 뜻의 말.** *The Belt Line 둘 이상과 주고받는 머신*(§2 The Straddling Machine · §6 split belt). 들른다는 것이 싣거나 집는다는 뜻이라 같은 머신을 가리킨다.
- **상태.** 합의 2026-12-20(사용자 *"이 정의로 두기"*).

### 입력 집합 · Filtered In Set · Filtered Out Set

- **뜻.** The Rule 하나가 받는 The Split Belt Candidate 들이 **입력 집합** 이다. 그 가운데 남기는 것들이 **Filtered In Set**, 지우는 것들이 **Filtered Out Set** 이다. 입력 집합 = Filtered In Set + Filtered Out Set 이고, 둘은 겹치지 않는다. `Apply Order` 의 k 째 The Rule 의 입력 집합은 k − 1 째의 Filtered In Set 이고, 식이 있는 첫 The Rule(`Apply Order` 3)의 입력 집합은 *모든 The Split Belt Candidate* 다. 그래서 `Apply Order` k 까지 건 뒤 남은 것은 k 째의 Filtered In Set 이고, 걸음 k 의 Filtered Out Set 은 `Apply Order` k 째 The Rule 이 지운 것이다.
- **원소 하나.** 두 집합의 원소 하나는 **Filtered In Split Belt Candidate** · **Filtered Out Split Belt Candidate** 다(줄 표 화면의 오른쪽 곁에 따라오는 두 후보).
- **원소 수.** 집합이 나타내는 The Split Belt Candidate 의 수다. 화면은 집합 곁에 이 수를 식으로 적는다(값은 마우스를 올리면 뜬다).
- **판정을 두는 자리.** *왜 지웠나* 는 Filtered Out Set 에만 붙인다. 입력 집합의 원소에 *지워진다* 를 붙이지 않는다 — 입력 집합에서 Filtered In Set 으로 가며 내린 판정이기 때문이다(2026-12-16 사용자 지적 · 계획 *후보 집합으로 보이기* 고침 5).
- **이름의 까닭.**
  - *입력 집합* *(2026-12-16)*. 사람들은 The Rule 을 *큰 집합을 받아 그 부분집합을 내는 것* 으로 안다(사용자 *"입력 : 큰집합의 'Split belt 후보들' … 출력 : 큰집합의 부분집합"*). 수학 말을 그대로 쓰면 사람이 아는 단위에서 멀어지지 않는다(§1.1 — 정의 없이 읽어도 같은 뜻이라 한국어다).
  - *Filtered Out* *(2026-12-17)*. 사용자가 *Filtered* 를 제안했다. 영어에서 *filtered list* · *filtered rows* 는 보통 거른 **뒤 남은 것** 으로 읽혀 반대 뜻이 되기 쉬워, 걸러져 나간 것을 뜻하는 *Filtered Out* 으로 했다 *(AI 판단 · 사용자 고름)*.
  - *Filtered In* *(2026-12-18)*. 남은 것도 같은 짝으로 지었다(사용자 안 · *Selected In* 과 견줌). *filter in* · *filter out* 은 영어에 있는 짝이라 하나를 알면 다른 하나가 읽힌다. *Selected* 는 고르기(The Goal · 고른 줄 수 · 고른 하나)와 겹쳐 버렸다 *(AI 판단 · 사용자 받음)*.
  - *Set* · *Split Belt Candidate* *(2026-12-18)*. 짝 뒤의 낱말이 단위(집합 · 원소 하나)를 말한다. 같은 짝을 Visit Sequence 단위에도 쓰므로(아래) 단위 낱말을 빼지 않는다.
- **옛 말.** *출력 집합*(2026-12-16 ~ 12-18 — 지금 Filtered In Set) · *Filtered Out*(집합 · 2026-12-17 ~ 12-18 — 지금 Filtered Out Set) · *지운 것*(화면 · 2026-12-16 ~ 12-17) · 화면의 *남은 후보 · 지운 후보 · 남은 후보 하나 · 지운 후보 하나*(2026-12-18 — 계획 *후보 집합으로 보이기* 고침 39 · 40).
- **상태.** 입력 집합 합의 2026-12-16(사용자 *"권한 말로 바꾼다"*) · Filtered Out 합의 2026-12-17(사용자 *"Filtered Out"*) · Filtered In Set · Filtered Out Set · 원소 하나의 이름 합의 2026-12-18(사용자 *"고친 안으로 넣기"*).

### Filtered In Visit Sequence · Filtered Out Visit Sequence

- **뜻.** 한 끝의 칸 하나(The Belt Line 하나의 한 끝)에 들 수 있는 Visit Sequence 가운데, 그 칸에서 Filtered In Set 의 후보가 하나라도 쓰는 것이 **Filtered In Visit Sequence**, 하나도 쓰지 않는 것이 **Filtered Out Visit Sequence** 다.
- **판정은 후보에 남는다.** The Rule 은 The Split Belt Candidate 를 거르지 Visit Sequence 를 거르지 않는다 — 이 둘은 Filtered In Set 을 칸 하나에 비춘 결과다. 이어진 번호(`Apply Order` 3)는 칸 하나만 읽어, 둘이 그 규칙의 판정과 같이 갈린다(번호가 이어진 것 · 번호 사이가 빈 것). 줄 둘 이상을 함께 읽는 The Rule(4 부터)에서는 Visit Sequence 하나가 Filtered Out Set 의 후보에도, Filtered In Set 의 후보에도 쓰일 수 있다 — 그때 그것은 Filtered In Visit Sequence 다.
- **보기(The child 6 대 · `Apply Order` 3).** 칸 하나가 고르는 Visit Sequence 120 가지 가운데 Filtered In Visit Sequence 가 36 가지(`[1, 2]` 처럼 번호가 이어진 것), Filtered Out Visit Sequence 가 84 가지(`[1, 3]` 처럼 번호 사이가 빈 것)다.
- **이름의 까닭** *(2026-12-18)*. 후보 단위의 짝을 그대로 쓰고 뒤의 낱말로 단위를 가른다 — 화면이 *Filtered Out* 을 후보와 Visit Sequence 둘에 같이 쓰던 겹침을 푼다. 규칙이 Visit Sequence 를 판정한 것처럼 읽힐 수 있는 대가는 위 *판정은 후보에 남는다* 의 정의로 막는다 *(AI 판단 · 사용자 받음)*.
- **옛 말.** 화면의 *남는 것* · 칸 안의 *Filtered Out*(2026-12-18 — 계획 *후보 집합으로 보이기* 고침 34 ~ 43).
- **상태.** 합의 2026-12-18(사용자 *"고친 안으로 넣기"*).

### Visit Sequence 의 형태 — 일상어

- **뜻.** 한 끝의 Visit Sequence 를, 벨트가 그 끝의 The Machine Column 을 어떻게 지나가나로 나눈 무리. 나누는 물음은 지금까지 지난 걸음이 묻는 것만 쓰고, 그 물음들의 답이 모두 같은 두 Visit Sequence 는 같은 형태다.
  - ① 머신 몇 대에서 싣나(집나) — *하나* · 둘 이상. 원점을 만드는 법에서 온다(§2 *가짓수*).
  - ② 둘 이상이면 벨트가 위에서 아래로 지나나, 아래에서 위로 지나나 — *↓* · *↑*. 같은 곳에서 온다(Visit Sequence 는 번호가 커지는 쪽이나 작아지는 쪽으로만 들른다 — [[The-State]] §1.3).
  - ③ 둘 이상이면 처음 머신과 마지막 머신 사이의 머신에서 모두 싣나 — *빠짐없이* · *건너뜀*. `Apply Order` 3 의 문장 *"한 Visit Sequence 가 들르는 머신은 번호가 이어진다"* 에서 온다. *건너뛴다* 는 벨트가 그 머신 앞을 지나기만 하고 싣지 않는다는 뜻이다([[The-State]] 와 같은 말).
- **보기(The parent 3 대).** 원점의 형태는 셋이다 — 하나 `[1]` · `[2]` · `[3]`, ↓ `[1, 2]` · `[1, 3]` · `[2, 3]` · `[1, 2, 3]`, ↑ `[2, 1]` · `[3, 1]` · `[3, 2]` · `[3, 2, 1]`. `Apply Order` 3 을 지나면 ③ 이 ↓ 와 ↑ 를 둘씩 갈라 다섯이 된다 — ↓ 빠짐없이 `[1, 2]` · `[2, 3]` · `[1, 2, 3]` 과 ↓ 건너뜀 `[1, 3]`(↑ 도 같은 꼴). 건너뜀의 둘이 그 걸음의 Filtered Out Visit Sequence 다.
- **형태 이름에 판정을 넣지 않는다.** 이름은 모양만 말한다(*↓ 건너뜀*). Filtered In 인지 Filtered Out 인지는 따로 적는다 — 판정은 Filtered Out Set 에만 붙인다(위 항목).
- **고른 까닭** *(AI · 사용자 2026-12-17 합의)*. 물음을 지어내지 않는다 — 원점을 만드는 법과 The Rule 의 문장에서만 온다(2026-12-14 판정 나무의 물음과 같은 잣대). 형태 하나가 가짓수 식의 항 하나다 — 원점은 n + (2ⁿ − 1 − n) + (2ⁿ − 1 − n), `Apply Order` 3 의 Filtered In Visit Sequence 는 n + C(n, 2) + C(n, 2), Filtered Out Visit Sequence 는 g + g. 하나 · ↓ · ↑ · 건너뜀은 벨트가 머신 앞을 지나는 실제 모양이라, The Split Belt Candidate 의 데이터 구조만 아는 사람도 `[1, 3]` 을 *1 다음 3, 2 는 지나치기만 한다* 로 읽는다. 버린 나눔은 가장 위 머신마다(어느 걸음도 묻지 않는다) · 원소마다(일반화가 없다) · 조건 하나(글자 · 부등식을 알아야 읽는다).
- **대가.** 걸음마다 물음이 늘면 형태도 는다. 원점과 `Apply Order` 3 은 물음 ① · ② 가 같아 형태 이름이 겹치고, 차이는 ③ 으로 갈린 형태에서만 보인다.
- **이름.** 이 저장소의 *형태* 는 배치 모양을 뜻해 왔다(배선 형태 · 클러스터 형태 — [[용어사전]]). 이것도 벨트가 지나는 모양이라 뜻은 같은 쪽이고 범위만 Visit Sequence 하나로 좁아, *Visit Sequence 의 형태* 로 붙여 부른다. Visit Sequence 를 다루는 것이 분명한 자리에서는 *형태* 로 줄인다.
- **범위.** `Apply Order` 3 까지다 — 이 형태는 이어진 번호가 The Split Belt Candidate 에서 읽는 부분(칸 하나 = Visit Sequence 하나)을 가른 것이다. 같은 날 사용자가 *단위는 Visit Sequence 하나* 라던 말을 고쳐, 모든 The Rule 에서 The Split Belt Candidate 들이 보이고 The Rule 마다 제가 읽는 부분으로 부분형태를 짓는다고 했다(*"모든 규칙에서 모두 'Split belt 후보들' 을 볼수있어야하고, 각 규칙이 모듈처럼, 그 'Split belt 후보들' 을 부분형태를 구성해야된다"*). The Belt Line 둘 이상을 함께 읽는 걸음(4 부터)의 부분형태는 그 걸음을 지을 때 정한다.
- **화면.** 지금 화면에는 형태를 칸에 적는 자리가 없다. 원점 걸음의 형태 표(`FormRows`)와 원점표(`CandFrame` — 칸마다 형태와 수)는 2026-12-18 후보 모듈 표(옛 이름 끝 상태 표 · `FormulaView.tsx` 의 `EndStateTable`)로 바꾸며 걷었다 — 형태는 Apply Order 3 까지의 물음으로 가른 무리라, 줄 사이를 읽는 The Rule 이 더해지면 칸마다의 형태와 수로는 남은 것을 적을 수 없었다. 후보 모듈 표의 칸에는 *Visit Sequence 하나* 라는 칩이 들고, 실제 Visit Sequence 는 칩을 누르면 열리는 출처 창과 오른쪽 곁의 후보 하나에 있다.
- **상태.** 합의 2026-12-17(사용자 *"합의하고 바꾸기"* — 초안 `tempPlanDocs/후보-집합으로-보이기/형태-정의-초안.md`).

### 조건제시법 · 원소나열법 — 일상어

- **뜻.** 집합을 적는 두 법이다(중학교 수학의 말 그대로). **조건제시법** 은 원소를 글자로 두고 글자의 범위와 조건을 적는다 — 번호가 이어진 The Child Visit Sequence 는 `[t, t+1, …, b]` · 1 ≤ t ≤ b ≤ n, 아무 머신이나 들르는 것은 `[m₁, m₂, …, m_k]` · 1 ≤ m₁ < m₂ < … < m_k ≤ n. **식만으로 집합이 갈려야 한다** — 두 집합을 같은 `[t, …, b]` 로 적고 차이를 덧말(*사이의 머신은 아무것이나* · *빠짐없이*)에 미루면 `…` 이 *빠짐없이* 로 읽혀 두 집합이 같아 보인다(2026-12-16 사용자 지적). **원소나열법** 은 원소를 늘어놓는다 — `[1]` · `[1, 2]` · `[2, 1]` ….
- **값을 보이는 차례와.** 화면은 집합을 조건제시법으로 먼저 보이고(접힌 꼴), 펼치면 글자 값마다 한 행, 다시 펼치면 원소나열법이다. 원소 수는 *이 조건제시법이 원소 몇 개를 나타내나* 로만 곁에 둔다. 철학의 *경우를 늘어놓아 세지 않는다* 는 *원소나열법으로 세지 않는다* 와 같은 말이다.
- **나눠 적은 집합.** 한 집합을 조건제시법 여럿으로 나눠 적을 수 있다. 걸음 4(*한 끝에서 겹치지 않는다*)는 두 줄이 맡는 구간 둘의 놓임을 관계마다 하나씩 다섯으로 나눠 적는다. 나눈 것도 집합이라 따로 이름을 두지 않는다(§1.3).
- **옛 말.** *틀* (2026-12-09 ~ 12-16 — 조건제시법으로 적은 것 하나). *The Template Unfolding* (값을 보이는 차례의 이름으로 권했다가 합의 전에 걷었다 — template 이 틀이다).
- **상태.** 합의 2026-12-16(사용자 *"권한 말로 바꾼다"*).

## 4. 표와 화면

### 4.1 The Table · Field — 정하는 중

#### The Table

- **뜻(제안).** 같은 종류의 것을 행 하나에 하나씩 담고, 모든 행이 같은 Field 에 답하는 것. 사전에 정의가 있는 것만 The Table 이다. 꼴은 목적(보는 표 · 셈하는 표)이 정한다(§1.5 — 2026-11-24, 옛 *정규화한 것만* 2026-11-17).
- **여럿을 말할 때.** *The Table 셋* · *The Table 들*(§1.2).
- **정의의 꼴.** 이름 · 목적 · 행 하나는 무엇 하나인가 · Field 목록(이름 · 묻는 것 · 값의 종류) · 무엇이 행을 가르나 · 만드는 곳과 읽는 곳. 아래 §4.2 가 이 꼴로 적은 것이다(목적은 2026-11-24 에 더해 아직 적지 않았다 — 지금 표는 모두 셈하는 표다).
- **아닌 것.** 화면(여러 The Table 을 보인다) · 문서 속의 표(일상어 — 그 열은 *칸*).
- **영어로 부르는 까닭.** 사전에 정의가 있어야 한다는 고른 것이 든다. 그리고 문서 속의 일상어 *표* 와 갈라야 한다(§1.1 · §1.3) *(AI)*.

#### Field

- **뜻(제안).** The Table 의 모든 행이 답하는 물음 하나.
  - **값의 꼴은 목적이 정한다** — 목록 · 모음이어도 된다(2026-11-24 · §1.5). 옛 규칙 *행 하나는 Field 하나에 값을 꼭 하나 갖는다 · 값 하나는 목록이 아니다*(사용자 2026-11-17 *"정규화 시키려면 따로 둬야겠죠. '1 to 2 to 3 to 4 to 5' 이렇게 표현할게 아니잖습니까"*)는 정규화의 규칙이라 거뒀다. §4.2 의 표들은 그 꼴로 지었고 그대로 둔다. *없음* 을 값으로 둘지는 아래 *정하는 중*.
  - **정할 때 셋을 적는다.** 이름 · 묻는 것 · 값의 종류(들 수 있는 값 전부).
  - **같은 이름의 Field 는 어느 The Table 에 있든 같은 것을 묻고 같은 값을 갖는다** *(합의 2026-11-17 — 사용자가 그대로 옮겨 적음 · 정규화 전의 *같은 이름도 The Table 이 다르면 다른 The attribute 다* 를 뒤집음)*. 그 이름으로 다른 The Table 의 행을 잇는다 — The Chosen Split Belt Candidate Table 의 `Belt Line` 과 The range of Amount Table 의 `Belt Line` 은 같은 물음이라, 이으면 The Belt Line 마다 Visit Sequence 와 The range of Amount 가 함께 나온다. 묻는 것이 다르면 이름도 다르다 — The Cumulative Table 의 `First Belt Line` · `Last Belt Line` 은 *더하는 구간의 두 끝* 을 물어 `Belt Line` 과 이름이 다르다. 2026-11-20 에 Field 이름을 영어로 맞추며 이 규칙으로 옛 `차례` · `머신` 이 둘씩 갈렸다(§4.2). 뒤집은 까닭: 옛 규칙은 아래 보기처럼 한 데이터가 두 모양을 가질 때 생긴 것인데, 정규화로 모양이 하나가 되어 같은 이름이 남는 쓰임은 잇는 것뿐이다. **2026-11-24 — 꼴이 다시 목적을 따르게 됐어도 이 규칙은 남긴다**(§1.5 의 남기는 것 1). 그 거꾸로(*같은 물음은 Field 하나로*)는 목적이 정한다 — 읽는 글의 The State 는 끝을 가르지 않고 Field 여덟로 두고, 코드는 끝마다 값을 따로 둔다.
  - **행을 가르는 Field 를 정의에 적는다.**
  - **The Table 의 정의가 먼저다.** 행 하나가 무엇인지 서야 Field 가 선다.
- **행은 정상적인 것만** *(합의 2026-11-17 — 사용자 *"저희가 표에서 다룰 줄이나 Visit Sequence 들은 정상적인 것들만 행으로 존재했으면"*)*. 그 행 하나만 읽고 판정하는 The Rule 이 지운 것은 행이 되지 않는다. 지금 꼴이 이미 그렇다 — The Visit Sequence Table 에는 *이어진 번호* 가 지운 Visit Sequence 가 없고, The Belt Line 과 The Split Belt Candidate 는 표에 없으며 The Rule 을 다 지킨 하나만 행이 된다. 한 Visit Sequence 가 어느 The Belt Line 에서는 되고 다른 The Belt Line 에서는 안 되면 그 행은 남는다 — 그 판정은 The Belt Line 을 고를 때 한다.
- **정하는 중인 것(2026-11-17).**
  - **칸이 비어도 되나(*없음* 을 값으로 두나).** 위와 다른 물음이다 — 행은 있는데 그 행의 어느 Field 값이 없는 것. `id` 를 두지 않고 The Cumulative Table 을 넓히면서, 지금 *없음* 은 정규화 전인 The Value Table 에만 남았다 — `모듈`(모듈 밖의 값) · `수`(수가 아닌 값) · `기다리는 것`(이미 정해졌다). 한 낱말이 세 뜻이다. The Value Table 을 정규화할 때 정한다. 보통의 정규화가 빈 칸을 막지는 않는다 — 막는다면 따로 고르는 것이다 *(AI)*.
    - **비는 칸의 첫 사례는 거뒀다(2026-11-20 — 사용자 *"네 좋습니다"*).** 2026-11-18 에는 Result Table : The Rule 마다 남은 수의 칸을 비우고 까닭을 `센 법` 이 말하게 했다. 다시 따져 보니 `센 법` 의 값 넷 가운데 셋은 행이 아니라 The Rule 이 정하고(규칙 1), *세지 않음* 은 *하나를 찾고 멈췄다* 와 *못 찾고 멈췄다* 를 섞었으며, 한도 둘은 어느 표에도 없었다. 그래서 넷으로 나눴다 — Parameter Table : The Rule Table 의 `Counting Method`(식으로 셈 · The State 로 셈 · 하나씩 확인) · Result Table : The Remaining Count Table 은 `Confirmed Count` 하나(*다 셌나* · *위 끝* 은 쿼리라 표 정의에 행 사이의 식으로 적는다) · The State 의 가짓수는 Result Table : The Remaining State Count Table 로 떼고 · 한도 둘은 Parameter Table : The Count Setting Table(`Full Count Limit` 4,000 · `Build Try Limit` 3,000). 비는 칸이 없어졌다(§4.2).
  - ~~**셈해서 나오는 값은 The Table 들에 두지 않는다**~~ — **둘로 고쳐 합의했다**(2026-11-17 사용자 *"제안해주신대로 하겠습니다"*). 처음 이 규칙을 권한 까닭은 셋이었다 — 같은 사실이 두 곳에 있으면 고칠 때 어긋난다 · 읽는 사람이 행마다 새로 무엇을 말하나를 따져야 한다 · 함께 보여야 읽기 좋은 값은 가독성을 다룰 때 셈해서 보이면 된다. 셋이 받치는 것은 *같은 사실을 두 번 두지 않는다* 까지였고, 문장 그대로 걸면 받은 값 말고는 남는 표가 없었다 — 경계가 정해지지 않던 까닭이다. 계산 구조를 적을 자리도 필요했다(사용자 *"계산 구조를 파악하기 위해선 어디에다가는 적어둬야"*).
    1. **~~다른 Field 나 다른 The Table 에서 쿼리로 나오는 Field 를 두지 않는다.~~(2026-11-24 거둠 — 셈한 값도 둔다, 2 대로 읽는 것과 셈하는 법을 적으면) 행들 사이에 늘 성립하는 식은 그 The Table 의 정의에 적는다.** 행은 지우지 않는다 — 행을 지우면 정의에 예외가 들고(*마지막 The Belt Line 은 빼고*) 어느 것을 빼는지가 임의이며, Result Table 은 손으로 고치지 않고 통째로 다시 셈해 어긋날 일이 없다. 일반 SQL 의 정규형도 Field 사이의 관계를 다루고, 행들 사이의 식은 표에 붙이는 조건(제약)으로 적는다.
    2. **셈해서 만드는 The Table 은, 무엇을 읽어 어떻게 셈하는지를 정의에 적는다.** 셈한 값을 두는 것을 막지 않고, 셈하는 법이 빠지는 것을 막는다. 일반 SQL 이 셈하는 법을 view 의 정의에 적는 것과 같은 자리다. §4.2 의 정의마다 *읽는 것 · 셈하는 법* 이 이것이다.
    - **걸어서 바뀐 것** — Parameter Table : The Value Table 의 `정해지는 단계` · `정해졌나` 가 빠졌고(코드에서도 걷었다 — 단계는 `stagesOf` 가 쿼리로 낸다), 두 범위 표의 `id` 가 빠졌다.
- **보기 — 정규화 전, 같은 데이터가 행 하나에 따라 두 모양을 가진 것.** 기본값에서 남는 The Split Belt Candidate 14 개 가운데 둘이다.

  행 하나 = The Split Belt Candidate 하나(지금 The Split Belt Candidate List 의 모양):

  | id | Belt Line 수 | Belt Line 1 child | Belt Line 1 parent | Belt Line 2 child | Belt Line 2 parent | Belt Line 3 child | Belt Line 3 parent |
  |---|---|---|---|---|---|---|---|
  | 1 | 3 | [1] | [1] | [2] | [2] | [3] | [3] |
  | 2 | 3 | [1, 2] | [1, 2] | [2] | [2] | [3] | [3] |

  행 하나 = The Split Belt Candidate 하나의 The Belt Line 하나(옛 줄 표 화면의 모양):

  | id | Belt Line | child | parent |
  |---|---|---|---|
  | 1 | 1 | [1] | [1] |
  | 1 | 2 | [2] | [2] |
  | 1 | 3 | [3] | [3] |
  | 2 | 1 | [1, 2] | [1, 2] |
  | 2 | 2 | [2] | [2] |
  | 2 | 3 | [3] | [3] |

  `id` 는 보기로 붙인 수다. 앞의 모양에서 *`child`* 라는 Field 는 없다 — `Belt Line 1 child` · `Belt Line 2 child` · `Belt Line 3 child` 셋이 있다. 뒤의 모양에서는 `child` 가 하나다. 행 수도 2 와 6 으로 다르다. 그래서 *그 표의 `child`* 는 어느 The Table 인지를 말해야 뜻이 선다.
- **정한 것(사용자 2026-11-17) — The Table 은 정규화한다. 2026-11-24 에 의무에서 거뒀다(§1.5 *표의 꼴은 목적이 정한다*) — 아래 까닭의 *The Rule 이 읽는 것을 행과 Field 로 적을 수 있다* 는 이름 하나에 뜻 하나와 정의가 맡는다.** 뒤의 모양(행 하나 = The Belt Line 하나)에서 한 걸음 더 가, `child` · `parent` 의 Visit Sequence 도 들르는 머신마다 행으로 나눈다.
  - **까닭.** 앞의 모양은 Field 수가 The Belt Line 수를 따라 늘어 목록 하나가 The Belt Line 수 하나만 담는다. 정규화하면 Field 가 정해지고, The Rule 이 읽는 것을 행과 Field 로 적을 수 있다.
  - **옛 판단을 거둔 것.** 여러 모양의 표를 만든 까닭은 *행이 거의 끝없어 보통의 SQL 데이터와 다르다* 와 읽는 사람의 가독성이었다. 가독성은 기능이 완성된 뒤에 다룬다. 2026-11-14 의 *조건을 만족하는 split belt 후보는 이러이러합니다 라고 말해 주는 표* 가운데 보이는 꼴(The Board · 줄 표 초안의 화면)도 그때 다룬다.
  - **정규화가 뜻하지 않는 것.** 모든 경우의 행을 하나씩 만드는 일. The Table 의 정의는 행 하나가 무엇이고 Field 가 무엇인가만 정한다. 세고 지우는 일은 The State 위에서 식으로 하고(§3), 행은 고른 The Split Belt Candidate 의 것만 만든다.
  - **지금.** 정의는 §4.2 — Parameter Table 열셋 · Option Table : The Visit Sequence Table · Result Table 다섯.
- **쓰는 법.** *속성* 은 쓰지 않는다(property 와 섞인다). 조사는 *필드* 로 읽어 — Field 는 · 를 · 가 · 와 · 로. 여럿이면 *Fields* 나 *Field 들*(§1.2). 코드 객체 · 게임 데이터 · 블루프린트의 *필드* 는 일상어로 소문자 *field* 나 *필드* 로 쓴다 — 대문자로 시작하는 Field 는 The Table 의 것만이다. 코드에서 The Table 의 행 하나의 타입(`AmountRangeRow` · `CumulativeRow`)이 가진 field 가 그 The Table 의 Field 하나하나다(`line` = `Belt Line` · `lo` = `Lower Bound` …).
- **이름을 Field 로 한 까닭** *(AI 판단 2026-11-17)*. attribute 는 우리말로 옮기면 쓰지 않기로 한 *속성* 이 되고, 소문자로 시작해 다른 정의한 말과 꼴이 달랐다. Field 는 표의 열을 가리키는 흔한 말이고, 위처럼 코드의 행 타입과 하나하나 맞는다. Column 은 The Machine Column 과 겹쳐 버렸다. 대가 — 이 저장소의 문서는 *필드* 를 코드 객체 · 블루프린트의 칸으로 이미 많이 쓴다(약 90 곳). 처음에는 The 가 그 둘을 가른다고 했으나 *The Field* 가 영어로 어색해(§1.2 마지막 규칙) 2026-11-18 에 The 를 뗐고, 지금은 **대문자로 시작하는 Field** 가 그 둘을 가른다.
- **옛 말.** attribute · The attribute(2026-11-15 ~ 11-17) · The Field(2026-11-17 ~ 11-18).
- **바로잡은 곳(2026-11-17).** The Board 를 설명하며 Field 를 *Visit Sequence 를 나눈 조각* 으로 적은 적이 있다. 그것은 줄 표 초안 6 의 화면이 그린 열에 무엇이 들었나였지 Field 의 뜻이 아니다. 그 조각들(머신마다 *싣나* · *차례*)은 정의한 어느 표의 열도 아니었다.
- **상태.** 이름 Field 는 합의 2026-11-17(사용자 제안 *"Field 는 어떻습니까?"* · AI 판단 *좋다*) · The 를 뗀 것은 2026-11-18(사용자). 뜻 가운데 *같은 이름 = 같은 물음* · *행은 정상적인 것만* 은 합의, 빈 칸 · 셈한 값의 경계는 정하는 중. *표의 열*(합의 2026-11-15)로는 모자랐다(사용자 2026-11-17 *"attribute 는 항상 표와 관련이 있습니다 · 정의를 정정해야겠습니다"*).

### 4.1.1 The Table 의 종류 셋 — Parameter Table · Option Table · Result Table

The Table 은 행 하나가 무엇을 말하나로 세 종류로 가른다(합의 2026-11-17 — 사용자 *"네 세종류로 가르고"* · 이름은 사용자가 Given Table 대신 Parameter Table 을 골랐다). 행이 많은가 적은가는 기준이 아니다.

| 종류 | 행 하나가 말하는 것 | 가르는 물음 | 지금 드는 표 |
|---|---|---|---|
| **Parameter Table** | *이 값은 이것이다* — 정해진 것. 행들이 모두 함께 참이다 | 쿼리를 시작하기 전에 다 있고, The Rule 이 읽기만 하나 | 위저드 설정 · 고른 것 · 게임 데이터 · The Rule Table · The Count Setting Table — 열셋(§4.2). 코드는 아직 The Value Table 하나 |
| **Option Table** | *이것이 될 수 있다* — 고를 수 있는 것. 같은 자리의 행들은 서로 대신한다 | 경우 하나를 만들 때 이 표에서 행을 고르나(경우의 수가 이 표에서 곱해지나) | The Visit Sequence Table |
| **Result Table** | *고른 것은 이것이고, 그것을 셈하면 이렇다* | 하나를 고른 뒤에만 행이 있나 | The Remaining Count Table · The Remaining State Count Table · The Chosen Split Belt Candidate Table · The range of Amount Table · The Cumulative Table |

- **종류는 쿼리에 달려 있다.** 여기서는 The Split Belt Candidate 를 만드는 쿼리로 갈랐다. 위저드에서 고른 값은 위저드에서는 고른 것이지만 이 쿼리에서는 받는 값이라 Parameter Table 에 든다. 고른 하나는 이 쿼리의 Result Table 이지만 The Arrangement 에게는 받는 값이다.
- **일반 SQL 과.** SQL 은 표를 이렇게 가르지 않는다 — 저장한 것인가 쿼리로 나온 것인가(base table · view), 쿼리 안의 어느 자리인가로 가른다. 자리로 옮기면 Option Table 은 `FROM` 에서 여러 행에 걸쳐 도는 표, Parameter Table 은 매개변수(parameter), Result Table 은 쿼리의 결과다. 꼭 같은 구분은 제약 풀이 쪽에 있다 — parameter · decision variable 의 domain · solution.
- **이름을 둔 까닭.** 종류마다 거는 규칙이 다르다(아래 표) — 정의에 고른 것이 든다(§1.3).
- **종류의 이름에는 The 를 붙이지 않는다**(사용자 2026-11-17 *"The Parameter Table 에서 The 는 뺍시다 Option Table, Result Table 도 빼주세요"*). §1.2 의 마지막 규칙이 이것을 일반으로 올렸다(2026-11-18 — Field 도 같다) — 표 하나의 이름(The Value Table)에는 그대로 붙인다. 까닭은 사용자가 적지 않았다. AI 가 읽은 것: The 가 붙은 이름은 표 하나를 가리키고, 종류는 여러 표에 붙는 말이라 `Parameter Table : The Value Table` 에서 어느 쪽이 표의 이름인지가 The 로 보인다.
- **버린 이름.** Given(사용자가 Parameter 를 골랐다 — SQL 의 말과 맞는다) · Input · Output(어느 단계의 입력인가에 따라 뒤집힌다) · Fact(데이터 웨어하우스의 다른 뜻) · Choice(고를 수 있는 것과 고른 것 양쪽으로 읽힌다) · Domain(정의를 찾아 읽어야 한다) · Candidate(The Split Belt Candidate 가 쓴다).
- **섞지 않는다.** Option Table 의 행은 고를 수 있는 것 하나이고, The Split Belt Candidate 는 그것을 The Belt Line 마다 고른 것이다. The Rule 을 다 지킨 것은 *모든 The Rule 을 지나 남은 The Split Belt Candidate* 다(2026-12-16 — 그 전에는 이 이름이 그것만 가리켰다).

#### 부르는 꼴 — 종류를 앞에 붙인다 (과도기 규칙)

The Table 을 말할 때는 늘 종류를 앞에 붙여 `종류 : 표 이름` 으로 쓴다(사용자 2026-11-17 *"현재는 과도기 이기때문에 그냥 제말대로"*).

```
Parameter Table : The Value Table
Option Table : The Visit Sequence Table
Result Table : The range of Amount Table
Result Table : The Cumulative Table
Result Table : The Chosen Split Belt Candidate Table
Result Table : The Remaining Count Table
```

- **뒤의 둘과 고른 하나는 AI 가 같은 꼴로 넓혔다.** 사용자가 적은 보기는 앞의 둘이다. 사용자의 글에는 `Given Table : The Value Table` 로 적혀 있었는데, 같은 글에서 Given 대신 Parameter 를 골라 Parameter 로 적었다.
- **붙이는 곳.** 문장. 코드 · 기록 · 표의 머리 · 문서의 제목은 §1.2 대로 이름표라 붙이지 않는다 *(AI)*.
- **얻는 것** *(AI)*. 읽는 사람이 표를 볼 때마다 어느 규칙이 걸리는지 안다 — 종류를 가르지 않고 규칙을 걸어 경계가 정해지지 않던 일(*셈해서 나오는 값은 두지 않는다*)이 되풀이되지 않는다. 새 표를 말하려면 종류부터 정해야 해, 종류가 없는 표가 글에서 드러난다(2026-11-18 까지의 고른 하나).
- **대가** *(AI)*. 표를 말할 때마다 글이 길어진다 — §1.5 의 *말할 때마다 다 적지 않는다* 와 같은 까닭이 여기에도 걸린다. 종류가 쿼리에 달려 있어(위), 붙인 종류는 한 쿼리에서만 참이다. 쌍점이 기록의 쌍점(`child: [1, 2]`)과 겹친다.
- **다시 볼 때 — 아래 가운데 하나가 일어나면.**
  1. **한 표가 두 쿼리에서 다른 종류가 되는 글을 처음 쓸 때.** The Arrangement 가 고른 하나를 받는 것을 이 표들로 적거나, 품목 여럿을 함께 보는 단계를 적기 시작할 때다. 그때는 앞에 붙인 종류가 한쪽 쿼리에서 틀린 말이 된다 — 어느 쿼리의 종류인지를 함께 적거나 규칙을 거둔다.
  2. **§4.2 의 모든 The Table 정의에 종류가 적히고, 아래 *종류마다 거는 규칙* 이 합의 상태가 될 때.** 종류는 정의에서 한 번 말하면 되어, 말할 때마다 붙일 까닭이 줄어든다.
  3. **The Value Table 을 정규화해 Parameter Table 이 여러 표로 갈릴 때.** 표 이름을 새로 짓는 때라, 이름 안에 종류를 넣을지 이 규칙과 함께 정한다.

#### 종류마다 거는 규칙

지금까지 표에 대해 정한 규칙을 종류에 따라 다시 적은 것이다 *(AI 2026-11-17 — 규칙은 합의한 것이고, 종류마다 어떻게 거나는 제안이다. 사용자 물음 "어떤 규칙이 있었고, 종류에 따라 어떻게 걸었어야 할지")*.

**셋 모두에 같게 거는 규칙(2026-11-24 고침).** 같은 이름의 Field 는 같은 것을 묻는다 · 정의(목적 · 행 하나 · Field · 행을 가르는 Field)가 있는 것만 The Table 이라고 부른다 · 셈한 값은 읽는 것과 셈하는 법을 적는다. 옛 *값 하나는 목록이 아니다 · Field 수가 다른 값(The Belt Line 수)을 따라 늘지 않는다 · 정규화한 것만* 은 거뒀다(§1.5).

**종류마다 다르게 거는 규칙.** 정할 때는 종류를 가르지 않았다 — 그때 보던 표를 함께 적는다.

| 규칙 (정할 때 보던 표) | Parameter Table | Option Table | Result Table |
|---|---|---|---|
| ~~쿼리로 나오는 Field 를 두지 않고~~(2026-11-24 거둠), 행 사이의 식은 정의에 적는다 (합의 — 셋에 같게 건다) | 걸어서 `정해지는 단계` · `정해졌나` 가 빠졌다. 셈한 행은 그대로 둔다 | 걸 것이 없다 · 대신 *빠짐없이 다 있다* 를 지킨다 | 두 범위 표의 `id` 가 빠졌다. 행은 다 두고 The Cumulative Table 의 정의에 행 사이의 식을 적었다 |
| 셈해서 만드는 The Table 은 읽는 것과 셈하는 법을 정의에 적는다 (합의) | 셈한 행마다 `식` · `읽는 행` 으로 이미 지킨다 | 정의에 적는다 — 머신 수에서 만드는 법 | 정의에 적는다 — 고르는 법 · 부등식 |
| 행은 정상적인 것만 (The Visit Sequence Table) | 걸 것이 없다 — The Rule 이 이 표의 행을 지우지 않는다 | 그 행만 읽고 판정하는 The Rule 이 지운 것은 행이 아니다 | The Rule 을 다 지킨 하나의 행만 있다 |
| `id` 를 두지 않는다 (옛 The Split Belt Candidate List) | 정할 때 다루지 않았다. The Value Table 의 `id` 는 모듈 · 값의 종류 · 품목을 붙인 것이라 뜻이 있는 Field 로 갈라야 한다 | 어느 행들이 함께 고르였나를 적는 번호를 두지 않는다. `Visit Sequence` 의 번호는 남는다 — 그 번호가 가리키는 머신들이 표 안에 다 있다 | 고른 것이 하나면 두지 않는다. 지금 두 범위 표에 남아 있다. 여럿을 함께 들면 품목 줄로 가른다 |
| 표가 담는 단위는 Visit Sequence · The Belt Line 과 The Split Belt Candidate 는 담지 않는다 (The Visit Sequence Table) | 걸 것이 없다 | 더 작은 것을 고른 것으로 나오는 것은 담지 않는다 | 고른 묶음을 담는 곳은 여기뿐이고 하나만 담는다 |
| 표가 드는 것은 (가) 짓는 데 꼭 필요한 정보 · (나) 받는 머신을 다 돌리는지 따지는 데 꼭 필요한 정보 (옛 split belt 후보 목록 · 추가정보표 1) | **기준을 정한 적이 없다.** 제안 — The Rule 이나 Option Table 을 만드는 법이 읽는 값만. 지금은 설명하는 Field 가 함께 있다 | 고를 수 있는 것 전부 — (가)의 재료 | (가)는 고른 하나, (나)는 두 범위 표 |
| 레시피 · 머신 · 벨트가 다 정해져야 선다 (줄 표 전체) | 모든 행이 정해진 값이다. `정해졌나` · `기다리는 것` 은 위저드의 진행을 보이는 것이라 이 쿼리의 Parameter Table 의 것이 아니다 | Parameter Table 이 다 선 뒤에만 있다 | 같다 |
| 칸이 비어도 되나 — 정하는 중 (The Value Table) | 지금 빈 칸이 다 여기 있다. 여러 종류의 값이 한 표에 있어서라 표를 가르면 없어진다 | 빈 칸이 없다 | 빈 칸이 없다 |
| The Rule 은 읽는 값이 처음 다 갖춰지는 자리에 건다 (철학) | 이 표만 읽는 The Rule 은 Option Table 을 만들기 전에 건다 | 한 Visit Sequence 만 읽는 The Rule 은 이 표의 행을 지운다. 여럿을 읽는 The Rule 은 고르는 자리에서 The State 로 건다 | 여기에 The Rule 을 걸지 않는 것이 목표다. *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 만 지은 것에 건다 — 모르는 곳 |
| 두 범위 표는 고른 하나에만 셈한다 · 끝에는 사용자가 정한 기준에 가장 맞는 것 하나 | 걸 것이 없다 | 걸 것이 없다 | 이 종류의 정의다 |

### 4.2 The Table 들 — 정의의 꼴로

품목 줄 하나의 셈이 읽고 내는 The Table 전부다 — Parameter Table 열셋 · Option Table 하나 · Result Table 다섯, 그리고 The Table 이 아닌 view 셋. 행마다 Field 마다 값이 하나이고, Field 수가 The Belt Line 수를 따라 늘지 않는다. 품목 줄이 여럿이면 갈라 담기만 한다(2026-11-18 — 함께 쓰는 것은 하나의 품목 기능을 다 지은 뒤).

- **이름(2026-11-20).** Field 이름은 모두 영어다(사용자 *"영어로 맞춰주세요"*). Field 이름은 이름표라(§1.2) 팩토리오 낱말(레시피 · 머신 · 품목)도 영어로 쓴다 — §1.1 의 물음은 문장 속 낱말에 건다. 문장에서는 지금처럼 한국어로 쓴다. Field 이름에는 The 를 붙이지 않는다(`Rule` · `Belt Line`). Result Table : The Chosen Split Belt Candidate Table · The Remaining Count Table · The Remaining State Count Table, Parameter Table : The Count Setting Table, Field `Confirmed Count` · `Counting Method` · `Full Count Limit` · `Build Try Limit` 은 합의(사용자 *"다른 영어 이름 전부 좋습니다"*). 그 밖의 표 이름(Parameter Table 들 · view 들 · Parameter Table : The Rule 을 The Rule Table 로)과 Field 이름은 같은 꼴로 AI 가 지은 제안이다.
- **같은 이름 = 같은 물음이라 갈라 지은 것** *(AI 2026-11-20)*. 옛 `차례` 둘 → `Visit Order`(벨트가 몇째로 들르나) · `Apply Order`(The Rule 을 몇째로 거나). 옛 `머신` 둘 → `Machine`(머신 이름) · `Machine Number`(The Machine Column 의 몇째 머신). 옛 `한 대가 내는 양` · `한 대가 받는 양` → `Output Per Machine` · `Input Per Machine`. 재료 · 산출의 개수는 The Amount(/s)와 갈라 `Quantity`.

> **정한 것 — `id` 를 두지 않는다 · 표가 담는 단위는 Visit Sequence 다**(사용자 2026-11-17 *"id 를 두지 않는 꼴 좋습니다. Visit Sequence 로 가는 방향 좋습니다"* — 그 앞의 물음 *"Id 를 통해서 후보를 기억하지 않는 방법은 어떨까요? '다양한 줄이 있다' 라는 사실과 데이터만 사용해서, 요구조건에 맞는 줄을 조합하는 것"*).
> - **까닭.** `id` 는 *이 행들이 한 The Split Belt Candidate 다* 를 적는다. 그것을 적으려면 The Split Belt Candidate 가 먼저 만들어져 있어야 해서, `id` 를 둔 표는 경우를 하나씩 만들어야만 채울 수 있다. `id` 를 빼면 표는 머신 수만으로 다 채워지고 작다(머신이 셋씩이면 42 행). 단위를 The Belt Line 이 아니라 Visit Sequence 로 둔 것도 같은 까닭이다 — The Belt Line 은 Visit Sequence 둘을 고른 것이라 머신이 열 대씩이면 4,145,296 가지인데, 한 끝의 Visit Sequence 는 2,036 가지다.
> - **표에 담지 않는 것.** The Belt Line(child 의 Visit Sequence 하나 × parent 의 Visit Sequence 하나)과 The Split Belt Candidate(The Belt Line 을 The Belt Line 수만큼 고른 것)는 고를 수 있는 것으로 담지 않는다. The Rule 을 다 지키는 것을 하나 고르면 Result Table : The Chosen Split Belt Candidate Table 의 행이 생긴다. The Arrangement 가 받는 것이 이것과 Option Table : The Visit Sequence Table 이다.
> - **두 범위 표는 고른 하나에만 셈한다.** The Belt Line 하나의 The Amount 는 함께 고른 다른 The Belt Line 에 따라 달라진다.

#### Parameter Table 들 — 받은 값

셈하지 않는다. 위저드에서 고른 것과 게임 데이터, 그리고 The Rule 과 셈의 한도다. 행을 가르는 Field 는 굵게 적었다.

| 표 | 행 하나 | Field |
|---|---|---|
| The Wizard Setting Table | 위저드 설정 한 벌(행이 늘 하나) | `Target Recipe` · `Machine Count Mode`(처리량 기준 · 최소) · `Target Throughput`(/s — 처리량 기준일 때만. 빈 칸이 남은 곳은 여기 하나 — 위저드의 표를 다룰 때 정한다) |
| The Chosen Belt Table | 위저드에서 고른 벨트 하나 | **`Belt`** |
| The Chosen Machine Table | 위저드에서 고른 머신 하나 | **`Machine`** |
| The Internal Ingredient Table | 모듈 안에서 만들기로 고른 재료 하나 | **`Item`** |
| The Recipe Override Table | 기본과 다른 레시피로 만들기로 고른 품목 하나 | **`Item`** · `Recipe` |
| The Recipe Table | 게임 데이터의 레시피 하나 | **`Recipe`** · `Category` · `Crafting Time`(초) |
| The Recipe Ingredient Table | 레시피 하나가 쓰는 재료 하나 | **`Recipe`** · **`Item`** · `Quantity`(한 번에 쓰는 개수) · `Item Type`(item · fluid) |
| The Recipe Product Table | 레시피 하나가 내는 품목 하나 | **`Recipe`** · **`Item`** · `Quantity` |
| The Machine Table | 게임 데이터의 머신 하나 | **`Machine`** · `Crafting Speed` |
| The Machine Category Table | 머신 하나가 만들 수 있는 분류 하나 | **`Machine`** · **`Category`** |
| The Belt Table | 게임 데이터의 벨트 하나 | **`Belt`** · `Belt Speed`(belt_speed — 한 틱에 몇 칸) |
| The Rule Table | The Rule 하나 | 아래 |
| The Count Setting Table | 셈의 한도 한 벌(행이 늘 하나) | 아래 |

**Parameter Table : The Rule Table** (옛 이름 Parameter Table : The Rule · 2026-11-18 — 지우는 과정을 Result Table 로 두며 생겼다)

| Field | 묻는 것 | 값의 종류 |
|---|---|---|
| **`Rule`** | 어느 The Rule 인가 | The Rule 의 이름 — 내용을 풀어 쓴 문장(The Small Share Rule 은 1 · 2 · 3 의 세 행) |
| `Reads` | 판정하려고 읽는 값이 처음 다 갖춰지는 자리 | Parameter Table 만 · Visit Sequence 하나 · The Belt Line 사이 · The Amount |
| `Interim` | The Interim Rule 인가 | 예 · 아니오 |
| `Enabled` | 켰나 | 켰다 · 껐다 |
| `Apply Order` | 몇째로 거나 | 1 부터 센 수 — `Reads` 의 자리 차례를 따르고, 한 자리 안에서는 The Interim Rule 을 앞에 둔다(2026-12-07 — 늘 켜는 The Interim Rule 은 작은 공간을 만드는 법이라 먼저 건다 · 옛 차례는 뒤에, 2026-11-18) |
| `Counting Method` | 이 The Rule 까지 남은 경우를 어떻게 세나 | 식으로 셈 · The State 로 셈(옛 값 *하나씩 확인* 은 2026-11-27 에 걷었다) |

`Counting Method` 는 그 The Rule 이 무엇을 읽는가와, 우리가 그것을 The State 로 읽을 줄 아는가로 정해진다. 2026-11-27 부터 Parameter Table 만 · Visit Sequence 하나를 읽는 The Rule 이 식으로 셈, 나머지가 The State 로 셈이다 — *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도 머신을 Unit 으로 보면 The State 로 센다(옛 셈은 하나씩 확인 — 2026-11-20, §2). 끈 The Rule 은 Result Table 에 행이 없다.

`Enabled` 를 바꿀 수 있는 것은 The Interim Rule 둘과 *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 이다. 앱의 기본은 The Interim Rule 을 켜고 이 The Rule 을 끈다(2026-11-27 — 켜나는 따로 판단한다 · §2 *켜나*). 나머지 The Rule 은 게임 사실 · 앱의 목적이라 늘 켠다.

**앱과 잣대(2026-12-07).** 앱의 The Rule Table(`make/rules.ts`)에는 `Counting Method` 가 없고 `Enabled` 도 바꾸지 않는다 — The Interim Rule 은 늘 켜고 *The Small Share Rule 3* 은 꺼 둔다. 앱은 식이 정의된 The Rule(*이어진 번호* — `make/formula.ts`. *The Small Share Rule 1* 의 정의는 같은 날 `Apply Order` 를 바꿔 걷었다)까지 식으로 세고, 나머지는 미구현으로 드러낸다(옛 셈으로 메우지 않는다). `Counting Method` 와 켜고 끄기는 시험 전용 잣대(`ruler/rules.ts`)에만 있고, 차례는 잣대도 앱의 `Apply Order` 를 그대로 따른다.

**다른 The Rule 에 들어 있는 The Rule(2026-12-20).** 어떤 The Rule 을 지키면 늘 함께 지켜지는 The Rule 이다. 따로 하는 일이 있을 때만 두고, 그 일을 여기 적는다(기준은 [The Rule Book](The-Rule-Book/index.html#criteria)).

| 들어 있는 The Rule | 이것을 지키면 늘 지킨다 | 까닭 | 그래도 두는 일 |
|---|---|---|---|
| The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다 | *The parent 는 모두 다 받는다* 와 *The Belt Line 하나는 The Belt Line Cap 까지* | 줄마다 Cap 까지만 나르므로, 다 받은 양의 합은 줄 수 × Cap 을 넘지 못한다 | 경우를 만들기 전에 안 되는 줄 수를 지운다 — 가장 적은 줄 수가 여기서 나온다 |
| The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다 | *The parent 는 모두 다 받는다* 와 *The child 한 대는 낼 수 있는 The Amount 까지* | 다 받은 양의 합은 The child 들이 낼 수 있는 합을 넘지 못한다 | 경우를 만들기 전에 안 되는 품목 줄을 멈춘다 |

*한 끝에서 겹치지 않는다* · *두 끝 사이에서 교차하지 않는다* · *번호만 다른 것은 하나로* 는 서로 들어 있지 않다(2026-12-20 에 둘째 · 셋째의 문장을 바꾼 뒤 — 그 전에는 셋째가 앞의 둘을 품었다 · [The Rule Book](The-Rule-Book/lineNumber.html) 6.7). *The Belt Line k 는 두 끝에서 다 위에서 k 째다* 는 셋을 다 건 결과다.

The Small Share Rule 3 의 문장은 1 · 2 를 담지 않는다 — 마지막이 아닌 줄이 둘일 때를 말하지 않는다. 시험의 잣대(`make/amount.ts` 의 `sharesHold`)만 그때도 어긴 것으로 센다. 켤지 정할 때 문장과 셈 가운데 어느 쪽이 맞나를 함께 정한다.

**Parameter Table : The Count Setting Table** (2026-11-20 · Field 를 바꿈 2026-11-27 · 2026-12-07 부터 시험 전용 잣대에만 있다 — 앱의 식에는 The State 가 없다)

| Field | 묻는 것 | 값 |
|---|---|---|
| `State Count Limit` | 머신 Unit 하나를 본 뒤 The State 가 이보다 많으면 멈추고 까닭을 낸다 | 50,000 |

AI 가 정한 수다(2026-11-27 — 정할 때 잰 판에서 가장 많은 것은 The Interim Rule 을 끈 4 × 9 / 4 × 9 · The Belt Line 셋의 2,932 가지였다. 같은 날 뒤에 잰 앱의 기본 12 × 6 / 12 × 6 · The Belt Line 다섯은 30,495 가지로 한도의 6 할이다 — [[The-State]] §5.3). 이름은 임시다 — 용어 선정이 필요하다. 옛 Field `Full Count Limit`(4,000 · 하나씩 확인하는 The Rule 을 다 세는 한도) · `Build Try Limit`(3,000 · 다 세지 않을 때 지어 보는 수의 끝)은 하나씩 확인과 함께 걷었다.

개발용 시간 한도(300 초 — 품목 줄 하나의 셈이 이보다 오래 걸리면 멈추고 까닭을 낸다)는 Field 가 아니다 — 코드 안의 수(`ruler/build.ts` 의 `DEV_TIME_LIMIT_MS` — 잣대에만 있다)다. 목표는 오래 걸려도 답을 내는 것이고, 셈을 빠르게 해 가며 이 한도는 걷는다(2026-11-27 사용자). 수는 AI 가 정했다 — 끝까지 센 판 가운데 가장 오래 걸린 것(95 초)의 세 배쯤. 헛일을 덜어 낸 뒤 가장 오래 걸리는 것은 앱의 기본 12 × 6 / 12 × 6 의 138 초다([[The-State]] §5.3).

#### view 들 — 쿼리로 낸 것 (The Table 이 아니다)

view 는 이름 붙인 쿼리이고, 그 정의가 읽는 것과 셈하는 법이다(규칙 2). 쿼리로 나오는 수는 규칙 1 로 Parameter Table 의 Field 가 아니라서 여기서 보인다. 옛 Parameter Table : The Value Table 의 `식` · `읽는 행` · `규칙` 이 여기로 옮겼다.

| view | 행 하나 · 가르는 것 | 셈하는 법 |
|---|---|---|
| Module View | 모듈 하나 · `Module`(나무 안의 자리 — 루트 0, 그 자식 0.0 · 0.1 …) | The Wizard Setting Table 의 `Target Recipe` 에서 시작해, The Recipe Ingredient Table 가운데 The Internal Ingredient Table 에 든 품목마다 그 품목을 내는 레시피를 자식 모듈로 붙인다(재귀 쿼리). Field `Recipe` · `Parent Module` · `Item` · `Machine` · `Output Per Machine` · `Machine Count`. `Machine` 은 The Chosen Machine Table 가운데 그 레시피의 분류를 만들 수 있는 것 중 `Crafting Speed` 가 가장 큰 것(사용자 2026-11-18 · 코드 `machineForRecipe` 와 같다 — 모듈마다 사람이 고르는 길이 생기면 그 고른 것이 Parameter Table 이 된다). `Output Per Machine` = 산출 `Quantity` × `Crafting Speed` ÷ `Crafting Time`. `Machine Count` = 올림(내야 하는 양 ÷ `Output Per Machine`) — 내야 하는 양은 루트는 `Target Throughput`, 자식은 부모 모듈의 `Total Input` |
| Module Input View | 모듈 하나가 받는 재료 하나(안에서 만드는 재료만) · `Module` · `Item` | `Input Per Machine` = 재료 `Quantity` × `Crafting Speed` ÷ `Crafting Time`, `Total Input` = `Machine Count` × `Input Per Machine` |
| Item Link View | 품목 줄 하나(자식 모듈이 내는 품목을 부모 모듈이 받는 것) · `Item Link` — 자식 모듈로 가린다(나무라 자식마다 부모 · 품목이 하나) | Field `Parent Module` · `Item` · `Parent Count` · `Parent Input Per Machine` · `Child Count` · `Child Output Per Machine` · `Belt Line Cap` · `Surplus` · `Min Belt Line Count`. `Belt Line Cap` = 고른 벨트 가운데 가장 빠른 것의 `Belt Speed` × 480 ÷ 2(레인 하나). `Surplus` = The child 가 낼 수 있는 합 − The parent 가 받는 합. `Min Belt Line Count` = 올림(The parent 가 받는 합 ÷ `Belt Line Cap`) |

#### Option Table : The Visit Sequence Table

- **행 하나.** 모듈 하나에서 될 수 있는 Visit Sequence 하나가 들르는 머신 하나. 어느 The Split Belt Candidate 의 것인지는 적지 않는다.
- **Field.**

  | 이름 | 묻는 것 | 값의 종류 |
  |---|---|---|
  | **`Module`** | 어느 모듈의 머신을 들르나 | Module View 의 `Module` |
  | **`Visit Sequence`** | 그 모듈의 몇째 Visit Sequence 인가 | 1 부터 센 수 — 지운 번호는 비어 있다 |
  | **`Visit Order`** | 벨트가 그 Visit Sequence 에서 몇째로 들르나 | 1 부터 센 수 |
  | `Machine Number` | 들르는 머신이 The Machine Column 의 위에서 몇째인가 | 1 ~ 그 모듈의 `Machine Count` |

- **읽는 것 · 셈하는 법.** Module View 의 `Machine Count` 만 읽는다. 들르는 머신을 하나 이상 고르는 길을 모두 내고, 둘 이상이면 차례를 둘(번호가 커지는 쪽 · 작아지는 쪽) 둔다. Visit Sequence `[1, 2]` 는 행 둘이다(`Visit Order` 1 · `Machine Number` 1, `Visit Order` 2 · `Machine Number` 2). 번호는 들르는 머신 수가 적은 것부터.
- **행을 지우는 The Rule.** Visit Sequence 하나만 읽는 The Rule 은 이 표의 행을 지운다 — 지금은 The Interim Rule *이어진 번호* 하나다(머신이 셋이면 `[1, 3]` · `[3, 1]` 을 지워 9 가지가 남는다).
- **모듈로 가르는 까닭(2026-11-18).** 품목 줄 여럿이 같은 부모 모듈의 행을 함께 읽는다 — 같은 머신이라는 것이 표에 나온다. 옛 `끝`(child · parent)은 품목 줄과 모듈에서 나온다.
- **만드는 곳 · 읽는 곳.** `visitSequences` · `visitRows`(`make/visit.ts`) — 코드 `VisitSequenceRow`. The State 위의 셈(`ruler/machine.ts` — 2026-11-27)이 끝마다 남긴 Visit Sequence 를 고를 수 있는 것으로 읽는다(2026-11-20 — 옛 `listCandidates` 를 갈음했다). 앱의 식(`make/formula.ts` — 2026-12-07)은 *이어진 번호* 가 남긴 행을 읽는다.
- **옛 말.** split belt 후보 목록 · The Split Belt Candidate List(행 하나가 The Split Belt Candidate 하나 · Field 가 `Belt Line k child` …) · `id` 를 둔 꼴.
- **상태.** 이름 · `id` 를 두지 않는 꼴 · 단위는 합의 2026-11-17. 모듈로 가르는 것은 2026-11-18.

#### Result Table : The Remaining Count Table

- **행 하나.** 품목 줄 하나 · The Belt Line 수 하나에서 켠 The Rule 하나.
- **Field.**

  | 이름 | 묻는 것 | 값의 종류 |
  |---|---|---|
  | **`Item Link`** | 어느 품목 줄인가 | Item Link View 의 `Item Link` |
  | **`Belt Line Count`** | The Belt Line 몇 개로 셈했나 | `Min Belt Line Count` 부터 처음으로 남는 경우가 있는 수까지 |
  | **`Rule`** | Parameter Table : The Rule Table 의 어느 것인가 — 켠 것만 | The Rule Table 의 `Rule` |
  | `Confirmed Count` | `Apply Order` 로 그 The Rule 까지 다 지킨다고 확인한 경우의 수 | 0 이상의 수 |

- **읽는 것 · 셈하는 법.** Option Table : The Visit Sequence Table 에서 그 품목 줄의 두 모듈 행 · Item Link View · The Rule Table · The Count Setting Table 을 읽는다. `Counting Method` 대로 센다 — 식으로 셈은 곱셈(모든 경우는 끝마다 Visit Sequence 가짓수의 곱을 `Belt Line Count` 만큼 곱한 것), The State 로 셈은 머신 Unit 을 하나씩 보며 The State 마다 든 경우의 수를 든다(§3 *Unit · 보는 Unit 넓히기* — 2026-11-27. 옛 셈은 The Belt Line 을 하나씩 더했고, 하나씩 확인은 The State 로 끝까지 갈 수 있는 경우만 따라 지어 하나마다 선형 계획법으로 확인했다).
- **행 사이의 식 (규칙 1 — 쿼리로 나오는 것은 Field 로 두지 않는다).**
  - *다 셌나 · 아래 끝 · 위 끝* — 2026-11-27 에 걷었다. 늘 다 센다(하나씩 확인이 없다). 옛 식: *다 셌나* = `Counting Method` 가 하나씩 확인이 아니거나 앞 행의 `Confirmed Count` ≤ `Full Count Limit` · 다 세지 않으면 위 끝이 앞 행의 수이고 `Confirmed Count` 는 1(하나 이상 있다) 또는 0(모른다).
  - *남는 경우가 있다* = `Confirmed Count` ≥ 1. 모르면 다음 The Belt Line 수로 간다 *(AI — 정한 규칙에서 따라 나옴)*.
  - 지운 수는 앞 행과의 차다. 맨 앞의 *모든 경우* 는 The Rule 이 아니라 행이 아니다.
- **행의 수(2026-11-18).** `Belt Line Count` 는 가장 적은 줄 수부터 처음으로 남는 경우가 있는 수까지 — 사이의 수는 *왜 이 수로는 안 되나* 를 보인다.
- **만드는 곳 · 읽는 곳.** 앱(2026-12-07 — 경우의 수 식의 뼈대 `makeItemLink`(`make/build.ts`))은 식이 정의된 The Rule 까지의 행만 낸다(`MakeResult` 의 `lines.tried` · `steps`) — 나머지 The Rule 의 행은 미구현으로 드러낸다. 앱의 줄 수는 2026-12-18 부터 화면이 고른다(`LinePick`) — 가장 적은 줄 수 하나에서 시작해 원점 띠의 「한 줄 추가하기」 로 늘린 데까지 행을 내고, 고른 줄 수로 뒤 걸음을 센다(사용자 *"그 줄 5개가 추가됨과 동시에, 선택된 상태입니다. 그러면 이제 모든 이후 단계는 줄수 5개 기준으로 계산되는것입니다"*). 위 *행의 수*(처음으로 남는 경우가 있는 수까지)와 앱의 행은 그날부터 다르다 — 어느 쪽으로 맞출지는 정하지 않았다. 표 전체(코드 `RemainingCountRow`)는 시험 전용 잣대 `countItemLink`(`ruler/build.ts`)가 내고, 식의 값을 이것과 대조한다(`make/formula.test.ts`). 수는 Table 초안 6 과 같다(`ruler/ruler.test.ts` — 2026-11-20). 옛 `remainingRange` 는 2026-11-27 에 걷었다.
- **옛 꼴.** Result Table : The Rule 마다 남은 수(2026-11-18 ~ 11-20) — `남은 경우의 수` · `남은 The State 수` · `센 법`(식으로 셈 · The State 로 셈 · 하나씩 확인 · 세지 않음). `센 법` 의 값 셋은 The Rule 이 정해 규칙 1 에 걸렸고, *세지 않음* 은 *하나 이상 있다* 와 *모른다* 를 섞었으며, 비는 칸이 생겼다(§4.1 의 거둔 첫 사례).
- **상태.** 꼴 · 이름 합의 2026-11-20.

#### Result Table : The Remaining State Count Table

- **행 하나.** 품목 줄 하나 · The Belt Line 수 하나에서 `Counting Method` 가 The State 로 셈인 켠 The Rule 하나.
- **Field.** **`Item Link`** · **`Belt Line Count`** · **`Rule`** (Result Table : The Remaining Count Table 과 같다) · `State Count` — 그 The Rule 까지 켜고 머신 Unit 을 하나씩 볼 때 The State 가 가장 많은 Unit 의 가짓수(0 이상 — 앞에서 남는 경우가 다 지워졌으면 0 · 2026-11-27. 옛 셈은 마지막 자리까지 지키는 The State 의 가짓수). 코드 `RemainingStateCountRow` — 시험 전용 잣대(`ruler/build.ts`)만 낸다. 앱의 식에는 The State 가 없어 이 표가 없다(2026-12-07).
- **읽는 것 · 셈하는 법.** Result Table : The Remaining Count Table 과 같은 셈에서 나온다. The State 는 그 자리까지 켠 The Rule 이 읽는 Field 로 된 행이라, The Rule 이 늘면 Field 가 늘어 가짓수가 늘 수 있다(정의대로다).
- **떼어 낸 까닭(2026-11-20).** 이 Field 는 The State 로 세는 The Rule 의 행에만 값이 있다. 일부 행에만 해당하는 Field 를 떼는 것이 정규화의 보통 꼴이고, 그러면 비는 칸이 없다.
- **상태.** 꼴 · 이름 합의 2026-11-20.

#### Result Table : The Chosen Split Belt Candidate Table

- **행 하나.** 품목 줄 하나에서 고른 The Belt Line 하나의 한 끝.
- **Field.**

  | 이름 | 묻는 것 | 값의 종류 |
  |---|---|---|
  | **`Item Link`** | 어느 품목 줄의 것인가 | Item Link View 의 `Item Link` |
  | **`Belt Line`** | 그 품목 줄의 몇째 The Belt Line 인가 | 1 부터 센 수 |
  | **`Module`** | Option Table : The Visit Sequence Table 과 같다 — 그 품목 줄의 자식 모듈이면 child 끝, 부모 모듈이면 parent 끝 | 모듈 |
  | `Visit Sequence` | Option Table : The Visit Sequence Table 과 같다 | 그 모듈의 번호 |

- **잇는 것.** `Module` · `Visit Sequence` 로 Option Table : The Visit Sequence Table 과 이으면 The Belt Line 마다 들르는 머신이 나온다. `Item Link` · `Belt Line` 으로 두 범위 표와 잇는다.
- **읽는 것 · 셈하는 법.** Result Table : The Remaining Count Table 과 같은 셈(The Rule 을 다 켠 것)에서, 뒤에서부터 센 수로 끝까지 가는 Unit 값만 따라 꺼낸다 — 머신 Unit 차례로, Unit 마다 The Belt Line 1 부터 *이것 하나만 → 들르지 않는다 → 커지는 쪽으로 시작 → 작아지는 쪽으로 시작*, 들르는 중이면 *여기서 끝 → 건너뛴다 → 가운데* 를 먼저 본다(Visit Sequence 번호의 차례를 머신마다 따른다 · The Goal 이 아직 없다 · 2026-11-27). *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* 도 그 셈 안에서 판정한다. 옛 셈은 Visit Sequence 번호가 작은 값부터 고르고 이 The Rule 을 다 고른 뒤 하나씩 확인했다 — 꺼낸 하나가 품목 줄 c(U11)에서 달라졌다.
- **만드는 곳 · 읽는 곳.** 시험 전용 잣대 `countItemLink`(`ruler/build.ts`) — 코드 `ChosenRow`. 같은 셈이 이 표를 The Visit Sequence Table 과 이은 옛 꼴 `CandidateRow`(The Belt Line 마다 머신 번호의 목록)도 함께 내고, The Arrangement 가 그것을 받는다. 앱(2026-12-07 — `make/build.ts`)은 아직 고르지 않는다 — 끝에서 무엇을 고르나(초안 1 의 ③-가 · ③-나)가 열린 결정이라 미구현으로 드러낸다.
- **옛 말 · 옛 꼴.** 고른 The Split Belt Candidate 하나(이름 미정 — 2026-11-17 ~ 11-20). 행 하나가 The Belt Line 하나이고 Field 가 `Belt Line` · `child` · `parent` 였다가, 같은 물음을 끝마다 한 번씩 물은 것이라 `끝` 을 올렸고(2026-11-17), 품목 줄을 갈라 담으며 `끝` 대신 `Module` 을 썼다(2026-11-18).
- **상태.** 꼴 2026-11-18 · 이름 합의 2026-11-20.

#### Result Table : The range of Amount Table

- **행 하나.** 품목 줄 하나에서 고른 The Belt Line 하나.
- **Field.**

  | 이름 | 묻는 것 | 값의 종류 |
  |---|---|---|
  | **`Item Link`** · **`Belt Line`** | Result Table : The Chosen Split Belt Candidate Table 과 같다 | |
  | `Lower Bound` · `Upper Bound` | 이 The Belt Line 의 The Amount 가 될 수 있는 가장 작은 값 · 가장 큰 값 | /s 의 수 |
  | `Lower Included` · `Upper Included` | 그 끝 값 자체가 될 수 있나 | 넣는다 · 뺀다 |

- **읽는 것 · 셈하는 법.** 그 품목 줄의 Result Table : The Chosen Split Belt Candidate Table · Option Table : The Visit Sequence Table · Item Link View 를 읽는다. 머신마다 The Belt Line 마다 주고받는 The Amount 를 모르는 수로 놓은 1 차식 부등식(The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Belt Line 하나는 The Belt Line Cap 까지 · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다*)에서 그 The Belt Line 의 The Amount 의 가장 작은 값과 가장 큰 값을 내고, 그 끝에 닿는 해가 있나로 끝을 넣나를 가린다.
- **행 사이의 식.** 한 품목 줄의 모든 행의 The Amount 를 더하면 그 품목 줄의 *The parent 가 받는 The Amount 의 합* 이다.
- **만드는 곳 · 읽는 곳.** `rangesOf`(`make/amount.ts` — 머신마다 The Belt Line 마다 모르는 수를 둔 꼴 · 2026-11-20 옛 수직선 꼴 `amountRangeRowsOf` 를 갈음했다). 코드 `AmountRangeRow` — field `line` = `Belt Line` · `lo` · `hi` = `Lower Bound` · `Upper Bound` · `loIn` · `hiIn` = `Lower Included` · `Upper Included`(`Item Link` 는 아직 없다 — 품목 하나만 셈한다). 화면(줄 표)의 *양* 이 읽는다.
- **옛 말.** 추가정보표 1 의 `Belt Line k Amount`. **추가정보표 1 이라는 이름은 쓰지 않는다**(사용자 2026-11-17).
- **상태.** 이름은 합의 2026-11-17(사용자).

#### Result Table : The Cumulative Table

- **행 하나.** 품목 줄 하나에서 이어진 The Belt Line 둘 이상 — `First Belt Line` 부터 `Last Belt Line` 까지.
- **담는 것.** 그 The Belt Line 들의 The Amount 를 더한 값이 될 수 있는 범위. The Belt Line 이 L 개면 행이 L × (L − 1) ÷ 2 개다(셋이면 1 ~ 2 · 1 ~ 3 · 2 ~ 3).
- **Field.** **`Item Link`** · **`First Belt Line`** · **`Last Belt Line`**(번호 둘 — First 가 작다) · `Lower Bound` · `Upper Bound` · `Lower Included` · `Upper Included`(Result Table : The range of Amount Table 과 같은 물음 — 더한 값의 범위).
- **읽는 것 · 셈하는 법.** Result Table : The range of Amount Table 과 같은 부등식에서, 그 The Belt Line 들의 The Amount 를 더한 값의 가장 작은 값과 가장 큰 값을 낸다.
- **행 사이의 식 (규칙 1 — 행은 다 두고 식을 적는다).** 1 ~ L 의 행은 늘 *The parent 가 받는 The Amount 의 합* 이다. k = 1 ~ L − 1 마다 (1 ~ k) + (k + 1 ~ L) = 그 합이다 — 1 ~ 1 과 L ~ L 은 The range of Amount Table 의 행이다. 그래서 한쪽의 `Upper Bound` 는 그 합 − 다른 쪽의 `Lower Bound`, `Lower Bound` 는 그 합 − 다른 쪽의 `Upper Bound` 다. The Belt Line 이 셋이면 이 표의 세 행이 모두 The range of Amount Table 과 그 합에서 나오고, 거기서 나오지 않는 행은 넷부터 생긴다(예: 2 ~ 3).
- **묶임은 표에 두지 않는다.** The Belt Line 1 부터 더한 값 둘(k 까지 · m 까지)의 범위만으로 셈한 차보다 그 사이(k + 1 ~ m)의 행의 범위가 좁은 곳이다. 두 표의 행에서 셈으로 나온다(`tiesOf` — 화면이 쓴다).
- **만드는 곳 · 읽는 곳.** `rangesOf`(`make/amount.ts`). 코드 `CumulativeRow` — field `first` · `last` = `First Belt Line` · `Last Belt Line`. 이어진 The Belt Line 들의 합을 읽는 것은 `sumRangeOf`. 화면(줄 표)의 *Cumulative* 와 묶임이 읽는다.
- **옛 말.** 추가정보표 1 의 `Cumulative k` · `묶임`. 정규화한 표 초안 1 은 `Cumulative` 를 The range of Amount Table 에 두었는데, 셋째 표를 The Cumulative Table 로 이름 지으며 더한 값을 모두 이 표로 옮겼다(2026-11-17).
- **상태.** 이름은 합의 2026-11-17(사용자). 담는 것을 넓힌 꼴은 Table 초안 3 ~ 6 의 꼴.

#### 코드의 지금 꼴 — The Value Table (정규화 전)

- **행 하나.** 줄 표가 읽거나 셈하는 값 하나 — 예: *The parent 대수* · *한 대가 받는 양 — 철판* · *The Belt Line Cap*.
- **위 꼴과.** 정규화하면 받은 값은 위의 Parameter Table 들로, 셈한 값은 view 들로 갈린다(2026-11-18 — 옛 행이 어디로 갔나는 Table 초안 6 의 둘째 절). 옛 Field `기다리는 것` · `셈할 수 없음` · `화면의 값` · `줄 표에서 쓰는 곳` · `다른 수의 설명` 은 위저드의 진행과 수의 설명을 보이는 것이라 가독성표(값 표 화면)의 것이다 — 줄 표는 레시피 · 머신 · 벨트가 다 정해져야 서고, 그때는 Parameter Table 이 다 차 있다.
- **Field(지금 코드).** `id` · `모듈` · `이름` · `수` · `화면의 값` · `식` · `규칙` · `출처` · `읽는 행` · `기다리는 것` · `셈할 수 없음` · `줄 표에서 쓰는 곳` · `다른 수의 설명` · `줄 표가 셈한 행인가`. 묻는 것과 값의 종류는 코드 `ValueRow`(`types.ts`)의 주석. 규칙 1 로 `정해지는 단계` · `정해졌나` 를 뺐다(2026-11-17 · 코드에서도 — 단계는 `stagesOf` 가 쿼리로).
- **만드는 곳 · 읽는 곳.** `gamedata/valueTable.ts` 가 위저드 입력에서 만들고 `values.ts` 의 `lineTableRows` 가 셈한 행을 더한다. 줄 표와 위저드 화면이 읽는다.
- **옛 말.** 값 표.

### 4.3 기록

#### The Belt Line Record

- **뜻.** The Belt Line 하나를 적는 YAML 한 줄. 키는 `child` · `parent`(값은 Visit Sequence)와 `Amount`(값은 The range of Amount)다. 주장이 읽는 것(머신마다의 The Amount 등)은 더한다. 기록 앞뒤에 문단으로 뜻을 쓴다.
  ```yaml
  Belt Line 1: { child: [1, 2], parent: [2, 1], Amount: 12 }
  ```
- **옛 말.** 줄 기록 — `줄 1: { child: …, parent: …, 양: … }`.
- **상태.** 제안 2026-11-17.

### 4.4 화면

#### The Belt Line Table

- **뜻.** 사람이 판단하는 화면. The Value Table · The Rule 마다 지운 수와 그 식 · The Board · 남은 The Split Belt Candidate 와 The Arrangement 에 넘길 하나를 보인다.
- **어긋난 곳(§1.5 로 보면).** 화면인데 이름이 *Table* 이다. 줄 표는 지금 정규화 중이고, 이름은 가독성을 다룰 때 정한다(사용자 2026-11-17 — *가독성표* 라고 부르는 것도 후보).
- **코드.** 화면 `src/UI/components/lineTable/` · 셈 `src/autoLayout/lineTable/` — 코드 이름 `lineTable` 은 그대로 둔다. 지금 화면(2026-12-07)은 `FormulaView.tsx` 다(The Rule 을 보이는 곳은 이것 하나 — 따로 초안 페이지를 두지 않는다) — 받은 값 · 줄 수 · 원점 · The Rule 마다 지운 경우와 식 · 끝의 다섯 걸음이고, 입력은 위저드의 값 또는 게임 데이터 없이 여는 보기 판(`examples.ts`)이다. The Board · The Arrangement 에 넘길 하나는 아직 없다.
- **옛 말.** 줄 표.
- **상태.** 이름은 제안 2026-11-17 — 정하는 중.

#### The Board — 거두기를 제안(2026-11-17 · 사용자 판단 대기)

- **어디서 왔나.** 줄 표 초안 6 의 화면(옛 판). 경우가 백만 개가 넘어 하나씩 보일 수 없어서, 자리(The Belt Line 마다 끝마다)마다 값마다 *그 값을 가진 경우가 남았나 · 어느 The Rule 이 지웠나* 를 보이고, 보는 사람이 값을 눌러 고르면 그 값을 가진 경우만 두고 다시 셌다. 초안 6 의 꼴은 The Table 이 아니었다 — 자리 하나에 될 수 있는 값이 여럿 들었다.
- **지금 화면에는 없다.** 앱의 `FormulaView` 에 The Board 는 없다. 2026-11-17 에도 그때의 화면에 없었다(사용자 *"The Board 라는 것은 지금 초안에 존재하지 않습니다 · 무슨 역할을 하는지부터 다시 정해야"*).
- **하던 일 셋** *(AI 정리)*.
  1. *자리마다 값마다 끝까지 갈 수 있는 경우의 수* — 어느 The Table 에도 없는 셈 결과다. 그때의 셈(지금 시험 전용 잣대 `ruler/` 의 `downCounts` — 뒤에서부터 센 수)이 The State 마다 이것을 내고, 걸음 5 는 그 수가 0 이 아닌 값만 골라 하나를 짓는다. 기능의 일부다.
  2. *사람이 값을 골라 좁히기* — 걸음 5 가 무엇을 고를지의 입력이다. 지금은 번호가 작은 값부터 고른다(The Goal 이 없다).
  3. *어느 The Rule 이 무엇을 지웠나 보이기* — 판정하는 사람이 본다. 가독성의 일이다.
- **가독성표와 다른 점.** 가독성표는 The Table 들에 이미 있는 것을 사람이 읽기 좋은 꼴로 다시 보인다(`[1, 2]` 처럼 목록으로 · 셈한 값을 함께). 새 정보를 만들지도, 셈의 결과를 바꾸지도 않는다. 위의 1 은 The Table 에 없는 셈 결과이고, 2 는 셈의 결과를 바꾸는 입력이다. 3 만 가독성표와 겹친다.
- **AI 제안.** The Board 라는 이름을 거두고 셋을 갈라 다룬다 — 1 은 걸음 4 의 셈으로 둔다(그것을 읽는 것이 코드 밖에 생기면 그때 정의한다) · 2 는 The Goal 과 함께 · 3 은 가독성을 다룰 때.
- **옛 물음(정규화 전 · 정규화 직후 — 위 제안으로 거둠).** 2026-11-17 에 *자리와 값을 The Visit Sequence Table 의 Field 로(자리 = The Belt Line · 끝 · 머신, 값 = 몇째 또는 안 들른다)* · *데이터는 The Table 로, 그리는 것은 가독성 때* 를 물었다. 그 앞의 물음은 아래 셋이다.
  - **길 하나** *(AI 권함)* — 자리 하나를 The Split Belt Candidate List 의 Field 하나(`Belt Line k child` · `Belt Line k parent`)로 둔다. 자리 안의 값은 Visit Sequence(머신 셋이면 11 가지). 경우 하나는 *자리마다 값 하나* 이고 따로 조건이 없다. 모든 The Rule 이 지운 값이 그대로 보인다. 대가는 자리마다 값이 많다는 것(머신 넷이면 26)과, *The child 3 은 The Belt Line 1 에 못 싣는다* 같은 사실이 값 여럿에 흩어진다는 것.
  - **길 둘** — 초안 6 처럼 쪼갠다. 그 조각을 Field 로 갖는 The Table 을 따로 정의해야 하고, 조각의 짝이 Visit Sequence 가 되는 조건이 따라온다. 값의 짝을 보는 The Rule(*이어진 번호* 등)은 The Board 에서 값을 못 지우는 일이 많다.
  - **The Table 로 적는 길** *(AI — §1.5 가 서면)* — 길 하나의 The Board 는 행 하나를 *한 자리의 값 하나* 로 둔 The Table 을 격자로 그린 것으로 정의할 수 있다. Field 는 `Belt Line` · `이름`(child · parent) · `값`(Visit Sequence) · `상태` · `가진 The Split Belt Candidate 수` · `지운 The Rule`.
- **값의 상태 셋(두 길에 같다).** *남은 값*(지금 남은 The Split Belt Candidate 가운데 하나라도 그 자리에 그 값을 가진다) · *지운 값*(하나도 없다 — 마지막 것들을 지운 The Rule 에서 그 값이 사라졌다) · *고른 값*(보는 사람이 눌러 고른 값 — 그 자리에 그 값을 가진 경우만 두고 다시 센다 · 한 자리에 하나).
- **옛 말.** 판(화면).

#### 풀어 쓰는 말 — 화면

| 쓰는 말 | 옛 말 |
|---|---|
| The Value Table 의 수 한 벌(화면의 단추가 넣는 것) | 판(값 한 벌) |
| 배치(손으로 지은 것 — 놓기 파일) | 판(손으로 지은 배치) |

### 4.5 다음 단계

#### The Arrangement

- **뜻.** The Split Belt Candidate 하나를 받아 실제 땅 위 칸에 벨트 · 인서터를 놓는 단계(도달 가능 영역 배열 문제). 못 지으면 The Belt Line 을 늘리지 않고 왜 못 지었나부터 찾는다.
- **코드 · 계획.** `src/autoLayout/lineTable/arrange/` · `tempPlanDocs/도달-가능-영역-배열/`.
- **옛 말.** 배열.
- **상태.** 제안 2026-11-17.

### 4.6 아직 사전에 없는 말

배열 안쪽의 말(세로줄 · 벽 · 출입구 · 도달 가능 영역)과 품목이 여럿일 때의 말(함께 쓰는 면 · 조합 · 면 배정 · 나누는 길 · 동률 깨기 · 자리지킴 · 못지음 · 마지막 조건 · split belt 후보 묶음 · 묶인 방향)이다. 지금 줄 표가 쓰지 않는다. 그 일을 다시 볼 때 이 사전에 더한다 — 이름은 하는 일을 알고 나서 짓는다. 그때까지는 정의 3판 §0 의 말을 쓴다.

## 5. 옛 말 → 지금 말

정의 3판 · 줄 표 계획서 · 줄 표 초안 1 ~ 6 · 코드 주석은 옛 말로 적혀 있다. 날짜가 박힌 기록(결정 기록 · 내력)은 고치지 않는다. 읽을 때 이 표로 옮긴다.

| 옛 말 | 지금 말 | 절 |
|---|---|---|
| 기둥 | The Machine Column | §2 |
| 틀(2026-12-09 ~ 12-16 — 값 표 · 화면 · The Rule Book) | 조건제시법으로 적은 집합 · 입력 집합 · Filtered In Set | §3 |
| 출력 집합(2026-12-16 ~ 12-18) | Filtered In Set | §3 |
| Filtered Out(집합 · 2026-12-17 ~ 12-18) · 지운 것 | Filtered Out Set | §3 |
| 남은 후보 · 지운 후보 · 남은 후보 하나 · 지운 후보 하나(줄 표 화면 · 2026-12-18) | Filtered In Set · Filtered Out Set · Filtered In Split Belt Candidate · Filtered Out Split Belt Candidate | §3 |
| 남는 것 · 칸 안의 Filtered Out(줄 표 화면 · 2026-12-18) | Filtered In Visit Sequence · Filtered Out Visit Sequence | §3 |
| 자식 · 부모 | The child · The parent | §2 |
| 면 · 받는 면 · 주는 면 | The Face | §2 |
| 줄 | The Belt Line | §2 |
| 줄 상한 | The Belt Line Cap | §2 |
| child 가 벨트에 올리는 법 · parent 가 벨트에서 가져가는 법(그 앞은 From · To · 쪽) | The Child Visit Sequence · The Parent Visit Sequence | §2 |
| 하류 끝 · 상류 끝 · 상류 | Visit Sequence 의 마지막 머신 · 첫 머신 · 그 머신보다 앞의 머신들 — 풀어 쓴다 | §2 |
| 걸침 · 걸친 머신 | The Straddling Machine — **뜻이 좁아졌다**(꼭 쓰는 The Belt Line 수보다 많을 때만) | §2 |
| 양 · 줄의 양 | The Amount · The Belt Line 의 The Amount | §2 |
| 받는 합 · 자식이 낼 수 있는 합 · 남는 몫 | The parent 가 받는 The Amount 의 합 · The child 가 낼 수 있는 The Amount 의 합 · 두 합의 차 — 풀어 쓴다 | §2 |
| 같은 몫 | 그 머신의 The Amount ÷ 인서터 수 — 풀어 쓴다 | §2 |
| 작은 몫 | The Small Share(2026-11-20) | §2 |
| The Amount 를 읽는 셋 · The Amount 를 읽는 The Rule 셋 | 쓰지 않는다(사용자 2026-11-20 — 이해를 막는다). 세 The Rule(*The parent 는 모두 다 받는다* · *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)로 문장을 늘어놓는다 | §3 |
| 작은 몫 Rule 의 첫째 · 둘째 · 셋째 문장 | The Small Share Rule 1 · 2 · 3 — 이름 뒤에 풀어 쓴 문장을 붙인다(2026-11-20) | §2 |
| 품목 누적 양 · 줄 k 까지의 품목 누적 양 | The Belt Line 1 부터 차례로 더한 The Amount — 풀어 쓴다 | §2 |
| 할당 · 할당 표 · 후보(할당 표 하나) | 머신마다 The Belt Line 마다 주고받는 The Amount — 풀어 쓴다 | §2 |
| 늘 같은 합 | 하나로 정해지는 The Amount 의 합 — 풀어 쓴다 | §2 |
| 머신 한 대가 꼭 쓰는 줄 수 | 그 머신이 꼭 쓰는 The Belt Line 수 — 풀어 쓴다 | §2 |
| SQL 쿼리 철학 · SQL 쿼리처럼 · SQL 철학 | 제약 전파(2026-11-20) — SQL 의 말은 표를 담는 데(§4)만 쓴다 | §3 |
| 경우 · 원점 · 경우의 수 | 경우 · 모든 경우 · 경우의 수 — 일상어 | §3 |
| 머신 묶음 | 두 뜻을 갈라 풀어 쓴다 — The Belt Line 한 끝이 들르는 머신들 · 차례를 뺀 경우 | §3 |
| 요구 · 지킬 것 · 목표 · 규칙(초안) | The Requirement · The Rule · The Goal · The Rule | §3 |
| 단계 0 · 1 · 2 · 3(초안의 규칙 묶음) | The Value Table 만 읽는 The Rule · The Belt Line 하나를 읽는 The Rule · The Belt Line 사이를 읽는 The Rule · The Amount 를 읽는 The Rule | §3 |
| 과도기 규칙 | The Interim Rule | §3 |
| 상태 | The State | §3 |
| Field 여덟(`Non-Last Visited Machines` · `Visited Machines` · `Both-Visited Neighbors` · `Previous Bottom Machine` · `Previous Machines` · `Parent-Child Pair Line Count` · `Forced Zero Pick` · `Forced Zero Load`) · The Parent-Child Pair | 옛 셈(The Belt Line 이 Unit)의 말 — 지금 Field 는 `Visit Status` · `Amount Region`(이름 임시 · 2026-11-27). `Previous Machine Visitors` 는 읽는 The Rule 과 함께 2026-12-20 에 걷었다 | §3 |
| 하나씩 확인 · `Full Count Limit` · `Build Try Limit` · *다 셌나 · 아래 끝 · 위 끝* | 걷었다 — 모든 The Rule 을 The State 로 센다 · 한도는 `State Count Limit`(2026-11-27) | §4.2 |
| 자리 · The Belt Line k 자리 · 자리를 하나씩 붙인다 · k 자리까지 채운 것 | Unit · The Belt Line k 의 Unit · 보는 Unit 넓히기(The Viewed Unit Widening) · k 째 Unit 까지 본 것(2026-11-27) | §3 |
| Visit Sequence 의 `to` 꼴(`2 to 1` · `1 to 3` · `1 to 2 to 3`) | 대괄호 목록 `[2, 1]` · `[1, 3]` · `[1, 2, 3]` · 하나도 `[2]`(2026-11-24) — 옛 `X to Y` 는 두 뜻이었다(*처음과 끝* · *다 적기*) | §2 |
| 무리 짝 · 짝(임시용어) | The Parent-Child Pair(2026-11-24) | §3 |
| 읽는 값 | The Rule 이 판정하려고 읽는 값 — 풀어 쓴다 | §3 |
| split belt 후보 | The Split Belt Candidate | §3 |
| The Split Belt Candidate(2026-11-17 ~ 12-16 의 뜻 — 모든 The Rule 을 지나 남은 경우) | 모든 The Rule 을 지나 남은 The Split Belt Candidate | §3 |
| 표(데이터) | The Table(사전에 정의가 있는 것만 — 꼴은 목적이 정한다 · 2026-11-24) | §4.1 |
| attribute · The attribute · The Field | Field | §4.1 |
| split belt 후보 목록 · The Split Belt Candidate List | The Visit Sequence Table — 꼴이 바뀌었다(행 하나가 들르는 머신 하나) | §4.2 |
| 추가정보표 1 | The range of Amount Table(The Belt Line 하나) · The Cumulative Table(이어진 The Belt Line 둘 이상) — 옛 이름은 쓰지 않는다 | §4.2 |
| 값 표 | The Value Table | §4.2 |
| 고른 The Split Belt Candidate 하나 · 고른 하나 | The Chosen Split Belt Candidate Table | §4.2 |
| The Rule 마다 남은 수 · `남은 경우의 수` | The Remaining Count Table · `Confirmed Count` | §4.2 |
| `남은 The State 수` | The Remaining State Count Table · `State Count` | §4.2 |
| `센 법` | The Rule Table 의 `Counting Method`(*세지 않음* 은 거뒀다 — 다 셌나는 쿼리) | §4.2 |
| Parameter Table : The Rule · 셈 설정 | The Rule Table · The Count Setting Table | §4.2 |
| 한국어 Field 이름(`Belt Line 수` · `품목 줄` · `차례` · `머신` · `아래 끝` …) | 영어 Field 이름(`Belt Line Count` · `Item Link` · `Visit Order` / `Apply Order` · `Machine` / `Machine Number` · `Lower Bound` …) | §4.2 |
| 줄 기록 | The Belt Line Record | §4.3 |
| 줄 표 | The Belt Line Table | §4.4 |
| 판(화면) · 판(값 한 벌 · 단추) · 판(손으로 지은 배치) | The Board(거두기를 제안 — 하던 일 셋을 갈라 다룬다) · The Value Table 의 수 한 벌 · 배치 | §4.4 |
| 배열 | The Arrangement | §4.5 |

## 6. 그 밖의 사전과 겹치는 말

[[용어사전]] 은 지금 배치 코드(흐름 1)를 포함한 그 밖의 말이다. 같은 낱말이 다른 모델을 가리키는 곳이 있다 — 섞지 않는다.

- **[[용어사전#벨트 줄 (belt line)|벨트 줄 (belt line)]]** — 코드 `Link`. 격자에 깔린 벨트 하나와 그 적재 목록(흐름마다 rate)이다. The Belt Line 과 같은 실물(품목 하나 · 레인 하나)을 가리키지만, 흐름 2 는 그것을 두 끝의 Visit Sequence 로 적고 The Belt Line 마다의 양은 The range of Amount 로 담는다.
- **[[용어사전#기둥 (column)|기둥 (column)]]** — 클러스터를 한 열에 쌓은 형태(`ColumnCluster` 의 옛 이름)다. The Machine Column 과 다르다.
- **[[용어사전#split belt (스플릿 벨트)|split belt]]** — 한 머신이 한 품목을 벨트 여러 줄로 주고받는 형태다. 흐름 2 에서는 *The Belt Line 둘 이상과 주고받는 머신* 으로 풀어 쓴다. The Straddling Machine 은 그 가운데 꼭 쓰는 수보다 많은 것만이다.
- **[[용어사전#link table (링크표)|link table (링크표)]]** — 벨트 줄 하나를 한 행으로 늘어놓은 흐름 1 의 표다. §1.5 의 꼴로는 정의되지 않았다.
- **[[용어사전#C1|C1]] · C2 · C3 · O1 · O2** — 흐름 1 의 정합성 조건 · 정렬 기준이다. 정의 3판의 C1 ~ C3 · O1 · O5 와 번호가 같고 뜻이 다르다.
