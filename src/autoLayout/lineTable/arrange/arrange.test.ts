/**
 * 도달 가능 영역 배열 Step 1 — split belt 후보를 두 면에 짓고, 놓기 파일만 보고 다시 읽으면 받은 split belt 후보와 같다(계획서 Step 1 의 불변).
 * 다시 읽기는 짓는 코드를 쓰지 않는다 — 벨트가 놓인 방향을 따라가며 어느 머신이 싣고 받나 · 싣는 팔이 한 레인에 놓나를 읽는다.
 */
import { describe, expect, it } from "vitest";
import { allCandidates, countItemLink } from "../ruler/build"; // 넣을 후보는 시험 전용 잣대로 짓는다 — 앱의 뼈대는 아직 배열에 넘기는 하나를 내지 않는다(2026-12-07)
import { ruleTable } from "../ruler/rules";
import { linesTouching } from "../query";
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

/** 품목 줄 하나 — The Small Share Rule 3 까지 지키는 것을 다 늘어놓는다(시험 · 진단용) */
const all = (s: LinkSpec, L: number) => allCandidates({ itemLink: "x", childModule: "x", parentModule: "p", spec: s }, L, ruleTable());

const spec = (N: number, d: number, p: number, cap = 15, M = Math.ceil((N * d) / p - 1e-9)): LinkSpec => ({
  parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap,
});

describe("짓고 다시 읽으면 받은 split belt 후보와 같다 — 줄마다 child · parent 와 그 차례", () => {
  it.each([
    ["판 1 줄 둘", spec(8, 2.5, 10), 2],
    ["판 1 줄 셋(줄 셋과 주고받는 머신이 든다)", spec(8, 2.5, 10), 3],
    ["보기 2 의 품목 X 줄 둘", spec(6, 4, 11), 2],
    ["U11 줄 넷", spec(3, 15, 9), 4],
    ["판 2(줄 상한 7.5) 줄 셋", spec(8, 2.5, 10, 7.5), 3],
    ["부모가 자식보다 많은 판", spec(4, 5, 10), 3],
  ] as const)("%s — split belt 후보 전부 · 첫 split belt 후보는 지어진다", (_, s, L) => {
    const list = all(s, L);
    expect(list.length).toBeGreaterThan(0);
    expect(arrange(s, list[0]).ok).toBe(true);
    for (const c of list) {
      const r = arrange(s, c);
      // 못 짓는 것은 하나뿐이다 — 아래로 흐르는 줄이 줄 셋과 주고받는 자식에서 끝나 싣는 팔이 한 레인에 못 놓는 것
      if (!r.ok) {
        expect(r.reason).toContain("마지막 팔 한 칸 아래에서 나가야 하는데, 그 행이 이웃 줄의 것이다");
        // 거기까지 채운 배열과 멈춘 칸 — 이미 적힌 주인과 적히려 한 주인은 다른 줄이고, 배열에는 이미 적힌 쪽이 남아 있다
        const st = r.stuck!;
        expect(st.conflict.has.line).not.toBe(st.conflict.wants.line);
        expect(st.faces[st.conflict.side][st.conflict.row]).toEqual(st.conflict.has);
        expect(r.reason).toContain(`행 ${st.conflict.row} 에`);
        continue;
      }
      // 배열 — 벨트는 배열대로 놓였다: 세로줄의 벨트 칸마다 그 행의 주인이 그 벨트의 줄이다
      for (const b of r.built.belts.filter((x) => x.part !== "gap")) expect(r.built.faces[b.part as "child" | "parent"][b.y]?.line).toBe(b.line);
      for (const a of r.built.arms) expect(r.built.faces[a.side][a.y]).toMatchObject({ line: a.line, role: "팔" });
      expect(r.read.problems).toEqual([]);
      expect(r.same).toBe(true);
    }
  });
});

describe("지은 꼴", () => {
  it("인서터 — 줄 하나와만 주고받는 머신은 가운데 행 · 걸친 머신은 위 줄이 맨 위 행, 아래 줄이 맨 아래 행", () => {
    const s = spec(6, 4, 11);
    const c = countItemLink({ itemLink: "x", childModule: "x", parentModule: "p", spec: s }).candidate!;
    const r = arrange(s, c);
    if (!r.ok) throw new Error(r.reason);
    const rowsOf = (m: number) => {
      const top = r.built.machines.find((x) => x.side === "parent" && x.machine === m)!.y;
      return r.built.arms.filter((a) => a.side === "parent" && a.machine === m).map((a) => [a.line, a.y - top]);
    };
    const two = Array.from({ length: s.parentCount }, (_, i) => i + 1).find((m) => linesTouching(c, "parent", m).length === 2)!;
    const one = Array.from({ length: s.parentCount }, (_, i) => i + 1).find((m) => linesTouching(c, "parent", m).length === 1)!;
    const [up, down] = linesTouching(c, "parent", two);
    expect(rowsOf(two)).toEqual([[up, 0], [down, 2]]);
    expect(rowsOf(one).map(([, y]) => y)).toEqual([1]);
  });
  it("제작 — 1 초에 2.5 개는 2 초에 5 개", () => {
    expect(craftOf(2.5)).toEqual({ amount: 5, seconds: 2 });
    expect(craftOf(9)).toEqual({ amount: 9, seconds: 1 });
  });
  it("머신 한 대가 줄 넷 이상과 주고받으면 못 짓는다 — 3×3 머신 한 면의 인서터 칸은 셋", () => {
    // 부모 한 대가 받는 양이 줄 상한의 세 배를 넘으면 그 머신은 줄 넷과 주고받아야 한다
    const s = spec(1, 50, 50, 15, 1);
    const c = all(s, 4)[0];
    const r = arrange(s, c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("인서터 칸은 셋");
  });
});
