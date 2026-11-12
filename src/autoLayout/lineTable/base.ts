/**
 * 줄 표가 서나 — 레시피 · 머신 · 벨트가 다 정해졌나, 그렇다면 split belt 후보 목록의 시작(사용자 2026-11-11 — *셋 중 하나라도 정해지지 않은 시점의
 * 표는 볼 만한 의미 있는 결과가 없다*).
 *
 * 셋이 정해지면 split belt 후보 목록이 선다 — 레시피가 어느 자식 모듈이 어느 부모 모듈에 어느 품목을 싣나를, 머신이 머신 칸(부모 한 대가 받는 양 ·
 * 자식 한 대가 낼 수 있는 양 · 대수)을, 벨트가 줄 상한을 정한다. 요구는 이 목록 위에 더한다(사용자 2026-11-11 — *현재 정해진 줄표 형식이 기본값* · 이름 2026-11-12).
 * 셋이 다 정해지기 전에는 줄 표를 늘어놓지 않는다 — *아직 모른다* 를 *제한이 없다* 로 적지 않는다(옛 날 표의 `0 < 양` 이 그렇게 읽혔다).
 *
 * 옛 차례(값이 정해질 때마다 요구를 하나씩 켜고 줄 수를 1 부터 올려 처음 서는 데서 멈추던 `steps.ts`)는 걷었다 — 줄 수가 적은 것은 보류한 요구다.
 * 줄 수는 가장 적은 줄 수([minLineCount])부터 끝없이 있고, 화면이 줄 수마다 펼칠 때 그 줄 수를 셈한다. 펼친 줄 수에 split belt 후보가 없을 수도 있다 —
 * 작은 몫의 머신을 하류 끝에 두는 차례(C3)가 split belt 후보의 정의에 들어서다(2026-11-12 · U11 의 줄 셋).
 */
import { minLineCount } from "./query";
import type { LinkSpec } from "./types";

/** 위저드에서 지금까지 정해진 값 — 정해지지 않은 값은 null */
export interface LinkValues {
  /** 부모 머신 대수와 한 대가 받는 양 — 레시피와 머신이 정해지면 */
  parent: { count: number; rate: number } | null;
  /** 자식 머신 대수와 한 대가 낼 수 있는 양 — 같은 때 */
  child: { count: number; rate: number } | null;
  /** 줄 하나가 나르는 양 — 위저드 4 단계(벨트)에서 벨트를 고르면(고른 가장 빠른 벨트의 운반량 ÷ 2) */
  lineCap: number | null;
}

/** 줄 표가 서려면 아직 정해야 하는 것 */
export type Missing = "recipe" | "machine" | "belt";

export type BaseState =
  /** 레시피 · 머신 · 벨트 가운데 아직인 것이 있다 — 줄 표를 늘어놓지 않는다 */
  | { kind: "waiting"; missing: Missing[] }
  /** 자식이 낼 수 있는 합이 부모가 받는 합보다 적다 — 셋이 정해졌지만 후보가 하나도 없다 */
  | { kind: "children-short"; spec: LinkSpec }
  /** 줄 표가 섰다 — 줄 수는 `minLines` 부터 끝없이 */
  | { kind: "ready"; spec: LinkSpec; minLines: number };

export function specOf(v: LinkValues): LinkSpec | null {
  return v.parent && v.child && v.lineCap !== null && v.lineCap > 0
    ? { parentCount: v.parent.count, parentRate: v.parent.rate, childCount: v.child.count, childRate: v.child.rate, lineCap: v.lineCap }
    : null;
}

/** `relation` — 어느 부모 모듈 · 자식 모듈 · 품목의 줄인지 정해졌나(레시피를 고르고 재료 트리에서 부모 모듈을 골랐나) */
export function baseOf(v: LinkValues, relation = true): BaseState {
  const missing: Missing[] = [];
  if (!relation) missing.push("recipe");
  if (!v.parent || !v.child) missing.push("machine");
  if (v.lineCap === null || !(v.lineCap > 0)) missing.push("belt");
  const spec = specOf(v);
  if (missing.length > 0 || !spec) return { kind: "waiting", missing };
  if (spec.childCount * spec.childRate < spec.parentCount * spec.parentRate - 1e-9) return { kind: "children-short", spec };
  return { kind: "ready", spec, minLines: minLineCount(spec) };
}
