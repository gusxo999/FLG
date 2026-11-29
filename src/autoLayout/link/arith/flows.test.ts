/**
 * 교육용 문서 `education/auto-layout/link/machine-link-교육.md` 의 보기 — 흐름 나누기([allocateFlows]) → 줄에 붓기
 * ([createLinks]) → 흘러야 하는 끝([requiredEndsOf]) → 다시 끊기([cutFromTop] — `createLinks` 안).
 *
 * 글의 표가 이 수를 그대로 싣는다. 코드가 바뀌어 여기가 깨지면 그 글의 표도 함께 고친다.
 * 인서터 · 면 좌석은 붓기를 막지 않게 넉넉히 준다(보기 1 의 인서터 수 표만 운반량 2/s).
 */
import { describe, it, expect } from "vitest";
import { allocateFlows } from "./flows";
import { createLinks } from "../../module/arith/link";
import { linesTakingTwoSmallShares } from "../../module/arith/cut";
import { requiredEndsOf, splitMachinesOf } from "../../module/arith/lineOrder";
import { determineBeltCount } from "../../shared/arith/belt";
import type { Link } from "../../module/types/line";

/** 자식 cc 대 × cr/s → 부모 pc 대 × pd/s, 벨트 처리량 belt(한 줄 = 그 절반), 인서터 운반량 ins. */
function pour(cc: number, cr: number, pc: number, pd: number, belt: number, ins = 100) {
  const flows = allocateFlows({ childCount: cc, parentCount: pc, childProduction: cr, parentDemand: pd, item: "x" });
  const carries = flows.map((f) => ({ from: f.fromMachine, to: f.toMachine, rate: f.rate }));
  const tiers = determineBeltCount(carries.reduce((s, c) => s + c.rate, 0), [{ entityName: "b", throughput: belt }]);
  const links = createLinks(carries, "x", {
    tiers,
    inserter: { entityName: "i", reach: 1, throughput: ins },
    fromFaceSeats: 3,
    toFaceSeats: 3,
  });
  return { flows, carries, links };
}

/** 줄마다 `[주는 머신, 받는 머신, 양]` 목록(머신 번호는 0부터). */
const loads = (links: Link[]) => links.map((l) => (l.carries ?? []).map((c) => [c.from, c.to, c.rate]));

describe("machine-link-교육 — 보기 1: 자식 3대 × 2/s → 부모 2대 × 3/s · 한 줄 5/s", () => {
  const { flows, links } = pour(3, 2, 2, 3, 10, 2);

  it("4장 — 두 손가락이 흐름 넷을 낸다", () => {
    expect(flows.map((f) => [f.fromMachine, f.toMachine, f.rate])).toEqual([
      [0, 0, 2], [1, 0, 1], [1, 1, 1], [2, 1, 2],
    ]);
  });

  it("5장 — 줄 1 에 흐름 셋(4/s), 마지막 흐름은 쪼개지 않고 줄 2 로 간다", () => {
    expect(loads(links)).toEqual([
      [[0, 0, 2], [1, 0, 1], [1, 1, 1]],
      [[2, 1, 2]],
    ]);
  });

  it("5.2 — 인서터 수는 줄에서 모은 양을 한 번만 올린다(c2 는 1+1 이라도 1개)", () => {
    expect([...links[0].from]).toEqual([[0, 1], [1, 1]]);
    expect([...links[0].to]).toEqual([[0, 2], [1, 1]]);
    expect([...links[1].from]).toEqual([[2, 1]]);
    expect([...links[1].to]).toEqual([[1, 1]]);
  });

  it("6장 — p2 가 두 줄을 쓰고, 줄 1 은 p2 가 맨 끝이 되게 위(N)에서 들어온다", () => {
    expect(splitMachinesOf(links, "to").map((m) => [m.machine, m.lines])).toEqual([[1, [0, 1]]]);
    expect(splitMachinesOf(links, "from")).toEqual([]);
    const ends = requiredEndsOf(links, "to");
    expect(ends.get(0)).toMatchObject({ end: "N", reason: "last" });
    expect(ends.get(1)).toMatchObject({ reason: "aside" }); // 혼자 쓰는 줄 — 자리 때문
  });
});

describe("machine-link-교육 — 보기 2: 자식 3대 × 4/s → 부모 2대 × 6/s · 한 줄 5/s (7장)", () => {
  const { carries, links } = pour(3, 4, 2, 6, 10);

  it("처음 부은 끊기(줄 1 | 줄 2 | 줄 3)는 줄 2 가 작은 몫을 두 번 받는다", () => {
    expect(carries.map((c) => [c.from, c.to, c.rate])).toEqual([[0, 0, 4], [1, 0, 2], [1, 1, 2], [2, 1, 4]]);
    expect(linesTakingTwoSmallShares(carries, [1, 3])).toEqual([1]);
  });

  it("위에서부터 다시 끊어 줄이 넷 — 줄마다 흐름 하나", () => {
    expect(loads(links)).toEqual([[[0, 0, 4]], [[1, 0, 2]], [[1, 1, 2]], [[2, 1, 4]]]);
  });

  it("거울 판(자식 2대 × 6/s → 부모 3대 × 4/s)도 같은 자리에서 끊는다", () => {
    expect(loads(pour(2, 6, 3, 4, 10).links)).toEqual([[[0, 0, 4]], [[0, 1, 2]], [[1, 1, 2]], [[1, 2, 4]]]);
  });
});

describe("machine-link-교육 — 5.3: 벨트 한 줄보다 큰 흐름은 자기 줄을 쓴다", () => {
  it("자식 2대 × 8/s → 부모 2대 × 8/s · 한 줄 5/s — 5 · 3 · 5 · 3", () => {
    expect(loads(pour(2, 8, 2, 8, 10).links)).toEqual([[[0, 0, 5]], [[0, 0, 3]], [[1, 1, 5]], [[1, 1, 3]]]);
  });
});
