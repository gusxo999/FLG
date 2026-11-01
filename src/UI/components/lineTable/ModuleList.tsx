/**
 * 왼쪽 사이드바의 모듈 목록 — 위저드 설정이 만드는 모듈(레시피 트리의 노드)을 트리 차례로 늘어놓는다.
 * 하나를 누르면 오른쪽 줄 표 창이 그 모듈의 줄 표를 연다. 배치와 상관없이 위저드 설정만으로 나온다.
 */
import { useGameDataStore } from "../../store/gameDataStore";
import { useLineTableStore } from "../../store/lineTableStore";
import { useLineTableModules } from "./useLineTableModules";

export default function ModuleList() {
  const { modules, links, issue, loaded } = useLineTableModules();
  const selected = useLineTableStore((s) => s.moduleKey);
  const select = useLineTableStore((s) => s.select);
  const recipeMap = useGameDataStore((s) => s.recipeMap);

  if (!loaded || issue) {
    return <div className="text-gray-500 text-xs text-center p-4">{issue ?? "게임데이터를 먼저 불러온다"}</div>;
  }
  return (
    <div className="flex-1 overflow-y-auto p-1 space-y-0.5">
      <div className="text-[10px] text-gray-500 px-2 pb-1 leading-snug">
        위저드 설정으로 정해지는 모듈이다(배치 전). 고르면 오른쪽에 그 모듈의 줄 표가 열린다.
      </div>
      {modules.map((m) => {
        const inputs = links.filter((l) => l.parentKey === m.key && !l.fluid).length;
        const name = recipeMap.get(m.recipeName)?.localised_name || m.recipeName;
        const active = selected === m.key;
        return (
          <button
            key={m.key}
            onClick={() => select(active ? null : m.key)}
            className={`w-full flex flex-col items-start px-2 py-1.5 rounded text-xs text-left transition-colors ${
              active ? "bg-orange-700 text-white" : "text-gray-300 hover:bg-gray-700"
            }`}
            style={{ paddingLeft: `${8 + m.depth * 12}px` }}
          >
            <span className="font-medium truncate w-full">{name}</span>
            <span className={`text-[10px] ${active ? "text-orange-100" : "text-gray-400"}`}>
              {m.machineName ?? "머신 미선택"} × {m.machineCount}
              {inputs > 0 && ` · 받는 품목 ${inputs}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
