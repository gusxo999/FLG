/**
 * 줄 표 — 위저드의 단계 화면 안에 늘 있다(사용자 2026-11-06 — 옛 위저드 옆 창을 걷고 창 하나로).
 * 위저드 1 단계(레시피) 재료 트리의 *줄 표* 단추로 부모 모듈 하나를 고르면 그 모듈의 줄 표다. 자식 모듈이 하나라도 있는 부모 모듈마다 하나이고
 * (사용자 2026-11-02 · 옛 *관계마다*), 자식 모듈마다 품목 하나를 싣고 이 모듈이 받는다.
 * 지금 셈은 품목마다 따로다 — 위의 품목 단추로 하나를 골라 보인다. 같은 면을 나눠 쓰는 품목들을 함께 보는 셈(조합)은 아직 없다.
 *
 * **줄 표는 레시피 · 머신 · 벨트가 다 정해져야 선다**(사용자 2026-11-11 — *셋 중 하나라도 정해지지 않은 시점의 표는 볼 만한 결과가 없다*).
 * 서면 데이터 표 둘이 선다 — split belt 후보 목록(줄을 짓는 데 꼭 필요한 정보 · 흐름 2 의 SQL 이 FROM 으로 부르는 표 · 배열이 그대로 받는다)과
 * 추가정보표 1(받는 머신을 다 돌리는지 따지는 데 꼭 필요한 정보 — 양의 범위). 행은 split belt 후보 하나씩이고 이름으로 짝짓는다(사용자 2026-11-12).
 * 요구는 그 위에 SQL 의 줄로 더한다. 줄 표는 두 표를 짝지어 사람이 보는 화면이다 — split belt 후보마다 줄을 한 행씩 펼치고, 묶고, 셈한 칸을 함께 보인다.
 * 화면은 데이터를 읽기만 한다. 위에서 아래로:
 *   준비 상자     셋 가운데 무엇이 아직인가 · 어디서 고르나. 다 정해지면 *줄 표가 섰다* 와 가장 적은 줄 수
 *   값 표         수가 어떻게 만들어졌나 — 줄 표가 서면 기본으로 접는다
 *   멈춘 까닭     셋이 정해졌는데 자식이 모자랄 때만
 *   묶는 값       줄 수 · From-To · 걸친 머신 수 — 누른 차례가 묶는 차례([groupItems]). 저장해 둔다
 *   축            split belt 후보의 머리를 누르면
 *   배열 보기     split belt 후보 머리의 *배열 보기* — 그 split belt 후보를 실제 칸에 지은 모양(도달 가능 영역 배열 Step 1 · 임시 · [ArrangeBlock])
 *   줄 표         행 하나가 split belt 후보 하나의 줄 하나 — 머리 줄이 칸이 어느 표에서 오나를 적는다: split belt 후보 목록(줄 · From · To — 벨트가 지나는
 *                 차례 `2 to 1`) · 추가정보표 1(Cumulative · 양의 부등식 · 묶임) · 셈한 칸(작은 몫 · 머리의 걸친 머신 수 · 정의 없음).
 *                 줄 수는 가장 적은 줄 수만 셈하고, 다음 줄 수는 누를 때 셈한다(담는 한도를 넘으면 알린다)
 *   SQL          접어 둔다
 * 옛 요구사항들 · 날 표 정의 · 줄 수의 내력 · 요구 끄기 · 빠진 후보 접힘 · 표들(줄 표를 만든 표)은 걷었다 — 날 표를 정하던 넷은 너무 당연하고(사용자 2026-11-11),
 * 걸던 나머지 요구는 보류해 문서에만 있다.
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useLineTableStore } from "../../store/lineTableStore";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useSettingsStore } from "../../store/settingsStore";
import { useLineTableModules } from "./useLineTableModules";
import type { LineLink, LineModule } from "../../../autoLayout/lineTable/gamedata/modules";
import { amountsOf, extraInfo1Of, fmt, listCandidates, MAX_KEPT_ROWS, smallsOf } from "../../../autoLayout/lineTable/query";
import { lineRecord, orderText, smallsText, undefinedSmalls } from "../../../autoLayout/lineTable/record";
import { baseOf, type BaseState, type LinkValues, type Missing } from "../../../autoLayout/lineTable/base";
import {
  DEFAULT_GROUPS, effectiveKeys, GROUP_KEYS, GROUP_NAME, groupItems, itemsOf, type CandidateItem, type GroupKey, type GroupNode,
} from "../../../autoLayout/lineTable/group";
import type { Bound, CandidateList, LinkSpec, NumberInfo, Piece, ValueRow } from "../../../autoLayout/lineTable/types";
import { boundInfos, boundNumbers, boundPiece, DERIVED, type SeedIds } from "../../../autoLayout/lineTable/values";
import { sqlOf } from "../../../autoLayout/lineTable/sql";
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

/** 묶음 하나에 처음 보이는 수 — 넘으면 *모두 보기* */
const SHOW_CHILDREN = 40;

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
          {base.kind === "ready" && <ReadyBody key={specKey(base.spec)} spec={base.spec} minLines={base.minLines} />}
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
          {base.minLines > 1 ? " — 이보다 적은 줄로는 줄 상한을 넘는다" : " — 줄 하나로 다 나른다"}. 줄 수는 여기부터 끝없이 있고, 줄 수마다 펼쳐 셈한다 —
          펼친 줄 수에 split belt 후보가 없을 수도 있다(걸친 머신을 작은 몫을 주고받는 줄의 하류 끝에 두는 차례가 없을 때).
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
 * 줄 표가 선 뒤 — 묶는 값 · 축 · 줄 표 · SQL. 줄 수는 가장 적은 줄 수만 셈하고, 다음 줄 수는 누를 때 셈한다(사용자 2026-11-11).
 * 셈한 줄 수는 이 창이 살아 있는 동안 기억한다(값이 바뀌면 `key` 로 새로).
 */
function ReadyBody({ spec, minLines }: { spec: LinkSpec; minLines: number }) {
  const groups = useSettingsStore((s) => s.lineTableGroups);
  const setGroups = useSettingsStore((s) => s.setLineTableGroups);
  const [upTo, setUpTo] = useState(minLines);
  const results = useMemo(() => {
    const out: CandidateList[] = [];
    for (let L = minLines; L <= upTo; L++) out.push(listCandidates(spec, L));
    return out;
  }, [spec, minLines, upTo]);
  const items = useMemo(() => results.flatMap(itemsOf), [results]);
  const [sel, setSel] = useState<string | null>(null);
  const selItem = items.find((it) => it.name === sel) ?? null;
  const [arr, setArr] = useState<string | null>(null);
  const arrItem = items.find((it) => it.name === arr) ?? null;
  const [sqlOpen, setSqlOpen] = useState(false);
  const next = () => setUpTo((u) => u + 1);
  return (
    <div className="space-y-3">
      <GroupPicker groups={groups} onChange={setGroups} />
      {arrItem && <ArrangeBlock item={arrItem} onClose={() => setArr(null)} />}
      {selItem && <AxisBlock item={selItem} onClose={() => setSel(null)} />}
      <LineTable
        items={items} results={results} groups={groups} minLines={minLines} upTo={upTo} onNext={next}
        sel={sel} onSel={(name) => setSel(name === sel ? null : name)} arr={arr} onArrange={(name) => setArr(name === arr ? null : name)}
      />
      <Fold open={sqlOpen} onToggle={() => setSqlOpen(!sqlOpen)} title="SQL" note="이 줄 표를 낸 쿼리">
        <SqlBlock groups={groups} />
      </Fold>
    </div>
  );
}

/**
 * 묶는 값 — 누른 차례가 묶는 차례(사용자 2026-11-10 *사용자가 직접 고르게* · 초안 4). 먼저 누른 값이 바깥 묶음이다.
 * From-To 를 고르면 그 뒤에는 줄 수 · 걸친 머신 수를 못 고른다 — From-To 가 같으면 둘도 같다([effectiveKeys]).
 */
function GroupPicker({ groups, onChange }: { groups: GroupKey[]; onChange: (g: GroupKey[]) => void }) {
  const seq = effectiveKeys(groups);
  const hasFT = seq.includes("ft");
  const toggle = (k: GroupKey) => onChange(seq.includes(k) ? seq.filter((x) => x !== k) : [...seq, k]);
  const btn = "text-[10.5px] px-1.5 py-0.5 rounded border";
  return (
    <section className="rounded border border-gray-700 px-2 py-1.5 space-y-1">
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-[11px] font-semibold text-gray-100 mr-1">묶는 값 — 누른 차례가 묶는 차례</span>
        {GROUP_KEYS.map((k) => {
          const at = seq.indexOf(k);
          const disabled = at < 0 && hasFT && k !== "ft";
          return (
            <button
              key={k}
              disabled={disabled}
              onClick={() => toggle(k)}
              title={disabled ? "From-To 가 같으면 줄 수 · 걸친 머신 수도 같다 — From-To 안에서는 더 가르지 않는다" : undefined}
              className={`${btn} ${at >= 0 ? "bg-orange-700 border-orange-500 text-white" : disabled ? "border-gray-800 text-gray-600 cursor-not-allowed" : "border-gray-600 text-gray-300 hover:bg-gray-800"}`}
            >
              {at >= 0 ? `${at + 1} ` : ""}{GROUP_NAME[k]}
            </button>
          );
        })}
        <button onClick={() => onChange([])} className={`${btn} border-gray-600 text-gray-400 hover:text-gray-200`}>모두 풀기</button>
        <button onClick={() => onChange([...DEFAULT_GROUPS])} className={`${btn} border-gray-600 text-gray-400 hover:text-gray-200`}>기본(줄 수 → From-To)</button>
      </div>
      <div className="text-[10.5px] text-gray-400">
        {seq.length > 0 ? `묶는 차례: ${seq.map((k) => GROUP_NAME[k]).join(" → ")} → split belt 후보` : "묶지 않았다 — split belt 후보가 차례대로 늘어선다"}
        {" · "}묶음은 담는 모양일 뿐 후보를 지우거나 하나로 세지 않는다.
      </div>
    </section>
  );
}

/** 줄 표 — 고른 값의 묶음 · split belt 후보. 셈하지 않은 줄 수는 끝에 *셈하기* 로 */
function LineTable({ items, results, groups, minLines, upTo, onNext, sel, onSel, arr, onArrange }: {
  items: CandidateItem[]; results: CandidateList[]; groups: GroupKey[]; minLines: number; upTo: number; onNext: () => void;
  sel: string | null; onSel: (name: string) => void; arr: string | null; onArrange: (name: string) => void;
}) {
  const keys = effectiveKeys(groups);
  const nodes = useMemo(() => groupItems(items, keys), [items, keys.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [all, setAll] = useState<Set<string>>(() => new Set());
  const flip = (set: Set<string>, p: string) => { const n = new Set(set); if (n.has(p)) n.delete(p); else n.add(p); return n; };
  const truncated = results.filter((r) => r.keptTruncated).map((r) => r.lineCount);
  /** split belt 후보가 없는 줄 수 — 묶음에 안 나타나 따로 알린다 */
  const empty = results.filter((r) => r.keptCount === 0).map((r) => r.lineCount);
  const pad = (d: number) => ({ paddingLeft: 6 + d * 14 });

  /** 묶음 안 첫 split belt 후보의 줄 수 — 줄 수 묶음이 담는 한도에서 멈췄나를 본다 */
  const firstL = (n: GroupNode): number => (n.kind === "candidate" ? n.item.L : firstL(n.children[0]));
  /** 묶음과 split belt 후보를 tbody 하나씩 나란히 — tbody 는 겹칠 수 없어 묶음의 안쪽도 뒤에 잇는다 */
  const render = (list: GroupNode[], d: number, parentPath: string): ReactNode[] => {
    const shown = all.has(parentPath) ? list : list.slice(0, SHOW_CHILDREN);
    const out: ReactNode[] = [];
    for (const n of shown) {
      if (n.kind === "candidate") {
        out.push(
          <CandidateBody key={n.path} item={n.item} depth={d} selected={sel === n.item.name} onSel={() => onSel(n.item.name)}
            arranged={arr === n.item.name} onArrange={() => onArrange(n.item.name)} />,
        );
        continue;
      }
      const isClosed = closed.has(n.path);
      const stopped = n.key === "L" && results.find((r) => r.lineCount === firstL(n))?.keptTruncated;
      out.push(
        <tbody key={n.path}>
          <tr
            onClick={() => setClosed((c) => flip(c, n.path))}
            title={n.title}
            className={`cursor-pointer ${d === 0 ? "bg-gray-800" : "bg-gray-800/50"} hover:bg-gray-700/60`}
          >
            <td className={`${td} w-3 text-center text-gray-500`}>{isClosed ? "▸" : "▾"}</td>
            <td className={`${td} font-semibold text-gray-100`} colSpan={6} style={pad(d)}>
              {n.label} <span className="font-normal text-gray-400">— split belt 후보 {n.count}</span>
              {stopped && <span className="font-normal text-amber-300"> · 담는 한도 {MAX_KEPT_ROWS} 에서 멈췄다 — 뒤의 것은 담지 않았다</span>}
            </td>
          </tr>
        </tbody>,
      );
      if (!isClosed) out.push(...render(n.children, d + 1, n.path));
    }
    if (list.length > shown.length) {
      out.push(
        <tbody key={`${parentPath}/more`}>
          <tr><td className={td} /><td className={td} colSpan={6} style={pad(d)}>
            <button onClick={() => setAll((a) => flip(a, parentPath))} className="text-[10px] text-gray-500 hover:text-gray-200">
              앞의 {SHOW_CHILDREN} 개만 보인다 — 모두 보기({list.length})
            </button>
          </td></tr>
        </tbody>,
      );
    }
    return out;
  };

  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">줄 표</span>
        <span className="text-gray-400">
          {" "}— split belt 후보마다 줄을 한 행씩 펼쳤다. 칸은 두 표에서 온다 — From · To 는 <b className="text-gray-200">split belt 후보 목록</b>(줄을 짓는 데
          꼭 필요한 정보 · 배열이 그대로 받는다), Cumulative · 양 · 묶임은 <b className="text-gray-200">추가정보표 1</b>(받는 머신을 다 돌리는지 따지는 데 꼭 필요한 정보)이고,
          두 표의 행은 split belt 후보 이름으로 짝짓는다. 양은 계획한 양의 범위다 — 범위가 있어도 게임에서 인서터가 그 안에 나눈다는 보장은 없다.
          From 은 싣는 쪽(자식) · To 는 받는 쪽(부모)의 머신을 위에서부터 센 번호로, 벨트가 지나는 차례대로 적는다 — <b className="text-gray-200">2 to 1</b> 은
          벨트가 머신 2 앞을 먼저, 1 앞을 나중에 지난다는 뜻이고 마지막 머신이 그쪽의 하류 끝이다. 두 줄에 나오는 머신이 걸친 머신이다.
          Cumulative · 양은 부등식으로 — 끝을 넣나(≤) 빼나(&lt;)까지. 작은 몫은 차례와 양에서 셈한 칸이다 — 걸친 머신이 이 줄에 반보다 적게 주고받는다.
          split belt 후보의 머리를 누르면 축에 그린다. From-To 묶음(맡는 머신이 같고 차례만 다를 수 있다)의 머리에 마우스를 올리면 줄마다 맡는 머신이 보인다.
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse">
          <thead>
            <tr>
              <th className={th} />
              <th className={`${th} text-center`} colSpan={3}>split belt 후보 목록</th>
              <th className={`${th} text-center`} colSpan={2}>추가정보표 1</th>
              <th className={`${th} text-center text-gray-400`}>셈한 칸</th>
            </tr>
            <tr>
              <th className={th} />
              {["줄", "From", "To"].map((h) => <th key={h} className={th}>{h}</th>)}
              <th className={`${th} text-green-300`} title="줄 1 부터 이 줄까지의 양">Cumulative</th>
              <th className={th}>양</th>
              <th className={`${th} text-gray-400`} title="From · To 의 차례(split belt 후보 목록)와 양의 범위(추가정보표 1)를 함께 읽어 셈한다 — 두 표의 칸이 아니다">작은 몫</th>
            </tr>
          </thead>
          {render(nodes, 0, "r")}
          {empty.length > 0 && (
            <tbody>
              <tr className="text-amber-300">
                <td className={td} />
                <td className={td} colSpan={6} style={pad(0)}>
                  줄 수 {empty.join(", ")} 에는 split belt 후보가 없다 — 줄 상한 · 받는 합 · 머신 칸만이면 서지만, 걸친 머신을 작은 몫을 주고받는 줄의 하류 끝에
                  두는 차례가 없다.
                </td>
              </tr>
            </tbody>
          )}
          <tbody>
            <tr className="text-gray-400">
              <td className={td} />
              <td className={td} colSpan={6} style={pad(0)}>
                <button onClick={onNext} className="text-[10.5px] px-1.5 rounded border border-gray-600 text-gray-300 hover:bg-gray-800">
                  줄 수 {upTo + 1} 도 셈하기
                </button>
                <span className="ml-1.5">
                  셈한 줄 수 {minLines === upTo ? minLines : `${minLines} ~ ${upTo}`} · 줄 수는 끝없이 있다 — 누를 때 그 줄 수를 셈한다
                  {truncated.length > 0 && <span className="text-amber-300"> · 줄 수 {truncated.join(", ")} 은 담는 한도 {MAX_KEPT_ROWS} 에서 멈췄다</span>}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** 부등식 하나의 칸 — `lo < 이름 ≤ hi` · 하나로 정해졌으면 `이름 = v` */
function boundPieces(b: Bound, name: string, num: (v: number) => Piece): Piece[] {
  if (Math.abs(b.hi - b.lo) < 1e-9) return [`${name} = `, num(b.lo)];
  return [num(b.lo), ` ${b.loIn ? "≤" : "<"} ${name} ${b.hiIn ? "≤" : "<"} `, num(b.hi)];
}

/** split belt 후보 하나 — 머리 줄 · 줄마다 행 · 묶임. split belt 후보 목록의 행과 짝인 추가정보표 1 의 행은 펼칠 때 셈한다([extraInfo1Of]) */
function CandidateBody({ item, depth, selected, onSel, arranged, onArrange }: {
  item: CandidateItem; depth: number; selected: boolean; onSel: () => void; arranged: boolean; onArrange: () => void;
}) {
  const ids = useContext(SeedIdsContext);
  const { res, cand, lines } = item;
  const bounds = useMemo(() => extraInfo1Of(res.spec, cand), [res.spec, cand]);
  const amounts = useMemo(() => amountsOf(res.spec, cand), [res.spec, cand]);
  const record = useMemo(() => lineRecord(lines, amounts), [lines, amounts]);
  const shares = useMemo(() => smallsOf(res.spec, cand), [res.spec, cand]);
  // 미리 올리지 못한 끝 수 — 이 후보가 더한다
  const extra = useMemo(() => {
    const vs = [...bounds.cumulative, ...bounds.lines].flatMap((b) => [b.lo, b.hi]);
    return boundInfos(res.spec, [...vs, ...bounds.ties.flatMap((t) => [t.max?.v, t.min?.v]).filter((v): v is number => v !== undefined)]);
  }, [bounds, res.spec]);
  const num = (v: number) => boundPiece(res.spec, v, ids);
  const tied = (k: number) => bounds.ties.some((t) => k > t.from && k <= t.to);
  const undef = lines.flatMap((ln) => undefinedSmalls(cand, ln.line));
  const pad = { paddingLeft: 6 + depth * 14 };
  return (
    <NumberBookMore infos={extra}>
      <tbody className="border-t-2 border-gray-600">
        <tr onClick={onSel} className={`cursor-pointer ${selected ? "bg-amber-900/40 text-white" : "bg-gray-900 text-gray-200 hover:bg-gray-800"}`}>
          <td className={td} />
          <td className={td} colSpan={6} style={pad}>
            <b>split belt 후보 {item.name}</b>
            <span className="text-gray-400"> · 걸친 머신 {item.straddles}</span>
            {bounds.ties.length > 0 && <span className="ml-1 text-[9.5px] px-1 rounded bg-pink-950 text-pink-300">묶임</span>}
            {undef.length > 0 && <span className="ml-1 text-[9.5px] px-1 rounded bg-yellow-950 text-yellow-200">정의 없음</span>}
            <span className="text-gray-500"> — {selected ? "축에 그렸다" : "누르면 축"}</span>
            <button
              onClick={(e) => { e.stopPropagation(); onArrange(); }}
              className={`ml-2 text-[10px] px-1 rounded border ${arranged ? "border-sky-500 text-sky-200" : "border-gray-600 text-gray-400 hover:text-gray-100"}`}
              title="이 split belt 후보를 실제 칸에 지은 모양을 줄 표 위에 보인다(도달 가능 영역 배열)"
            >
              배열 보기
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); void navigator.clipboard?.writeText(record); }}
              className="ml-2 text-[10px] text-gray-500 hover:text-gray-200"
              title={record}
            >
              줄 기록 복사
            </button>
          </td>
        </tr>
        {lines.map((ln) => {
          const k = ln.line;
          const u = undefinedSmalls(cand, k);
          return (
            <tr key={k} className="text-gray-200">
              <td className={td} />
              <td className={td} style={pad}>{k}</td>
              <td className={`${td} whitespace-nowrap`}>{orderText(ln.from)}</td>
              <td className={`${td} whitespace-nowrap`}>{orderText(ln.to)}</td>
              <td className={`${td} whitespace-nowrap bg-green-950/20`}><Pieces p={boundPieces(bounds.cumulative[k - 1], "Cumulative", num)} /></td>
              <td className={`${td} whitespace-nowrap`}>
                <Pieces p={boundPieces(bounds.lines[k - 1], "양", num)} />
                {tied(k) && <span className="ml-1 text-[9.5px] px-1 rounded bg-pink-950 text-pink-300">묶임</span>}
              </td>
              <td className={`${td} whitespace-nowrap text-gray-400`}>
                {smallsText(shares, k)}
                {u.length > 0 && (
                  <span className="ml-1 text-[9.5px] px-1 rounded bg-yellow-950 text-yellow-200" title={`${u.join(" · ")} — 줄 셋 이상과 주고받아 작은 몫이 정의되지 않는다`}>
                    {u.join(" · ")} 정의 없음
                  </span>
                )}
              </td>
            </tr>
          );
        })}
        {bounds.ties.map((t) => {
          const span = t.to - t.from === 1 ? `줄 ${t.to} 의 양` : `줄 ${t.from + 1} ~ ${t.to} 의 양의 합`;
          const cond: Piece[] = [
            ...(t.min ? [num(t.min.v), t.min.in ? " ≤ " : " < "] : []), `${span}(줄 ${t.to} 까지 − 줄 ${t.from} 까지)`,
            ...(t.max ? [t.max.in ? " ≤ " : " < ", num(t.max.v)] : []),
          ];
          return (
            <tr key={`t${t.from}:${t.to}`}>
              <td className={td} />
              <td className={`${td} text-pink-300 bg-pink-950/40 whitespace-normal`} colSpan={6} style={pad}>
                묶임 — <Pieces p={cond} />. Cumulative 칸마다 따로 고르면 어길 수 있다 — 예: 줄 {t.from} 까지 {fmt(t.example.a)} · 줄 {t.to} 까지{" "}
                {fmt(t.example.b)} 이면 {span}이 {fmt(t.example.b - t.example.a)}.
              </td>
            </tr>
          );
        })}
      </tbody>
    </NumberBookMore>
  );
}

/** 축 — 줄 표에서 누른 split belt 후보 하나를 품목 누적 양의 축에. 줄이 나뉘는 곳은 범위의 가운데 */
function AxisBlock({ item, onClose }: { item: CandidateItem; onClose: () => void }) {
  const ids = useContext(SeedIdsContext);
  const { res, cand, lines } = item;
  const amounts = useMemo(() => amountsOf(res.spec, cand), [res.spec, cand]);
  const infos = useMemo<NumberInfo[]>(() => {
    const pre = `c${cand.id}:`, out: NumberInfo[] = [];
    amounts.cumulative.slice(0, -1).forEach((r, k) => out.push({
      id: `${pre}x:${k + 1}`, name: `줄 ${k + 1} 까지 — ${fmt((r[0] + r[1]) / 2)}`,
      how: `범위 ${fmt(r[0])} ~ ${fmt(r[1])} 의 가운데에 그렸다 — 끝을 넣나 빼나는 줄 표의 Cumulative 칸`, use: "축 — 줄이 나뉘는 곳",
    }));
    amounts.lines.forEach((r, k) => out.push({
      id: `${pre}amt:${k + 1}`, name: `줄 ${k + 1} 의 양`, how: `범위 ${fmt(r[0])} ~ ${fmt(r[1])} — 줄 표의 양 칸`, use: "축 — 줄",
    }));
    for (const [key, r] of amounts.machines) {
      const [line, end, machine] = key.split(":");
      out.push({
        id: `${pre}share:${line}:${end}:${machine}`, name: `${end === "parent" ? "부모" : "자식"} ${machine} 이 줄 ${line} 과 주고받는 몫`,
        how: `범위 ${fmt(r[0])} ~ ${fmt(r[1])}`, use: "축 — 걸친 머신의 몫",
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
          <span className="text-gray-400"> — split belt 후보 {item.name} 을 품목 누적 양의 축에. 줄 표에서 다른 split belt 후보를 누르면 그것을 그린다. </span>
          <button onClick={onClose} className="text-[10px] text-gray-500 hover:text-gray-200">닫기</button>
        </div>
        <CandidateAxis spec={res.spec} cand={cand} lines={lines} amounts={amounts} ids={{ parentTotal: ids.parentTotal }} />
      </section>
    </NumberBookMore>
  );
}

/**
 * SQL — 줄 표를 낸 쿼리([sqlOf]). FROM split belt 후보 목록 JOIN 추가정보표 1 이고(사용자 2026-11-12 — 표 둘 · 이름), 요구를 넣으면 그 위에 WHERE(지킬 것) · ORDER BY(목표) 줄이 붙는다.
 */
function SqlBlock({ groups }: { groups: GroupKey[] }) {
  const parts = useMemo(() => sqlOf(groups), [groups]);
  return (
    <div className="space-y-1">
      <div className="text-[10.5px] text-gray-400">
        FROM 은 split belt 후보 목록이다 — 행 하나가 split belt 후보 하나이고, 칸은 줄을 짓는 데 꼭 필요한 정보(줄 수 · 줄마다 From · To 의 머신과 벨트가 지나는 차례)뿐이다.
        양의 범위는 추가정보표 1 에 있어 같은 split belt 후보끼리 짝지어(JOIN) 붙인다.
        레시피 · 머신 · 벨트를 고른 데서 서고, 머신 칸 · 받는 합 · 줄 상한을 지키고 걸친 머신을 작은 몫을 주고받는 줄의 하류 끝에 두는 split belt 후보를 다 담는다.
        요구를 넣으면 이 아래에 WHERE(지킬 것 — split belt 후보를 통째로 지우거나 양의 부등식을 좁힌다) · ORDER BY(목표 — 차례를 매긴다) 줄이 붙는다. 지금 넣은 요구는 없다.
        줄 표는 그 결과의 split belt 후보마다 줄을 한 행씩 펼친 화면이다. 돌리는 쿼리가 아니라 셈을 SQL 의 꼴로 적은 것이다.
      </div>
      <div className="rounded border border-gray-700 bg-gray-950/60 px-1.5 py-1 text-[10.5px] leading-relaxed space-y-0.5">
        {parts.map((p, i) => (
          <div key={i} className="flex items-baseline gap-1.5">
            <span className={`w-[6.6em] shrink-0 text-right font-mono whitespace-nowrap ${p.clause === "보이기" ? "text-gray-500" : "text-sky-400"}`}>{p.keyword}</span>
            <span className={`min-w-0 flex-1 ${p.clause === "보이기" ? "text-gray-500" : "text-gray-200"}`}><Pieces p={p.text} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}
