/**
 * [개발용 — 완성 뒤 삭제: 이 파일 전체]
 * 보기 판 — 게임 데이터 없이 줄 표의 다섯 걸음을 여는 가상의 값(사용자 2026-12-07 *"초안처럼 가상의 값, 문제점을 보여주는 가상값들을 앱에서 선택할수있게 해주세요.
 * 판 (가) 같은 예시말입니다. 어떤 특징을 보여주고싶었는지 간단한 설명이 포함되면좋겠습니다."*).
 *
 * 판마다 받은 값(대수 · 한 대의 양 · 줄 상한)과 팔 길이마다 운반량, 그리고 그 판이 보이려는 것(`note`)이다.
 * 위저드의 줄 표는 레시피 · 머신 · 벨트가 다 정해져야 서고 게임 데이터는 파일로만 들어오지만, 줄 표의 셈이 읽는 것은 이 수들뿐이라 수만으로 선다.
 * 판은 *경우의 수 식 초안 1* 의 보기 아홉을 옮겼다 — 초안의 이름(판 가 · 원본 보기 등)은 계획 · 결정 기록이 그 이름으로 가리키므로 그대로 둔다.
 * 판을 고르는 곳은 줄 표 머리의 *입력* 줄이다([LineTablePanel](./LineTablePanel.tsx) · 고른 판은 `lineTableStore.example`).
 */
import type { LinkSpec } from "../../../autoLayout/lineTable/types";
import type { Arm } from "./FormulaView";

export interface Example {
  id: string;
  title: string;
  /** 이 판이 무엇을 보이려고 있나 */
  note: string;
  spec: LinkSpec;
  arms: Arm[];
}

/** 두 팔 길이가 다 한 대의 양보다 빠른 판 — 팔 운반량이 셈에 끼지 않게 */
const FAST: Arm[] = [{ reach: 1, rate: 20 }, { reach: 2, rate: 15 }];

export const EXAMPLES: readonly Example[] = [
  {
    id: "edu", title: "교육 보기",
    note: "가장 작은 판입니다. 머신이 둘씩이라 모든 Visit Sequence 의 번호가 이어지고, 이어진 번호가 아무것도 지우지 않습니다(식에 − 0 이 남습니다).",
    spec: { childCount: 2, childRate: 12, parentCount: 2, parentRate: 10, lineCap: 15 }, arms: FAST,
  },
  {
    id: "orig", title: "원본 보기",
    note: "The child 가 셋이라 번호를 건너뛰는 Visit Sequence([1, 3] · [3, 1])가 생기고, 이어진 번호가 처음으로 경우를 지웁니다.",
    spec: { childCount: 3, childRate: 12, parentCount: 2, parentRate: 16, lineCap: 15 }, arms: FAST,
  },
  {
    id: "grid", title: "두 끝이 다 셋인 판",
    note: "The parent 도 셋이라 두 끝에서 다 번호를 건너뛰는 Visit Sequence 가 생깁니다. 이어진 번호가 두 끝의 인수를 함께 바꿉니다.",
    spec: { childCount: 3, childRate: 12, parentCount: 3, parentRate: 10, lineCap: 15 }, arms: FAST,
  },
  {
    id: "cap", title: "줄 상한이 작은 판",
    note: "원본 보기에서 줄 하나가 나르는 양만 반(7.5/s)으로 줄였습니다. 줄 수의 바닥이 3 에서 5 로 올라가 원점의 경우가 크게 늘어납니다.",
    spec: { childCount: 3, childRate: 12, parentCount: 2, parentRate: 16, lineCap: 7.5 }, arms: FAST,
  },
  {
    id: "six", title: "The child 6 대",
    note: "The child 가 6 대라 줄 하나가 고르는 Visit Sequence 가 120 가지입니다. 이어진 번호가 그 가운데 84 가지를 지워 36 가지가 남습니다.",
    spec: { childCount: 6, childRate: 12, parentCount: 3, parentRate: 15, lineCap: 15 }, arms: FAST,
  },
  {
    id: "app", title: "앱의 기본 크기",
    note: "한 끝에 머신 12 대 · 줄 다섯입니다. 원점의 경우는 늘어놓아 셀 수 없는 크기(줄 하나가 8,178 가지)인데, 식은 경우를 늘어놓지 않고 바로 셉니다.",
    spec: { childCount: 12, childRate: 6, parentCount: 12, parentRate: 6, lineCap: 15 }, arms: FAST,
  },
  {
    id: "ga", title: "판 가",
    note: "The Small Share Rule 1 이 지우는데, 게임에서는 받는 머신이 모두 100% 도는 판입니다(규칙을 고치게 된 판 — 그 규칙은 지금 식 정의가 없어 미구현 탭입니다). " +
      "자식이 낼 수 있는 합과 부모가 받는 합이 같아(남는 몫 0) 쉬는 머신이 없고, 두 팔 길이가 다 한 대의 양보다 빠릅니다.",
    spec: { childCount: 3, childRate: 8, parentCount: 2, parentRate: 12, lineCap: 15 }, arms: [{ reach: 1, rate: 12 }, { reach: 2, rate: 10 }],
  },
  {
    id: "gaSlow", title: "판 가 · 긴팔이 느리다",
    note: "판 가 에서 팔 길이 2 칸의 운반량만 5/s 로 줄였습니다. 줄 표의 셈은 같고 받는 값만 다릅니다 — 어느 팔 길이가 어느 줄을 맡나는 배열이 정하므로 줄 표는 모릅니다.",
    spec: { childCount: 3, childRate: 8, parentCount: 2, parentRate: 12, lineCap: 15 }, arms: [{ reach: 1, rate: 12 }, { reach: 2, rate: 5 }],
  },
  {
    id: "short", title: "자식이 모자란 판",
    note: "The child 가 다 내도(2 × 8 = 16/s) The parent 가 받을 양(2 × 10 = 20/s)에 모자랍니다. 걸음 2(줄 수)에서 모든 줄 수의 경우를 지우고 멈춥니다.",
    spec: { childCount: 2, childRate: 8, parentCount: 2, parentRate: 10, lineCap: 15 }, arms: FAST,
  },
];

export const exampleOf = (id: string | null) => EXAMPLES.find((e) => e.id === id) ?? null;
