/**
 * 줄 표 — 위저드의 단계 화면 안에 늘 있다(사용자 2026-11-06 — 옛 위저드 옆 창을 걷고 창 하나로). 단계를 지나며 정한 값으로 요구가 켜진다.
 * 위저드 1 단계(레시피) 재료 트리의 *줄 표* 단추로 부모 모듈 하나를 고르면 그 모듈의 줄 표다. 줄 표는 이 칸 전체의 이름이고,
 * 자식 모듈이 하나라도 있는 부모 모듈마다 하나다(사용자 2026-11-02 · 옛 *관계마다*). 자식 모듈마다 품목 하나를 싣고 이 모듈이 받는다.
 * 안 골랐으면 — 레시피 · 머신 · 인서터 · 벨트 어느 것도 안 정했어도 — 어느 모듈 · 품목인지 정하지 않은 날 표를 보인다(사용자 2026-11-06 —
 * *어떤 조건절도 걸려 있지 않은 줄 표부터*). 그때도 값이 정해진 요구는 켜진다(벨트를 골랐으면 줄 상한).
 * 지금 셈은 품목마다 따로다 — 위의 품목 단추로 하나를 골라 보인다. 같은 면을 나눠 쓰는 품목들을 함께 보는 셈(조합 — 머신마다 인서터 수의 합 · 벨트 줄 수의 합 · 걸친 머신 수의 합)은 아직 없다.
 *
 * 날 표에서 요구를 하나씩 켠다(사용자 2026-11-02 · [lineTableSteps]) — 위에서 아래로:
 *   요구사항들  지킬 것(값이 정해지는 차례로)과 목표(줄 수가 적은 것). 요구마다 하는 일 · 왜 · 읽는 값 · 그 값이 정해지는 위저드 단계 · 그 요구까지 켠
 *               줄 수. 위저드에서 값이 정해지면 그 요구가 켜진다. 누르면 그 요구까지 켠 표를 본다(처음엔 마지막으로 켜진 요구).
 *   SQL         보이는 표를 낸 쿼리 — 요구가 낸 줄을 SQL 의 절 차례로, 줄마다 어느 요구에서 왔나를 글자 배경색으로([sqlOf] · 사용자 2026-11-08).
 *               옛 *절* 목록(요구 하나를 WHERE 하나로 적었다)을 요구사항들과 SQL 로 나눴다 — 요구 하나가 절 둘에 걸치고(머신 칸의 JOIN · 거르는 WHERE),
 *               목표 *줄 수가 적은 것* 은 WHERE 가 아니라 ORDER BY 다.
 *   줄 수의 내력 줄 수를 1 부터 올리며, 줄 수마다 막은 요구(그 요구 하나만 빼면 그 줄 수에 남는 후보가 생기는 요구). 누르면 그 줄 수의 표.
 *   표들        SQL 이 부르는 표 전부 — 값 표 · 부모 머신 · 자식 머신 · 자식마다 덜 낸 몫(임시 이름) · 줄 목록 · 할당 표 · split belt 후보 · 결과
 *               ([TablesBlock] · 사용자 2026-11-09 — *모든 표를 화면에*). 끝없이 많은 표는 칸마다의 범위와 묶는 식으로, 할당 표는 split belt 후보마다.
 *   표          결과 — 하나다 — 행 하나 = split belt 후보 하나의 줄 하나(사용자의 줄 기록과 같은 칸), 굵은 머리가 후보 하나.
 *               옛 표 셋(후보 · 줄 · 줄의 머신)을 합쳤다(사용자 2026-11-03).
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 * 줄 하나가 나르는 양은 위저드에서 고른 벨트에서 온다(고른 가장 빠른 벨트의 운반량 ÷ 2) — 고정된 수가 아니므로 그 벨트를 함께 적는다.
 * 배치(칸 · 지하 · 옆 입구)는 아직 없다. 폭은 위저드의 폭이다(위저드 왼쪽 가장자리를 끈다).
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useLineTableStore } from "../../store/lineTableStore";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useLineTableModules } from "./useLineTableModules";
import type { LineLink, LineModule } from "../../../autoLayout/run/gamedata/lineTable";
import {
  amountsOf, fmt, lineCountBounds, queryLineTable, MAX_KEPT_ROWS, MAX_NEAR_MISS_ROWS,
} from "../../../autoLayout/link/lineTable/query";
import { lineRecord, machinesText, rangeText, smallsText } from "../../../autoLayout/link/lineTable/record";
import {
  lineTableSteps, SWITCHABLE, type LinkValues, type StepId, type StepStop, type StepView,
} from "../../../autoLayout/link/lineTable/steps";
import type {
  CandidateAmounts, CandidateRow, ClauseId, LineRow, LineTableResult, LinkSpec, NumberInfo, Piece, Removal, ValueRow,
} from "../../../autoLayout/link/lineTable/types";
import { candidateProvenance, DERIVED, piecesText, type LineProvenance, type SeedIds } from "../../../autoLayout/link/lineTable/values";
import { REQUIREMENTS, sqlOf, type RequirementId } from "../../../autoLayout/link/lineTable/sql";
import { seedIds } from "../../../autoLayout/run/gamedata/lineValues";
import { STAGE_NAME, STAGE_NO, clauseLabel, reqBg, reqEdge, reqFg, reqLabel, stopShort, viewShort } from "./text";
import ValueTable from "./ValueTable";
import { rowName, valueInfos } from "./valueInfo";
import CandidateAxis from "./CandidateAxis";
import TablesBlock from "./TablesBlock";
import { tablesOf } from "../../../autoLayout/link/lineTable/tables";
import { NumberBook, NumberBookMore, Pieces } from "./pieces";

/**
 * 이 품목 줄에서 줄 표가 바로 읽는 값 표 행의 id — 요구사항들의 읽는 값 · SQL · 표의 칸 설명이 수를 그 행의 색으로 칠한다.
 * 모듈을 안 골랐으면(날 표) null — 모듈 밖의 행(줄 상한 · 벨트)만 칠한다.
 */
const SeedIdsContext = createContext<SeedIds | null>(null);

/** 표에 처음 보이는 split belt 후보 수 — 넘으면 *모두 보기* */
const SHOW_CANDIDATES = 40;
/** 위저드 단계 — 화면의 번호와 이름 */
const WIZARD_STEP: Record<1 | 2 | 4, string> = { 1: "1. 레시피", 2: "2. 조립기계", 4: "4. 벨트" };

/** 줄 하나가 나르는 양을 정한 벨트 — 화면 이름과 고른 벨트 수 */
interface BeltSource { name: string | null; count: number }

/** 요구가 하는 일 — 요구사항들의 문장 */
function clauseText(id: StepId | "O1"): string {
  switch (id) {
    case "FROM": return "날 표 — 자식 모듈 전부가 싣고 부모 모듈 전부가 받는다. 줄 수는 1 부터 끝이 없고, 양은 0 보다 크다는 것뿐이다";
    case "O1": return "줄 수가 적은 것 — 남은 것 가운데 줄 수가 가장 적은 무리를 보인다";
    case "C1": return "부모는 모두 다 받는다 — 한 대에 정해진 양씩";
    case "U10": return "자식 한 대는 낼 수 있는 양까지 싣는다 — 어느 자식이든 덜 실어도 된다";
    case "C4": return "줄마다 작은 몫은 자식 쪽과 부모 쪽을 합쳐 하나까지";
    case "R18": return "머신마다 주고받는 줄은 둘까지";
    case "C2": return "줄 하나는 줄 상한까지 나른다";
  }
}

/**
 * 요구가 왜 있나 — 사람의 말로(위저드.md §4 의 초안 · 사용자가 보고 고친다). 출처는 줄마다 주석 — 정의가 바뀌면 여기를 찾아 고친다.
 * 화면에는 정의 문서의 번호를 쓰지 않는다(2026-11-01).
 */
function clauseWhy(id: StepId | "O1"): string {
  switch (id) {
    // 재료 트리 · 날 표는 모든 줄 수를 담는다(사용자 2026-11-08)
    case "FROM": return "자식 모듈이 만든 품목을 줄에 싣고 부모 모듈이 받는다 — 재료 트리에서 나온다. 아직 아무 요구가 없어 줄 수도 양도 정해지지 않았다. 줄 1 이 보이는 것은 목표 줄 수가 적은 것 때문이다.";
    // 3판 O1 — 까닭은 3판 §11(사용자가 든 까닭 · AI)
    case "O1": return "이 도구가 사람 대신 해 주는 일은 여러 머신을 한 줄로 먹이는 것이다 — 머신마다 줄 하나는 손으로도 쉽다. 줄이 적으면 벽의 출입구 · 납품 · 채널 트랙도 함께 준다. 지킬 것이 아니라 목표라 지우지 않고 차례만 매긴다 — 그래서 줄 1 이 다 지워지면 줄 2 가 보인다.";
    // 3판 C1 — 까닭은 AI
    case "C1": return "배치의 목표는 정해진 완제품 양이다. 받는 머신 하나가 굶으면 그만큼 완제품이 줄어든다 — 그래서 부모는 한 대에 정해진 양씩 다 받아야 한다.";
    // 3판 C1 · U10(사용자 2026-10-27)
    case "U10": return "머신은 제 정격보다 더 내지 못한다. 자식 대수는 올림해 정하므로 필요보다 조금 더 낼 수 있고, 그 남는 만큼은 어느 자식이든 덜 내도 완제품 양이 그대로다.";
    // 3판 C3 · C4 · U8(게임 판 C) · split belt 정리 폴더 배치-2-가-서는-까닭-찾기.md
    case "C4": return "인서터에게 얼마만 옮기라고 시킬 수 없다. 두 줄에 걸친 머신이 한 줄에 반보다 적게(작은 몫) 싣거나 받으려면 그 줄의 하류 끝에 서야 한다 — 상류가 먼저 싣고 먼저 받기 때문이다(게임에서 봤다). 하류 끝은 줄마다 하나라, 한 줄에 같은 쪽 작은 몫이 둘이면 하나는 못 지킨다. 싣는 쪽 하나 · 받는 쪽 하나인 경우의 까닭은 확인 전이다 — 그 경우에 걸리는 배치 2 는 돈다(따로 찾는 중).";
    // 3판 R18 — AI
    case "R18": return "셋 이상에 걸치면 작은 몫이 둘 생기는데, 그때 줄 끝 규칙을 어떻게 지키나를 아직 따져 보지 않았다 — 그래서 지금은 둘까지만 다룬다.";
    // 3판 C2 · 게임 사실(레인마다 한 칸에 넷 · 속도)
    case "C2": return "한 줄의 인서터는 모두 같은 레인에 놓아 줄은 레인 하나만 쓴다. 레인 하나는 고른 벨트 운반량의 절반까지 나른다.";
  }
}

/** 요구가 읽는 값 — 정해졌으면 그 값을 넣어. 수는 값 표 행의 색(`ids` 가 없으면 — 날 표 — 줄 상한 · 벨트만) */
function readsPieces(id: StepId | "O1", v: LinkValues, belt: BeltSource, ids: SeedIds | null): Piece[] {
  const r = (ref: string, text: string): Piece => ({ ref, text });
  switch (id) {
    case "FROM": return ["자식 모듈이 품목을 싣고 부모 모듈이 받는다(재료 트리)"];
    case "O1": return ["줄 수"];
    case "C1": {
      if (!v.parent) return ["부모 머신 대수 · 한 대가 받는 양"];
      const { count: N, rate: d } = v.parent;
      return ids
        ? ["부모 ", r(ids.parentCount, String(N)), " 대 × ", r(ids.parentRate, `${fmt(d)}/s`), " — 합 ", r(ids.parentTotal, `${fmt(N * d)}/s`)]
        : [`부모 ${N} 대 × ${fmt(d)}/s — 합 ${fmt(N * d)}/s`];
    }
    case "U10": {
      if (!v.child) return ["자식 머신 대수 · 한 대가 낼 수 있는 양"];
      const { count: M, rate: p } = v.child;
      const s = v.parent ? M * p - v.parent.count * v.parent.rate : null;
      const head: Piece[] = ids
        ? ["자식 ", r(ids.childCount, String(M)), " 대 × ", r(ids.childRate, `${fmt(p)}/s`), " — 합 ", r(DERIVED.childTotal, `${fmt(M * p)}/s`)]
        : [`자식 ${M} 대 × ${fmt(p)}/s — 합 ${fmt(M * p)}/s`];
      return [
        ...head,
        ...(s === null ? []
          : s > 1e-9 ? [" · 부모가 받는 합보다 ", ids ? r(DERIVED.slack, `${fmt(s)}/s`) : `${fmt(s)}/s`, " 많아 어느 자식이든 합쳐 그만큼 덜 실어도 된다"]
            : s > -1e-9 ? [" · 부모가 받는 합과 같아 덜 실을 수 있는 자식이 없다"] : []),
      ];
    }
    case "C4": return ["줄마다 작은 몫 — 두 쪽에서 줄마다 맡는 머신과 걸친 머신에서 나온다"];
    case "R18": return ["머신마다 주고받는 줄"];
    case "C2": {
      if (v.lineCap === null) return ["줄 하나가 나르는 양 — 고른 벨트에서"];
      // 사용자의 꼴 — *고른 가장 빠른 벨트의 운반량 ÷ 2*(2026-10-25). 수가 어느 벨트에서 왔나를 밝힌다(2026-11-01 — 고정된 수가 아니다)
      return [
        "줄 하나 ", r("lineCap", `${fmt(v.lineCap)}/s`), ` — ${belt.count > 1 ? "고른 벨트 가운데 가장 빠른 " : "고른 벨트 "}${belt.name ?? ""}${belt.name ? "의 " : ""}운반량 `,
        r("belt", `${fmt(v.lineCap * 2)}/s`), " ÷ ", r("c-lanes", "2"),
      ];
    }
  }
}

const kindText = (kind: StepView["meta"]["kind"]) =>
  kind === "from" ? "늘어놓기"
    : kind === "amount" ? "양만 읽는다 — 양의 범위를 좁힌다(비면 그 후보가 없다)"
      : "줄마다 맡는 머신을 읽는다 — 후보를 뺀다";

/** 요구의 이름을 그 요구의 색으로 — SQL 의 줄과 같은 색이다 */
function ReqName({ id, dim = false }: { id: RequirementId; dim?: boolean }) {
  return (
    <span
      className="rounded-[3px] px-1 font-semibold"
      style={{ background: reqBg(id), boxShadow: `inset 2px 0 0 ${reqEdge(id)}`, opacity: dim ? 0.5 : 1 }}
    >
      {reqLabel(id)}
    </span>
  );
}

function specOf(v: LinkValues): LinkSpec | null {
  return v.parent && v.child
    ? { parentCount: v.parent.count, parentRate: v.parent.rate, childCount: v.child.count, childRate: v.child.rate, lineCap: v.lineCap ?? 0 }
    : null;
}

export default function LineTablePanel() {
  const moduleKey = useLineTableStore((s) => s.moduleKey);
  const select = useLineTableStore((s) => s.select);
  const targetRecipe = useWizardStore((s) => s.targetRecipe);
  const { modules, tables, globalRows, lineCap, lineBelt, beltCount, loaded, machineHow, beltHow } = useLineTableModules();
  const recipeMap = useGameDataStore((s) => s.recipeMap);
  const entityMap = useGameDataStore((s) => s.entityMap);
  // 모듈을 안 골랐을 때의 날 표 — 머신 값은 모듈이 있어야 정해지고, 줄 상한은 벨트만 고르면 정해진다
  const rawValues = useMemo<LinkValues>(() => ({ parent: null, child: null, lineCap: lineCap > 0 ? lineCap : null }), [lineCap]);

  const table = moduleKey ? tables.find((t) => t.parentKey === moduleKey) : undefined;
  const moduleOf = (key: string | null | undefined) => modules.find((m) => m.key === key);
  const nameOf = (m: LineModule | undefined) => (m ? recipeMap.get(m.recipeName)?.localised_name || m.recipeName : "?");
  const parent = moduleOf(moduleKey);
  const belt: BeltSource = {
    name: lineBelt ? entityMap.get(lineBelt)?.localised_name || lineBelt : null,
    count: beltCount,
  };
  // 위저드가 정한 머신 · 벨트가 어디서 왔나 — 사람이 골랐나, 후보가 하나라 정해졌나(위저드.md §3.1)
  const label = (names: string[]) => names.map((n) => entityMap.get(n)?.localised_name || n).join(", ");
  const how: DecidedHow = {
    machine: { auto: machineHow.auto, names: label(machineHow.names) },
    belt: { auto: beltHow.auto, names: label(beltHow.names) },
  };
  // 날 표가 어느 모듈 · 품목의 것인지 아직 모르는 까닭과, 무엇을 정하면 정해지나
  const rawNote = !loaded ? "게임데이터를 먼저 불러온다."
    : !targetRecipe ? "어느 부모 모듈 · 자식 모듈 · 품목의 줄인지 아직 모른다 — 1. 레시피에서 만들 레시피를 고른다."
      : tables.length === 0 ? "자식 모듈이 있는 부모 모듈이 아직 없다 — 1. 레시피의 재료 트리에서 재료를 자체 생산으로 바꾸면 생긴다."
        : "어느 부모 모듈의 줄 표인지 아직 안 골랐다 — 1. 레시피의 재료 트리에서 *줄 표* 단추로 고른다.";

  return (
    <section className="border-t border-gray-700 pt-3 space-y-3 text-xs">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <h3 className="font-bold text-amber-300 truncate">
            줄 표 — {table ? nameOf(parent) : "날 표"}
          </h3>
          <div className="text-[10px] text-gray-400">
            {table
              ? `부모 ${parent?.machineName ?? "머신 미선택"} × ${parent?.machineCount ?? "?"} · 자식 모듈 ${table.links.length} 개에게서 품목 ${table.links.length} 개를 받는다`
              : rawNote}
          </div>
        </div>
        {table && (
          <button onClick={() => select(null)} className="text-gray-500 hover:text-gray-200 text-lg leading-none ml-2" title="고른 모듈을 거둔다 — 날 표로">×</button>
        )}
      </div>
      {moduleKey && !table && (
        <div className="text-gray-500">위저드 설정이 바뀌어 고른 모듈의 줄 표가 없어졌다 — 날 표를 보인다. 1. 레시피의 재료 트리에서 다시 고른다.</div>
      )}
      {table
        ? (
          <ModuleTables
            key={table.parentKey} links={table.links} belt={belt} how={how}
            childOf={(l) => moduleOf(l.childKey)} nameOf={nameOf} moduleName={(key) => nameOf(moduleOf(key))}
          />
        )
        : <LinkSteps values={rawValues} rows={globalRows} belt={belt} how={how} relation={false} moduleName={(key) => nameOf(moduleOf(key))} />}
    </section>
  );
}

/**
 * 부모 모듈 하나의 줄 표 — 받는 품목마다 셈을 따로 한다(지금은 품목을 함께 보는 셈이 없다). 품목 단추로 하나를 골라 그 품목의 표를 보인다.
 * 빼는 규칙은 품목마다가 아니라 창 전체에 건다 — 같은 규칙으로 품목들을 견주어 보게.
 */
function ModuleTables({ links, belt, how, childOf, nameOf, moduleName }: {
  links: LineLink[]; belt: BeltSource; how: DecidedHow;
  childOf: (l: LineLink) => LineModule | undefined; nameOf: (m: LineModule | undefined) => string;
  moduleName: (key: string) => string;
}) {
  // 처음엔 줄로 나르는 첫 품목 — 유체는 파이프라 줄 표 밖이다
  const [pickedKey, setPickedKey] = useState(() => (links.find((l) => !l.fluid) ?? links[0]).key);
  const link = links.find((l) => l.key === pickedKey) ?? links[0];
  const child = childOf(link);
  return (
    <>
      <div className="text-[11px] text-gray-400 leading-snug">
        이 모듈이 받는 품목마다 줄을 따로 셈한다 — 같은 면을 나눠 쓰는 품목들을 함께 보는 셈은 아직 없다.
      </div>
      <div className="flex flex-wrap gap-1 text-[11px]">
        {links.map((l) => (
          <button
            key={l.key}
            disabled={l.fluid}
            onClick={() => setPickedKey(l.key)}
            title={l.fluid ? "유체 — 줄이 아니라 파이프로 나른다(줄 표 밖)" : undefined}
            className={`px-1.5 py-0.5 rounded border ${
              l.fluid ? "border-gray-800 text-gray-600 cursor-default"
                : l.key === link.key ? "bg-orange-700 border-orange-500 text-white" : "border-gray-700 text-gray-300 hover:bg-gray-800"
            }`}
          >
            {nameOf(childOf(l))} → {l.item}{l.fluid ? " (유체)" : ""}
          </button>
        ))}
      </div>
      <div className="text-[11px] text-gray-300 border-b border-gray-800 pb-1">
        품목 <b className="text-gray-100">{link.item}</b> — 자식 모듈 {nameOf(child)}({child?.machineName ?? "머신 미선택"} × {child?.machineCount ?? "?"})이 싣는다
      </div>
      {link.issue
        ? <div className="rounded border border-red-800/60 bg-red-950/30 text-red-200 px-2 py-1">{link.issue}</div>
        : (
          <LinkSteps
            key={link.key} values={link.values} rows={link.rows} belt={belt} how={how}
            roles={{ parentKey: link.parentKey, childKey: link.childKey }} moduleName={moduleName}
            ids={seedIds(link.parentKey, link.childKey, link.item)}
          />
        )}
    </>
  );
}

/**
 * 품목 하나 — 이 단계 상자 · 값 표 · 요구사항들 · SQL · 줄 수의 내력 · 표. `relation` — 어느 모듈 · 품목의 줄인지 정해졌나
 * (모듈을 안 골랐으면 날 표의 자리가 비었다). `rows` — 이 품목 줄의 값 표(모듈을 안 골랐으면 모듈 밖의 행만), `roles` — 어느 모듈이 부모 · 자식인가
 */
function LinkSteps({ values, rows, belt, how, relation = true, roles = null, moduleName, ids = null }: {
  values: LinkValues; rows: ValueRow[]; belt: BeltSource; how: DecidedHow; relation?: boolean;
  roles?: { parentKey: string; childKey: string } | null; moduleName: (key: string) => string;
  /** 이 품목 줄에서 줄 표가 바로 읽는 값 표 행 — 모듈을 안 골랐으면 null */
  ids?: SeedIds | null;
}) {
  const off = useLineTableStore((s) => s.off);
  const stage = STAGE_NO[useWizardStore((s) => s.step)] ?? 6;
  const steps = useMemo(() => lineTableSteps(values, off), [values, off]);
  const [pickedStep, setPickedStep] = useState<StepId | null>(null);
  const lastDecided = [...steps].reverse().find((s) => s.decided && !s.off) ?? steps[0];
  const view = steps.find((s) => s.meta.id === pickedStep && s.decided && !s.off) ?? lastDecided;
  // 수의 설명 — 값 표와 줄 표가 한 장부를 쓴다(같은 수는 같은 색 · 마우스를 올리면 설명 · 누르면 따라가기)
  const infos = useMemo(() => valueInfos(rows, steps, (r) => rowName(r, roles, moduleName)), [rows, steps, roles, moduleName]);
  return (
    <SeedIdsContext.Provider value={ids}>
      <NumberBook infos={infos}>
        <div className="space-y-3">
          <StageBox stage={stage} steps={steps} values={values} belt={belt} how={how} relation={relation} onPick={setPickedStep} />
          <ValueTable rows={rows} steps={steps} stage={stage} relation={relation} roles={roles} moduleName={moduleName} />
          <RequirementList steps={steps} picked={view.meta.id} onPick={setPickedStep} values={values} belt={belt} how={how} relation={relation} stage={stage} />
          <SqlBlock view={view} values={values} />
          <StepDetail key={`${view.meta.id}:${view.skipped.join(",")}`} view={view} values={values} />
        </div>
      </NumberBook>
    </SeedIdsContext.Provider>
  );
}

/** 위저드 단계에서 그 단계의 값이 정해지면 무엇이 켜지나 — 아직이면 무엇을 정하면 되나 */
function stageWaits(stage: number, relation: boolean, how: DecidedHow): string {
  switch (stage) {
    case 1: return relation ? "" : "만들 레시피를 고르고, 재료 트리에서 재료를 자체 생산으로 바꾼 뒤 *줄 표* 단추로 부모 모듈을 고르면 어느 모듈 · 품목의 줄인지 정해진다.";
    case 2: return !relation && how.machine.names
      ? `머신은 정했다(${how.machine.names}). 머신 대수와 한 대의 양은 레시피와 머신이 함께 정해서, 1. 레시피의 재료 트리에서 *줄 표* 단추로 부모 모듈을 고르면 켜진다.`
      : "레시피마다 머신을 고르면 켜진다 — 머신이 정해져야 머신 대수와 한 대의 양이 정해진다.";
    case 4: return "벨트를 고르면 켜진다 — 고른 벨트 가운데 가장 빠른 것의 운반량 ÷ 2 가 줄 하나가 나르는 양이다.";
    default: return "";
  }
}

/**
 * 이 단계 — 위저드의 지금 단계가 켜는 요구 · 그 요구가 왜 있나 · 줄 표가 이 단계 앞과 뒤에서 어떻게 바뀌었나(위저드.md §3.2).
 * 줄 표는 위저드의 단계 화면 안에 있어(창 하나) 단계를 옮기면 이 상자가 그 단계의 것으로 바뀐다.
 */
function StageBox({ stage, steps, values, belt, how, relation, onPick }: {
  stage: number; steps: StepView[]; values: LinkValues; belt: BeltSource; how: DecidedHow; relation: boolean; onPick: (id: StepId) => void;
}) {
  const ids = useContext(SeedIdsContext);
  const mine = steps.filter((s) => s.meta.wizardStep === stage);
  const before = [...steps].reverse().find((s) => s.meta.wizardStep < stage);
  const after = mine[mine.length - 1];
  const decided = mine.length > 0 && mine.every((s) => s.decided);
  return (
    <section className="rounded border border-amber-700/50 bg-amber-950/10 px-2 py-1.5 space-y-1">
      <div className="text-[11px] text-amber-200 font-semibold">이 단계 — {STAGE_NAME[stage]}</div>
      {mine.length === 0 ? (
        <div className="text-[11px] text-gray-400">
          {stage === 6 ? "줄 표는 앞 단계까지 정한 값으로 건 것이다." : "이 단계에서 정하는 값은 줄 표가 읽지 않는다 — 줄 표는 그대로다."}
        </div>
      ) : (
        <>
          <div className="text-[11px] text-gray-300">
            {stage === 1 ? "이 단계가 정하는 것 — 날 표의 자리(어느 모듈 · 품목의 줄인가)" : `이 단계의 값이 정해지면 켜지는 요구 ${mine.length}`}
            {stage !== 1 && <span className="text-gray-500"> · {decided ? decidedText(stage as 2 | 4, how) : waitingText(stage as 2 | 4, how, relation)}</span>}
          </div>
          {!decided && stageWaits(stage, relation, how) && <div className="text-[11px] text-gray-400">{stageWaits(stage, relation, how)}</div>}
          {stage === 1 && !relation && <div className="text-[11px] text-gray-400">{stageWaits(1, relation, how)}</div>}
          <ul className="space-y-1">
            {mine.map((s) => (
              <li key={s.meta.id} className="text-[11px] leading-snug">
                <button
                  disabled={!s.decided || s.off}
                  onClick={() => onPick(s.meta.id)}
                  className={`text-left ${s.decided && !s.off ? "text-gray-100 hover:text-amber-200" : "text-gray-500"}`}
                >
                  {s.meta.id === "FROM" ? <b>날 표</b> : <ReqName id={s.meta.id} dim={!s.decided || s.off} />}
                  {s.off && <span className="text-gray-500"> — 꺼 두었다</span>}
                  {s.decided && !s.off && <span className="text-gray-400"> — <Pieces p={readsPieces(s.meta.id, values, belt, ids)} /></span>}
                </button>
                <div className="text-[10.5px] text-amber-100/70">왜 — {clauseWhy(s.meta.id)}</div>
              </li>
            ))}
          </ul>
          {decided && after && (
            <div className="text-[11px] text-gray-300">
              줄 표 — 이 단계 앞{before ? `(${STAGE_NAME[before.meta.wizardStep]}까지)` : ""}{" "}
              <span className="text-gray-100">{before ? viewShort(before) : "없음"}</span>
              {" → "}이 단계 뒤 <span className="text-gray-100">{viewShort(after)}</span>
              {after.history.length > 0 && after.history.some((h) => h.blockers.length > 0) && (
                <div className="text-[10.5px] text-gray-400">
                  막은 요구 — {after.history.filter((h) => h.blockers.length > 0).map((h) => `줄 ${h.lineCount}: ${h.blockers.map((b) => clauseLabel(b)).join(" · ")}`).join(" / ")}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

const th = "border border-gray-700 bg-gray-800 text-gray-300 font-normal px-1 py-0.5 whitespace-nowrap text-left";
const td = "border border-gray-800 px-1 py-0.5 align-top";


/** 위저드가 정한 머신 · 벨트 — 사람이 골랐나 · 후보가 하나라 정해졌나 · 이름 */
interface DecidedHow {
  machine: { auto: boolean; names: string };
  belt: { auto: boolean; names: string };
}

/** *정해지는 곳* 칸의 밑줄 — 무엇으로 정해졌나. 후보가 하나라 건너뛴 단계도 그렇다고 밝힌다(위저드.md §3.1) */
function decidedText(step: 1 | 2 | 4, how: DecidedHow): string {
  const of = step === 2 ? how.machine : step === 4 ? how.belt : null;
  if (!of) return "정해졌다";
  return of.auto ? `후보가 하나라 정해졌다 — ${of.names}` : `정해졌다 — ${of.names}`;
}

/**
 * *정해지는 곳* 이 아직일 때의 밑줄. 머신을 골랐어도 부모 모듈을 안 골랐으면 머신 쪽 절은 안 켜진다 — 머신 대수와 한 대의 양은
 * 레시피와 머신이 함께 정하는데, 날 표는 아직 어느 레시피의 줄인지 모른다. 벨트는 모듈과 상관없어 날 표에서도 켜진다
 */
function waitingText(step: 1 | 2 | 4, how: DecidedHow, relation: boolean): string {
  return step === 2 && !relation && how.machine.names ? "아직 — 머신은 정했다 · 재료 트리의 줄 표 단추로 볼 부모 모듈을 고르면 정해진다" : "아직 안 정해졌다";
}

/**
 * 요구사항들 — 줄 표가 거는 지킬 것(값이 정해지는 차례로)과 목표(줄 수가 적은 것). 요구의 이름은 그 요구의 색이고, SQL 의 줄이 같은 색이다.
 * 값이 정해져 켜진 요구만 누를 수 있다 — 누르면 그 요구까지 켠 표. 날 표(요구를 하나도 켜지 않은 표)는 머리의 단추로 본다(날 표는 요구가 아니다).
 */
function RequirementList({ steps, picked, onPick, values, belt, how, relation, stage }: {
  steps: StepView[]; picked: StepId; onPick: (id: StepId) => void; values: LinkValues; belt: BeltSource; how: DecidedHow; relation: boolean; stage: number;
}) {
  const toggleOff = useLineTableStore((s) => s.toggleOff);
  const ids = useContext(SeedIdsContext);
  const shown = steps.find((s) => s.meta.id === picked);
  /** 하는 일 — 이름 뒤의 풀이(이름은 색 띠로 따로 적는다). 풀이가 따로 없는 문장이면 문장 전부 */
  const doing = (id: RequirementId) => {
    const [, ...rest] = clauseText(id).split(" — ");
    return rest.length > 0 ? rest.join(" — ") : clauseText(id);
  };
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">요구사항들</span>
        <span className="text-gray-400">
          {" "}— 지킬 것은 어기는 할당 표를 지우고, 목표는 남은 것에 차례를 매긴다. 지킬 것은 값이 정해지는 차례로 적었다(차례가 중요한 요구가 있는지 아직
          확인하지 못해 이 차례다) — 위저드에서 값이 정해지면 그 요구가 켜진다. 누르면 그 요구까지 켠 표를 본다.{" "}
        </span>
        <button
          onClick={() => onPick("FROM")}
          className={`text-[10px] px-1 rounded border ${picked === "FROM" ? "border-amber-500 bg-amber-900/40 text-white" : "border-gray-600 text-gray-400 hover:text-gray-200"}`}
          title="요구를 하나도 켜지 않은 표 — 자식 모듈 전부가 싣고 부모 모듈 전부가 받는다. 줄 수는 1 부터 끝이 없고 양은 0 보다 크다는 것뿐이다"
        >
          날 표 보기
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse w-full">
          <thead>
            <tr>{["요구", "종류", "읽는 값", "정해지는 곳", "줄 수 · 남는 후보"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {REQUIREMENTS.map(({ id, kind }) => {
              if (id === "O1") {
                return (
                  <tr key={id} className="text-gray-200">
                    <td className={td}>
                      <div><ReqName id={id} /> <span className="text-gray-400">— {doing(id)}</span></div>
                      <div className="text-[10px] text-amber-100/60">왜 — {clauseWhy(id)}</div>
                    </td>
                    <td className={`${td} whitespace-nowrap`}>목표(첫째)</td>
                    <td className={td}><Pieces p={readsPieces(id, values, belt, ids)} /></td>
                    <td className={td}>
                      정의
                      <div className="text-[10px] text-gray-500">날 표에서부터 늘 켜져 있다 — 위저드의 값과 상관없고 끄지 않는다</div>
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {shown && shown.decided && !shown.stop && shown.lineCount !== null ? `보이는 표 — 줄 ${shown.lineCount}` : "—"}
                    </td>
                  </tr>
                );
              }
              const s = steps.find((x) => x.meta.id === id);
              if (!s) return null;
              const on = id === picked;
              const status = !s.decided ? "아직"
                : s.off ? "꺼 두었다 — 이 요구를 빼고 셈한다"
                  : s.stop ? stopShort(s.stop)
                    : `줄 ${s.lineCount}${s.table ? ` · ${s.table.keptCount}${s.table.keptTruncated ? "+" : ""}` : ""}`;
              const usable = s.decided && !s.off;
              return (
                <tr
                  key={id}
                  onClick={() => usable && onPick(id)}
                  className={`${s.meta.wizardStep === stage ? "border-l-2 border-l-amber-500" : ""} ${
                    !usable ? "text-gray-600" : on ? "bg-amber-900/40 text-white cursor-pointer" : "text-gray-200 hover:bg-gray-800 cursor-pointer"
                  }`}
                >
                  <td className={td}>
                    <div><ReqName id={id} dim={!usable} /> <span className={usable ? "text-gray-400" : ""}>— {doing(id)}</span></div>
                    <div className="text-[10px] text-gray-500">{kindText(s.meta.kind)}</div>
                    <div className="text-[10px] text-amber-100/60">왜 — {clauseWhy(id)}</div>
                    {SWITCHABLE.includes(id) && (
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleOff(id); }}
                        className={`mt-0.5 text-[10px] px-1 rounded border ${s.off ? "border-amber-500 text-amber-200" : "border-gray-600 text-gray-400 hover:text-gray-200"}`}
                        title="규칙의 요구 — 꺼서 이 요구 없이 셈하면 무엇이 돌아오나 본다. 값을 읽는 요구는 위저드의 선택이 켜고 끈다"
                      >
                        {s.off ? "다시 켜기" : "이 요구 끄기"}
                      </button>
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{kind === "keep" ? "지킬 것" : "목표"}</td>
                  <td className={td}><Pieces p={readsPieces(id, values, belt, ids)} /></td>
                  <td className={`${td} whitespace-nowrap`}>
                    {WIZARD_STEP[s.meta.wizardStep]}
                    <div className="text-[10px] text-gray-500 whitespace-normal">{s.decided ? decidedText(s.meta.wizardStep, how) : waitingText(s.meta.wizardStep, how, relation)}</div>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * SQL — 아래 표를 낸 쿼리([sqlOf]). 줄은 SQL 의 절 차례이고, 줄마다 어느 요구에서 왔나를 글자 배경색으로 가른다(사용자 2026-11-08 —
 * 요구사항들의 이름과 같은 색). 요구가 아닌 줄(날 표 · 칸 정의 · 담는 모양)은 배경이 없다. 수는 값 표의 색 그대로다.
 */
function SqlBlock({ view, values }: { view: StepView; values: LinkValues }) {
  const ids = useContext(SeedIdsContext);
  const parts = useMemo(() => sqlOf(view.applied, values, ids), [view.applied, values, ids]);
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">SQL</span>
        <span className="text-gray-400">
          {" "}— 아래 표를 낸 쿼리를 SQL 의 차례로 적었다. 글자 배경색이 그 줄을 낸 요구다 — 요구 하나가 여러 줄을 내기도 한다
          (머신 칸을 정하는 JOIN 과 거르는 WHERE). 배경이 없는 줄은 요구가 아니다. 돌리는 쿼리가 아니라 줄 표의 셈을 SQL 의 꼴로 적은 것이다.
        </span>
        <div className="text-[10.5px] text-gray-400 mt-0.5 leading-relaxed">
          켠 요구 —{" "}
          {view.applied.length === 0
            ? "없음(날 표 · 목표 줄 수가 적은 것만)"
            : view.applied.map((c, i) => <span key={c}>{i > 0 ? " · " : ""}<ReqName id={c} /></span>)}
        </div>
        {view.skipped.length > 0 && (
          <div className="text-[10px] text-amber-200">꺼 둔 요구는 빠졌다 — {view.skipped.map((c) => clauseLabel(c)).join(" · ")}</div>
        )}
      </div>
      <div className="rounded border border-gray-700 bg-gray-950/60 px-1.5 py-1 text-[10.5px] leading-relaxed space-y-0.5">
        {parts.map((p, i) => (
          <div key={i} className="flex items-baseline gap-1.5">
            <span className="w-[6.6em] shrink-0 text-right font-mono text-sky-400 whitespace-nowrap">{p.keyword}</span>
            <span className="min-w-0 flex-1">
              <span
                className={`rounded-[3px] px-1 box-decoration-clone ${p.req ? "text-gray-100" : "text-gray-300"}`}
                style={p.req ? { background: reqBg(p.req), boxShadow: `inset 2px 0 0 ${reqEdge(p.req)}` } : undefined}
              >
                <Pieces p={p.text} />
              </span>
              <span className={`ml-1.5 text-[10px] whitespace-nowrap ${p.req ? "" : "text-gray-500"}`} style={p.req ? { color: reqFg(p.req) } : undefined}>
                -- {p.req ? reqLabel(p.req) : p.base}
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 멈춘 까닭 — 문장으로(고른 요구의 표 위) */
function StopNote({ stop, values }: { stop: StepStop; values: LinkValues }) {
  const p = values.parent, c = values.child, cap = values.lineCap ?? 0;
  const text = (() => {
    switch (stop.kind) {
      case "children-short":
        return `자식이 모자란다 — 자식 ${c!.count} 대 × ${fmt(c!.rate)}/s = ${fmt(c!.count * c!.rate)}/s 가 부모 ${p!.count} 대 × ${fmt(p!.rate)}/s = ${fmt(p!.count * p!.rate)}/s 보다 적어 부모가 다 받을 수 없다. 줄 수를 늘려도 서지 않는다.`;
      case "machine-over-cap":
        return stop.end === "parent"
          ? `부모 한 대가 받는 양(${fmt(p!.rate)}/s)이 줄 하나가 나르는 양(${fmt(cap)}/s)보다 크다 — 이 셈은 아직 이런 경우를 다루지 않는다.`
          : `자식 한 대가 내는 양(${fmt(c!.rate)}/s)이 줄 하나가 나르는 양(${fmt(cap)}/s)보다 크다 — 이 셈은 아직 이런 경우를 다루지 않는다.`;
      case "child-unknown":
        return "줄 하나로는 안 선다. 자식 머신을 고르지 않아 자식 쪽 머신 칸을 몰라 줄 둘부터는 셈하지 않는다 — 위저드 2. 조립기계에서 고른다.";
      case "upper-bound": {
        const min = p && c ? lineCountBounds(specOf(values)!).min : 0;
        return `줄 ${stop.max} 개까지 올려도 남는 split belt 후보가 없다 — 머신마다 주고받는 줄은 둘까지라 그 위로는 없다. 아래 표는 줄 ${min} 개(벨트만으로는 막히지 않는 첫 줄 수)의 표다 — 무엇에 걸려 빠졌나.`;
      }
      case "blocked-before":
        return "앞 요구에서 멈췄다 — 이 요구는 셈하지 않는다.";
    }
  })();
  return <div className="rounded border border-amber-800/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px] leading-snug">{text}</div>;
}

/** 고른 요구까지 — 줄 수의 내력과 표 */
function StepDetail({ view, values }: { view: StepView; values: LinkValues }) {
  // 내력에서 누른 줄 수 — 처음엔 그 요구까지 켠 표의 줄 수
  const [pickedL, setPickedL] = useState<number | null>(null);
  const spec = useMemo(() => specOf(values), [values]);
  const tableL = view.table?.lineCount ?? view.lineCount;
  const L = pickedL ?? tableL;
  const res = useMemo<LineTableResult | null>(() => {
    if (L === null) return null;
    if (view.table && L === view.table.lineCount) return view.table;
    return spec && (L === 1 || (view.applied.includes("C1") && view.applied.includes("U10")))
      ? queryLineTable(spec, L, { clauses: view.applied }) : null;
  }, [L, view, spec]);
  const name = view.meta.id === "FROM" ? "날 표" : `「${clauseLabel(view.meta.id)}」 까지 켠 표`;
  // 이 표를 낸 쿼리가 부르는 표 전부 — 결과의 표와 같은 줄 수(내력에서 누른 줄 수)에서
  const ids = useContext(SeedIdsContext);
  const cards = useMemo(() => tablesOf(values, view.applied, res, ids), [values, view.applied, res, ids]);
  // 끈 요구가 있으면 — 그 요구를 켰을 때 같은 줄 수에서 남는 후보와 견주어, 끄는 바람에 돌아온 것을 가른다(위저드.md §3.4)
  const returned = useMemo<Set<string> | null>(() => {
    if (!res || !spec || view.skipped.length === 0 || res.lineCount < 2) return null;
    const withOn = queryLineTable(spec, res.lineCount, { clauses: [...res.clauses, ...view.skipped] });
    const keptOn = new Set(withOn.candidates.filter((c) => c.removed.length === 0).map((c) => cutsKey(c)));
    return new Set(res.candidates.filter((c) => c.removed.length === 0 && !keptOn.has(cutsKey(c))).map((c) => cutsKey(c)));
  }, [res, spec, view.skipped]);
  return (
    <div className="space-y-3">
      {view.skipped.length > 0 && (
        <div className="rounded border border-amber-700/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px]">
          꺼 둔 요구 — {view.skipped.map((c) => clauseLabel(c)).join(" · ")}. 이 요구 없이 셈한 표다
          {returned && <> · 끄는 바람에 돌아온 split belt 후보 <b>{returned.size}</b></>}.
        </div>
      )}
      {view.stop && <StopNote stop={view.stop} values={values} />}
      {view.history.length > 0 && (
        <History view={view} picked={L} onPick={(n) => setPickedL(n === tableL ? null : n)} />
      )}
      <TablesBlock cards={cards} res={res} />
      {L !== null && (
        <section className="space-y-1">
          <div className="text-[11px] text-gray-300">
            <span className="font-semibold text-gray-100">표 — 결과</span>
            <span className="text-gray-400"> — <i>{name}</i> · 줄 {L} 개
              {res && <> · 남는 split belt 후보 <b className="text-green-300">{res.keptCount}</b>
                {res.keptTruncated && <span className="text-amber-300"> (앞의 {MAX_KEPT_ROWS} 개만 담았다)</span>}</>}
            </span>
            <div className="text-[10px] text-gray-500">
              행 하나 = split belt 후보 하나의 줄 하나. 굵은 머리 줄이 split belt 후보 하나다.
              요구는 split belt 후보를 통째로 남기거나 뺀다. From 은 싣는 쪽(자식) · To 는 받는 쪽(부모)의 머신이고, 위에서부터 센 번호의 범위다 — 두 줄에 나오는 머신이 걸친 머신이다.
            </div>
          </div>
          {res ? <ResultTable res={res} values={values} returned={returned} /> : <RawTable view={view} values={values} />}
        </section>
      )}
    </div>
  );
}

/** 줄 수의 내력 — 1 부터 올리며 줄 수마다 막은 요구. 누르면 그 줄 수의 표 */
function History({ view, picked, onPick }: {
  view: StepView; picked: number | null; onPick: (L: number) => void;
}) {
  const row = (L: number, body: ReactNode, key: string) => (
    <tr
      key={key}
      onClick={() => onPick(L)}
      className={`cursor-pointer ${L === picked ? "bg-amber-900/40 text-white" : "text-gray-200 hover:bg-gray-800"}`}
    >
      <td className={`${td} whitespace-nowrap`}>줄 {L}</td>
      <td className={td}>{body}</td>
    </tr>
  );
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">줄 수의 내력</span>
        <span className="text-gray-400">
          {" "}— 목표 <i>줄 수가 적은 것</i> 이 줄 1 부터 본다(날 표는 모든 줄 수를 담는다 — SQL 의 ORDER BY). <i>막은 요구</i>: 그 요구 하나만 빼면 그 줄 수에 남는 split belt 후보가 생기는 요구.
          부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 따지지 않는다 — 이 둘이 머신 칸을 정해(SQL 의 JOIN), 빼면 다른 요구가 읽는 칸이 없어진다.
        </span>
      </div>
      <table className="text-[10.5px] border-collapse">
        <tbody>
          {view.history.map((h) => row(h.lineCount, h.blockers.length > 0
            ? <>막은 요구: <span className="text-amber-200">{h.blockers.map((b) => clauseLabel(b)).join(" · ")}</span></>
            : <span className="text-amber-200">어떤 요구 하나를 빼도 안 선다 — 둘 이상이 겹쳐 막는다</span>, `h${h.lineCount}`))}
          {view.lineCount !== null && view.table && row(view.lineCount, <span className="text-green-300">선다 — 남는 split belt 후보 {view.table.keptCount}</span>, "ok")}
        </tbody>
      </table>
    </section>
  );
}

/** 머신 칸을 아직 몰라 셀 수 없는 줄 하나 — 날 표 그대로 */
function RawTable({ view, values }: { view: StepView; values: LinkValues }) {
  const ids = useContext(SeedIdsContext);
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <TableHead />
        <tbody>
          <tr className="text-gray-200">
            <td className={td}>1</td>
            <td className={`${td} whitespace-nowrap`}><Pieces p={[{ ref: "c-zero", text: "0" }, " → 끝"]} /></td>
            <td className={td}>자식 *</td>
            <td className={td}>부모 *</td>
            <td className={td}>없음</td>
            <td className={`${td} whitespace-nowrap`}><Pieces p={rawAmountPieces(view.applied, values, ids)} /></td>
          </tr>
        </tbody>
      </table>
      <div className="text-[10px] text-gray-500">
        <code>*</code> 는 그 모듈의 머신 전부다 — 아직 대수를 모른다. 두 쪽의 머신 대수와 한 대의 양이 정해지면 위에서부터 센 번호의 범위가 된다.
      </div>
    </div>
  );
}

/** 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지가 다 걸리기 전의 줄 하나의 양 — 줄 기록에 쓰는 글 */
function rawAmount(applied: readonly ClauseId[], v: LinkValues): string {
  return piecesText(rawAmountPieces(applied, v, null));
}

/** 같은 양 — 화면의 조각(수는 값 표 행의 색) */
function rawAmountPieces(applied: readonly ClauseId[], v: LinkValues, ids: SeedIds | null): Piece[] {
  if (applied.includes("C1") && v.parent) {
    const t = fmt(v.parent.count * v.parent.rate);
    return [ids ? { ref: ids.parentTotal, text: t } : t];
  }
  return [
    { ref: "c-zero", text: "0" }, " < 양",
    ...(applied.includes("C2") && v.lineCap !== null ? [" ≤ ", { ref: "lineCap", text: fmt(v.lineCap) }] : []),
  ];
}

function TableHead() {
  return (
    <thead>
      <tr>
        {["줄", "줄 k 까지의 누적 양", "From", "To", "작은 몫", "양"].map((h) => <th key={h} className={`${th} ${h === "줄 k 까지의 누적 양" ? "text-green-300" : ""}`}>{h}</th>)}
      </tr>
    </thead>
  );
}

/** split belt 후보를 가르는 열쇠 — 줄이 나뉘는 곳. 절을 바꿔 다시 셈해도 같은 후보는 같다 */
const cutsKey = (c: CandidateRow) => JSON.stringify(c.cuts);

function ResultTable({ res, values, returned = null }: { res: LineTableResult; values: LinkValues; returned?: Set<string> | null }) {
  const kept = useMemo(() => res.candidates.filter((c) => c.removed.length === 0), [res]);
  const near = useMemo(() => res.candidates.filter((c) => c.removed.length > 0), [res]);
  const [showNear, setShowNear] = useState(false);
  const counts = useMemo(() => {
    const m = new Map<Removal["rule"], number>();
    for (const c of near) for (const r of c.removed) m.set(r.rule, (m.get(r.rule) ?? 0) + 1);
    return [...m];
  }, [near]);
  const machineClauses = res.clauses.some((c) => c === "C4" || c === "R18");
  // 축에 그릴 split belt 후보 — 누른 것, 처음엔 남는 것의 첫째(없으면 빠진 것의 첫째)
  const [axisKey, setAxisKey] = useState<string | null>(null);
  const axisCand = [...kept, ...near].find((c) => cutsKey(c) === axisKey) ?? kept[0] ?? near[0];
  return (
    <div className="space-y-1">
      {axisCand && <AxisBlock res={res} cand={axisCand} kept={kept.includes(axisCand)} no={(kept.includes(axisCand) ? kept : near).indexOf(axisCand) + 1} />}
      {kept.length > 0
        ? <CandidateTable res={res} rows={kept} values={values} returned={returned} onAxis={setAxisKey} />
        : <div className="text-gray-500 text-[11px]">남는 split belt 후보가 없다.</div>}
      {machineClauses && res.lineCount > 1 && (
        <>
          <button onClick={() => setShowNear((v) => !v)} className="text-gray-400 hover:text-gray-200 text-left text-[11px]">
            {showNear ? "▾" : "▸"} 요구 하나에만 걸려 빠진 split belt 후보{" "}
            {res.nearMissTruncated ? `${MAX_NEAR_MISS_ROWS} 개 넘음 — 앞의 ${MAX_NEAR_MISS_ROWS} 개만 담았다` : `${res.nearMissCount} 개`}
            {counts.length > 0 && ` (${counts.map(([r, n]) => `${clauseLabel(r)}: ${n}`).join(" · ")})`}
          </button>
          {showNear && (
            <div className="space-y-1">
              <div className="text-[10px] text-gray-500">
                요구 둘 이상에 걸린 것은 늘어놓는 도중에 쳐내서 여기 없다. 양만 읽는 요구(줄 하나는 줄 상한까지 등)에 걸린 것은 양의 범위가 비어
                늘어놓을 때부터 없다 — 그 요구가 줄 수를 막았나는 위 내력이 말한다.
              </div>
              {near.length > 0 && <CandidateTable res={res} rows={near} values={values} removed onAxis={setAxisKey} />}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CandidateTable({ res, rows, values, removed = false, returned = null, onAxis }: {
  res: LineTableResult; rows: CandidateRow[]; values: LinkValues; removed?: boolean; returned?: Set<string> | null;
  onAxis: (key: string) => void;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, SHOW_CANDIDATES);
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <TableHead />
        {shown.map((c, i) => (
          <CandidateBody
            key={c.id} no={i + 1} res={res} cand={c} values={values} removed={removed} returned={!!returned?.has(cutsKey(c))}
            onAxis={() => onAxis(cutsKey(c))}
          />
        ))}
      </table>
      {rows.length > SHOW_CANDIDATES && !all && (
        <button onClick={() => setAll(true)} className="text-[10px] text-gray-500 hover:text-gray-200">
          앞의 {SHOW_CANDIDATES} 개만 보인다 — 모두 보기({rows.length})
        </button>
      )}
    </div>
  );
}

/** split belt 후보 하나 — 머리 줄 · 줄마다 행 */
function CandidateBody({ no, res, cand, values, removed, returned, onAxis }: {
  /** 화면의 번호 — 남는 것과 빠진 것을 따로 1 부터 */
  no: number; res: LineTableResult; cand: CandidateRow; values: LinkValues; removed: boolean;
  /** 꺼 둔 요구를 켜면 빠진다 — 끄는 바람에 돌아왔다 */
  returned: boolean;
  onAxis: () => void;
}) {
  const ids = useContext(SeedIdsContext);
  const lines = useMemo(() => res.lines.filter((l) => l.candidate === cand.id), [res, cand]);
  // 양은 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지가 다 걸려야 잰다 — 아니면 줄 하나의 양만 적는다
  const measured = res.clauses.includes("C1") && res.clauses.includes("U10");
  const amounts = useMemo(
    () => (measured ? amountsOf(res.spec, res.lineCount, cand.cuts, res.clauses) : null),
    [measured, res, cand],
  );
  const fallback = rawAmount(res.clauses, values);
  const record = useMemo(() => lineRecord(lines, amounts, fallback), [lines, amounts, fallback]);
  // 칸마다 어느 수에서 나왔나 — 양을 잴 수 있고 값 표 행이 있을 때(사용자 2026-11-08)
  const prov = useMemo(() => (amounts && ids ? provenanceOf(res.spec, cand, lines, amounts, ids) : null), [amounts, ids, res.spec, cand, lines]);
  const cols = 6;
  return (
    <NumberBookMore infos={prov?.infos ?? NO_INFOS}>
    <tbody className="border-t-2 border-gray-600">
      <tr className={removed ? "bg-red-950/30 text-red-200" : "bg-gray-800/60 text-gray-100"}>
        <td className={td} colSpan={cols}>
          <b>{removed ? "빠진 " : ""}split belt 후보 {no}</b>
          <span className="text-gray-400"> · 걸친 머신 {cand.straddles}</span>
          {returned && <span className="ml-1 text-[10px] px-1 rounded border border-amber-500 text-amber-200">끄는 바람에 돌아옴</span>}
          {cand.removed.length > 0 && <span> · 빠진 까닭: {cand.removed.map((r) => r.text).join(" / ")}</span>}
          <button
            onClick={() => void navigator.clipboard?.writeText(record)}
            className="ml-2 text-[10px] text-gray-500 hover:text-gray-200"
            title={record}
          >
            줄 기록 복사
          </button>
          {prov && <button onClick={onAxis} className="ml-2 text-[10px] text-gray-500 hover:text-gray-200">축에 그리기</button>}
        </td>
      </tr>
      {lines.map((ln) => (
        <LineRowView
          key={ln.line} ln={ln} prov={prov?.lines[ln.line - 1] ?? null}
          amount={amounts ? [rangeText(amounts.lines[ln.line - 1])] : rawAmountPieces(res.clauses, values, ids)}
        />
      ))}
    </tbody>
    </NumberBookMore>
  );
}

const NO_INFOS: NumberInfo[] = [];

/** 칸 설명 — 값 표 행의 id 를 줄 표가 셈한 행 · 이 품목 줄의 부모 받는 합으로 */
function provenanceOf(spec: LinkSpec, cand: CandidateRow, lines: readonly LineRow[], amounts: CandidateAmounts, ids: SeedIds) {
  return candidateProvenance(spec, cand, lines, amounts, {
    parentTotal: ids.parentTotal, parentCells: DERIVED.parentCells, childCells: DERIVED.childCells,
    parentHalf: DERIVED.parentHalf, childHalf: DERIVED.childHalf,
  });
}

/** 축 — 고른 split belt 후보 하나(표의 머리 줄 *축에 그리기* 로 바꾼다) */
function AxisBlock({ res, cand, kept, no }: { res: LineTableResult; cand: CandidateRow; kept: boolean; no: number }) {
  const ids = useContext(SeedIdsContext);
  const lines = useMemo(() => res.lines.filter((l) => l.candidate === cand.id), [res, cand]);
  const measured = res.clauses.includes("C1") && res.clauses.includes("U10");
  const amounts = useMemo(() => (measured ? amountsOf(res.spec, res.lineCount, cand.cuts, res.clauses) : null), [measured, res, cand]);
  const prov = useMemo(() => (amounts && ids ? provenanceOf(res.spec, cand, lines, amounts, ids) : null), [amounts, ids, res.spec, cand, lines]);
  if (!amounts || !ids || !prov) return null;
  return (
    <NumberBookMore infos={prov.infos}>
      <section className="space-y-0.5">
        <div className="text-[11px] text-gray-300">
          <span className="font-semibold text-gray-100">축</span>
          <span className="text-gray-400"> — {kept ? "" : "빠진 "}split belt 후보 {no} 을 품목 누적 양의 축에. 표의 머리 줄 <i>축에 그리기</i> 로 다른 후보를 그린다.</span>
        </div>
        <CandidateAxis spec={res.spec} cand={cand} lines={lines} amounts={amounts} ids={{ parentTotal: ids.parentTotal }} />
      </section>
    </NumberBookMore>
  );
}

/** 행 하나 — 줄 기록과 같은 칸. 줄이 어디서 나뉘는지는 이웃한 두 행의 머신 칸에서 읽는다(따로 적지 않는다 — 정의 3판 §0.2) */
function LineRowView({ ln, amount, prov }: { ln: LineRow; amount: Piece[]; prov: LineProvenance | null }) {
  const note = (p: Piece[] | undefined, wrap = true) => (p && p.length > 0
    ? <div className={`text-[10px] text-gray-400 leading-snug ${wrap ? "whitespace-normal" : "whitespace-nowrap"}`}><Pieces p={p} /></div>
    : null);
  return (
    <tr className="text-gray-200">
      <td className={td}>{ln.line}</td>
      <td className={`${td} whitespace-nowrap bg-green-950/20`}>{prov ? <><Pieces p={prov.cum} />{note(prov.cumNote)}</> : <span className="text-gray-500">—</span>}</td>
      <td className={`${td} whitespace-nowrap`}>{machinesText("child", ln.child)}{note(prov?.fromNote)}</td>
      <td className={`${td} whitespace-nowrap`}>{machinesText("parent", ln.parent)}{note(prov?.toNote)}</td>
      <td className={`${td} whitespace-nowrap ${ln.smalls.length > 1 ? "text-red-300" : ""}`}>
        {smallsText(ln)}{note(prov?.smallNote)}
      </td>
      <td className={`${td} whitespace-nowrap`}>{prov ? <Pieces p={prov.amount} /> : <Pieces p={amount} />}{note(prov?.amountNote, false)}</td>
    </tr>
  );
}
