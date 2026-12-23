# CLAUDE.md

## 설계 지식 베이스 — `docs/`

`docs/` 는 코드만으로는 자명하지 않은 **"왜"** 를 기록한 설계 문서 모음이다(저장소 루트가 Obsidian vault 다).
진입점은 [docs/README.md](docs/README.md) — 주제별 지도(MOC)와 태그 규칙이 여기 있다.

**작업 전 참조 규칙:**

- **자동 레이아웃(auto-layout) 코드**(`src/autoLayout/**`, `AutoLayoutModal.tsx`)는 **줄 표(흐름 2) 하나**다 —
  `src/autoLayout/CLAUDE.md` 가 안내한다(그 폴더 파일을 열면 함께 들어온다). 문서는 `docs/auto-layout/lineTable/`,
  계획 · 결정은 `tempPlanDocs/경우의-수-식/` · `tempPlanDocs/줄-표/`.
  **배치 실행(흐름 1 — 모듈 · 링크 · 채널 · 외곽 · 「레이아웃 생성」 단추)은 2026-12-07 코드와 문서를 함께 걷었다.**
  흐름 1 의 코드 · 문서로 판단하지 않는다 — 옛 모습은 git 태그 `flow1-last` 에만 있다(무엇이 있었나를 물을 때만 연다).
- **Blueprint import/export, Factorio 데이터 시맨틱스**(방향 인코딩, MapPosition, 유체 상자, 메타데이터)를
  다룰 때는 [docs/README.md](docs/README.md) 의 "Factorio 데이터" / "Blueprint" 그룹에서 해당 문서를 찾아 읽는다.
- **문서를 쓰거나 옮길 때**는 [docs/CLAUDE.md](docs/CLAUDE.md) 가 안내한다(그 폴더를 건드리면 자동 로딩).
- 문서와 코드가 어긋나면 — 코드는 **"지금 무엇이 일어나는가"의 단일 출처**이지 **"무엇이어야 하는가"의
  출처가 아니다.** 어긋남을 보면 어느 쪽이 어긋났는지 **먼저 판정한다** — 문서가 낡았으면 갱신하고,
  **코드가 개념에 미달한 것이면 문서를 고치지 않고 결함으로 적는다**(판정표는 [docs/CLAUDE.md](docs/CLAUDE.md)).

**앱 화면에 나가는 글을 넣거나 고칠 때는, 넣기 전에 완성된 앱의 사용자가 볼 글인지 개발이 끝나면 지울 글인지 정한다**(2026-12-19 사용자).
지울 글에만 표지를 단다 — 화면 코드는 `<DevOnly>`, 셈 쪽 문자열(`src/autoLayout/**` 의 `rule` · `why` 처럼 화면에 나가는 것)은 `[개발용 — 완성 뒤 삭제: …]`.
까닭 · 출처 · 날짜 · 미구현 알림 · 임시 상자 · 보기 판은 지울 글이다. 가르는 기준과 다는 법은 [src/UI/CLAUDE.md](src/UI/CLAUDE.md) 「개발용 글에는 표지를 단다」.

**화면 동작을 확인해야 하면 스크린샷이 아니라 콘솔이다.** `window.flg` 로 화면 상태 · 가동률을
명령으로 읽는다(`npm run dev` → `localhost:5173`). 브라우저를 몰 수 있으면 **직접**
치고, 아니면 사용자에게 `copy(flg.report())` 결과를 받는다.

```js
copy(flg.report())   →   flg.flow.machines() · flg.flow.breaks() · flg.wizard.go('belt')
```

목록은 `flg.help()`, 규약·괴리는 [docs/debug/ai-console.md](docs/debug/ai-console.md).
**게임 프로토타입은 콘솔로 못 넣는다** — 파일 업로드뿐이고 localStorage 에 남는다(§정직한 괴리).
**줄 표 화면은 게임 데이터 없이도 연다** — 위저드 아래 줄 표 머리의 *입력* 줄에서 **보기 판**(가상의 값 아홉 · `src/UI/components/lineTable/examples.ts`)을 고른다.
다만 **커스텀 레시피·머신은 콘솔로 넣는다**(`flg.custom.add` · `flg.custom.map`) — 게임에 없는
레시피나 유체 상자 배치를 실데이터 없이 시험하는 길이다([custom-recipe](docs/factorio/custom-recipe.md)).

**배치 모양(형태)을 사람에게 보일 때는 앱으로 한다 — 대화 · 문서에 2차원 글 그림을 쓰지 않는다**(2026-10-16 사용자 방향).
길은 CLI `factoriolayoutgen` 의 **배치 링크**다(2026-10-18 — 지금은 형태 토론에 필요한 만큼만 있다):

```powershell
node factoriolayoutgen.mjs place <놓기 파일> --as <이름>   # 손으로 만든 배치 · 쓰는 프로토타입을 함께 — 파일 모양은 cli/commands/place.ts 머리
node factoriolayoutgen.mjs flow <이름> [at x y | breaks]   # 가동률 — 앱 캔버스와 같은 함수
node factoriolayoutgen.mjs link <이름> --open              # 사람에게 보인다 — 이 컴퓨터의 브라우저에 바로(앱은 npm run dev 의 localhost:5173)
node factoriolayoutgen.mjs link --clipboard --as <이름>     # 사람이 화면에서 손보고 「링크 복사」 한 것을 클립보드에서 받는다
```

**링크 문자열을 손으로 옮겨 적지 않는다** — 천 자가 넘어 옮기면 틀린다(2026-10-19 실측: 1544자 중 한 글자가 바뀌어 안 풀렸다).
사람에게는 `--open`(또는 클립보드에 넣는 `--copy`), 받을 때는 `--clipboard`.

링크는 배치와 거기 쓰인 프로토타입 · 인서터 운반량을 담는다 — 브라우저의 게임데이터와 상관없이 같은 화면 · 같은 가동률이다.
링크로 연 탭은 저장하지 않는다(사용자의 배치를 안 덮는다). **칸 설명**(`labels`)으로 줄 이름을 붙이고 칸을 가리킨다 —
캔버스는 칸 안의 번호와 자리가 나는 글만 그리고, 전문은 왼쪽 아래 목록 · 정보 모달 아래 창에 있다(목록 머리의 단추로 캔버스에 글 · 번호만 · 숨김). 사람도 고치고 새로 쓴다(「링크 복사」에 실린다).
정한 것과 남은 일은 [tempPlanDocs/CLI-앱/CLAUDE.md](tempPlanDocs/CLI-앱/CLAUDE.md) 의 결정 기록.

```powershell
npx tsc -p tsconfig.app.json --noEmit   # 반드시 -p. 인자 없는 tsc 는 0개 검사하고 조용히 성공한다
npx tsc -p tsconfig.cli.json --noEmit   # CLI(cli/) — Node 타입을 켠 설정. 앱 빌드는 이것을 검사하지 않는다
npx vitest run                          # 기준선: 타입 0 · 31파일 380테스트 (실패 0 · 2026-12-20 규칙을 만드는 기준의 시험 둘을 endState.test.ts 에 더한 뒤)
```
