/**
 * 고른 겹의 나무 — 보는 사람이 고른 값(줄 수 · From-To · 걸친 머신 수)을 고른 차례대로 겹으로(사용자 2026-11-11 초안 4).
 * 판 1 — 부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s, 줄 수 2 와 3.
 */
import { describe, expect, it } from "vitest";
import { queryLineTable } from "./query";
import { buildTree, candidateName, effectiveKeys, itemsOf, type TreeItem, type TreeNode } from "./tree";

const spec = { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 };
const items = [...itemsOf(queryLineTable(spec, 2)), ...itemsOf(queryLineTable(spec, 3))];
const leaves = (ns: TreeNode[]): TreeItem[] => ns.flatMap((n) => (n.kind === "leaf" ? [n.item] : leaves(n.children)));

describe("이름 — 줄 수 L - n", () => {
  it("n 은 줄 수 안에서 늘어놓은 차례(1 부터) — 묶음과 상관없다", () => {
    expect(candidateName(2, 0)).toBe("줄 수 2 - 1");
    expect(items.filter((it) => it.L === 2).map((it) => it.name)).toEqual(Array.from({ length: 15 }, (_, i) => `줄 수 2 - ${i + 1}`));
    const names = leaves(buildTree(items, ["st", "ft"])).map((it) => it.name).sort();
    expect(names).toEqual(items.map((it) => it.name).sort());
  });
});

describe("실제로 가르는 겹", () => {
  it("From-To 아래의 줄 수 · 걸친 머신 수는 빼고, 겹친 것은 하나로", () => {
    expect(effectiveKeys(["ft", "L", "st"])).toEqual(["ft"]);
    expect(effectiveKeys(["L", "st", "ft"])).toEqual(["L", "st", "ft"]);
    expect(effectiveKeys(["L", "L"])).toEqual(["L"]);
  });
  it("From-To 가 같으면 줄 수 · 걸친 머신 수도 같다 — 그래서 더 가르지 못한다", () => {
    const byFt = new Map<string, TreeItem[]>();
    for (const it of items) byFt.set(it.ft, [...(byFt.get(it.ft) ?? []), it]);
    for (const group of byFt.values()) {
      expect(new Set(group.map((it) => it.L)).size).toBe(1);
      expect(new Set(group.map((it) => it.straddles)).size).toBe(1);
    }
  });
});

describe("나무", () => {
  it("겹이 없으면 잎이 차례대로", () => {
    const t = buildTree(items, []);
    expect(t.every((n) => n.kind === "leaf")).toBe(true);
    expect(t).toHaveLength(items.length);
  });
  it("기본(줄 수 → From-To) — 맨 위는 줄 수 마디 둘, 그 아래 From-To 마디, 잎은 From-To 가 같다", () => {
    const t = buildTree(items, ["L", "ft"]);
    expect(t.map((n) => (n.kind === "group" ? [n.label, n.count] : null))).toEqual([["줄 수 2", 15], ["줄 수 3", 250]]);
    for (const top of t) {
      if (top.kind !== "group") throw new Error("group");
      expect(top.children.reduce((a, n) => a + (n.kind === "group" ? n.count : 1), 0)).toBe(top.count);
      for (const g of top.children) {
        if (g.kind !== "group") throw new Error("group");
        expect(g.label.startsWith("From-To — 줄 1: 자식")).toBe(true);
        expect(new Set(leaves(g.children).map((it) => it.ft)).size).toBe(1);
      }
    }
  });
  it("걸친 머신 수는 작은 것부터", () => {
    const t = buildTree(items, ["st"]);
    const st = t.map((n) => (n.kind === "group" ? Number(n.label.replace("걸친 머신 ", "")) : -1));
    expect(st).toEqual([...st].sort((a, b) => a - b));
    expect(t.reduce((a, n) => a + (n.kind === "group" ? n.count : 0), 0)).toBe(items.length);
  });
});
