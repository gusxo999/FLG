/**
 * 줄 표 — 위저드의 단계 화면 안에 늘 있다(사용자 2026-11-06 — 옛 위저드 옆 창을 걷고 창 하나로).
 * 위저드 1 단계(레시피) 재료 트리의 *줄 표* 단추로 부모 모듈 하나를 고르면 그 모듈의 줄 표다. 자식 모듈이 하나라도 있는 부모 모듈마다 하나이고
 * (사용자 2026-11-02 · 옛 *관계마다*), 자식 모듈마다 품목 하나를 싣고 이 모듈이 받는다.
 * 지금 셈은 품목 줄마다 따로다 — 위의 품목 단추로 하나를 골라 보인다(2026-11-18 — 품목 둘 이상은 갈라 담기만).
 *
 * **줄 표는 레시피 · 머신 · 벨트가 다 정해져야 선다**(사용자 2026-11-11). 서면 품목 줄 하나의 The Split Belt Candidate 를 만든다(용어 사전 §4.2 · 2026-11-20) —
 * The State 위에서 어긴 것을 지우는 과정을 Result Table : The Remaining Count Table 로 보이고, 끝에는 되는 것 하나(Result Table : The Chosen Split Belt Candidate Table)다.
 * 화면은 데이터를 읽기만 한다. 위에서 아래로:
 *   준비 상자     셋 가운데 무엇이 아직인가 · 어디서 고르나. 다 정해지면 *줄 표가 섰다* 와 가장 적은 줄 수
 *   값 표         수가 어떻게 만들어졌나 — 줄 표가 서면 기본으로 접는다
 *   멈춘 까닭     셋이 정해졌는데 자식이 모자랄 때만
 *   The Table 들  The Rule Table(접음) · The Remaining Count Table · The Removed Count Table 과 The Overlap Table(임시 · 접음 — 펼칠 때 셈) ·
 *                 The Remaining State Count Table(접음) · 고른 하나와 두 범위 표 — 머리의 단추로 축 · 배열 보기
 * 옛 묶는 값 · 줄 수마다 split belt 후보를 다 늘어놓던 줄 표 · SQL 은 걷었다(2026-11-20 — 경우를 하나씩 늘어놓지 않는다).
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLineTableStore } from "../../store/lineTableStore";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useLineTableModules } from "./useLineTableModules";
import type { LineLink, LineModule } from "../../../autoLayout/lineTable/gamedata/modules";
import { fmt, sumRangeOf, tiesOf } from "../../../autoLayout/lineTable/query";
import { lineRecord, orderText } from "../../../autoLayout/lineTable/record";
import { DEV_TIME_LIMIT_MS } from "../../../autoLayout/lineTable/make/build";
import { DEFAULT_COUNT_SETTING, ruleTable } from "../../../autoLayout/lineTable/make/rules";
import type { ItemLinkInput, MakeResult, RemovedResult, RuleId } from "../../../autoLayout/lineTable/make/types";
import type { MakeRequest, MakeResponse } from "./make.worker";
import type { RemovedRequest, RemovedResponse } from "./removed.worker";
import { baseOf, type BaseState, type LinkValues, type Missing } from "../../../autoLayout/lineTable/base";
import type { Bound, CandidateAmounts, CandidateRow, LinkSpec, NumberInfo, Piece, ValueRow } from "../../../autoLayout/lineTable/types";
import { boundInfos, boundNumbers, boundPiece, DERIVED, type SeedIds } from "../../../autoLayout/lineTable/values";
import { seedIds } from "../../../autoLayout/lineTable/gamedata/valueTable";
import { STAGE_NO } from "./text";
import ValueTable from "./ValueTable";
import { rowName, valueInfos } from "./valueInfo";
import CandidateAxis from "./CandidateAxis";
import ArrangeBlock from "./ArrangeBlock";
import { NumberBook, NumberBookMore, Pieces } from "./pieces";

/**
 * 이 품목 줄에서 줄 표가 바로 읽는 값 표 행의 id — 준비 상자 · 줄 표의 수를 그 행의 색으로 칠한다.
 * 모듈을 안 골랐으면 null — 줄 표가 서지 않는다.
 */
const SeedIdsContext = createContext<SeedIds | null>(null);

/** 줄 하나가 나르는 양을 정한 벨트 — 화면 이름과 고른 벨트 수 */
interface BeltSource { name: string | null; count: number }

/** 위저드가 정한 머신 · 벨트 — 사람이 골랐나 · 후보가 하나라 정해졌나 · 이름 */
interface DecidedHow {
  machine: { auto: boolean; names: string };
  belt: { auto: boolean; names: string };
}

const th = "border border-gray-700 bg-gray-800 text-gray-300 font-normal px-1 py-0.5 whitespace-nowrap text-left";
const td = "border border-gray-800 px-1 py-0.5 align-top";

export default function LineTablePanel() {
  const moduleKey = useLineTableStore((s) => s.moduleKey);
  const select = useLineTableStore((s) => s.select);
  const targetRecipe = useWizardStore((s) => s.targetRecipe);
  const { modules, tables, globalRows, lineCap, lineBelt, beltCount, loaded, machineHow, beltHow } = useLineTableModules();
  const recipeMap = useGameDataStore((s) => s.recipeMap);
  const entityMap = useGameDataStore((s) => s.entityMap);
  // 모듈을 안 골랐을 때 — 머신 값은 모듈이 있어야 정해지고, 줄 상한은 벨트만 고르면 정해진다
  const rawValues = useMemo<LinkValues>(() => ({ parent: null, child: null, lineCap: lineCap > 0 ? lineCap : null }), [lineCap]);

  const table = moduleKey ? tables.find((t) => t.parentKey === moduleKey) : undefined;
  const moduleOf = (key: string | null | undefined) => modules.find((m) => m.key === key);
  const nameOf = (m: LineModule | undefined) => (m ? recipeMap.get(m.recipeName)?.localised_name || m.recipeName : "?");
  const parent = moduleOf(moduleKey);
  const belt: BeltSource = {
    name: lineBelt ? entityMap.get(lineBelt)?.localised_name || lineBelt : null,
    count: beltCount,
  };
  // 위저드가 정한 머신 · 벨트가 어디서 왔나 — 사람이 골랐나, 후보가 하나라 정해졌나(정한 값은 `wizardDecided` 한 곳에서)
  const label = (names: string[]) => names.map((n) => entityMap.get(n)?.localised_name || n).join(", ");
  const how: DecidedHow = {
    machine: { auto: machineHow.auto, names: label(machineHow.names) },
    belt: { auto: beltHow.auto, names: label(beltHow.names) },
  };
  // 어느 모듈 · 품목의 줄인지 아직 모르는 까닭과, 무엇을 정하면 정해지나
  const rawNote = !loaded ? "게임데이터를 먼저 불러온다."
    : !targetRecipe ? "어느 부모 모듈 · 자식 모듈 · 품목의 줄인지 아직 모른다 — 1. 레시피에서 만들 레시피를 고른다."
      : tables.length === 0 ? "자식 모듈이 있는 부모 모듈이 아직 없다 — 1. 레시피의 재료 트리에서 재료를 자체 생산으로 바꾸면 생긴다."
        : "어느 부모 모듈의 줄 표인지 아직 안 골랐다 — 1. 레시피의 재료 트리에서 *줄 표* 단추로 고른다.";

  return (
    <section className="border-t border-gray-700 pt-3 space-y-3 text-xs">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <h3 className="font-bold text-amber-300 truncate">
            줄 표{table ? ` — ${nameOf(parent)}` : ""}
          </h3>
          <div className="text-[10px] text-gray-400">
            {table
              ? `부모 ${parent?.machineName ?? "머신 미선택"} × ${parent?.machineCount ?? "?"} · 자식 모듈 ${table.links.length} 개에게서 품목 ${table.links.length} 개를 받는다`
              : rawNote}
          </div>
        </div>
        {table && (
          <button onClick={() => select(null)} className="text-gray-500 hover:text-gray-200 text-lg leading-none ml-2" title="고른 모듈을 거둔다">×</button>
        )}
      </div>
      {moduleKey && !table && (
        <div className="text-gray-500">위저드 설정이 바뀌어 고른 모듈의 줄 표가 없어졌다. 1. 레시피의 재료 트리에서 다시 고른다.</div>
      )}
      {table
        ? (
          <ModuleTables
            key={table.parentKey} links={table.links} belt={belt} how={how}
            childOf={(l) => moduleOf(l.childKey)} nameOf={nameOf} moduleName={(key) => nameOf(moduleOf(key))}
          />
        )
        : <LinkView values={rawValues} rows={globalRows} belt={belt} how={how} relation={false} moduleName={(key) => nameOf(moduleOf(key))} />}
    </section>
  );
}

/** 부모 모듈 하나의 줄 표 — 받는 품목마다 셈을 따로 한다(지금은 품목을 함께 보는 셈이 없다). 품목 단추로 하나를 골라 그 품목의 표를 보인다 */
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
          <LinkView
            key={link.key} values={link.values} rows={link.rows} belt={belt} how={how}
            roles={{ parentKey: link.parentKey, childKey: link.childKey }} moduleName={moduleName}
            ids={seedIds(link.parentKey, link.childKey, link.item)} item={link.item} parentName={moduleName(link.parentKey)}
          />
        )}
    </>
  );
}

/**
 * 품목 하나 — 준비 상자 · 값 표 · (줄 표가 서면) 묶는 값 · 줄 표 · SQL. `relation` — 어느 모듈 · 품목의 줄인지 정해졌나.
 * `rows` — 이 품목 줄의 값 표(모듈을 안 골랐으면 모듈 밖의 행만), `roles` — 어느 모듈이 부모 · 자식인가
 */
function LinkView({ values, rows, belt, how, relation = true, roles = null, moduleName, ids = null, item = null, parentName = null }: {
  values: LinkValues; rows: ValueRow[]; belt: BeltSource; how: DecidedHow; relation?: boolean;
  roles?: { parentKey: string; childKey: string } | null; moduleName: (key: string) => string;
  /** 이 품목 줄에서 줄 표가 바로 읽는 값 표 행 — 모듈을 안 골랐으면 null */
  ids?: SeedIds | null;
  item?: string | null; parentName?: string | null;
}) {
  const stage = STAGE_NO[useWizardStore((s) => s.step)] ?? 6;
  const base = useMemo(() => baseOf(values, relation), [values, relation]);
  const spec = base.kind === "waiting" ? null : base.spec;
  // 수의 설명 — 값 표와 줄 표가 한 장부를 쓴다(같은 수는 같은 색 · 마우스를 올리면 설명 · 누르면 따라가기). 부등식의 끝에 나올 수도 미리 올린다
  const infos = useMemo(() => [
    ...valueInfos(rows, (r) => rowName(r, roles, moduleName)),
    ...(spec ? boundInfos(spec, boundNumbers(spec)) : []),
  ], [rows, roles, moduleName, spec]);
  // 값 표는 줄 표가 서면 기본으로 접는다 — 사람이 펴고 접은 것은 그대로
  const [valuesOpen, setValuesOpen] = useState<boolean | null>(null);
  const open = valuesOpen ?? base.kind !== "ready";
  return (
    <SeedIdsContext.Provider value={ids}>
      <NumberBook infos={infos}>
        <div className="space-y-3">
          <ReadyBox base={base} values={values} belt={belt} how={how} relation={relation} item={item} parentName={parentName} />
          <Fold open={open} onToggle={() => setValuesOpen(!open)} title="값 표" note="수가 어떻게 만들어졌나">
            <ValueTable rows={rows} values={values} base={base} stage={stage} relation={relation} roles={roles} moduleName={moduleName} />
          </Fold>
          {base.kind === "children-short" && <StopNote spec={base.spec} />}
          {base.kind === "ready" && <ReadyBody key={specKey(base.spec)} spec={base.spec} roles={roles} />}
        </div>
      </NumberBook>
    </SeedIdsContext.Provider>
  );
}

const specKey = (s: LinkSpec) => `${s.parentCount}:${s.parentRate}:${s.childCount}:${s.childRate}:${s.lineCap}`;

/** 접고 펴는 묶음 — 머리를 누른다 */
function Fold({ open, onToggle, title, note, children }: { open: boolean; onToggle: () => void; title: string; note: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <button onClick={onToggle} className="text-left text-[11px] text-gray-300 hover:text-gray-100">
        <span className="text-gray-500">{open ? "▾" : "▸"}</span> <span className="font-semibold text-gray-100">{title}</span>
        <span className="text-gray-400"> — {note}</span>
      </button>
      {open && children}
    </section>
  );
}

/** 위저드 단계의 이름 — 준비 상자에서 어디서 고르나 */
const MISSING_WHERE: Record<Missing, string> = { recipe: "1. 레시피", machine: "2. 조립기계", belt: "4. 벨트" };

/**
 * 준비 상자 — 줄 표를 세우는 셋(레시피 · 머신 · 벨트) 가운데 무엇이 아직인가 · 어디서 고르나. 다 정해지면 *줄 표가 섰다* 와 가장 적은 줄 수
 * (옛 *이 단계* 상자 — 단계마다 켜지는 요구를 보이던 것을 걷었다. 사용자 2026-11-11).
 */
function ReadyBox({ base, values, belt, how, relation, item, parentName }: {
  base: BaseState; values: LinkValues; belt: BeltSource; how: DecidedHow; relation: boolean; item: string | null; parentName: string | null;
}) {
  const ids = useContext(SeedIdsContext);
  const missing = base.kind === "waiting" ? base.missing : [];
  const r = (ref: string | undefined, text: string): Piece => (ref ? { ref, text } : text);
  const chips: { key: Missing; ok: boolean; text: Piece[] }[] = [
    {
      key: "recipe", ok: relation,
      text: relation
        ? [`레시피 ✓ 부모 모듈 ${parentName ?? "?"} 이 품목 ${item ?? "?"} 을 받는다`]
        : ["레시피 — 아직: 만들 레시피를 고르고, 재료 트리에서 재료를 자체 생산으로 바꾼 뒤 ", { strong: "줄 표" }, " 단추로 부모 모듈을 고른다"],
    },
    {
      key: "machine", ok: !missing.includes("machine"),
      text: values.parent && values.child
        ? ["머신 ✓ 부모 ", r(ids?.parentCount, String(values.parent.count)), " 대 × ", r(ids?.parentRate, `${fmt(values.parent.rate)}/s`),
          " · 자식 ", r(ids?.childCount, String(values.child.count)), " 대 × ", r(ids?.childRate, `${fmt(values.child.rate)}/s`)]
        : how.machine.names
          ? [`머신 — 정했다(${how.machine.names}${how.machine.auto ? " — 후보가 하나라" : ""}). 대수와 한 대의 양은 레시피와 머신이 함께 정해서, 부모 모듈을 고르면 든다`]
          : ["머신 — 아직: 레시피마다 머신을 고른다"],
    },
    {
      key: "belt", ok: !missing.includes("belt"),
      text: values.lineCap !== null
        ? [`벨트 ✓ ${belt.count > 1 ? "고른 벨트 가운데 가장 빠른 " : ""}${belt.name ?? ""}${how.belt.auto ? "(후보가 하나라)" : ""} `,
          r("belt", `${fmt(values.lineCap * 2)}/s`), " → 줄 하나 ", r("lineCap", `${fmt(values.lineCap)}/s`)]
        : ["벨트 — 아직: 벨트를 고른다(고른 벨트 가운데 가장 빠른 것의 운반량 ÷ 2 가 줄 하나가 나르는 양이다)"],
    },
  ];
  const title = base.kind === "ready" ? "준비 — 줄 표가 섰다"
    : base.kind === "children-short" ? "준비 — 셋은 정해졌지만 줄 표가 서지 않는다"
      : `준비 — 아직: ${missing.map((m) => MISSING_WHERE[m]).join(" · ")}`;
  const tone = base.kind === "ready" ? "border-green-700/70" : base.kind === "children-short" ? "border-red-800/70" : "border-amber-600/70 border-dashed";
  return (
    <section className={`rounded border ${tone} px-2 py-1.5 space-y-1`}>
      <div className="text-[11px] font-semibold text-gray-100">{title}</div>
      <div className="flex flex-wrap gap-1">
        {chips.map((c) => (
          <span
            key={c.key}
            className={`text-[10.5px] rounded border px-1.5 py-0.5 leading-snug ${c.ok ? "border-green-700 text-green-200" : "border-amber-600 border-dashed text-amber-200"}`}
          >
            <Pieces p={c.text} />
          </span>
        ))}
      </div>
      {base.kind === "ready" && ids && (
        <div className="text-[10.5px] text-gray-300">
          줄 수 ≥ <Pieces p={[{ ref: DERIVED.minLines, text: String(base.minLines), key: true }]} /> — 받는 합{" "}
          <Pieces p={[{ ref: ids.parentTotal, text: fmt(base.spec.parentCount * base.spec.parentRate) }]} /> ÷ 줄 상한{" "}
          <Pieces p={[{ ref: ids.lineCap, text: fmt(base.spec.lineCap) }]} /> 올림
          {base.minLines > 1 ? " — 이보다 적은 줄로는 줄 상한을 넘는다" : " — 줄 하나로 다 나른다"}. The Belt Line 수는 여기부터 셈하고, 처음으로 남는 경우가 있는 수에서 멈춘다 —
          가장 적은 수에 남는 경우가 없을 수도 있다(켠 The Rule 이 다 지울 때).
        </div>
      )}
      {base.kind === "waiting" && (
        <div className="text-[10.5px] text-gray-400">셋이 다 정해지면 줄 표가 선다 — 그 전의 표는 볼 만한 결과가 없다. 지금은 값 표에서 무엇이 정해졌나를 본다.</div>
      )}
    </section>
  );
}

/** 멈춘 까닭 — 셋이 정해졌는데 자식이 모자란다 */
function StopNote({ spec }: { spec: LinkSpec }) {
  const { parentCount: N, parentRate: d, childCount: M, childRate: p } = spec;
  return (
    <div className="rounded border border-amber-800/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px] leading-snug">
      자식이 모자란다 — 자식 {M} 대 × {fmt(p)}/s = {fmt(M * p)}/s 가 부모 {N} 대 × {fmt(d)}/s = {fmt(N * d)}/s 보다 적어 부모가 다 받을 수 없다.
      줄 수를 늘려도 서지 않는다 — split belt 후보가 하나도 없다.
    </div>
  );
}

/**
 * 줄 표가 선 뒤 — 품목 줄 하나의 The Split Belt Candidate 만들기(용어 사전 §4.2 · 2026-11-20). 셈은 화면 밖(worker)에서 한다.
 *   Parameter Table : The Rule Table · The Count Setting Table   접어 둔다
 *   Result Table : The Remaining Count Table                     The Rule 마다 남은 수 — 지우는 과정
 *   Result Table : The Removed Count Table · The Overlap Table   접어 둔다 — 펼칠 때만 셈한다(혼자 켠 셈이 느린 판이 있다 · 이름은 임시)
 *   Result Table : The Remaining State Count Table               접어 둔다
 *   Result Table : The Chosen Split Belt Candidate Table + 두 범위 표 — 고른 하나. 머리의 단추로 축 · 배열 보기 · 줄 기록 복사
 */
function ReadyBody({ spec, roles }: { spec: LinkSpec; roles: { parentKey: string; childKey: string } | null }) {
  const input = useMemo<ItemLinkInput>(() => ({
    itemLink: roles?.childKey ?? "child", childModule: roles?.childKey ?? "child", parentModule: roles?.parentKey ?? "parent", spec,
  }), [spec, roles]);
  const [state, setState] = useState<{ kind: "running" } | { kind: "done"; result: MakeResult } | { kind: "error"; error: string }>({ kind: "running" });
  useEffect(() => {
    setState({ kind: "running" });
    const worker = new Worker(new URL("./make.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<MakeResponse>) => {
      setState(e.data.ok ? { kind: "done", result: e.data.result } : { kind: "error", error: e.data.error });
      worker.terminate();
    };
    worker.onerror = (e) => { setState({ kind: "error", error: e.message || "셈하다 멈췄다" }); worker.terminate(); };
    const req: MakeRequest = { id: 0, input, rules: ruleTable(), setting: DEFAULT_COUNT_SETTING };
    worker.postMessage(req);
    return () => worker.terminate();
  }, [input]);
  const [axis, setAxis] = useState(false);
  const [arr, setArr] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [statesOpen, setStatesOpen] = useState(false);
  const [removedOpen, setRemovedOpen] = useState(false);
  if (state.kind === "running") return <div className="text-[11px] text-gray-400">셈하는 중 — 머신 Unit 을 하나씩 보며 The State 마다 경우의 수를 센다…</div>;
  if (state.kind === "error") return <div className="rounded border border-red-800/60 bg-red-950/30 text-red-200 px-2 py-1">셈하지 못했다 — {state.error}</div>;
  const r = state.result;
  const title = r.beltLineCount ? `The Belt Line ${r.beltLineCount} 개` : "";
  return (
    <div className="space-y-3">
      <Fold open={rulesOpen} onToggle={() => setRulesOpen(!rulesOpen)} title="Parameter Table : The Rule Table" note="어느 The Rule 을 몇째로 거나 · 어떻게 세나">
        <RuleTableBlock result={r} />
      </Fold>
      <RemainingBlock result={r} />
      {r.beltLineCount !== null && (
        <Fold open={removedOpen} onToggle={() => setRemovedOpen(!removedOpen)} title="Result Table : The Removed Count Table · The Overlap Table(임시)" note="지워진 수를 Unit 마다 · 혼자 켜면 지우는 수 · 겹친 수 · 함께 지운 수 — 펼치면 셈한다">
          <RemovedBlock result={r} />
        </Fold>
      )}
      <Fold open={statesOpen} onToggle={() => setStatesOpen(!statesOpen)} title="Result Table : The Remaining State Count Table" note="The State 로 센 The Rule 마다 The State 가 가장 많은 Unit 의 가짓수">
        <StateCountBlock result={r} />
      </Fold>
      {r.candidate && r.amounts
        ? (
          <>
            {arr && <ArrangeBlock name={title} spec={spec} cand={r.candidate} amounts={r.amounts} onClose={() => setArr(false)} />}
            {axis && <AxisBlock name={title} spec={spec} cand={r.candidate} amounts={r.amounts} onClose={() => setAxis(false)} />}
            <ChosenBlock result={r} axis={axis} onAxis={() => setAxis(!axis)} arranged={arr} onArrange={() => setArr(!arr)} />
          </>
        )
        : <div className="rounded border border-amber-800/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px] leading-snug">고른 것이 없다 — {r.stopped}</div>}
    </div>
  );
}

/** 표 머리의 작은 글 — The Table 이름과 행 하나가 무엇인가 */
function TableHead({ name, row }: { name: string; row: string }) {
  return (
    <div className="text-[11px] text-gray-300">
      <span className="font-semibold text-gray-100">{name}</span>
      <span className="text-gray-400"> — 행 하나는 {row}</span>
    </div>
  );
}

function RuleTableBlock({ result }: { result: MakeResult }) {
  const { rules, setting } = result;
  return (
    <div className="space-y-1">
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse">
          <thead>
            <tr>{["Apply Order", "Rule", "Reads", "Interim", "Enabled", "Counting Method"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rules.map((x) => (
              <tr key={x.id} className="text-gray-200">
                <td className={td}>{x.applyOrder}</td>
                <td className={`${td} whitespace-normal min-w-[18em]`}>{x.rule}</td>
                <td className={`${td} whitespace-nowrap`}>{x.reads}</td>
                <td className={td}>{x.interim ? "예" : "아니오"}</td>
                <td className={td}>{x.enabled ? "켰다" : "껐다"}</td>
                <td className={`${td} whitespace-nowrap`}>{x.countingMethod}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-[10.5px] text-gray-400">
        Parameter Table : The Count Setting Table — State Count Limit {setting.stateCountLimit.toLocaleString("en-US")}(머신 Unit 하나를 본 뒤 The State 가 이보다 많으면 멈추고 까닭을 낸다).
        품목 줄 하나의 셈이 {DEV_TIME_LIMIT_MS / 1000} 초를 넘으면 멈추고 까닭을 낸다(개발용 한도 — Field 가 아니다).
        The State 로 셈은 머신 하나를 Unit 으로 본다. The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다 은 꺼 두었다 — 다시 켜는 때는 인서터 운반량을 받아 다루기 시작할 때다(지금은 인서터를 늘 100/s 로 본다).
        The Rule 을 켜고 끄는 단추는 아직 없다.
        두 끝에서 같은 차례 를 켜면 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 는 더 지우는 것이 없어 Field 를 두지 않는다 — 그래서 두 행의 수가 같다.
      </div>
    </div>
  );
}

/** 끝 하나의 Visit Sequence 가짓수(지우기 전) — 하나만 들르는 것 n 가지 + 둘 이상은 고르는 길마다 차례 둘 */
const seqCount = (n: number) => n + 2 * (2 ** n - 1 - n);

function RemainingBlock({ result }: { result: MakeResult }) {
  const { remaining, rules, input } = result;
  const byL = [...new Set(remaining.map((x) => x.beltLineCount))];
  const ruleOf = (id: RuleId) => rules.find((x) => x.id === id)!;
  const all = (L: number) => (seqCount(input.spec.childCount) * seqCount(input.spec.parentCount)) ** L;
  const big = (v: number) => v.toLocaleString("en-US");
  return (
    <section className="space-y-1">
      <TableHead name="Result Table : The Remaining Count Table" row="품목 줄 하나 · The Belt Line 수 하나에서 켠 The Rule 하나 — Apply Order 로 그 The Rule 까지 다 지킨다고 확인한 경우의 수" />
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse">
          <thead>
            <tr>
              {["Belt Line Count", "Rule", "Counting Method", "Confirmed Count"].map((h) => <th key={h} className={th}>{h}</th>)}
            </tr>
          </thead>
          {byL.map((L) => (
            <tbody key={L} className="border-t-2 border-gray-600">
              <tr className="text-gray-500 italic">
                <td className={td}>{L}</td>
                <td className={td} colSpan={2}>(모든 경우 — 끝마다 Visit Sequence 가짓수의 곱을 {L} 번 곱한 것 · 쿼리)</td>
                <td className={`${td} text-right`}>{big(all(L))}</td>
              </tr>
              {remaining.map((x) => {
                if (x.beltLineCount !== L) return null;
                const rule = ruleOf(x.rule);
                return (
                  <tr key={x.rule} className={x.confirmedCount === 0 ? "text-amber-300" : "text-gray-200"}>
                    <td className={td}>{L}</td>
                    <td className={`${td} whitespace-normal min-w-[18em]`}><span className="text-gray-500">{rule.applyOrder}. </span>{rule.rule}</td>
                    <td className={`${td} whitespace-nowrap`}>{rule.countingMethod}</td>
                    <td className={`${td} text-right`}>{big(x.confirmedCount)}</td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      <div className="text-[10.5px] text-gray-400">
        The Belt Line 수는 가장 적은 수부터 처음으로 남는 경우가 있는 수까지 셈한다. 지운 수는 앞 행과의 차다 — 그 The Rule 이 지운 수가 아니라 그 The Rule 을 더했을 때 지워진 수다(한 경우는 Apply Order 에서 처음 지우는 The Rule 의 몫이다).
        Unit 마다 나눈 수와 혼자 · 겹침 · 함께는 아래 접은 표에 있다. 모든 행을 다 센다.
      </div>
    </section>
  );
}

/**
 * Result Table : The Removed Count Table · The Overlap Table(임시 — 2026-11-30) — 고른 The Belt Line 수에서 The Rule 을 더했을 때 지워진 수를 Unit 마다 나누고,
 * 혼자 켜면 지우는 수 · 겹친 수(쿼리) · 함께 지운 수를 보인다. 펼칠 때만 worker 로 셈한다(docs/auto-layout/lineTable/The-Extracting.md §1.1).
 */
function RemovedBlock({ result }: { result: MakeResult }) {
  const L = result.beltLineCount!;
  const [state, setState] = useState<{ kind: "running" } | { kind: "done"; r: RemovedResult } | { kind: "error"; error: string }>({ kind: "running" });
  useEffect(() => {
    setState({ kind: "running" });
    const worker = new Worker(new URL("./removed.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<RemovedResponse>) => {
      setState(e.data.ok ? { kind: "done", r: e.data.result } : { kind: "error", error: e.data.error });
      worker.terminate();
    };
    worker.onerror = (e) => { setState({ kind: "error", error: e.message || "셈하다 멈췄다" }); worker.terminate(); };
    const req: RemovedRequest = { input: result.input, beltLineCount: L, rules: result.rules, setting: result.setting, timeLimitMs: DEV_TIME_LIMIT_MS };
    worker.postMessage(req);
    return () => worker.terminate();
  }, [result, L]);
  if (state.kind === "running") return <div className="text-[11px] text-gray-400">셈하는 중 — 앞 행의 셈과 이 행의 셈을 짝으로 들고 머신 Unit 을 하나씩 본다…</div>;
  if (state.kind === "error") return <div className="rounded border border-red-800/60 bg-red-950/30 text-red-200 px-2 py-1">셈하지 못했다 — {state.error}</div>;
  const { removed, overlap, stopped } = state.r;
  const big = (v: number) => v.toLocaleString("en-US");
  const ruleOf = (id: RuleId) => result.rules.find((x) => x.id === id)!;
  const diff = new Map<RuleId, number>();
  let prev = (seqCount(result.input.spec.childCount) * seqCount(result.input.spec.parentCount)) ** L;
  for (const x of result.remaining) if (x.beltLineCount === L) { diff.set(x.rule, prev - x.confirmedCount); prev = x.confirmedCount; }
  const units = [...new Set(removed.map((x) => x.unit))];
  const unitRules = [...new Set(removed.map((x) => x.rule))];
  const name = (id: RuleId) => <><span className="text-gray-500">{ruleOf(id).applyOrder}. </span>{ruleOf(id).rule}</>;
  return (
    <div className="space-y-2">
      <section className="space-y-1">
        <TableHead name="Result Table : The Overlap Table(임시)" row={`The Belt Line ${L} 개에서 켠 The Rule 하나 — 혼자 켜면 지우는 수 · 함께 지운 수`} />
        <div className="overflow-x-auto">
          <table className="text-[10.5px] border-collapse">
            <thead><tr>{["Rule", "앞 행 − 이 행(쿼리)", "Alone Removed Count", "겹친 수(쿼리)", "Joint Removed Count"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {overlap.map((x) => {
                const d = diff.get(x.rule) ?? 0, ov = x.aloneRemovedCount - (d - x.jointRemovedCount);
                return (
                  <tr key={x.rule} className="text-gray-200">
                    <td className={`${td} whitespace-normal min-w-[18em]`}>{name(x.rule)}</td>
                    <td className={`${td} text-right`}>{big(d)}</td>
                    <td className={`${td} text-right`}>{big(x.aloneRemovedCount)}</td>
                    <td className={`${td} text-right ${ov > 0 ? "text-amber-300" : ""}`}>{big(ov)}</td>
                    <td className={`${td} text-right ${x.jointRemovedCount > 0 ? "text-rose-300" : ""}`}>{big(x.jointRemovedCount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="space-y-1">
        <TableHead name="Result Table : The Removed Count Table" row="켠 The Rule 하나 · 머신 Unit 하나 — 앞 The Rule 들은 지키고 그 Unit 에서 처음 이 The Rule 을 어겨 지워진 경우의 수" />
        <div className="overflow-x-auto">
          <table className="text-[10.5px] border-collapse">
            <thead><tr>{["Rule", ...units, "합 = 앞 행 − 이 행"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {unitRules.map((id) => {
                const cells = units.map((u) => removed.find((x) => x.rule === id && x.unit === u)?.removedCount ?? 0);
                return (
                  <tr key={id} className="text-gray-200">
                    <td className={`${td} whitespace-normal min-w-[18em]`}>{name(id)}</td>
                    {cells.map((n, i) => <td key={units[i]} className={`${td} text-right ${n ? "" : "text-gray-600"}`}>{big(n)}</td>)}
                    <td className={`${td} text-right`}>{big(cells.reduce((a, b) => a + b, 0))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="text-[10.5px] text-gray-400 leading-snug">
        한 경우는 Apply Order 에서 처음 지우는 The Rule 의 몫이고, 그 안에서는 처음 지우는 Unit 의 몫이다 — 그래서 한 행의 Unit 마다의 합은 앞 행 − 이 행이다.
        겹친 수(혼자면 지우는데 앞 The Rule 들이 먼저 지운 것) = Alone Removed Count − (앞 행 − 이 행 − Joint Removed Count). 함께 지운 수는 The Amount 를 읽는 The Rule 끼리만 생긴다.
        식으로 셈인 The Rule 은 The Transition Table 밖이라 Unit 마다의 행이 없다. 이 표의 이름 · Field 이름은 임시다.
      </div>
      {stopped && <div className="rounded border border-amber-800/60 bg-amber-950/20 text-amber-200 px-2 py-1 text-[11px] leading-snug">{stopped}</div>}
    </div>
  );
}

function StateCountBlock({ result }: { result: MakeResult }) {
  const { states, rules } = result;
  return (
    <div className="overflow-x-auto">
      <table className="text-[10.5px] border-collapse">
        <thead><tr>{["Belt Line Count", "Rule", "State Count"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>
          {states.map((x) => {
            const rule = rules.find((y) => y.id === x.rule)!;
            return (
              <tr key={`${x.beltLineCount}:${x.rule}`} className="text-gray-200">
                <td className={td}>{x.beltLineCount}</td>
                <td className={`${td} whitespace-normal min-w-[18em]`}><span className="text-gray-500">{rule.applyOrder}. </span>{rule.rule}</td>
                <td className={`${td} text-right`}>{x.stateCount.toLocaleString("en-US")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="text-[10.5px] text-gray-400 mt-1">
        State Count 는 그 The Rule 까지 켜고 머신 Unit 을 하나씩 볼 때 The State 가 가장 많은 Unit 의 가짓수다. The State 는 The Belt Line 마다 두 끝의 상태와 양의 영역이라, The Rule 이 늘면 가르는 것이 늘어 가짓수가 늘 수 있다.
      </div>
    </div>
  );
}

/** 부등식 하나의 칸 — `lo < 이름 ≤ hi` · 하나로 정해졌으면 `이름 = v` */
function boundPieces(b: Bound, name: string, num: (v: number) => Piece): Piece[] {
  if (Math.abs(b.hi - b.lo) < 1e-9) return [`${name} = `, num(b.lo)];
  return [num(b.lo), ` ${b.loIn ? "≤" : "<"} ${name} ${b.hiIn ? "≤" : "<"} `, num(b.hi)];
}

/** 고른 하나 — Result Table : The Chosen Split Belt Candidate Table 을 Option Table : The Visit Sequence Table 과 이어 The Belt Line 마다 한 행, 두 범위 표를 붙인다 */
function ChosenBlock({ result, axis, onAxis, arranged, onArrange }: {
  result: MakeResult; axis: boolean; onAxis: () => void; arranged: boolean; onArrange: () => void;
}) {
  const ids = useContext(SeedIdsContext);
  const { input, chosen, amount, cumulative, candidate, amounts } = result;
  const spec = input.spec;
  const cand = candidate!;
  const ties = useMemo(() => tiesOf(amount, cumulative), [amount, cumulative]);
  const cumulativeFrom1 = useMemo(() => amount.map((x) => sumRangeOf(amount, cumulative, 1, x.line)), [amount, cumulative]);
  const record = useMemo(() => lineRecord(cand.lines, amounts), [cand, amounts]);
  const extra = useMemo(() => {
    const vs = [...cumulativeFrom1, ...amount].flatMap((b) => [b.lo, b.hi]);
    return boundInfos(spec, [...vs, ...ties.flatMap((t) => [t.max?.v, t.min?.v]).filter((v): v is number => v !== undefined)]);
  }, [cumulativeFrom1, amount, ties, spec]);
  const num = (v: number) => boundPiece(spec, v, ids);
  const tied = (k: number) => ties.some((t) => k > t.from && k <= t.to);
  const vsOf = (k: number, module: string) => chosen.find((c) => c.beltLine === k && c.module === module)!.visitSequence;
  const btn = (on: boolean) => `ml-2 text-[10px] px-1 rounded border ${on ? "border-sky-500 text-sky-200" : "border-gray-600 text-gray-400 hover:text-gray-100"}`;
  return (
    <NumberBookMore infos={extra}>
      <section className="space-y-1">
        <div className="text-[11px] text-gray-300">
          <span className="font-semibold text-gray-100">Result Table : The Chosen Split Belt Candidate Table</span>
          <span className="text-gray-400">
            {" "}— The Rule 을 다 지키는 것 가운데 Visit Sequence 번호가 작은 값부터 고른 하나(The Goal 이 아직 없다). 행 하나는 고른 The Belt Line 하나의 한 끝이고,
            여기서는 두 끝을 한 행에 모아 Option Table : The Visit Sequence Table 과 이은 머신(벨트가 들르는 차례)을 함께 보인다. 양은 Result Table : The range of Amount Table,
            Cumulative 는 Result Table : The Cumulative Table 에서 온다 — 계획한 양의 범위이고, 게임에서 인서터가 그 안에 나눈다는 보장은 없다.
          </span>
        </div>
        <div className="flex flex-wrap items-center text-[10.5px] text-gray-300">
          <b>{`The Belt Line ${result.beltLineCount} 개`}</b>
          {ties.length > 0 && <span className="ml-1 text-[9.5px] px-1 rounded bg-pink-950 text-pink-300">묶임</span>}
          <button onClick={onAxis} className={btn(axis)}>축</button>
          <button onClick={onArrange} className={btn(arranged)} title="고른 하나를 실제 칸에 지은 모양(도달 가능 영역 배열)">배열 보기</button>
          <button onClick={() => void navigator.clipboard?.writeText(record)} className="ml-2 text-[10px] text-gray-500 hover:text-gray-200" title={record}>줄 기록 복사</button>
        </div>
        <div className="overflow-x-auto">
          <table className="text-[10.5px] border-collapse">
            <thead>
              <tr>
                <th className={th}>Belt Line</th>
                <th className={th}>child — Visit Sequence</th>
                <th className={th}>parent — Visit Sequence</th>
                <th className={`${th} text-green-300`} title="The Belt Line 1 부터 이 The Belt Line 까지의 The Amount">Cumulative</th>
                <th className={th}>The Amount</th>
              </tr>
            </thead>
            <tbody>
              {cand.lines.map((ln) => {
                const k = ln.line;
                return (
                  <tr key={k} className="text-gray-200">
                    <td className={td}>{k}</td>
                    <td className={`${td} whitespace-nowrap`}><span className="text-gray-500">{vsOf(k, input.childModule)} · </span>{orderText(ln.child)}</td>
                    <td className={`${td} whitespace-nowrap`}><span className="text-gray-500">{vsOf(k, input.parentModule)} · </span>{orderText(ln.parent)}</td>
                    <td className={`${td} whitespace-nowrap bg-green-950/20`}><Pieces p={boundPieces(cumulativeFrom1[k - 1], "Cumulative", num)} /></td>
                    <td className={`${td} whitespace-nowrap`}>
                      <Pieces p={boundPieces(amount[k - 1], "양", num)} />
                      {tied(k) && <span className="ml-1 text-[9.5px] px-1 rounded bg-pink-950 text-pink-300">묶임</span>}
                    </td>
                  </tr>
                );
              })}
              {ties.map((t) => {
                const span = t.to - t.from === 1 ? `줄 ${t.to} 의 양` : `줄 ${t.from + 1} ~ ${t.to} 의 양의 합`;
                const cond: Piece[] = [
                  ...(t.min ? [num(t.min.v), t.min.in ? " ≤ " : " < "] : []), `${span}(줄 ${t.to} 까지 − 줄 ${t.from} 까지)`,
                  ...(t.max ? [t.max.in ? " ≤ " : " < ", num(t.max.v)] : []),
                ];
                return (
                  <tr key={`t${t.from}:${t.to}`}>
                    <td className={`${td} text-pink-300 bg-pink-950/40 whitespace-normal`} colSpan={5}>
                      묶임 — <Pieces p={cond} />. Cumulative 칸마다 따로 고르면 어길 수 있다 — 예: 줄 {t.from} 까지 {fmt(t.example.a)} · 줄 {t.to} 까지{" "}
                      {fmt(t.example.b)} 이면 {span}이 {fmt(t.example.b - t.example.a)}.
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="text-[10.5px] text-gray-500">
          child 는 싣는 쪽(자식) · parent 는 받는 쪽(부모)의 머신을 위에서부터 센 번호로, 벨트가 들르는 차례대로 적는다 — [2, 1] 은 머신 2 앞을 먼저 지난다 · [1, 3] 은 머신 2 를 들르지 않는다.
          앞의 수는 그 끝의 Visit Sequence 번호다.
        </div>
      </section>
    </NumberBookMore>
  );
}

/** 축 — 고른 하나를 품목 누적 양의 축에. 줄이 나뉘는 곳은 범위의 가운데 */
function AxisBlock({ name, spec, cand, amounts, onClose }: { name: string; spec: LinkSpec; cand: CandidateRow; amounts: CandidateAmounts; onClose: () => void }) {
  const ids = useContext(SeedIdsContext);
  const infos = useMemo<NumberInfo[]>(() => {
    const pre = `c${cand.id}:`, out: NumberInfo[] = [];
    amounts.cumulative.slice(0, -1).forEach((r, k) => out.push({
      id: `${pre}x:${k + 1}`, name: `줄 ${k + 1} 까지 — ${fmt((r[0] + r[1]) / 2)}`,
      how: `범위 ${fmt(r[0])} ~ ${fmt(r[1])} 의 가운데에 그렸다 — 끝을 넣나 빼나는 Cumulative 칸`, use: "축 — 줄이 나뉘는 곳",
    }));
    amounts.lines.forEach((r, k) => out.push({
      id: `${pre}amt:${k + 1}`, name: `줄 ${k + 1} 의 양`, how: `범위 ${fmt(r[0])} ~ ${fmt(r[1])} — The Amount 칸`, use: "축 — 줄",
    }));
    for (const [key, r] of amounts.machines) {
      const [line, end, machine] = key.split(":");
      out.push({
        id: `${pre}share:${line}:${end}:${machine}`, name: `${end === "parent" ? "부모" : "자식"} ${machine} 이 줄 ${line} 과 주고받는 The Amount`,
        how: `범위 ${fmt(r[0])} ~ ${fmt(r[1])}`, use: "축 — 머신이 The Belt Line 하나와 주고받는 The Amount",
      });
    }
    return out;
  }, [amounts, cand.id]);
  if (!ids) return null;
  return (
    <NumberBookMore infos={infos}>
      <section className="space-y-0.5">
        <div className="text-[11px] text-gray-300">
          <span className="font-semibold text-gray-100">축</span>
          <span className="text-gray-400"> — 고른 하나({name})를 품목 누적 양의 축에. </span>
          <button onClick={onClose} className="text-[10px] text-gray-500 hover:text-gray-200">닫기</button>
        </div>
        <CandidateAxis spec={spec} cand={cand} lines={cand.lines} amounts={amounts} ids={{ parentTotal: ids.parentTotal }} />
      </section>
    </NumberBookMore>
  );
}
