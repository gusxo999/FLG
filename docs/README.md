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

```
docs/
├ auto-layout/  ← src/autoLayout/ 의 거울
│   ├ common/     위저드 · 엔티티 역할 · 기술 트리
│   └ lineTable/  줄 표 (흐름 2)
├ factorio/     ← src/factorio/ 의 거울 (+ scripts/export-gamedata.lua)
├ blueprint/    ← src/blueprint/ 의 거울
├ UI/           ← src/UI/ 의 거울 (components · i18n · pixi · store)
├ analysis/     ← src/analysis/ 의 거울 (그리드를 읽어 흐름·가동률을 낸다)
├ debug/        ← src/debug/ 의 거울 (콘솔 조작 API `flg`)
└ deferred/     보류·폐기 — 다음 시도가 같은 함정에 안 빠지게
```

### 🏗️ 레이아웃 자동완성 `#auto-layout`

레시피 → 머신/투입기/벨트를 고르는 위저드와 줄 표(흐름 2). **부모: [wizard](auto-layout/wizard.md)**

> **2026-12-07 배치 실행(흐름 1)을 걷었다** — 모듈 · 링크 · 채널 · 외곽의 코드와 문서(`module/` · `link/` · `channel/` · `perimeter/` ·
> `common/` 의 배치 문서)가 함께 없어졌다. 옛 문서는 git 태그 `flow1-last` 에만 있다 — 흐름 1 의 문서로 판단하지 않는다.

#### `common/` — 위저드 · 엔티티 역할 · 기술 트리

| 문서 | 주제 |
|------|------|
| [entity-roles](auto-layout/common/entity-roles.md) | 엔티티 4분류 (변환기 / 핸드오프 / 고체운반 / 액체운반) |
| [tech-tree-resolution](auto-layout/common/tech-tree-resolution.md) | 선택한 머신/레시피의 필요 기술 closure 산출 (배치 이전 단계) |

#### `lineTable/` — 줄 표 (흐름 2)

| 문서 | 주제 |
|------|------|
| [lineTable-용어사전](auto-layout/lineTable/lineTable-용어사전.md) | **흐름 2 의 말** — The Belt Line · Visit Sequence · The State · The Table 의 종류 셋 · *The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다* · *The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다* · *The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다* |
| [The-State](auto-layout/lineTable/The-State.md) | **The State 를 처음부터 — 팩토리오만 알면 읽힌다**(3판 2026-11-27) — 경우를 머신 Unit 들로 나눠 하나씩 보며 어긴 것을 지운다(보는 Unit 넓히기). The Frontier(본 Unit 과 아직 보지 않은 Unit 이 둘 다 닿는 것)가 The Belt Line 이라 The State 는 The Belt Line 마다 상태와 양의 영역만 든다 · 양의 영역을 정확한 부등식으로 적는 까닭 · The Rule 을 더할 때 고치는 곳 |
| [The-Extracting](auto-layout/lineTable/The-Extracting.md) | **The Extracting(임시제목) — The State 다음에 읽는다**(2026-11-27 고쳐 씀) — The Rule 을 차례로 켜 가며 센 수(Result Table 들) · 한 경우를 Unit 마다 · 뒤에서부터 센 수로 답 하나를 꺼낸다 · *The Small Share Rule 3* 을 그 머신을 볼 때 판정한다 |
| [The-Region-Building](auto-layout/lineTable/The-Region-Building.md) | **The Region Building(임시제목) — The State 곁 문서**(2026-11-27) — 양의 영역을 헛일 없이 짓고 같은 영역은 한 가지로 적는다: 짓고 버리던 부등식(367 → 7) · Chernikov 규칙과 유도(열림 포함) · 방향마다 좁은 끝 하나 · 늘 같음을 기약 행 사다리꼴로 · 열림 · 닫힘만 다른 영역은 둘 |
| [The-Forgetting](auto-layout/lineTable/The-Forgetting.md) | **The Forgetting(임시제목) — The State 곁 문서**(2026-11-27) — 뒤의 판정이 가르지 않는 차이를 The State 에서 잊는다: 마지막 Unit 바로 앞은 영역 대신 해가 있나만(유도 · 잰 것) · 지은 The State 와 가장 작은 기억 · 잊는 일반 길은 모른다(문턱 표지 시험) · 남은 시간은 9 행이 묻는 것 자체 |
| [The Rule Book](auto-layout/lineTable/The-Rule-Book/index.html) | **The Rule 마다 무엇을 잃지 않나 — HTML(그림)**(2026-12-11) — 규칙마다 한 파일(파일 이름 = 규칙 id · 차례는 `index.html`) · 규칙의 주장 · 유도 · 반례 · 기호 읽기. 첫 장에 규칙을 만드는 기준 셋(2026-12-20). 화면(경우의 수 풀이)은 판의 값으로 셈을 보이고, 이 문서는 판의 값을 셈하지 않는다 · 지금은 *이어진 번호*(판정의 갈래 셋 · 남는 수 n² · 계획한 양으로는 잃지 않는다 · 게임으로는 모른다 · 기록된 반례 없음)와 *한 끝에서 겹치지 않는다*(두 줄의 관계 넷 · 계단 · 계획한 양으로는 잃지 않는다 · 게임으로는 모른다), *두 끝 사이에서 교차하지 않는다*(두 줄의 관계 넷 · 짝마다 보면 된다 · 계획한 양으로는 잃지 않는다 · 게임으로는 모른다 · 판 U11 은 지금의 The Rule 로는 반례가 아니다), *번호만 다른 것은 하나로*(판정의 갈래 셋 · 두 끝의 높이 아홉 칸은 펼침 표 · 사슬 · 번호만 다른 묶음마다 꼭 하나가 남아 배치를 지우지 않는다 · 계획한 양으로도 게임으로도 잃지 않는다) 넷 |
| [선형-계획](auto-layout/lineTable/선형-계획.md) | **The Amount 를 어떻게 셈하나** — 처음 보는 사람용 *먼저 쉽게* 를 앞에 둠 · 모르는 수(머신마다 The Belt Line 마다) · The Rule 이 1 차식이 된다 · 같음을 뺀 부등식(ε) · 끝을 넣나 · `lpMax` · 지금 코드의 수직선 꼴과 그 결함 · 경우마다 돌리지 않는 까닭 |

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
