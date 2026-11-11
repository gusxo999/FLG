/**
 * 줄 표 — 레시피 · 머신 · 벨트가 다 정해져야 선다(사용자 2026-11-11). 셋이 정해졌어도 자식이 모자라면 서지 않는다.
 */
import { describe, expect, it } from "vitest";
import { baseOf, specOf, type LinkValues } from "./base";

const all: LinkValues = { parent: { count: 8, rate: 2.5 }, child: { count: 2, rate: 10 }, lineCap: 15 };

describe("줄 표가 서나", () => {
  it("셋이 다 정해지면 선다 — 줄 수는 받는 합 ÷ 줄 상한 올림부터", () => {
    expect(baseOf(all)).toEqual({ kind: "ready", spec: specOf(all), minLines: 2 });
  });
  it("아직인 것을 위저드 차례로 든다", () => {
    expect(baseOf({ parent: null, child: null, lineCap: null }, false)).toEqual({ kind: "waiting", missing: ["recipe", "machine", "belt"] });
    expect(baseOf({ ...all, lineCap: null })).toEqual({ kind: "waiting", missing: ["belt"] });
    expect(baseOf({ ...all, child: null })).toEqual({ kind: "waiting", missing: ["machine"] });
    expect(baseOf(all, false)).toEqual({ kind: "waiting", missing: ["recipe"] });
  });
  it("줄 상한이 0 이면(고른 벨트가 없다) 벨트가 아직이다", () => {
    expect(specOf({ ...all, lineCap: 0 })).toBeNull();
    expect(baseOf({ ...all, lineCap: 0 })).toEqual({ kind: "waiting", missing: ["belt"] });
  });
  it("자식이 모자라면 — 셋은 정해졌지만 서지 않는다", () => {
    const short: LinkValues = { ...all, child: { count: 1, rate: 10 } };
    expect(baseOf(short)).toEqual({ kind: "children-short", spec: specOf(short) });
  });
});
