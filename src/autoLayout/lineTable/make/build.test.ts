/**
 * 앱의 뼈대 — 품목 줄 하나를 *경우의 수 식 초안 1* 의 다섯 걸음으로 셈한다(build.ts · 2026-12-07).
 * 식이 있는 걸음은 식의 값을 내고, 식 정의가 없는 The Rule 과 끝의 값은 미구현이라고 말한다 — 옛 셈으로 메우지 않는다.
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { makeItemLink } from "./build";
import { FORMULA_RULES } from "./formula";

const run = (spec: LinkSpec) => makeItemLink({ itemLink: "x", childModule: "x", parentModule: "p", spec });

describe("다섯 걸음", () => {
  it("교육 보기 — ② 줄 1 개를 지우고 바닥 2 · ③ 처음 식 256 · ④ 이어진 번호 256 · 한 끝에서 겹치지 않는다 12 × 12 = 144 · 두 끝 사이에서 교차하지 않는다 94 · 번호만 다른 것은 하나로 7 × 7 = 49 · 뒤의 The Rule 과 ⑤ 배열에 넘기는 하나는 미구현", () => {
    const r = run({ childCount: 2, childRate: 12, parentCount: 2, parentRate: 10, lineCap: 15 });
    expect(r.stopped).toBeNull();
    expect(r.lines.dropped).toEqual([1]);
    expect(r.lines.min).toBe(2);
    expect(r.lines.at).toBe(2);
    expect(r.lines.tried).toEqual([{ L: 2, values: ["256", "256", "144", "94", "49"] }]);
    expect(r.steps.map((s) => s.rule)).toEqual([null, ...FORMULA_RULES]);
    expect(r.pendingRules).toEqual(["lastChild", "lastParent", "parentAll", "childCap", "lineCap"]);
    expect(r.chosen).toBeNull();
    expect(r.pending.length).toBeGreaterThan(0);
    expect(r.made).toHaveLength(2);
  });
  it("The Small Share Rule 3 은 꺼 두어 걸지 않는다 — 미구현 목록에도 없다", () => {
    const r = run({ childCount: 3, childRate: 12, parentCount: 2, parentRate: 16, lineCap: 15 });
    expect(r.rules.find((x) => x.id === "shares")!.enabled).toBe(false);
    expect(r.pendingRules).not.toContain("shares");
    expect(r.rules.filter((x) => x.interim).every((x) => x.enabled)).toBe(true);
  });
  it("줄 수는 화면이 고른다 — 바닥부터 top 까지 식을 짓고 at 의 걸음을 보인다 · 주지 않으면 바닥 하나", () => {
    const spec = { childCount: 2, childRate: 12, parentCount: 2, parentRate: 10, lineCap: 15 };
    const r = makeItemLink({ itemLink: "x", childModule: "x", parentModule: "p", spec }, { at: 3, top: 4 });
    expect(r.lines.at).toBe(3);
    expect(r.lines.tried.map((t) => t.L)).toEqual([2, 3, 4]);
    expect(r.endState.map((e) => e.L)).toEqual([1, 2, 3, 4]);
    expect(r.steps[0].formula.numbers.get("L")?.value).toBe(3n);
    expect(r.made).toHaveLength(3);
    expect(run(spec).lines.tried.map((t) => t.L)).toEqual([2]);
  });
  it("자식이 모자라면 모든 줄 수의 경우를 지운다 — 식을 짓지 않는다", () => {
    const r = run({ childCount: 2, childRate: 8, parentCount: 2, parentRate: 10, lineCap: 15 });
    expect(r.lines.childEnough).toBe(false);
    expect(r.steps).toEqual([]);
    expect(r.stopped).not.toBeNull();
  });
  it("결과는 함수를 들지 않는다 — worker 가 화면으로 보낼 수 있다", () => {
    const r = run({ childCount: 12, childRate: 6, parentCount: 12, parentRate: 6, lineCap: 15 });
    expect(() => structuredClone(r)).not.toThrow();
    expect(r.lines.at).toBe(5);
  });
});
