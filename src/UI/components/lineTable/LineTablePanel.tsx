/**
 * 줄 표 — 위저드의 단계 화면 안에 늘 있다(사용자 2026-11-06 — 옛 위저드 옆 창을 걷고 창 하나로).
 * 위저드 1 단계(레시피) 재료 트리의 *줄 표* 단추로 부모 모듈 하나를 고르면 그 모듈의 줄 표다. 자식 모듈이 하나라도 있는 부모 모듈마다 하나이고
 * (사용자 2026-11-02 · 옛 *관계마다*), 자식 모듈마다 품목 하나를 싣고 이 모듈이 받는다.
 * 지금 셈은 품목 줄마다 따로다 — 위의 품목 단추로 하나를 골라 보인다(2026-11-18 — 품목 둘 이상은 갈라 담기만).
 *
 * **줄 표는 레시피 · 머신 · 벨트가 다 정해져야 선다**(사용자 2026-11-11). 서면 품목 줄 하나를 *경우의 수 식 초안 1* 의 다섯 걸음으로 보인다(2026-12-07) —
 * ② 줄 수 · ③ 원점 · ④ The Rule 마다 지운 경우와 바뀐 식 · ⑤ 끝. 식 정의가 없는 The Rule 과 배열에 넘기는 하나는 미구현이라고 보인다(옛 셈 The State 는 앱에서 뺐다).
 * 화면은 데이터를 읽기만 한다. 위에서 아래로:
 *   준비 상자     셋 가운데 무엇이 아직인가 · 어디서 고르나. 다 정해지면 *줄 표가 섰다* 와 가장 적은 줄 수
 *   값 표         수가 어떻게 만들어졌나 — 줄 표가 서면 기본으로 접는다
 *   멈춘 까닭     셋이 정해졌는데 자식이 모자랄 때만
 *   다섯 걸음     The Rule Table(접음) · ② 줄 수 · ③ 원점 · ④ The Rule 을 차례로 · ⑤ 끝 — 배열에 넘기는 하나가 생기면 고른 하나와 두 범위 표 · 축 · 배열 보기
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
import { LINE_COUNT_RULES } from "../../../autoLayout/lineTable/make/rules";
import { formulaText, formulaValue } from "../../../autoLayout/lineTable/make/formula";
import type { ChosenOne, ItemLinkInput, MakeResult, RuleId, RuleRow } from "../../../autoLayout/lineTable/make/types";
import type { MakeRequest, MakeResponse } from "./make.worker";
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
 * 줄 표가 선 뒤 — 품목 줄 하나를 *경우의 수 식 초안 1* 의 다섯 걸음으로 보인다(2026-12-07 — ① 받은 값은 위의 준비 상자 · 값 표). 셈은 화면 밖(worker)에서 한다.
 *   Parameter Table : The Rule Table   접어 둔다 — The Rule 마다 어느 걸음에서 일하나(② 줄 수 · ④ 식 · ④ 미구현 · 꺼 둠)
 *   ② 줄 수                           받은 값만 읽는 두 The Rule 이 지운 줄 수와 바닥
 *   ③ 원점 · ④ The Rule 을 차례로      식이 있는 걸음마다 지운 경우 · 식 · 값(설명 · 만드는 법은 접는다), 식 정의가 없는 The Rule 은 미구현
 *   ⑤ 끝                              식이 있는 The Rule 까지 남은 경우 하나 · 미구현인 것 — 배열에 넘기는 하나가 생기면 고른 하나 · 축 · 배열 보기
 * 미구현은 미구현으로 보인다 — 옛 셈(The State)의 수로 메우지 않는다(옛 셈은 시험 전용 잣대 autoLayout/lineTable/ruler/).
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
    const req: MakeRequest = { id: 0, input };
    worker.postMessage(req);
    return () => worker.terminate();
  }, [input]);
  const [axis, setAxis] = useState(false);
  const [arr, setArr] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  if (state.kind === "running") return <div className="text-[11px] text-gray-400">셈하는 중 — The Rule 마다 식을 짓는다…</div>;
  if (state.kind === "error") return <div className="rounded border border-red-800/60 bg-red-950/30 text-red-200 px-2 py-1">셈하지 못했다 — {state.error}</div>;
  const r = state.result;
  const one = r.chosen;
  const title = one ? `The Belt Line ${one.beltLineCount} 개` : "";
  return (
    <div className="space-y-3">
      <Fold open={rulesOpen} onToggle={() => setRulesOpen(!rulesOpen)} title="Parameter Table : The Rule Table" note="어느 The Rule 을 몇째로 거나 · 어느 걸음에서 일하나">
        <RuleTableBlock result={r} />
      </Fold>
      <LineCountBlock result={r} />
      <StepsBlock result={r} />
      <EndBlock result={r} />
      {one && (
        <>
          {arr && <ArrangeBlock name={title} spec={spec} cand={one.candidate} amounts={one.amounts} onClose={() => setArr(false)} />}
          {axis && <AxisBlock name={title} spec={spec} cand={one.candidate} amounts={one.amounts} onClose={() => setAxis(false)} />}
          <ChosenBlock input={r.input} one={one} axis={axis} onAxis={() => setAxis(!axis)} arranged={arr} onArrange={() => setArr(!arr)} />
        </>
      )}
    </div>
  );
}

/** 표 머리의 작은 글 — 이름과 행 하나가 무엇인가 */
function TableHead({ name, row }: { name: string; row: string }) {
  return (
    <div className="text-[11px] text-gray-300">
      <span className="font-semibold text-gray-100">{name}</span>
      <span className="text-gray-400"> — {row}</span>
    </div>
  );
}

/** 미구현 표시 — 무엇이 · 왜. 빈 곳을 옛 셈으로 메우지 않고 그대로 보인다 */
function PendingNote({ what, why }: { what: string; why: string }) {
  return (
    <div className="rounded border border-dashed border-amber-600/80 text-amber-200 px-2 py-0.5 text-[10.5px] leading-snug">
      <span className="font-semibold">미구현</span> — {what}. <span className="text-amber-300/80">{why}</span>
    </div>
  );
}

/** The Rule 이 일하는 걸음 */
function whereOf(r: MakeResult, x: RuleRow): string {
  if (!x.enabled) return "꺼 둠 — 켜나는 따로 판단한다";
  if (LINE_COUNT_RULES.includes(x.id)) return "② 줄 수";
  if (r.pendingRules.includes(x.id)) return "④ 미구현 — 식 정의가 아직 없다";
  return "④ 식";
}

function RuleTableBlock({ result }: { result: MakeResult }) {
  return (
    <div className="space-y-1">
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse">
          <thead>
            <tr>{["Apply Order", "Rule", "Reads", "Interim", "걸음"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {result.rules.map((x) => (
              <tr key={x.id} className={x.enabled ? "text-gray-200" : "text-gray-500"}>
                <td className={td}>{x.applyOrder}</td>
                <td className={`${td} whitespace-normal min-w-[18em]`}>{x.rule}</td>
                <td className={`${td} whitespace-nowrap`}>{x.reads}</td>
                <td className={td}>{x.interim ? "예" : "아니오"}</td>
                <td className={`${td} whitespace-nowrap`}>{whereOf(result, x)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-[10.5px] text-gray-400">
        The Interim Rule 은 늘 건다 — 켜고 끄는 단추가 없다. The Small Share Rule 3 은 꺼 두었다.
      </div>
    </div>
  );
}

const big = (v: string) => BigInt(v).toLocaleString("en-US");

/** ② 줄 수 — 받은 값만 읽는 두 The Rule 이 지운 줄 수(①)와 바닥(② 의 가장 작은 수) */
function LineCountBlock({ result }: { result: MakeResult }) {
  const { lines, input } = result;
  const { spec } = input;
  const T = spec.parentCount * spec.parentRate;
  return (
    <section className="space-y-1">
      <TableHead name="② 줄 수" row="받은 값만 읽는 두 The Rule 이 경우를 만들기 전에 줄 수를 거른다" />
      <div className="text-[10.5px] text-gray-200 space-y-0.5">
        {lines.dropped.length > 0 && (
          <div>
            줄 {lines.dropped.join(" · ")} 개의 경우는 모두 지운다 — 나를 수 있는 양 {lines.dropped.map((L) => fmt(L * spec.lineCap)).join(" · ")}/s 가 받는 합 {fmt(T)}/s 보다 적다.
          </div>
        )}
        <div>바닥은 줄 {lines.min} 개다. 여기부터 줄 수를 하나씩 올려 식을 짓고, 식이 있는 The Rule 까지 남은 경우가 처음 생기는 수에서 멈춘다.</div>
        {lines.tried.map((t) => (
          <div key={t.L} className="text-gray-400">
            줄 {t.L} 개 — 걸음마다 남은 경우: {t.values.map(big).join(" → ")}
          </div>
        ))}
      </div>
    </section>
  );
}

/** ③ 원점 · ④ The Rule 을 차례로 — 식이 있는 걸음마다 지운 경우 · 식 · 값, 식 정의가 없는 The Rule 은 미구현 */
function StepsBlock({ result }: { result: MakeResult }) {
  const { steps, rules, lines, pendingRules } = result;
  const ruleOf = (id: RuleId) => rules.find((x) => x.id === id)!;
  return (
    <section className="space-y-1.5">
      <TableHead name={`③ 원점 · ④ The Rule 을 차례로 — 줄 ${lines.at} 개`} row="걸음마다 지운 경우와 바뀐 식" />
      {steps.map((s, i) => (
        <div key={i} className="border-l-2 border-gray-700 pl-2 space-y-0.5 text-[10.5px]">
          <div className="text-gray-100 font-semibold">
            {s.rule ? <><span className="text-gray-500">{ruleOf(s.rule).applyOrder}. </span>{ruleOf(s.rule).rule}</> : "③ 원점 — 아무 The Rule 도 걸지 않은 경우의 공간"}
          </div>
          {s.removed && (
            <div className="text-gray-300">
              지운 경우: {s.removed.text}{s.removed.example && <span className="text-gray-400"> — 보기: {s.removed.example}</span>}
            </div>
          )}
          {s.regrouped && <div className="text-gray-400 font-mono break-all">다시 묶으면 {formulaText(s.regrouped)}</div>}
          <div className="text-gray-200 font-mono break-all">{formulaText(s.formula)} = {formulaValue(s.formula).toLocaleString("en-US")}</div>
          <details className="text-gray-400">
            <summary className="cursor-pointer hover:text-gray-200">설명 · 만드는 법(임시용어)</summary>
            <div className="mt-0.5 space-y-0.5">
              <div>{s.text}</div>
              <div>만드는 법: {s.making.text}</div>
            </div>
          </details>
        </div>
      ))}
      {pendingRules.map((id) => (
        <PendingNote key={id} what={`${ruleOf(id).applyOrder}. ${ruleOf(id).rule}`} why="식 정의가 아직 없다 — 이 The Rule 이 지우는 경우를 모른다" />
      ))}
    </section>
  );
}

/** ⑤ 끝 — 식이 있는 The Rule 까지 남은 경우 하나와 미구현인 것 */
function EndBlock({ result }: { result: MakeResult }) {
  const { steps, made, pending } = result;
  const last = steps[steps.length - 1];
  return (
    <section className="space-y-1">
      <TableHead name="⑤ 끝" row="남은 경우와 배열에 넘기는 하나" />
      {last && made && (
        <div className="text-[10.5px] text-gray-200 space-y-0.5">
          <div>
            식이 있는 The Rule 까지 남은 경우는 {formulaValue(last.formula).toLocaleString("en-US")} 개다. 그 가운데 번호 0 을 만든 것(뒤의 The Rule 은 아직 걸지 않았다):
          </div>
          {made.map((l, k) => (
            <div key={k} className="font-mono text-gray-300">줄 {k + 1} — child {orderText(l.child)} · parent {orderText(l.parent)}</div>
          ))}
        </div>
      )}
      {pending.map((p) => <PendingNote key={p.what} what={p.what} why={p.why} />)}
    </section>
  );
}

/** 부등식 하나의 칸 — `lo < 이름 ≤ hi` · 하나로 정해졌으면 `이름 = v` */
function boundPieces(b: Bound, name: string, num: (v: number) => Piece): Piece[] {
  if (Math.abs(b.hi - b.lo) < 1e-9) return [`${name} = `, num(b.lo)];
  return [num(b.lo), ` ${b.loIn ? "≤" : "<"} ${name} ${b.hiIn ? "≤" : "<"} `, num(b.hi)];
}

/** 고른 하나 — Result Table : The Chosen Split Belt Candidate Table 을 Option Table : The Visit Sequence Table 과 이어 The Belt Line 마다 한 행, 두 범위 표를 붙인다 */
function ChosenBlock({ input, one, axis, onAxis, arranged, onArrange }: {
  input: ItemLinkInput; one: ChosenOne; axis: boolean; onAxis: () => void; arranged: boolean; onArrange: () => void;
}) {
  const ids = useContext(SeedIdsContext);
  const { chosen, amount, cumulative, candidate: cand, amounts } = one;
  const spec = input.spec;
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
          <b>{`The Belt Line ${one.beltLineCount} 개`}</b>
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
