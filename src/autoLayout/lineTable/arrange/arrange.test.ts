/**
 * 도달 가능 영역 배열 Step 1 — split belt 후보를 두 면에 짓고, 놓기 파일만 보고 다시 읽으면 받은 split belt 후보와 같다(계획서 Step 1 의 불변).
 * 다시 읽기는 짓는 코드를 쓰지 않는다 — 벨트가 놓인 방향을 따라가며 어느 머신이 싣고 받나 · 싣는 팔이 한 레인에 놓나를 읽는다.
 */
import { describe, expect, it } from "vitest";
import { listCandidates } from "../query";
import type { LinkSpec } from "../types";
import { arrange } from "./build";
import { craftOf } from "./emit";
import { KIT_ENTITIES, kitFor } from "./kit";
import kitRaw from "../../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json?raw";

describe("시험 키트 — 앱이 쓰는 넷은 놓기/kit.json 과 같다", () => {
  it("plant · inserter · belt · infinity-chest", () => {
    const kit = (JSON.parse(kitRaw) as { entities: { name: string }[] }).entities;
    for (const e of KIT_ENTITIES) expect(e).toEqual(kit.find((k) => k.name === e.name));
  });
  it("벨트는 레인 하나가 줄 상한 — 줄 상한 7.5 면 belt_speed 0.03125", () => {
    expect(kitFor(spec(4, 5, 10, 7.5)).find((e) => e.name === "belt")!.belt_speed).toBeCloseTo(0.03125);
  });
});

const spec = (N: number, d: number, p: number, cap = 15, M = Math.ceil((N * d) / p - 1e-9)): LinkSpec => ({
  parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap,
});

describe("짓고 다시 읽으면 받은 split belt 후보와 같다 — 줄마다 From · To 와 그 차례", () => {
  it.each([
    ["판 1 줄 둘", spec(8, 2.5, 10), 2],
    ["판 1 줄 셋(줄 셋과 주고받는 머신이 든다)", spec(8, 2.5, 10), 3],
    ["보기 2 의 품목 X 줄 둘", spec(6, 4, 11), 2],
    ["U11 줄 넷", spec(3, 15, 9), 4],
    ["판 2(줄 상한 7.5) 줄 셋", spec(8, 2.5, 10, 7.5), 3],
    ["부모가 자식보다 많은 판", spec(4, 5, 10), 3],
  ] as const)("%s — split belt 후보 전부 · 첫 split belt 후보는 지어진다", (_, s, L) => {
    const list = listCandidates(s, L);
    expect(list.candidates.length).toBeGreaterThan(0);
    expect(arrange(s, list.candidates[0]).ok).toBe(true);
    for (const c of list.candidates) {
      const r = arrange(s, c);
      // 못 짓는 것은 하나뿐이다 — 아래로 흐르는 줄이 줄 셋과 주고받는 자식에서 끝나 싣는 팔이 한 레인에 못 놓는 것
      if (!r.ok) { expect(r.reason).toContain("줄 셋과 주고받아 그 아래 행이 이웃 줄의 칸"); continue; }
      expect(r.read.problems).toEqual([]);
      expect(r.same).toBe(true);
    }
  });
});

describe("지은 꼴", () => {
  it("인서터 — 줄 하나와만 주고받는 머신은 가운데 행 · 걸친 머신은 위 줄이 맨 위 행, 아래 줄이 맨 아래 행", () => {
    const s = spec(6, 4, 11);
    const c = listCandidates(s, 2).candidates[0]; // 줄 1: { From: 1, To: 1 to 3 } · 줄 2: { From: 3 to 1, To: 3 to 6 }
    const r = arrange(s, c);
    if (!r.ok) throw new Error(r.reason);
    const parent3 = r.built.arms.filter((a) => a.side === "parent" && a.machine === 3);
    const top = r.built.machines.find((m) => m.side === "parent" && m.machine === 3)!.y;
    expect(parent3.map((a) => [a.line, a.y - top])).toEqual([[1, 0], [2, 2]]);
    const parent2 = r.built.arms.filter((a) => a.side === "parent" && a.machine === 2);
    expect(parent2.map((a) => a.y - r.built.machines.find((m) => m.side === "parent" && m.machine === 2)!.y)).toEqual([1]);
  });
  it("제작 — 1 초에 2.5 개는 2 초에 5 개", () => {
    expect(craftOf(2.5)).toEqual({ amount: 5, seconds: 2 });
    expect(craftOf(9)).toEqual({ amount: 9, seconds: 1 });
  });
  it("머신 한 대가 줄 넷 이상과 주고받으면 못 짓는다 — 3×3 머신 한 면의 인서터 칸은 셋", () => {
    // 부모 한 대가 받는 양이 줄 상한의 세 배를 넘으면 그 머신은 줄 넷과 주고받아야 한다
    const s = spec(1, 50, 50, 15, 1);
    const c = listCandidates(s, 4).candidates[0];
    const r = arrange(s, c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("인서터 칸은 셋");
  });
});
