/**
 * **어디에 앉나** — 줄 하나가 모듈의 **어느 면 · 어느 깊이 · 어느 좌석**에 앉았나([LinkFacePlan]),
 * 못 앉았으면 **왜**인가([DepthShortage]), 링크 쪽에 내주는 좌석 창구([FaceSeating])와 그 굳힌 값([SeatedFaces]),
 * 그리고 모듈 안에서 나머지 줄을 앉히는 작업 상태([ModuleFaces]).
 *
 * 좌표는 없다 — 전부 **모듈 안 순번**이다. 좌표를 입히는 것은 방출의 덧셈 한 줄이다.
 *
 * > **내력.** `module/policy/link.ts`·`module/policy/port.ts` 에 있다가 2026-09-13 여기로 왔다
 * > (계획 구조-2축 · 2 Step 1). 방출기(`execution/module`)와 조율자(`module/clusterModule`)가 이
 * > 타입을 가지러 계획 계층을 올려다보고 있었다.
 * >
 * > **[FaceTable] 만 아직 계획 계층에서 온다.** 좌석표는 장부의 *모양*이라 타입만 떼면
 * > `claimSeats`·`depthClear` 의 계약이 두 파일로 갈린다 — 장부째 옮기는 것이 다음 단계의 몫이다.
 */

import type { SpecInserter, SpecUndergroundBelt } from "../../shared/gamedata/spec";
import type { PortFace } from "../../shared/types";
import type { Link, PortSide } from "./line";
import type { FaceTable, FaceTableView } from "../ledger/face";

export interface LinkFacePlan {
  /** W/E = 머신 옆면(세로 벨트) · N/S = gap(가로 벨트). */
  face: PortFace;
  /** N/S 일 때 가로 벨트를 놓을 gap index — 머신 `gap` 과 `gap+1` 사이. */
  gap?: number;
  /**
   * 이 그룹의 벨트가 앉을 **면에서의 깊이**([faceCell] 의 `d`). 좌석은 언제나 d1 이므로
   * 이 값이 곧 **이 그룹이 면 바깥으로 먹는 줄 수**다 — gap 폭이 여기서 나온다
   * ([gapRowsFromPlans])**이자** 방출기가 벨트를 놓는 깊이다([emitOutputLinks]).
   * 두 곳이 같은 필드를 보므로 폭과 기하가 어긋날 수 없다.
   */
  clusterBeltDepth: number;
  /**
   * **이 줄의 좌석에 앉을 팔** — `reach` 로 지목한다([inserterForReach]).
   *
   * **깊이에서 되유도하지 않는다.** 오늘은 `clusterBeltDepth = reach + 1` 이 항등이라 두 방법이
   * 같은 답을 내지만, 축은 깊이가 아니라 `(인서터, 그 팔이 집는 타일)` 이고(계획서 §16)
   * 그 항등이 깨지는 날(케이스 B 부활 · 유체 면 `depthCap`) **조용히 틀린다.**
   * 그리고 팔 **개수**를 이 팔로 셌으므로([armsAt]), 놓는 팔도 이것이라야 짝이 맞는다.
   */
  reach: number;
  /**
   * **반출 깊이 — gap 전용.**
   *
   * W/E 면에서는 빠져나가는 방향이 면과 **수직**이라, 벨트가 자기 좌석 구간만 덮고 끝에서
   * 꺾으면 그만이다(그래서 여러 그룹이 같은 깊이를 나눠 쓴다). gap 은 다르다 — 나가는 쪽
   * (부모=서쪽)이 면과 **평행**이라 모든 벨트가 서쪽 변까지 달려야 하고, 같은 줄 두 벨트는
   * 반드시 합쳐진다.
   *
   * 그래서 이 면의 **n 번째 그룹은 한 칸 더 깊은 줄로 내려가서** 달린다. 내려가는 건
   * **벨트가 벨트를 먹이는 것**이라 팔 길이와 무관하다 — 팔은 `clusterBeltDepth`(수집 줄)까지만
   * 닿으면 된다. 첫 그룹은 `clusterBeltDepth` 와 같다(내려갈 것도 없이 이미 서쪽 변에서 시작).
   */
  exitDepth?: number;
  /** 이 그룹이 쓰는 머신 index → 팔 수. */
  arms: Map<number, number>;
  /**
   * **포트가 기둥 끝에 선다** — 관통(g=N) 그룹만 갖는다. `undefined` = 옆(면 바깥).
   *
   * 방향은 취향이 아니라 **`g` 가 정한다**(2026-08-17):
   *
   * ```
   * 관통 (g = N)   벨트가 기둥 전체 → 포트는 **기둥 끝**.  건널 것이 없다
   * 구간 (g < N)   벨트가 일부     → 포트는 **옆**.  그 면에 관통이 없어야 성립
   * ```
   *
   * 왜 갈리나 — 상자에 바깥에서 닿으려면 **그보다 더 깊은 줄들을 가로질러야** 하는데,
   * W/E 면의 깊이는 세로줄이라 **관통 줄은 어떤 행에서도 못 건넌다.** 포트를 옆에 두면
   * 그 면의 깊은 관통이 자기 상자를 가둔다(2026-08-17 실측: `planned = 0` · 완제품 상자가
   * 갇힘 · R-도달 위반). 기둥 끝에 두면 상자가 기둥 **밖**이라 면 깊이와 무관해진다.
   *
   * **옛 탭 기하가 이것이었다** — 유산이 아니라 관통의 올바른 기하였고, 아이템 방출을 한
   * 경로로 합치면서(§19-④) 함께 지워졌다.
   *
   * **지하 횡단을 켜면 "못 건넌다" 가 한 겹 풀린다**(`AUTO_LAYOUT_LINK_DIVE`) — 관통 줄이 인서터가 없는 행을 땅속으로
   * 내줄 수 있어, 얕은 줄의 옆 포트가 그 위에 선다(`docs/auto-layout/module/trunk-blocked.md` §4.1). 자기 상자를
   * 가두는 문제는 그대로라(관통의 인서터 행은 못 내준다) 기둥 끝 규칙은 안 바뀐다.
   *
   * 끝은 면마다 **둘**(N·S)뿐이다. 세 번째 관통은 못 받아 옆으로 물러난다.
   */
  portEnd?: "N" | "S";
  /**
   * **벨트 흐름이 향하는 끝** — 포트가 서는 쪽. `portEnd` 와 달리 **장부를 안 먹는다.**
   *
   * ```
   * portEnd   포트가 기둥 끝에 선다 = 면의 희소 자원(`ctx.ends`)을 하나 먹는다
   * exitEnd   벨트가 어느 쪽으로 흐르나 = 자원이 아니라 **방향**이다
   * ```
   *
   * 관통 줄이면 둘이 같다(포트가 곧 흐름의 끝). **구간 줄은 `portEnd` 가 없어도 이 값을
   * 갖는다** — 2026-09-05 이전에는 안 그랬고, `topT` 가 `span[0]`(위쪽) 상수였다.
   *
   * 값은 `Link.end`(형제 순번, `modulePacking.linkEndOf`)에서 온다. **좌표를 안 본다** —
   * `gen` 보다 앞에서 확정되므로 되먹임 A(`끝 → gen → 높이 → y → 거리 → 끝`)가 안 닫힌다.
   *
   * (이름은 되살린 것이다. 2026-09-02 에 *"구간이 자기 끝을 지목하는 `exitEnd` 갈래"* 가
   *  `trunkEndKey` 에서 삭제됐는데 — 그건 만드는 쪽(`splitIntervals`)이 죽어 값이 늘
   *  `undefined` 였기 때문이지 개념이 틀려서가 아니었다. 이제 산 생산자가 생겼다.)
   */
  exitEnd?: "N" | "S";
  /**
   * 머신 index → 이 그룹이 그 머신 면에서 쓰는 **머신 원점 기준 상대 칸 번호**들(오름차순).
   * 키 순서는 머신 index 오름차순이다(방출 순서가 결정적이어야 하므로).
   *
   * **좌표가 아니다 — 순번이다.** "면에서 몇 번째 칸"까지가 배정의 일이라 여기서 끝내고,
   * 남는 일은 `m.origin.x`(또는 `.y`)를 **더하는 것뿐**이다([placeLinkSeats]).
   * 그래서 이 필드가 있으면 planner 가 진짜 단일 주체가 된다 — 좌표를 모르면서도
   * 자리를 완결한다.
   *
   * gap 면(N/S)의 입력 그룹은 **동쪽 끝에서부터** 센다: 막힌 면의 [[ParallelBelt]]는
   * "포트에 가까운 그룹이 얕은 줄"이라야 성립하는데, 입력의 포트는 동쪽이기 때문이다.
   * 그 뒤집기까지 여기서 끝내므로 좌표 단계는 방향을 알 필요가 없다(`fromEast` 같은
   * 플래그를 밖으로 내보내지 않는다).
   */
  slotIndex: Map<number, number[]>;
  /**
   * **합류에서 이 줄의 역할** — 싣는 쪽(from)에서 두 줄이 기둥 끝 바깥에서 만날 때.
   *
   * ```
   * lead    자기 구간을 지나 기둥 밖까지 달려 **합류 칸**을 세운다. 포트도 그 칸에서 난다
   * follow  깊이 +2 로 비켜 올라와 이끄는 줄의 합류 칸 옆구리를 친다. 포트가 없다
   * ```
   *
   * **방출은 이 값만 본다.** 예전엔 방출이 `Link.sharedLineId` 와 기하 조건(면·깊이·끝)을
   * 스스로 다시 판정했는데, 배정이 짝을 푼 뒤에도 그 신원이 남아 **둘의 답이 갈렸다**
   * (2026-09-12 도형 대조 **F2**). 판정 주체는 배정 하나다.
   */
  mergeRole?: "lead" | "follow";
  /**
   * **집는 쪽(to)에서 첫 줄의 벨트에 얹혔나** — [seatOnSharedBelt] 가 성공했을 때만 참.
   *
   * 이 값이 거짓이면 이 줄은 **자기 벨트를 갖는다**(청구도 그렇게 했다). 방출이 신원만 보고
   * 남의 벨트에 얹으면 청구한 칸이 유령 예약이 되고, 그 줄의 팔은 벨트 없는 칸에 선다(F2).
   */
  sharesBelt?: boolean;
  /**
   * **이 줄이 면 좌석표에서 쓰는 주인 번호** — 받기(`commitLinkFace`)가 적는다. 지하 횡단 기록(`FaceTable.dives`)을 찾는 열쇠다.
   * 먼저 앉은 줄의 몸통은 **나중에** 온 줄이 늘리므로(먼저 앉은 줄의 지하 횡단) 최종값은 장부에 있고, 계획은 이 번호로 찾아간다.
   */
  owner?: number;
  /**
   * **땅속 행 구간** — 몸통(닫힘). 입구 · 출구는 그 바로 앞뒤 행이다. 행의 축은 들고 있는 쪽이 정한다 —
   * 계획이면 표의 행(모듈-로컬 순번), [LinkSeats] 면 좌표 `t`([placeLinkSeats] 가 옮긴다).
   *
   * 좌석 단계는 이 값을 안 채운다 — 계획이 다 끝난 뒤 장부에서 옮겨 적는다(`module/policy/port.planModulePorts`).
   * 없거나 비면 오늘과 같은 지면 띠다.
   */
  tunnels?: ReadonlyArray<readonly [number, number]>;
  /**
   * 입출구에 놓을 지하벨트. 옆면(W/E)이면 [tunnels] 가 있을 때만 있다. **gap(N/S)이면 좌석 때 고른 종류**다 — 출구가
   * 옆면을 건너야 할 수 있는 줄은 그 자격으로 종류를 받고 앉는다(`module/policy/link.tryLinkFace` ③′). 쓰는 것은 [exitDive] 가 있을 때뿐이다.
   */
  undergroundName?: string;
  /**
   * **gap 출구의 지하 횡단 — gap 전용.** 출구 옆면을 땅 위로 지나는 가장 깊은 깊이(`arith/face.sideCrossingsFromPlans`).
   * 있으면 출구가 옆면 d1 에서 d`exitDive + 1` 까지 땅속으로 가고, 포트는 그 바깥에 선다(`shape/body` 의 gap 길).
   * 없으면 오늘 도형 그대로다(포트 인서터 d1 · 상자 d2).
   *
   * 좌석 단계는 이 값을 안 채운다 — 옆면 줄이 gap 좌석보다 **나중에** 올 수 있어서, 다 앉힌 뒤 확정 배정에서 유도한다
   * (`module/policy/port.planModulePorts`). `docs/auto-layout/module/trunk-blocked.md` §4.2.
   */
  exitDive?: number;
}

/**
 * **지하 횡단의 제안** — 묻기(`tryLinkFace`)가 셌고 받기(`commitLinkFace`)가 그대로 적는다. 창구 안의 사정이라 영수증에는 없다.
 * (`docs/auto-layout/module/trunk-blocked.md` §1 · §4 — 누가 지하 횡단하나 · 지하 횡단이 서는 조건)
 */
export interface DiveOffer {
  /** 이 줄이 지하 횡단할 수 있으면 그 종류 — 몸통이 없어도 든다(뒤에 온 줄에게 비켜 줄 수 있게). */
  readonly dive?: SpecUndergroundBelt;
  /** 비켜 줄 줄(표의 주인) → 그 줄의 새 몸통 전체. */
  readonly yields?: ReadonlyMap<number, ReadonlyArray<readonly [number, number]>>;
}

/**
 * 링크 그룹 하나가 실제로 앉은 자리 — 면 + 머신마다 쓰는 **면 위 위치** `t`.
 * `t` 는 [faceCell] 과 같은 뜻이다: W/E 면이면 y(행), N/S 면이면 x(열).
 */
export interface LinkSeats extends LinkFacePlan {
  /** 머신 index → 그 머신 면에서 이 그룹이 쓰는 연속 `t` 값들. */
  slots: Map<number, number[]>;
}

/**
 * **못 앉은 이유 — 후보(면 × 깊이) 하나마다 하나.** 사다리가 읽는다.
 *
 * **수량이 아니라 `행`을 담는 것이 요점이다.** *"깊이가 하나 모자라다"* 로는 **어디서 자를지**
 * 못 정한다. 사다리 1(구간 쪼개기)이 필요로 하는 것은 자름의 **경계**이고, 그건 막힌 행 번호다
 * (계획서 §14-2 — *못을 피해서*).
 *
 * ```
 * blockedRows [90, 180]  →  토막 [1,88] · [91,178] · [181,268]
 * ```
 *
 * **못은 얕은 줄의 포트에서 온다** — 포트 인서터가 `d+1` 에 서므로, 깊이 `d` 에 앉으려는
 * 줄에게는 깊이 `d−1` 줄들의 진출 행이 전부 못이다. 연쇄하지만 깊이 수만큼에서 멈춘다.
 */
export interface DepthShortage {
  face: PortFace;
  clusterBeltDepth: number;
  /** 이 깊이의 팔로 센 팔 수가 면 좌석 예산을 넘었다. */
  seats?: { need: number; budget: number };
  /** 내 구간 안에서 **이 깊이가 이미 먹힌 행**들 — 곧 자름의 경계다. */
  blockedRows?: number[];
  /**
   * 이 후보로 앉았다면 내 팔이 앉았을 **좌석 행**들(모듈-로컬).
   *
   * 사다리가 *"쪼개면 실제로 앉나"* 를 묻는 데 필요하다([resolveSpanBlock]) — 막힌 칸이
   * **내 좌석 칸**이면 쪼개도 그 머신은 못 앉고, 막힌 칸 **사이**에 좌석이 있으면 조각이 산다.
   * 그 판정은 이 목록과 [blockedRows] 두 개만 있으면 끝난다.
   */
  seatRows?: number[];
  /**
   * 벨트는 지나가는데 **포트 칸**이 막혔다(`(행, 깊이)`). 쪼개면 진출 행이 옮겨간다.
   * 기둥 끝 gap 출구가 거절되면 그 출구 옆면의 기둥 밖 칸이다(행이 표 밖 — `ledger/seat.fitOnGap`).
   */
  blockedPort?: Array<readonly [number, number]>;
  /**
   * **지하 횡단으로 풀릴 막힘인데 사거리를 넘었다** — 막은 것이 전부 포트(그 밑으로 지나갈 수 있다)였고 인서터 행도 아니었는데,
   * 입구에서 출구까지가 고른 지하벨트의 사거리보다 길다. 이름표는 `사거리초과`(경계를 화면에).
   */
  diveRange?: boolean;
  /**
   * **gap 출구를 거절했다 — 옆면을 건널 지하벨트가 없다.** 출구는 옆면의 세로 벨트를 건너야 할 수 있어서, 건널 수 있는
   * 가장 깊은 깊이까지 닿는 지하벨트가 있어야 앉는다(`module/policy/link.tryLinkFace` ③′).
   *
   * ```
   * none    그 줄의 운반량을 감당하는 지하벨트가 없다(안 골랐다 · 운반량을 모른다)   이름표 `지하벨트없음`
   * range   감당하는 것은 있는데 사거리가 모자라다                              이름표 `사거리초과`
   * ```
   */
  exitUnderground?: "none" | "range";
}

/**
 * **한 모듈의 면 배정이 공유하는 것** — 면마다 [FaceTable] 한 장 + 머신 모양 + 유체가 가져간 면.
 *
 * 예전엔 장부가 **셋**이었다(`used`·`faceGroups`·`lanes`). 셋이 서로 다른 것을 세고 서로를
 * 몰라서, 면 전체를 그린 것이 **어디에도 없었다** — 그래서 포트 칸(`d+1`·`d+2`)이 아무
 * 장부에도 안 올라갔고, 배정을 되돌릴 방법도 없었다. 지금은 셋이 표 하나를 읽는 질문이다
 * (대응표는 [FaceTable] 머리말).
 */
export interface LinkFaceContext {
  machine: { w: number; h: number };
  count: number;
  /**
   * **면마다 좌석표 한 장** — 이 배정이 아는 자리의 전부다. 없는 면은 [tableOf] 가 만든다.
   *
   * 표는 **값**이라 복사해서 채워 보고 버릴 수 있다 — 트렁크 경로 계획의 배정 3단이 요구하는
   * 것이 그것 하나다(`docs/auto-layout/module/trunk-assignment.md` §15).
   */
  tables: Map<PortFace, FaceTable>;
  /**
   * **트렁크 파이프가 붙는 면**(W/E) — 그 면의 **유체 상자 행 번호**와 점프 여부.
   *
   * 파이프는 유체 상자 칸 하나만 먹고 지하로 벨트를 넘어 바깥 [ClusterPipe] 로 나간다
   * → 좌석 줄이 **거의 다 살아 있다.** `rows` 만 건너뛰고 앉는다(예산은
   * `machine.h − rows.length`, 순번 remap 은 [commitLinkFace]).
   *
   * `depthCap` 은 **그 면의 깊이 상한** — 지하파이프 사거리가 정한다([clusterBeltDepthCap]).
   * 얕으면 깊은 줄이 잘려 그만큼 그룹이 다른 면으로 넘어간다.
   *
   * (예전엔 *"점프 불가"* 갈래가 있어 그 면을 통째로 거절했고, 탭 경로만 **케이스 B** 로
   * 살아남았다. 2026-08-16 그 경우가 도달 불가능해져 둘 다 삭제됐다 — `docs/.../trunk-pipe.md`.)
   *
   * **유체 면에 앉아도 되는 근거는 [linkFaceDepths] 다.** 예전엔 면을 통째로 비켜 줬는데,
   * 이유는 `buildTrunkContext.beltMaxOn` 이 여기서 배정한 줄을 못 봐서 파이프가 벨트 위로
   * 지나가는 배치가 조용히 나오기 때문이었다. 이제 그 값이 링크 깊이를 함께 세므로
   * **링크가 앉는 행위 자체가 `pipeJumpMode` 조건 ①(`beltMaxOn > 0`)을 켠다** — 계획의
   * 전제가 스스로 참이 된다.
   */
  pipeFaces?: ReadonlyMap<PortFace, { rows: readonly number[]; depthCap: number }>;
  /**
   * 기둥 끝 장부 — `${면}` → 이미 쓴 끝들([LinkFacePlan.portEnd]). 면마다 N·S 둘뿐이다.
   *
   * **이것만 표 밖에 남는다** — 기둥 끝은 면의 칸이 아니라 그 **바깥**이라 `(행, 깊이)` 로
   * 표현되지 않는다. 셋을 하나로 접은 뒤에도 이 하나가 남는 것이 정직한 회계다.
   */
  ends: Map<PortFace, Set<"N" | "S">>;
  /**
   * **기둥 밖의 칸 장부** — `${끝}:${오프셋}:${깊이}`. `offset 0` 이 기둥 바로 바깥 행.
   *
   * 위 `ends` 의 주석은 *"기둥 끝은 `(행, 깊이)` 로 표현되지 않는다"* 고 적었는데, 그건
   * **표의 좌표계**에서만 참이었다. 기둥 밖도 격자다 — 원점을 기둥 끝으로 옮기면 그만이다.
   *
   * **왜 필요한가** — `ends` 의 낟알은 「면 × 끝」이라 한 줄이 N 을 잡으면 그 끝 바깥이
   * 통째로 잠긴다. 그런데 포트 칸은 **각자 자기 깊이**에 서므로 깊이가 다르면 안 부딪힌다.
   * 그 잃은 자리를 `endsCoarse` 가 센다(`docs/auto-layout/common/layout-models.md` §3.5 전수표 #2 의 예외).
   *
   * **아직 결정은 `ends` 가 한다.** 이 장부는 나란히 돌면서 두 답을 대조한다 —
   * `endsDisagree` 가 0이 아니면 모델이 틀린 것이다.
   */
  outside: Map<PortFace, Set<string>>;
  /**
   * 쓸 수 있는 팔 — **그 면의 깊이 목록이 여기서 나온다**([clusterBeltDepthsOf]).
   * reach `r` 인 팔은 d`r+1` 을 집으므로 reach 종류 수 = 깊이 수다. 비면 d2 하나로 본다.
   *
   * **처리량까지 든다** — 깊이를 고르면 그 팔의 처리량이 팔 **개수**를 정하기 때문이다
   * ([armsAt]). 예전엔 `{ reach }` 만 받아서 개수를 못 셌고, 그래서 붓기가 reach 1 로
   * 미리 센 수를 그대로 썼다(결함 A).
   */
  inserters?: readonly SpecInserter[];
  /** 고를 수 있는 지하벨트 — 지하 횡단의 종류가 여기서 나온다(`module/policy/underground`). 없으면 지하 횡단하지 않는다. */
  undergroundBelts?: readonly SpecUndergroundBelt[];
}

/**
 * [allocateLinkFaces] 의 산출 — 배정 + 못 앉은 줄 + **왜 못 앉았나**.
 *
 * `shortages[i]` 는 그룹 `i` 가 **선호 면**에서 후보마다 낸 사유다. 앉은 그룹은 빈 배열이고,
 * 넘침 단계에서 앉은 그룹은 선호 면의 사유가 남아 있다 — *"왜 밀려났나"* 가 곧 그것이다.
 */
export interface FaceAllocation {
  plans: (LinkFacePlan | undefined)[];
  deferred: number[];
  shortages: DepthShortage[][];
}

/**
 * **모듈 안의 면 장부** — [planModulePorts] 가 쥐고 나머지 줄을 앉히는 작업 상태. **모듈 밖으로 안 나간다.**
 *
 * 굳힌 좌석(`ModuleInput.seatedFaces`)에서 복사해 열거나, 링크가 없으면 새로 연다. 링크의 계획(`out` · `in`)은
 * 좌석 단계가 이미 정한 것을 그대로 받고, 나머지 줄이 같은 장부(`ctx`)에 이어 앉는다.
 *
 * `pipeFaces` 까지 담는 것은 ⓪ 가 링크뿐 아니라 유체 줄도 먹이기 때문이다 —
 * 둘로 나누어 각자 유도하면 **같은 사실을 두 곳이 세게 된다**(R3).
 *
 * > 예전 이름은 `LinkFaceStage` 였고 **모듈 사이로 넘어다녔다** — 좌석 단계가 반쯤 채운 무대를 만들고, 나중에 필드를
 * > 덮어쓰고, 넘길 때 사본을 떴다. 지금은 넘어가는 것이 굳힌 값(`SeatedFaces`)이고 이 상태는 모듈 안에서만 산다.
 */
export interface ModuleFaces {
  ctx: LinkFaceContext;
  outLinks: Link[];
  inLinks: Link[];
  out: FaceAllocation;
  in: FaceAllocation;
  pipeFaces: { side: PortSide; fluidRows: number; depthCap: number }[];
  isJumpableToClusterPipe: (side: PortSide) => boolean;
}

/**
 * **⓪ 유체 면의 답** — 머신 `fluid_boxes` 가 강제하는 면 · 유체 상자 행 · 깊이 상한 · 점프 여부([fluidFacesOf]).
 * 입력만의 함수다. 좌석 창구가 한 번 세고 굳힌 좌석에 실어 보낸다 — 같은 사실을 두 곳이 세지 않게(R3).
 */
export interface FluidFaces {
  readonly pipeFaces: { side: PortSide; fluidRows: number; depthCap: number }[];
  readonly pipeFaceRows: ReadonlyMap<PortFace, { rows: readonly number[]; depthCap: number }>;
  readonly isJumpableToClusterPipe: (side: PortSide) => boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// 좌석 창구 — 모듈이 링크 쪽에 내주는 계약
// ─────────────────────────────────────────────────────────────────────────────
//
// 링크가 면에 앉는 일은 두 종류다. **양끝이 합의해야 하는 것**(합류 · 쪼갬 · 원자성 · 수단 사이의 순서)은
// 링크 쪽이 정하고, **한 모듈 안에서 끝나는 것**(면 · 깊이 · 끝 · 인서터 행)은 모듈이 정한다. 경계가 이 계약이다 —
// 장부(좌석표)는 창구 **안**에 있고, 밖으로 나가는 것은 대답(제안 · 막힘 · 영수증)과 굳힌 값뿐이다.
//
// 면이 모듈의 결정인 근거: 한 링크의 자식 쪽 자리와 부모 쪽 자리는 서로를 안 본다
// (docs/auto-layout/module/module-planning.md §4.6 — *"무엇을 안 보고: 짝(부모·자식)이 어디 있나"*).

/**
 * **링크 쪽이 거는 제약** — 합류 쌍의 기하. 창구가 고르는 것이 아니라 **받는** 것이다
 * (합류는 양끝의 도형이 다 서야 성립하므로 링크의 결정이다).
 */
export interface LinkNeed {
  /** 기둥 끝 포트를 강제한다 — 합류 칸이 설 자리가 기둥 끝뿐이다. */
  readonly forceEnd?: boolean;
  /** 이 끝을 먼저 본다 — 합류 쌍의 포트 끝. */
  readonly preferEnd?: "N" | "S";
  /** 이 깊이를 먼저 본다 — 따르는 줄이 이끄는 줄의 깊이를 물려받는다. */
  readonly preferDepth?: number;
  /**
   * **합류 쌍에서 이 줄의 역할** — 창구는 그 역할의 도형(이끄는 줄의 기둥 밖 주행 · 따르는 줄의 비켜 가는 열)이 서는 자리만
   * 낸다. 따르는 줄은 이끄는 줄의 끝 · 깊이에만 앉는다. 도형이 안 서면 제안이 없다 — 링크 쪽이 짝을 풀고 다시 묻는다.
   */
  readonly mergeRole?: "lead" | "follow";
  /**
   * **이끄는 줄이면 뒤따를 줄** — 창구는 이 줄이 그 옆에 따르는 줄로 앉을 수 있는 자리만 이끄는 줄에게 낸다(베낀 무대에서 받아
   * 보고 묻는다). 그래야 따르는 줄이 못 앉아 짝이 풀릴 때 이끄는 줄이 합류 도형을 홀로 세우는 일이 없다(work-kinds §7 D10).
   */
  readonly follow?: Link;
}

/**
 * **어디를 묻나.** 면은 창구가 고른다 — 링크 쪽은 가까운 자리와 먼 자리 중 어느 것을 원하는지만 말한다.
 *
 * ```
 * near  역할이 정한 선호 면(출력 W · 입력 E)에서 창구 안 수단을 다 써 본 자리
 * far   창구의 넘침 순서에서 처음 되는 자리 — 물을 때만 계산한다
 * ```
 *
 * 둘을 가르는 이유: 막혔을 때 **쪼개기가 다른 면보다 먼저**이고(링크의 결정), 쪼개기는 선호 면의 막힌 행으로 자른다.
 */
export type SeatReach = "near" | "far";

/**
 * **제안** — 받기 전의 자리. 인서터 행(`slotIndex`)까지 창구가 고른 것이다. 링크 쪽이 읽는 것은 면 · 깊이 · 끝이다
 * (합류 판정 · 이름표).
 */
export type SeatOffer = Readonly<Omit<LinkFacePlan, "mergeRole" | "sharesBelt">> & DiveOffer;

/**
 * **묻기의 대답.** 자리가 있으면 `offer`. `why` 는 **있든 없든** 온다 — 자리가 난 후보 앞에서 떨어진
 * 후보들의 이유이기도 하다(못 앉은 줄의 사유 · 쪼갬의 경계가 여기서 온다).
 */
export interface SeatAnswer {
  readonly offer?: SeatOffer;
  readonly why: DepthShortage[];
}

/**
 * **영수증** — 받은 자리. 면 · 깊이 · 끝과 창구 안 번호뿐이다. 인서터 행 · 도형은 창구 안의 사정이라 안 싣는다 —
 * 그래서 창구가 제 자리를 나중에 다듬어도(먼저 앉은 줄의 지하 횡단) 링크 쪽이 쥔 것은 낡지 않는다.
 */
export interface SeatReceipt {
  readonly id: number;
  readonly face: PortFace;
  readonly clusterBeltDepth: number;
  readonly portEnd?: "N" | "S";
  readonly exitEnd?: "N" | "S";
}

/** 창구를 닫을 때 한쪽(나가는 줄 · 들어오는 줄)의 순서 — `ModuleInput.outputLinks` · `inputLinks` 와 같은 순서다. */
export interface SeatOrderSide {
  readonly seats: readonly (SeatReceipt | undefined)[];
  readonly why: readonly DepthShortage[][];
}

/**
 * **좌석 창구** — 한 모듈의 면. 좌석 단계가 모듈마다 하나 열고, 끝나면 닫아 [SeatedFaces] 로 굳힌다.
 *
 * 묻기는 장부를 안 바꾼다(**원자성의 전제** — 링크 쪽은 양끝에 다 물어본 뒤에 받는다). 받기만 적는다.
 */
export interface FaceSeating {
  /** 이 창구의 옆면 행 단위(머신 하나의 칸 수). 막힘의 `blockedRows` 는 이 단위의 순번이다 — 쪼갬이 읽는다. */
  readonly rowsPerMachine: number;
  ask(line: Link, side: "from" | "to", reach: SeatReach, need?: LinkNeed): SeatAnswer;
  /**
   * 받기 — `offer` 는 이 창구가 낸 제안이다. 링크 쪽이 고쳐서 넘기는 것은 **합류 쌍의 끝** 하나뿐이다
   * (따르는 줄은 이끄는 줄과 같은 끝으로 나가야 한 행에서 만난다 — 링크의 결정).
   */
  take(
    offer: SeatOffer,
    side: "from" | "to",
    o?: { merged?: Record<string, never>; mergeLead?: boolean },
  ): SeatReceipt;
  /** 합류의 둘째 줄(집는 쪽) — 첫 줄 영수증의 벨트에 좌석만 얹는다. 좌석이 모자라면 `undefined`. */
  takeShared(line: Link, side: "from" | "to", lead: SeatReceipt): SeatReceipt | undefined;
  /**
   * **묻기 — 첫 줄이 이 제안을 받으면 둘째 줄이 그 벨트에 얹히나**([takeShared] 가 되나). 장부는 안 바뀐다(베낀 무대에서 받아 본다).
   * 이끄는 줄을 받기 **전에** 묻는다 — 받은 뒤에 안 되면 이끄는 줄이 합류 도형을 홀로 세운 채 남는다(work-kinds §7 D10).
   */
  canShare(line: Link, side: "from" | "to", lead: SeatOffer): boolean;
  /** 닫기 — 준 순서로 계획을 늘어놓고 값으로 굳힌다. 이 뒤로는 묻지도 받지도 못한다. */
  close(order: { out: SeatOrderSide; in: SeatOrderSide }): SeatedFaces;
}

/** 굳힌 장부 — 좌석표 · 기둥 끝 · 기둥 밖 칸. 읽기 전용. 다시 여는 쪽이 복사해 자기 장부로 삼는다. */
export interface SeatLedgerView {
  readonly tables: ReadonlyMap<PortFace, FaceTableView>;
  readonly ends: ReadonlyMap<PortFace, ReadonlySet<"N" | "S">>;
  readonly outside: ReadonlyMap<PortFace, ReadonlySet<string>>;
}

/**
 * **굳힌 좌석** — 좌석 단계가 끝난 창구의 값. `generateModule` 이 받는다(`ModuleInput.seatedFaces`).
 *
 * 전부 읽기 전용이다. `generateModule` 은 입력을 바꾸지 않는다 — 이 값에서 **자기** 장부를 복사해 열고
 * 거기에 나머지 줄을 앉힌다.
 */
export interface SeatedFaces {
  /** `ModuleInput.outputLinks` 와 같은 순서. 못 앉은 줄은 `undefined`. */
  readonly out: readonly (Readonly<LinkFacePlan> | undefined)[];
  /** `ModuleInput.inputLinks` 와 같은 순서. */
  readonly in: readonly (Readonly<LinkFacePlan> | undefined)[];
  /** 못 앉은 이유 — 선호 면(near)의 것. `out` 과 같은 순서. */
  readonly outWhy: readonly (readonly DepthShortage[])[];
  readonly inWhy: readonly (readonly DepthShortage[])[];
  readonly ledger: SeatLedgerView;
  readonly fluid: FluidFaces;
}
