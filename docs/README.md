---
tags: [moc]
---

# 개발 문서 — Map of Content

구현 결정과 데이터 구조 분석을 기록하는 디렉토리입니다.
코드만으로는 자명하지 않은 **"왜"**를 남기는 것이 목적입니다.

> 이 문서는 Obsidian **진입점(MOC, Map of Content)** 입니다. 주제별로 문서를 묶어두었고,
> 각 문서 상단의 태그(`#auto-layout`, `#factorio-data` 등)로도 탐색할 수 있습니다.
> 그래프 뷰를 열면 문서 간 연결이 태그별 색상으로 보입니다.

> 🎓 **[교육용 문서](../education/README.md)** — 처음 보는 사람(중고등학생 · 새 개발자)이 혼자 읽는 글. 개념을 처음 배울 때는 이쪽부터.
>
> 📖 **[용어 사전 (Glossary)](용어사전.md)** — 이 vault 에 등장하는 모든 **도메인 용어**의 단일 정의 출처.
> 각 문서 본문에서 용어가 처음 나올 때 사전 항목으로 링크됩니다.
>
> 🔧 **[변수명 사전 (Debug Flags)](변수명사전.md)** — **디버그 플래그와 진단 출력**의 정리.
> "새 경로가 왜 안 켜졌지?" 를 화면이 아니라 **콘솔 로그로** 알아내는 법이 여기 있습니다.
> 용어 사전과 나눈 이유: 저건 사람이 대화할 때 쓰는 말, 이건 켜고 끄거나 콘솔에서 읽는 것.
>
> 🧮 **[The Belt Line Table 의 용어 사전](auto-layout/lineTable/lineTable-용어사전.md)** — split belt · 줄 표 · 도달 가능 영역 배열(흐름 2)의 말. 용어 사전은 지금 주제 둘이다 — 이것과 위의 용어 사전(그 밖).
> 정의한 말은 영어에 The 를 붙여 쓴다. 옛 말(줄 · 걸친 머신 · 작은 몫 …) → 지금 말 대응표가 그 안에 있다.

---

## 🧭 주제별 지도

> **디렉토리가 곧 분류다.** 2026-08-02 부터 문서는 폴더로 나뉘고, `auto-layout/` 은
> **코드 트리의 거울**이다 — 코드 폴더의 `CLAUDE.md` 가 같은 이름의 문서 폴더를 가리키므로
> 그 코드를 건드리면 해당 문서가 자동으로 시야에 들어온다.
> 폴더 경계의 정의는 [code-folders](auto-layout/common/code-folders.md) 의 **두 축**이다.

```
docs/
├ auto-layout/  ← src/autoLayout/ 의 거울
│   ├ common/     전략 무관 — 전부가 본다
│   ├ module/     모듈 안쪽 (형제를 모른다)
│   ├ link/       모듈과 모듈의 연결
│   ├ channel/    모듈 사이 통로 예약
│   └ perimeter/  전역 외곽 반출
├ factorio/     ← src/factorio/ 의 거울 (+ scripts/export-gamedata.lua)
├ blueprint/    ← src/blueprint/ 의 거울
├ UI/           ← src/UI/ 의 거울 (components · i18n · pixi · store)
├ analysis/     ← src/analysis/ 의 거울 (그리드를 읽어 흐름·가동률을 낸다)
├ debug/        ← src/debug/ 의 거울 (콘솔 조작 API `flg`)
└ deferred/     보류·폐기 — 다음 시도가 같은 함정에 안 빠지게
```

### 🏗️ 레이아웃 자동완성 `#auto-layout`

레시피 → 머신/투입기/벨트 자동 배치. **부모: [wizard](auto-layout/wizard.md)**

> **현행(2026-07-26):** 실행 경로는 **모듈 파이프라인 단일 경로**다 —
> `layeredWizard.runLayeredWizard`(트리 전개·머신 선정) → `moduleWizard.tryRunModulePipeline`(배치 전부).
> 폴백할 옛 경로가 없어, 실패하면 `RejectReason` 이 그대로 UI 실패 라벨로 나온다.
>
> 아래에서 **[역사]** 는 코드에 없는 것을 설명하는 문서다 — 왜 그렇게 안 하는지의 논거로만 읽는다.

#### `common/` — 전략 무관, 전부가 본다

| 문서 | 주제 |
|------|------|
| [layout-models](auto-layout/common/layout-models.md) | **모델 넷이 각자 무엇을 그릴 수 있나** — 좌표계 · 고정/자유 · 도형 · **경계**. 새 능력을 넣기 전에 *"이건 어느 모델의 일인가"* 를 여기서 답한다. §3.5 **두점 라우팅** — 경로가 만나면 누가 갖나(규칙 하나 · 판정하는 자리 · 결함 · 구멍) |
| [code-folders](auto-layout/common/code-folders.md) | **폴더가 무엇을 말하나** — 두 축(계층 × 관심사) · 현재 트리 · 검증 명령. **auto-layout 코드를 건드리기 전에 먼저 읽는다** |
| [work-kinds](auto-layout/common/work-kinds.md) | **일의 종류 여덟** — 결정하는 넷(셈·장부·도형·정책) + 결정하지 않는 넷(타입·어댑터·찍기·조율) · 표식 둘. **파일이 커졌을 때 *어디서* 자를지**를 여기서 답한다 — 47파일 전수 분류로 *"크다 = 섞였다"* 를 실측했다 |
| [pipeline-lifecycle](auto-layout/common/pipeline-lifecycle.md) | **무엇이 언제 정해지나** — 시대 여섯 · 각 시대가 볼 수 있는 것 · 장부의 낟알. *"이 값은 어느 단계가 답하나"* 를 여기서 답한다. **layout-models 가 공간 축이면 이건 시간 축**. 고리처럼 보이는 자리를 끊는 **처방 셋**(§8) |
| [배치-격자-도면](auto-layout/common/배치-격자-도면.html) 🖼 | **한 장 그림** — 모듈·열 채널·행 채널·마진·납품·반출이 격자 어디에 서고 그 자리가 어떤 식으로 계산되나. 도면의 수치는 서로 맞물린 실제 값이다(트랙 수 → 폭 → `colX`). 용어·식·시대를 한 화면에서 본다 — **글보다 먼저 여기를 연다** |
| [exit-ray](auto-layout/common/exit-ray.md) | **광선 — 이 방향으로 나가면 무엇을 지나나.** 배치는 이름 붙은 영역의 격자이고 그 목록은 **좌표보다 먼저** 서므로, 자격 판정이 좌표를 안 쓴다. 네 경우(모듈 몸통 · 환승 · 관통 · 마진)가 규칙 전부다. **직진 × 직진도 관통이라는 함정**이 §5 에 있다. 1홉 한계와 **2×2 의 빈칸**(행 채널 환승)은 §4 |
| [placement-search](auto-layout/common/placement-search.md) | **모델 단일 출처** — 컨테이너 모델(불변) + 정합성 조건(C/O/M). Part II 의 S-LAYER 흐름은 삭제됨 |
| [entity-roles](auto-layout/common/entity-roles.md) | 엔티티 4분류 (변환기 / 핸드오프 / 고체운반 / 액체운반) |
| [belt-merge-guards](auto-layout/common/belt-merge-guards.md) | **벨트 합류 가드 — 지금 코드는 어디까지 막고 있나**(현황 조사) — 방출기 넷 × 가드 셋 실측 · `collectBeltFlow` 는 호출자 0 · 계획 체인은 가드를 안 거친다 · **합류의 절반은 의도된 것**. **[[known-limits]] §11 을 고치기 전에 읽는다** |
| [known-limits](auto-layout/common/known-limits.md) | 알려진 약점·한계 12건 + 우선순위(P1~P3) |
| [priority-ordering](auto-layout/common/priority-ordering.md) | 배치·라우팅 순서 결정점 등록부 |
| [tech-tree-resolution](auto-layout/common/tech-tree-resolution.md) | 선택한 머신/레시피의 필요 기술 closure 산출 (배치 이전 단계) |

#### `lineTable/` — 줄 표 (흐름 2 — 배치 실행 밖)

| 문서 | 주제 |
|------|------|
| [lineTable-용어사전](auto-layout/lineTable/lineTable-용어사전.md) | **흐름 2 의 말** — The Belt Line · Visit Sequence · The State · The Table 의 종류 셋 · *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* |
| [The-State](auto-layout/lineTable/The-State.md) | **The State 를 처음부터 — 팩토리오만 알면 읽힌다**(3판 2026-11-27) — 경우를 머신 Unit 들로 나눠 하나씩 보며 어긴 것을 지운다(보는 Unit 넓히기). The Frontier(본 Unit 과 아직 보지 않은 Unit 이 둘 다 닿는 것)가 The Belt Line 이라 The State 는 The Belt Line 마다 상태와 양의 영역만 든다 · 양의 영역을 정확한 부등식으로 적는 까닭 · The Rule 을 더할 때 고치는 곳 |
| [The-Extracting](auto-layout/lineTable/The-Extracting.md) | **The Extracting(임시제목) — The State 다음에 읽는다**(2026-11-27 고쳐 씀) — The Rule 을 차례로 켜 가며 센 수(Result Table 들) · 한 경우를 Unit 마다 · 뒤에서부터 센 수로 답 하나를 꺼낸다 · *The Small Share Rule 3* 을 그 머신을 볼 때 판정한다 |
| [The-Region-Building](auto-layout/lineTable/The-Region-Building.md) | **The Region Building(임시제목) — The State 곁 문서**(2026-11-27) — 양의 영역을 헛일 없이 짓고 같은 영역은 한 가지로 적는다: 짓고 버리던 부등식(367 → 7) · Chernikov 규칙과 유도(열림 포함) · 방향마다 좁은 끝 하나 · 늘 같음을 기약 행 사다리꼴로 · 열림 · 닫힘만 다른 영역은 둘 |
| [The-Forgetting](auto-layout/lineTable/The-Forgetting.md) | **The Forgetting(임시제목) — The State 곁 문서**(2026-11-27) — 뒤의 판정이 가르지 않는 차이를 The State 에서 잊는다: 마지막 Unit 바로 앞은 영역 대신 해가 있나만(유도 · 잰 것) · 지은 The State 와 가장 작은 기억 · 잊는 일반 길은 모른다(문턱 표지 시험) · 남은 시간은 9 행이 묻는 것 자체 |
| [선형-계획](auto-layout/lineTable/선형-계획.md) | **The Amount 를 어떻게 셈하나** — 처음 보는 사람용 *먼저 쉽게* 를 앞에 둠 · 모르는 수(머신마다 The Belt Line 마다) · The Rule 이 1 차식이 된다 · 같음을 뺀 부등식(ε) · 끝을 넣나 · `lpMax` · 지금 코드의 수직선 꼴과 그 결함 · 경우마다 돌리지 않는 까닭 |

#### `module/` — 모듈 안쪽 (형제를 모른다)

| 문서 | 주제 |
|------|------|
| [module-planning](auto-layout/module/module-planning.md) | **모듈 안쪽 계획은 어떻게 도는가** — 자리를 정하는 주체는 하나(`planModulePorts`) · 순서가 제약의 세기인 이유 · 좌표의 경계 · **면의 자리는 `FaceTable` 한 장**(§4.5). **모듈 생성 순서를 바꾸기 전에 읽는다** |
| [trunk-assignment](auto-layout/module/trunk-assignment.md) | **배정 모델 — 면 하나를 어떻게 쓰나** — 자원(좌석·레인) · 수요(`g`·`c`·`a`) · 배정 여섯 단계 · 상한 · **깊이는 결과이지 입력이 아니다** · 경로는 탐색이 아니라 배분. **§0 구현 상태가 모델과 코드의 차를 들고, §0.1 이 갈라져 나간 둘의 행선지를 든다**(2026-09-02 분리) |
| [trunk-concepts](auto-layout/module/trunk-concepts.md) | ↳ **무대와 용어 — 트렁크가 정확히 무엇인가** — 다이렉트/트렁크의 정의 · 합치기 조건 여섯 · **직선은 특수해** · 왜 "경로"가 핵심 객체인가 · 좌표의 고리. **처음 읽는 사람용**(절 번호 `A1`~`A8` 유지) |
| [trunk-blocked](auto-layout/module/trunk-blocked.md) | ↳ **막힐 때 — 지하 · 진출 · gap** — 지하는 아끼는 자원이 아니다 · 진출이 막히는 실물 · **좌석이 넘치면 gap 을 연다**(TR8) · 배치1/배치2 검산. **`LadderRung` 을 다룰 때** |
| [trunk-redesign](auto-layout/module/trunk-redesign.md) | **[구현됨]** 새 트렁크 — "씨앗 발견"→"1:1 을 합친 결과". §10 의 `insertingPlanner`+`emitTapInserting` 은 **둘 다 삭제됐다**(2026-08-16 · 2026-09-02) — 문서가 낡았다 |
| [trunk-pipe](auto-layout/module/trunk-pipe.md) | **[구현됨]** 트렁크 파이프 — 유체를 모듈 파이프라인에. 기둥 유지 + 머신 90° 회전 |
| [belt-terminus](auto-layout/module/belt-terminus.md) | **벨트의 끝 칸 — 벨트에는 끝이 없다** — 마지막 칸도 반드시 한 이웃으로 토해낸다 · 후보 셋(네 방향 − 역방향) · 셋이 다 막히면 **짝 없는 지하벨트 입구**가 종착 · 그 사거리는 장부에 오른다. **"한 줄에 남의 품목이 섞인다" 를 조사할 때** |
| [face-occupancy](auto-layout/module/face-occupancy.md) | **면 점유를 어느 낟알로 아는가** — 행 축의 출처는 좌석 열 하나 · 좌석은 이미 접두합 · 낟알의 사다리 여섯(오늘은 ①과 ⑤뿐) · 구간 그래프. **"레인이 남아 보이는데 왜 못 앉나" 를 조사할 때** |
| [ns-face-relief](auto-layout/module/ns-face-relief.md) | count=1 raw 입력의 노출 N/S 면 슬롯 (W-spill 갇힘 치료) |

#### `link/` — 모듈과 모듈의 연결

| 문서 | 주제 |
|------|------|
| [machine-link](auto-layout/link/machine-link.md) | **[설계]** 자식→부모 연결 통일 — 논리(Flow) vs 기하 두 층. Delivery=Link, 포트=링크 끝점, gap=부산물 · **자리가 없으면 링크를 토막낸다**(사다리 1단, 플래그 뒤) |
| [fluid-delivery](auto-layout/link/fluid-delivery.md) | **[동작]** 유체 납품 경로 — 자식 유체 출력→부모 유체 입력(pipe-to-pipe). v1=모듈당 유체 1줄 |

#### `channel/` — 모듈 사이 통로 예약

| 문서 | 주제 |
|------|------|
| [channel-geometry-reservation](auto-layout/channel/channel-geometry-reservation.md) | 채널 예약을 폭→기하로 승격 — 납품·반출의 완전 교차 판정과 해소 사다리 (구현 완료). 트랙 배정이 **두 그래프(구간 · 순서)의 문제**라는 것과 탐색기의 알려진 비용은 §10 |
| [fluid-delivery-reservation](auto-layout/channel/fluid-delivery-reservation.md) | **[구현됨]** 유체 납품 경로를 채널 기하 예약 안으로. 인접(합류) 규칙 + 유체 지상 우선권 |
| [fluid-underground-crossing](auto-layout/channel/fluid-underground-crossing.md) | **[계획]** 유체 지하 횡단을 장부 안으로 |
| [s-layer-channel-reservation](auto-layout/channel/s-layer-channel-reservation.md) | **[역사]** S-LAYER 채널 예약 — 본체는 삭제됨. 남긴 이유 = "왜 채널을 비워 두는가" |

#### `perimeter/` — 전역 외곽 반출

| 문서 | 주제 |
|------|------|
| [perimeter-export](auto-layout/perimeter/perimeter-export.md) | **총론** — 왜 상자가 바깥에 있어야 하나 · 3단 흐름(계약/예약/방출) · 옛 탐색형을 왜 버렸나 |
| [module-way-outs](auto-layout/perimeter/module-way-outs.md) | ↳ ①단계 계약 — 모듈이 "이 상자가 나갈 수 있는 문"을 답한다 |

### 🧩 Factorio 데이터 · 시맨틱스 `#factorio-data`

Factorio API/데이터의 비직관적 동작과 그 해석. 코드는 [src/factorio/](../src/factorio/) 다.

> **이 폴더가 다루는 데이터는 한 계약의 양 끝이다.** 생산자는
> [scripts/export-gamedata.lua](../scripts/export-gamedata.lua) — 게임 콘솔에 붙여넣어 JSON 을 뽑는다
> (앱에서는 툴바의 "Lua 복사" 가 `export-gamedata.min.lua` 를 클립보드에 넣는다).
> 소비자는 [factorio/parseGameData.ts](../src/factorio/parseGameData.ts) 다.
> **필드를 늘릴 때는 양쪽을 같이 고친다** — 파서가 문지기라 exporter 가 뽑아도 여기서 안
> 담으면 그 필드는 앱에 없다(2026-07-16 `amount_min`/`amount_max`·`fluidbox_index` 가
> 재추출까지 하고도 문 앞에서 사라졌다).
>
> **생산자가 하나 더 있다** — [factorio/customRecipe.ts](../src/factorio/customRecipe.ts) 는 사용자가
> 앱 안에서 만든 spec 을 같은 `GameData` 모양으로 합성한다(파서의 형제). 필드를 늘릴 때
> 그쪽도 채울 값이 있는지 본다.

| 문서 | 주제 |
|------|------|
| [pipe-semantics](factorio/pipe-semantics.md) | **파이프의 작동 방식 — 벨트와 항목별 대조**(방향 없음·처리량 무한·합류 가드) |
| [belt-lane-semantics](factorio/belt-lane-semantics.md) | **벨트의 좌/우 두 레인** — 45/s = 22.5 + 22.5 · 사이드로드가 레인을 접는다 · **곡선은 「유입 하나」의 이름** |
| [fluid-box-semantics](factorio/fluid-box-semantics.md) | `production_type` vs `flow_direction`, 상자의 **면**과 **받는 유체 이름** |
| [custom-recipe](factorio/custom-recipe.md) | **게임에 없는 레시피·머신을 앱에서 만든다** — 면·행 → 좌표 합성, 게임데이터 합류, 저장 시점 판정 |
| [map-position-parsing](factorio/map-position-parsing.md) | MapPosition 의 keyed/positional 이중 형태와 3중 방어 정규화 |
| [direction-encoding](factorio/direction-encoding.md) | 내부 `Direction` 을 Factorio 2.0 16-방향으로 통일 (1.x ×2 업그레이드) |

### 📦 Blueprint import/export `#blueprint`

| 문서 | 주제 |
|------|------|
| [metadata-coverage](blueprint/metadata-coverage.md) | export 메타데이터 커버리지 — 현재 → 전체 단계별 계획 + 체크리스트 |
| [control-behavior-scope](blueprint/control-behavior-scope.md) | 추적하는 ControlBehavior 필드 범위 |

### 🖥️ UI · 검사 · 진단 `#visualization`

화면에 붙은 것 — React 컴포넌트 · 상태 저장소 · PixiJS 렌더러 · 다국어 — 그리고 그 화면이 보여 주는
**배치 검사**(그리드를 읽어 흐름·가동률을 내는 분석). 코드는 [src/UI/](../src/UI/) · [src/analysis/](../src/analysis/) 다.

| 문서 | 주제 |
|------|------|
| [flow-model](analysis/flow-model.md) | **가동률 검사의 모델** — 그리드를 정상상태로 풀어 머신마다 가동률. 레인 · 정체(집히는 만큼만 들어간다) · 탐침 둘(공급 능력 · 배출 능력) · 관망은 용량 무한의 풀 · 판정 불가 · **바깥 포트**(밖 상자는 벨트 운반량 가정 · 갇힌 상자는 포트 실패, §2.6). **탐침을 한 번으로 줄이자는 생각이 들면 §3** · 게임과 다른 답을 내는 알려진 결함 §7 |
| [flow-inspection](UI/flow-inspection.md) | **흐름 검사 화면** — 100% 가 아닌 머신은 빨간 테두리, 포트가 막힌 머신은 빗금 + ⚠, 누르면 까닭. 흐름 UI 는 전부 `components/flow/` · **연결선이 벨트 클릭을 가로챈다**(§2.3) · 그리드 정적 분석이라 수동 배치도 동작 |
| [ai-console](debug/ai-console.md) | **콘솔 조작 API `flg`** — 화면을 텍스트로 누르고 읽는다. 왕복 규약 · 세 방식 판정 · 정직한 괴리. 목록은 `flg.help()` |

### 🚧 보류 · 폐기 결정 `#deferred`

시도했으나 보류/폐기한 항목. **다음 시도가 같은 함정에 빠지지 않도록** 기록.

| 문서 | 주제 |
|------|------|
| [icon-mapping](deferred/icon-mapping.md) | 엔티티 아이콘 매핑 — 런타임 API 의도적 차단 (보류) |
| [surface-restriction-limits](deferred/surface-restriction-limits.md) | 표면 제약 자동 판단 포기 → 사용자가 직접 머신 선택 |
| [parametrized-blueprints-deferred](deferred/parametrized-blueprints-deferred.md) | parameter-0~9 placeholder 처리 보류 |
| [manual-edit](deferred/manual-edit.md) | **수동 편집(드래그·라우팅 편집)** — 코드는 삭제(2026-09-16). 의도 8가지 · 재구현 시 반드시 넣을 가드 · 먼저 풀 질문 셋 |

---

## 도큐먼트 명명 규칙 — 디렉토리가 관계를 말한다

**2026-08-02 개정: dot-notation 폐지.** 예전엔 파일명 접두어로 부모–자식을 표현했다
(`auto-layout-wizard.placement-search.md`). 정렬된 목록에서 부모 아래 자식이 모이게 하려던
것인데, **디렉토리가 그 일을 더 잘 한다** — 게다가 접두어는 폴더 이름과 중복이 된다.

```
auto-layout-wizard.placement-search.md   →  auto-layout/common/placement-search.md
auto-layout-wizard.module-way-outs.md    →  auto-layout/perimeter/module-way-outs.md
```

**어느 폴더인가는 [code-folders](auto-layout/common/code-folders.md) 의 두 축으로 판정한다.**
문서가 코드 폴더에 대응하면 그 거울로 두고, 대응이 없으면 주제로 둔다(`factorio/`·`blueprint/`).
사전과 MOC 는 전역이라 최상위에 남는다.

**파일명은 짧게, 관계는 서두 박스가 말한다:**

```markdown
> **부모 문서:** [wizard.md](../wizard.md)
> **관련 문서:** [module-way-outs](module-way-outs.md) — ①단계 계약 상세 · …
```

## 태그 규칙 (Obsidian)

각 문서 최상단 frontmatter 에 주제 태그를 단다. 그래프 뷰·태그 패널 탐색용.

| 태그 | 의미 |
|------|------|
| `#auto-layout` | 레이아웃 자동완성 위저드 묶음 |
| `#placement` | 머신·외부상자 배치 |
| `#routing` | 벨트/파이프 경로 탐색 |
| `#blueprint` | 블루프린트 import/export/메타데이터 |
| `#factorio-data` | Factorio API·데이터 시맨틱스 |
| `#fluid` | 유체 관련 |
| `#deferred` | 보류·폐기된 결정 |
| `#glossary` | 용어 사전 |
| `#moc` | 이 진입점 문서 · 용어 사전 |
| `#module` `#delivery` | auto-layout 하위 보조 태그 — 모듈 안쪽 · 납품 경로 세부 |
| `#planning` | 미구현 설계 계획서 |
| `#tooling` | 계측기·개발 도구 |
| `#visualization` | 배치 결과 검사·진단 표시 |

## 폐기 결정 정책

문서·코드·기능을 "폐기" 로 표시하거나 삭제할 때:

1. **사용자가 명시적으로 폐기를 요청한 항목만 폐기 대상.** 인접 개념까지 함께 폐기로 묶지 않는다.
2. **인접 개념의 폐기는 별도 사용자 확인** 받은 뒤에만 진행. 묻지 않고 확장 해석하지 않는다.
3. **폐기 사유는 결정 시점에 기록.** 사후 추궁 받았을 때 정당화하지 않는다.

## 새 문서 작성 가이드

다음 경우에 문서를 추가한다:

1. **Factorio API의 비직관적 동작** — 여러 필드가 겹치거나 모순되는 경우의 해석
2. **아키텍처 결정** — 왜 Option A가 아닌 B를 선택했는가 (예: React+PixiJS 분리)
3. **데이터 모델의 숨은 제약** — 필터 규칙의 근거, 검증에 쓴 데이터

각 문서는 다음을 포함해야 한다:

- **한 줄 요약** — 결론을 먼저
- **문제/배경** — 왜 이 결정이 필요했는가
- **대안 검토** — 다른 선택지를 왜 기각했는가
- **구현 위치** — 코드 어느 파일/함수에 반영됐는가
- **frontmatter 태그** — 위 태그 규칙표에서 골라 최상단에 추가
