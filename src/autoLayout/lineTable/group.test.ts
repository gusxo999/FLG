/**
 * 줄 표의 묶음 — 보는 사람이 고른 값(줄 수 · From-To · 걸친 머신 수)을 고른 차례대로 묶는다(사용자 2026-11-11 초안 4).
 * 판 1 — 부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s, 줄 수 2 와 3.
 */
import { describe, expect, it } from "vitest";
import { listCandidates } from "./query";
import { candidateName, effectiveKeys, groupItems, itemsOf, type CandidateItem, type GroupNode } from "./group";

const spec = { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 };
const items = [...itemsOf(listCandidates(spec, 2)), ...itemsOf(listCandidates(spec, 3))];
const flat = (ns: GroupNode[]): CandidateItem[] => ns.flatMap((n) => (n.kind === "candidate" ? [n.item] : flat(n.children)));

describe("이름 — 줄 수 L - n", () => {
  it("n 은 줄 수 안에서 늘어놓은 차례(1 부터) — 묶음과 상관없다", () => {
    expect(candidateName(2, 0)).toBe("줄 수 2 - 1");
    expect(items.filter((it) => it.L === 2).map((it) => it.name)).toEqual(Array.from({ length: 40 }, (_, i) => `줄 수 2 - ${i + 1}`));
    const names = flat(groupItems(items, ["st", "ft"])).map((it) => it.name).sort();
    expect(names).toEqual(items.map((it) => it.name).sort());
  });
});

describe("실제로 가르는 값", () => {
  it("From-To 안의 줄 수 · 걸친 머신 수는 빼고, 겹친 것은 하나로", () => {
    expect(effectiveKeys(["ft", "L", "st"])).toEqual(["ft"]);
    expect(effectiveKeys(["L", "st", "ft"])).toEqual(["L", "st", "ft"]);
    expect(effectiveKeys(["L", "L"])).toEqual(["L"]);
  });
  it("From-To 는 맡는 머신만 본다 — 차례만 다른 split belt 후보가 한 From-To 후보에 든다(판 1 줄 둘: split belt 후보 40 · From-To 후보 9)", () => {
    const two = items.filter((it) => it.L === 2);
    expect(new Set(two.map((it) => it.ft)).size).toBe(9);
  });
  it("From-To 가 같으면 줄 수 · 걸친 머신 수도 같다 — 그래서 더 가르지 못한다", () => {
    const byFt = new Map<string, CandidateItem[]>();
    for (const it of items) byFt.set(it.ft, [...(byFt.get(it.ft) ?? []), it]);
    for (const group of byFt.values()) {
      expect(new Set(group.map((it) => it.L)).size).toBe(1);
      expect(new Set(group.map((it) => it.straddles)).size).toBe(1);
    }
  });
});

describe("묶음", () => {
  it("묶는 값이 없으면 split belt 후보가 차례대로", () => {
    const t = groupItems(items, []);
    expect(t.every((n) => n.kind === "candidate")).toBe(true);
    expect(t).toHaveLength(items.length);
  });
  it("기본(줄 수 → From-To) — 바깥은 줄 수 묶음 둘, 그 안은 From-To 후보 1 ~ N, 안의 split belt 후보는 From-To 가 같다", () => {
    const t = groupItems(items, ["L", "ft"]);
    expect(t.map((n) => (n.kind === "group" ? [n.label, n.count] : null))).toEqual([["줄 수 2", 40], ["줄 수 3", 600]]);
    for (const top of t) {
      if (top.kind !== "group") throw new Error("group");
      expect(top.children.reduce((a, n) => a + (n.kind === "group" ? n.count : 1), 0)).toBe(top.count);
      for (const g of top.children) {
        if (g.kind !== "group") throw new Error("group");
        expect(g.label).toMatch(/^From-To 후보 \d+$/);
        expect(g.title).toMatch(/^줄 1: From \d+( ~ \d+)? · To /);
        expect(new Set(flat(g.children).map((it) => it.ft)).size).toBe(1);
      }
    }
  });
  it("From-To 후보의 번호 — 줄 수 안에서 처음 나온 차례 · 줄 수 묶음 밖이면 줄 수를 앞에", () => {
    const t = groupItems(items, ["L", "ft"]);
    for (const top of t) {
      if (top.kind !== "group") throw new Error("group");
      expect(top.children.map((g) => (g.kind === "group" ? g.label : ""))).toEqual(top.children.map((_, i) => `From-To 후보 ${i + 1}`));
    }
    expect(groupItems(items, ["ft"]).map((g) => (g.kind === "group" ? g.label : ""))[0]).toBe("줄 수 2 · From-To 후보 1");
  });
  it("걸친 머신 수는 작은 것부터", () => {
    const t = groupItems(items, ["st"]);
    const st = t.map((n) => (n.kind === "group" ? Number(n.label.replace("걸친 머신 ", "")) : -1));
    expect(st).toEqual([...st].sort((a, b) => a - b));
    expect(t.reduce((a, n) => a + (n.kind === "group" ? n.count : 0), 0)).toBe(items.length);
  });
});
