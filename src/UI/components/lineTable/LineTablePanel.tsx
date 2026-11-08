/**
 * 줄 표 — 위저드의 단계 화면 안에 늘 있다(사용자 2026-11-06 — 옛 위저드 옆 창을 걷고 창 하나로). 단계를 지나며 정한 값으로 절이 켜진다.
 * 위저드 1 단계(레시피) 재료 트리의 *줄 표* 단추로 부모 모듈 하나를 고르면 그 모듈의 줄 표다. 줄 표는 이 칸 전체의 이름이고,
 * 자식 모듈이 하나라도 있는 부모 모듈마다 하나다(사용자 2026-11-02 · 옛 *관계마다*). 자식 모듈마다 품목 하나를 싣고 이 모듈이 받는다.
 * 안 골랐으면 — 레시피 · 머신 · 인서터 · 벨트 어느 것도 안 정했어도 — 어느 모듈 · 품목인지 정하지 않은 날 표를 보인다(사용자 2026-11-06 —
 * *어떤 조건절도 걸려 있지 않은 줄 표부터*). 그때도 값이 정해진 절은 켜진다(벨트를 골랐으면 줄 상한).
 * 지금 셈은 품목마다 따로다 — 위의 품목 단추로 하나를 골라 보인다. 같은 면을 나눠 쓰는 품목들을 함께 보는 셈(조합 — 머신마다 인서터 수의 합 · 벨트 줄 수의 합 · 걸친 머신 수의 합)은 아직 없다.
 *
 * 날 표에서 절을 하나씩 건다(사용자 2026-11-02 · [lineTableSteps]) — 위에서 아래로:
 *   절 목록     날 표(FROM)와 절을 값이 정해지는 차례로. 절마다 하는 일 · 읽는 값 · 그 값이 정해지는 위저드 단계 · 그 절까지 건 줄 수.
 *               위저드에서 값이 정해지면 그 절이 켜진다. 누르면 그 절까지 건 표를 본다(처음엔 마지막으로 켜진 절).
 *   줄 수의 내력 줄 수를 1 부터 올리며, 줄 수마다 막은 절(그 절 하나만 빼면 그 줄 수에 남는 후보가 생기는 절). 누르면 그 줄 수의 표.
 *   표          하나다 — 행 하나 = split belt 후보 하나의 줄 하나(사용자의 줄 기록과 같은 칸), 굵은 머리가 후보 하나.
 *               옛 표 셋(후보 · 줄 · 줄의 머신)을 합쳤다(사용자 2026-11-03).
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 * 줄 하나가 나르는 양은 위저드에서 고른 벨트에서 온다(고른 가장 빠른 벨트의 운반량 ÷ 2) — 고정된 수가 아니므로 그 벨트를 함께 적는다.
 * 배치(칸 · 지하 · 옆 입구)는 아직 없다. 폭은 위저드의 폭이다(위저드 왼쪽 가장자리를 끈다).
 */
import { useMemo, useState, type ReactNode } from "react";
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
  CandidateRow, ClauseId, LineRow, LineTableResult, LinkSpec, Removal,
} from "../../../autoLayout/link/lineTable/types";
import type { ValueRow } from "../../../autoLayout/run/gamedata/lineValues";
import { STAGE_NAME, STAGE_NO, clauseLabel, stopShort, viewShort } from "./text";
import ValueTable from "./ValueTable";

/** 표에 처음 보이는 split belt 후보 수 — 넘으면 *모두 보기* */
const SHOW_CANDIDATES = 40;
/** 위저드 단계 — 화면의 번호와 이름 */
const WIZARD_STEP: Record<1 | 2 | 4, string> = { 1: "1. 레시피", 2: "2. 조립기계", 4: "4. 벨트" };

/** 줄 하나가 나르는 양을 정한 벨트 — 화면 이름과 고른 벨트 수 */
interface BeltSource { name: string | null; count: number }

/** 절이 하는 일 — 절 목록의 문장 */
function clauseText(id: StepId): string {
  switch (id) {
    case "FROM": return "날 표 — 자식 모듈 전부가 줄 하나에 싣고, 부모 모듈 전부가 받는다. 양은 0 보다 크다는 것뿐이다";
    case "C1": return "부모는 모두 다 받는다 — 한 대에 정해진 양씩";
    case "U10": return "자식 한 대는 낼 수 있는 양까지 싣는다 — 어느 자식이든 덜 실어도 된다";
    case "C4": return "줄마다 작은 몫은 자식 쪽과 부모 쪽을 합쳐 하나까지";
    case "R18": return "머신마다 주고받는 줄은 둘까지";
    case "C2": return "줄 하나는 줄 상한까지 나른다";
  }
}

/**
 * 절이 왜 있나 — 사람의 말로(위저드.md §4 의 초안 · 사용자가 보고 고친다). 출처는 줄마다 주석 — 정의가 바뀌면 여기를 찾아 고친다.
 * 화면에는 정의 문서의 번호를 쓰지 않는다(2026-11-01).
 */
function clauseWhy(id: StepId): string {
  switch (id) {
    // 재료 트리
    case "FROM": return "자식 모듈이 만든 품목을 줄에 싣고 부모 모듈이 받는다 — 재료 트리에서 나온다. 아직 아무 조건이 없어 줄 하나 · 양은 0 보다 크다는 것뿐이다.";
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

/** 절이 읽는 값 — 정해졌으면 그 값을 넣어 */
function readsText(id: StepId, v: LinkValues, belt: BeltSource): string {
  switch (id) {
    case "FROM": return "자식 모듈이 품목을 싣고 부모 모듈이 받는다(재료 트리)";
    case "C1": {
      if (!v.parent) return "부모 머신 대수 · 한 대가 받는 양";
      const { count: N, rate: d } = v.parent;
      return `부모 ${N} 대 × ${fmt(d)}/s — 합 ${fmt(N * d)}/s`;
    }
    case "U10": {
      if (!v.child) return "자식 머신 대수 · 한 대가 낼 수 있는 양";
      const { count: M, rate: p } = v.child;
      const s = v.parent ? M * p - v.parent.count * v.parent.rate : null;
      return `자식 ${M} 대 × ${fmt(p)}/s — 합 ${fmt(M * p)}/s`
        + (s === null ? "" : s > 1e-9 ? ` · 부모가 받는 합보다 ${fmt(s)}/s 많아 어느 자식이든 합쳐 그만큼 덜 실어도 된다` : s > -1e-9 ? " · 부모가 받는 합과 같아 덜 실을 수 있는 자식이 없다" : "");
    }
    case "C4": return "줄마다 작은 몫 — 두 쪽에서 줄마다 맡는 머신과 걸친 머신에서 나온다";
    case "R18": return "머신마다 주고받는 줄";
    case "C2": {
      if (v.lineCap === null) return "줄 하나가 나르는 양 — 고른 벨트에서";
      // 사용자의 꼴 — *고른 가장 빠른 벨트의 운반량 ÷ 2*(2026-10-25). 수가 어느 벨트에서 왔나를 밝힌다(2026-11-01 — 고정된 수가 아니다)
      return `줄 하나 ${fmt(v.lineCap)}/s — ${belt.count > 1 ? "고른 벨트 가운데 가장 빠른 " : "고른 벨트 "}${belt.name ?? ""}${belt.name ? "의 " : ""}운반량 ${fmt(v.lineCap * 2)}/s ÷ 2`;
    }
  }
}

const kindText = (kind: StepView["meta"]["kind"]) =>
  kind === "from" ? "늘어놓기"
    : kind === "amount" ? "양만 읽는다 — 양의 범위를 좁힌다(비면 그 후보가 없다)"
      : "줄마다 맡는 머신을 읽는다 — 후보를 뺀다";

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
          />
        )}
    </>
  );
}

/**
 * 품목 하나 — 이 단계 상자 · 값 표 · 절 목록 · 줄 수의 내력 · 표. `relation` — 어느 모듈 · 품목의 줄인지 정해졌나
 * (모듈을 안 골랐으면 날 표의 자리가 비었다). `rows` — 이 품목 줄의 값 표(모듈을 안 골랐으면 모듈 밖의 행만), `roles` — 어느 모듈이 부모 · 자식인가
 */
function LinkSteps({ values, rows, belt, how, relation = true, roles = null, moduleName }: {
  values: LinkValues; rows: ValueRow[]; belt: BeltSource; how: DecidedHow; relation?: boolean;
  roles?: { parentKey: string; childKey: string } | null; moduleName: (key: string) => string;
}) {
  const off = useLineTableStore((s) => s.off);
  const stage = STAGE_NO[useWizardStore((s) => s.step)] ?? 6;
  const steps = useMemo(() => lineTableSteps(values, off), [values, off]);
  const [pickedStep, setPickedStep] = useState<StepId | null>(null);
  const lastDecided = [...steps].reverse().find((s) => s.decided && !s.off) ?? steps[0];
  const view = steps.find((s) => s.meta.id === pickedStep && s.decided && !s.off) ?? lastDecided;
  return (
    <div className="space-y-3">
      <StageBox stage={stage} steps={steps} values={values} belt={belt} how={how} relation={relation} onPick={setPickedStep} />
      <ValueTable rows={rows} steps={steps} stage={stage} relation={relation} roles={roles} moduleName={moduleName} />
      <StepList steps={steps} picked={view.meta.id} onPick={setPickedStep} values={values} belt={belt} how={how} relation={relation} stage={stage} />
      <StepDetail key={`${view.meta.id}:${view.skipped.join(",")}`} view={view} values={values} />
    </div>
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
 * 이 단계 — 위저드의 지금 단계가 거는 절 · 그 절이 왜 있나 · 줄 표가 이 단계 앞과 뒤에서 어떻게 바뀌었나(위저드.md §3.2).
 * 줄 표는 위저드의 단계 화면 안에 있어(창 하나) 단계를 옮기면 이 상자가 그 단계의 것으로 바뀐다.
 */
function StageBox({ stage, steps, values, belt, how, relation, onPick }: {
  stage: number; steps: StepView[]; values: LinkValues; belt: BeltSource; how: DecidedHow; relation: boolean; onPick: (id: StepId) => void;
}) {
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
            {stage === 1 ? "이 단계가 정하는 것 — 날 표의 자리(어느 모듈 · 품목의 줄인가)" : `이 단계의 값이 정해지면 켜지는 절 ${mine.length}`}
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
                  <b>{s.meta.id === "FROM" ? "날 표" : clauseLabel(s.meta.id)}</b>
                  {s.off && <span className="text-gray-500"> — 꺼 두었다</span>}
                  {s.decided && !s.off && <span className="text-gray-400"> — {readsText(s.meta.id, values, belt)}</span>}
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
                  막은 절 — {after.history.filter((h) => h.blockers.length > 0).map((h) => `줄 ${h.lineCount}: ${h.blockers.map((b) => clauseLabel(b)).join(" · ")}`).join(" / ")}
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

/** 절 목록 — 날 표와 절을 거는 차례로. 값이 정해진 절만 누를 수 있다 */
function StepList({ steps, picked, onPick, values, belt, how, relation, stage }: {
  steps: StepView[]; picked: StepId; onPick: (id: StepId) => void; values: LinkValues; belt: BeltSource; how: DecidedHow; relation: boolean; stage: number;
}) {
  const toggleOff = useLineTableStore((s) => s.toggleOff);
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">절</span>
        <span className="text-gray-400">
          {" "}— 날 표에서 출발해 값이 정해지는 차례로 하나씩 건다(차례가 중요한 절이 있는지 아직 확인하지 못해 이 차례다).
          위저드에서 값이 정해지면 그 절이 켜진다. 누르면 그 절까지 건 표를 본다.
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse w-full">
          <thead>
            <tr>{["", "하는 일", "읽는 값", "정해지는 곳", "줄 수 · 남는 후보"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {steps.map((s, i) => {
              const on = s.meta.id === picked;
              // 날 표는 늘 있다 — 어느 모듈 · 품목의 줄인지가 1. 레시피에서 정해질 뿐이다
              const placed = s.meta.id === "FROM" ? relation : s.decided;
              const status = !s.decided ? "아직"
                : s.off ? "꺼 두었다 — 이 절을 빼고 셈한다"
                  : s.stop ? stopShort(s.stop)
                    : `줄 ${s.lineCount}${s.table ? ` · ${s.table.keptCount}${s.table.keptTruncated ? "+" : ""}` : ""}`;
              const usable = s.decided && !s.off;
              const switchable = s.meta.id !== "FROM" && SWITCHABLE.includes(s.meta.id);
              return (
                <tr
                  key={s.meta.id}
                  onClick={() => usable && onPick(s.meta.id)}
                  className={`${s.meta.wizardStep === stage ? "border-l-2 border-l-amber-500" : ""} ${
                    !usable ? "text-gray-600" : on ? "bg-amber-900/40 text-white cursor-pointer" : "text-gray-200 hover:bg-gray-800 cursor-pointer"
                  }`}
                >
                  <td className={`${td} font-mono text-sky-400 whitespace-nowrap`}>{s.meta.id === "FROM" ? "날 표" : `WHERE ${i}`}</td>
                  <td className={td}>
                    <div>{clauseText(s.meta.id)}</div>
                    <div className="text-[10px] text-gray-500">{kindText(s.meta.kind)}</div>
                    <div className="text-[10px] text-amber-100/60">왜 — {clauseWhy(s.meta.id)}</div>
                    {switchable && (
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleOff(s.meta.id as ClauseId); }}
                        className={`mt-0.5 text-[10px] px-1 rounded border ${s.off ? "border-amber-500 text-amber-200" : "border-gray-600 text-gray-400 hover:text-gray-200"}`}
                        title="규칙의 절 — 꺼서 이 절 없이 셈하면 무엇이 돌아오나 본다. 값의 절은 위저드의 선택이 켜고 끈다"
                      >
                        {s.off ? "다시 켜기" : "이 절 끄기"}
                      </button>
                    )}
                  </td>
                  <td className={td}>
                    {readsText(s.meta.id, values, belt)}
                    {s.meta.id === "FROM" && !relation && <div className="text-[10px] text-gray-500">어느 모듈 · 품목인지 아직 모른다</div>}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    {WIZARD_STEP[s.meta.wizardStep]}
                    <div className="text-[10px] text-gray-500 whitespace-normal">{placed ? decidedText(s.meta.wizardStep, how) : waitingText(s.meta.wizardStep, how, relation)}</div>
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

/** 멈춘 까닭 — 문장으로(고른 절의 표 위) */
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
        return "앞 절에서 멈췄다 — 이 절은 셈하지 않는다.";
    }
  })();
  return <div className="rounded border border-amber-800/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px] leading-snug">{text}</div>;
}

/** 고른 절까지 — 줄 수의 내력과 표 */
function StepDetail({ view, values }: { view: StepView; values: LinkValues }) {
  // 내력에서 누른 줄 수 — 처음엔 그 절까지 건 표의 줄 수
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
  const name = view.meta.id === "FROM" ? "날 표" : clauseLabel(view.meta.id);
  // 끈 절이 있으면 — 그 절을 켰을 때 같은 줄 수에서 남는 후보와 견주어, 끄는 바람에 돌아온 것을 가른다(위저드.md §3.4)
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
          꺼 둔 절 — {view.skipped.map((c) => clauseLabel(c)).join(" · ")}. 이 절 없이 셈한 표다
          {returned && <> · 끄는 바람에 돌아온 split belt 후보 <b>{returned.size}</b></>}.
        </div>
      )}
      {view.stop && <StopNote stop={view.stop} values={values} />}
      {view.history.length > 0 && (
        <History view={view} picked={L} onPick={(n) => setPickedL(n === tableL ? null : n)} />
      )}
      {L !== null && (
        <section className="space-y-1">
          <div className="text-[11px] text-gray-300">
            <span className="font-semibold text-gray-100">표</span>
            <span className="text-gray-400"> — <i>{name}</i> 까지 건 표 · 줄 {L} 개
              {res && <> · 남는 split belt 후보 <b className="text-green-300">{res.keptCount}</b>
                {res.keptTruncated && <span className="text-amber-300"> (앞의 {MAX_KEPT_ROWS} 개만 담았다)</span>}</>}
            </span>
            <div className="text-[10px] text-gray-500">
              행 하나 = split belt 후보 하나의 줄 하나. 굵은 머리 줄이 split belt 후보 하나다.
              절은 split belt 후보를 통째로 남기거나 뺀다. From 은 싣는 쪽(자식) · To 는 받는 쪽(부모)의 머신이고, 위에서부터 센 번호의 범위다 — 두 줄에 나오는 머신이 걸친 머신이다.
            </div>
          </div>
          {res ? <ResultTable res={res} values={values} returned={returned} /> : <RawTable view={view} values={values} />}
        </section>
      )}
    </div>
  );
}

/** 줄 수의 내력 — 1 부터 올리며 줄 수마다 막은 절. 누르면 그 줄 수의 표 */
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
          {" "}— 줄은 적을수록 좋아 1 부터 올린다. <i>막은 절</i>: 그 절 하나만 빼면 그 줄 수에 남는 split belt 후보가 생기는 절.
          부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 따지지 않는다 — 이 둘이 머신 칸을 정해, 빼면 다른 절이 읽는 값이 없어진다.
        </span>
      </div>
      <table className="text-[10.5px] border-collapse">
        <tbody>
          {view.history.map((h) => row(h.lineCount, h.blockers.length > 0
            ? <>막은 절: <span className="text-amber-200">{h.blockers.map((b) => clauseLabel(b)).join(" · ")}</span></>
            : <span className="text-amber-200">어떤 절 하나를 빼도 안 선다 — 둘 이상이 겹쳐 막는다</span>, `h${h.lineCount}`))}
          {view.lineCount !== null && view.table && row(view.lineCount, <span className="text-green-300">선다 — 남는 split belt 후보 {view.table.keptCount}</span>, "ok")}
        </tbody>
      </table>
    </section>
  );
}

/** 머신 칸을 아직 몰라 셀 수 없는 줄 하나 — 날 표 그대로 */
function RawTable({ view, values }: { view: StepView; values: LinkValues }) {
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <TableHead />
        <tbody>
          <tr className="text-gray-200">
            <td className={td}>1</td>
            <td className={td}>자식 *</td>
            <td className={td}>부모 *</td>
            <td className={td}>없음</td>
            <td className={`${td} whitespace-nowrap`}>{rawAmount(view.applied, values)}</td>
          </tr>
        </tbody>
      </table>
      <div className="text-[10px] text-gray-500">
        <code>*</code> 는 그 모듈의 머신 전부다 — 아직 대수를 모른다. 두 쪽의 머신 대수와 한 대의 양이 정해지면 위에서부터 센 번호의 범위가 된다.
      </div>
    </div>
  );
}

/** 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지가 다 걸리기 전의 줄 하나의 양 */
function rawAmount(applied: readonly ClauseId[], v: LinkValues): string {
  if (applied.includes("C1") && v.parent) return fmt(v.parent.count * v.parent.rate);
  return `0 < 양${applied.includes("C2") && v.lineCap !== null ? ` ≤ ${fmt(v.lineCap)}` : ""}`;
}

function TableHead() {
  return (
    <thead>
      <tr>
        {["줄", "From", "To", "작은 몫", "양"].map((h) => <th key={h} className={th}>{h}</th>)}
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
  return (
    <div className="space-y-1">
      {kept.length > 0
        ? <CandidateTable res={res} rows={kept} values={values} returned={returned} />
        : <div className="text-gray-500 text-[11px]">남는 split belt 후보가 없다.</div>}
      {machineClauses && res.lineCount > 1 && (
        <>
          <button onClick={() => setShowNear((v) => !v)} className="text-gray-400 hover:text-gray-200 text-left text-[11px]">
            {showNear ? "▾" : "▸"} 절 하나에만 걸려 빠진 split belt 후보{" "}
            {res.nearMissTruncated ? `${MAX_NEAR_MISS_ROWS} 개 넘음 — 앞의 ${MAX_NEAR_MISS_ROWS} 개만 담았다` : `${res.nearMissCount} 개`}
            {counts.length > 0 && ` (${counts.map(([r, n]) => `${clauseLabel(r)}: ${n}`).join(" · ")})`}
          </button>
          {showNear && (
            <div className="space-y-1">
              <div className="text-[10px] text-gray-500">
                절 둘 이상에 걸린 것은 늘어놓는 도중에 쳐내서 여기 없다. 양만 읽는 절(줄 하나는 줄 상한까지 등)에 걸린 것은 양의 범위가 비어
                늘어놓을 때부터 없다 — 그 절이 줄 수를 막았나는 위 내력이 말한다.
              </div>
              {near.length > 0 && <CandidateTable res={res} rows={near} values={values} removed />}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CandidateTable({ res, rows, values, removed = false, returned = null }: {
  res: LineTableResult; rows: CandidateRow[]; values: LinkValues; removed?: boolean; returned?: Set<string> | null;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, SHOW_CANDIDATES);
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <TableHead />
        {shown.map((c, i) => (
          <CandidateBody key={c.id} no={i + 1} res={res} cand={c} values={values} removed={removed} returned={!!returned?.has(cutsKey(c))} />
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
function CandidateBody({ no, res, cand, values, removed, returned }: {
  /** 화면의 번호 — 남는 것과 빠진 것을 따로 1 부터 */
  no: number; res: LineTableResult; cand: CandidateRow; values: LinkValues; removed: boolean;
  /** 꺼 둔 절을 켜면 빠진다 — 끄는 바람에 돌아왔다 */
  returned: boolean;
}) {
  const lines = useMemo(() => res.lines.filter((l) => l.candidate === cand.id), [res, cand]);
  // 양은 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지가 다 걸려야 잰다 — 아니면 줄 하나의 양만 적는다
  const measured = res.clauses.includes("C1") && res.clauses.includes("U10");
  const amounts = useMemo(
    () => (measured ? amountsOf(res.spec, res.lineCount, cand.cuts, res.clauses) : null),
    [measured, res, cand],
  );
  const fallback = rawAmount(res.clauses, values);
  const record = useMemo(() => lineRecord(lines, amounts, fallback), [lines, amounts, fallback]);
  const cols = 5;
  return (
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
        </td>
      </tr>
      {lines.map((ln) => (
        <LineRowView key={ln.line} ln={ln} amount={amounts ? rangeText(amounts.lines[ln.line - 1]) : fallback} />
      ))}
    </tbody>
  );
}

/** 행 하나 — 줄 기록과 같은 칸. 줄이 어디서 나뉘는지는 이웃한 두 행의 머신 칸에서 읽는다(따로 적지 않는다 — 정의 3판 §0.2) */
function LineRowView({ ln, amount }: { ln: LineRow; amount: string }) {
  return (
    <tr className="text-gray-200">
      <td className={td}>{ln.line}</td>
      <td className={`${td} whitespace-nowrap`}>{machinesText("child", ln.child)}</td>
      <td className={`${td} whitespace-nowrap`}>{machinesText("parent", ln.parent)}</td>
      <td className={`${td} whitespace-nowrap ${ln.smalls.length > 1 ? "text-red-300" : ""}`}>
        {smallsText(ln)}
      </td>
      <td className={`${td} whitespace-nowrap`}>{amount}</td>
    </tr>
  );
}
