/**
 * 찍기 — 지은 꼴(`Built`)을 놓기 파일로(CLI `place` 가 읽는 꼴 — `cli/commands/place.ts` 머리). 고르는 것이 없다.
 *
 * 시험 키트(`놓기/kit.json` — 3×3 머신 · 벨트 30/s · 인서터)에 레시피 둘을 더한다 — 자식은 한 대가 1 초에 p 개, 부모는 한 대가 1 초에 d 개.
 * 양이 정수가 아니면 제작 시간을 늘려 정수로 만든다(2.5/s → 2 초에 5 개). 자식은 왼쪽 무한 상자에서 재료를 받고, 부모가 낸 것은 오른쪽 무한 상자가 버린다.
 * 인서터의 `dir` 은 집는 쪽(`W`)이다 — 자식 쪽은 머신에서 집어 벨트에 놓고, 부모 쪽은 벨트에서 집어 머신에 넣는다.
 */
import type { LinkSpec } from "../types";
import type { Built } from "./types";

/** 놓기 파일의 한 칸 — `layoutLink/codec` 의 Placement 와 같은 꼴(이 폴더는 화면 · 코덱을 부르지 않아 꼴만 맞춘다) */
export interface PlaceEntry { x: number; y: number; name: string; dir?: "N" | "E" | "S" | "W"; recipe?: string; supply?: string[]; sink?: boolean }
export interface PlaceLabel { x: number; y: number; text: string }
export interface PlaceFile {
  title: string;
  prototypes: string;
  recipes: object[];
  inserterOverrides: Record<string, { throughput: number }>;
  place: PlaceEntry[];
  labels: PlaceLabel[];
}

export const RECIPE = { child: "배열-자식", parent: "배열-부모", item: "배열-품목" } as const;

/** 1 초에 rate 개 — 제작 한 번의 양과 시간(정수 양) */
export function craftOf(rate: number): { amount: number; seconds: number } {
  for (let k = 1; k <= 1000; k++) if (Math.abs(rate * k - Math.round(rate * k)) < 1e-9) return { amount: Math.round(rate * k), seconds: k };
  return { amount: rate, seconds: 1 };
}

export function placeFileOf(spec: LinkSpec, built: Built, title: string, prototypes = "kit.json"): PlaceFile {
  const c = craftOf(spec.childRate), p = craftOf(spec.parentRate);
  const recipes = [
    { id: 411, name: RECIPE.child, localised_name: RECIPE.child, category: "test", energy_required: c.seconds, enabled: true,
      ingredients: [{ name: "plate", amount: 1, type: "item" }], products: [{ name: RECIPE.item, amount: c.amount, type: "item" }] },
    { id: 412, name: RECIPE.parent, localised_name: RECIPE.parent, category: "test", energy_required: p.seconds, enabled: true,
      ingredients: [{ name: RECIPE.item, amount: p.amount, type: "item" }], products: [{ name: "배열-완", amount: 1, type: "item" }] },
  ];
  const { columns: k } = built;
  const place: PlaceEntry[] = [];
  const labels: PlaceLabel[] = [];
  for (const m of built.machines) {
    if (m.side === "child") {
      place.push({ x: m.x, y: m.y, name: "plant", recipe: RECIPE.child },
        { x: k.childArmIn, y: m.y + 1, name: "inserter", dir: "W" }, { x: k.childChest, y: m.y + 1, name: "infinity-chest", supply: ["plate"] });
      labels.push({ x: m.x + 1, y: m.y + 1, text: `자식 ${m.machine} · ${spec.childRate}/s` });
    } else {
      place.push({ x: m.x, y: m.y, name: "plant", recipe: RECIPE.parent },
        { x: k.parentArmOut, y: m.y + 1, name: "inserter", dir: "W" }, { x: k.parentChest, y: m.y + 1, name: "infinity-chest", sink: true });
      labels.push({ x: m.x + 1, y: m.y + 1, text: `부모 ${m.machine} · ${spec.parentRate}/s` });
    }
  }
  for (const a of built.arms) place.push({ x: a.x, y: a.y, name: "inserter", dir: "W" });
  for (const b of built.belts) place.push({ x: b.x, y: b.y, name: "belt", dir: b.dir });
  for (const s of built.lines) labels.push({ x: k.childBelt, y: s.exitRow, text: `줄 ${s.line}` });
  return { title, prototypes, recipes, inserterOverrides: { inserter: { throughput: 100 } }, place, labels };
}
