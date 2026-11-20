/**
 * 채널 기하 예약 — 배치 전체를 돌려 재는 불변식(docs/auto-layout/channel/channel-geometry-reservation.md §9).
 * 완전 교차 판정 · 해소 사다리의 단위 시험은 2026-11-20 에 걷었다(흐름 1 의 단위 시험 정리).
 */
import { describe, it, expect } from "vitest";
import { packModuleTree, deliveryKey } from "../../tree/build";
import type { NodeSpec, PackConfig } from "../../tree/types/pack";
import { routeDeliveryRoutes } from "../../link/build";
import { rePathToPerimeter } from "../../perimeter/late";
import { cellKey } from "../../shared/grid";
import type { IoLine } from "../../module/types/line";

// ─────────────────────────────────────────────────────────────────────────────
// 파이프라인 통합 불변식 — §9 (a) 셀 서로소, (b) 판정-일치, (c) 결정성
// ─────────────────────────────────────────────────────────────────────────────

const inL = (name: string, amount: number): IoLine => ({ name, kind: "belt", role: "input", amount });
const outL = (name: string, amount: number): IoLine => ({ name, kind: "belt", role: "output", amount });
const M = { entityName: "assembling-machine-3", w: 3, h: 3 };

const config: PackConfig = {
  inserterEntityName: "inserter",
  inserters: [{ entityName: "i", reach: 1, throughput: 0 }, { entityName: "long-handed-inserter", reach: 2, throughput: 0 }],
  beltEntityName: "transport-belt",
  reservePerimeterExits: true,
};

// advanced-circuit 실측 트리와 동형.
const specs: NodeSpec[] = [
  {
    id: "n0-advanced-circuit", depth: 0, machine: M, count: 1,
    lines: [
      inL("copper-cable", 4),
      inL("electronic-circuit", 2),
      inL("kr-electronic-components", 2),
      outL("advanced-circuit", 1),
    ],
  },
  {
    id: "n1-kr-electronic-components", depth: 1, parentId: "n0-advanced-circuit", machine: M, count: 1,
    lines: [inL("plastic-bar", 4), inL("kr-silicon", 2), inL("kr-glass", 2), outL("kr-electronic-components", 4)],
  },
  {
    id: "n2-electronic-circuit", depth: 1, parentId: "n0-advanced-circuit", machine: M, count: 1,
    lines: [inL("copper-cable", 3), inL("stone-tablet", 1), outL("electronic-circuit", 2)],
  },
];

function runPipeline() {
  const pack = packModuleTree(specs, config);
  const delivery = routeDeliveryRoutes(pack, { beltEntityName: "transport-belt" });
  const res = rePathToPerimeter(pack, delivery.strippedChestIds, delivery.cells, {
    beltEntityName: "transport-belt",
    inserterEntityName: "inserter",
  });
  return { pack, delivery, res };
}

describe("채널 기하 예약 — 파이프라인 불변식(§9)", () => {
  it("(a) 셀 서로소 — 납품 경로 belt 는 모듈 셀(strip 제외)·다른 납품 경로와 겹치지 않는다", () => {
    const { pack, delivery } = runPipeline();
    const occ = new Set<string>();
    for (const pl of pack.placements) {
      for (const m of pl.module.machines)
        for (let dx = 0; dx < m.size.w; dx++)
          for (let dy = 0; dy < m.size.h; dy++) occ.add(cellKey(m.origin.x + dx, m.origin.y + dy));
      for (const c of pl.module.cells) {
        if (delivery.strippedCellKeys.has(cellKey(c.x, c.y))) continue;
        occ.add(cellKey(c.x, c.y));
      }
    }
    for (const c of delivery.cells) {
      const k = cellKey(c.x, c.y);
      expect(occ.has(k), `납품 경로 셀 ${k} 가 다른 점유와 겹침`).toBe(false);
      occ.add(k);
    }
  });

  it("(b) 판정-일치 — 계획된 납품 경로(지상)은 corridor 없이, 납품 경로 실패 0", () => {
    const { pack, delivery } = runPipeline();
    expect(delivery.failures).toBe(0);
    expect(pack.channelGeometry).toBeDefined();
    for (const [i, deliverySpec] of pack.deliveries.entries()) {
      const g = pack.channelGeometry!.deliveries.get(deliveryKey(deliverySpec));
      if (g && g.kind !== "undergroundCrossing") {
        expect(delivery.routes[i].corridors).toHaveLength(0); // 지상 계획 = 지상 방출
      }
    }
  });

  it("(c) 결정성 — 두 번 실행해도 같은 결과", () => {
    const summarize = () => {
      const { pack, delivery, res } = runPipeline();
      return JSON.stringify({
        cells: delivery.cells.map((c) => [c.x, c.y]),
        relocated: res.relocated,
        skipped: res.skipped,
        bbox: pack.bbox,
      });
    };
    expect(summarize()).toEqual(summarize());
  });

  // **대조군으로 잰다**(2026-08-17). 옛 답은 `skipped <= 2` 였는데, 그 `2` 는 *"당시 옛 경로의
  // 실측값"* 을 상수로 박은 것이라 **모델이 바뀌면 비교 대상 없이 깨진다.** 이 테스트가 묻고
  // 싶은 것은 절대 수가 아니라 *"예약이 반출을 나쁘게 만들지 않는다"* 이므로, 같은 트리를
  // 예약 켜고/끄고 돌려 **둘을 비교**한다 — 그러면 배치 모델이 바뀌어도 뜻이 그대로 남는다.
  it("반출 예약 재생 — 예약을 켜도 skip 이 끈 것보다 늘지 않는다", () => {
    const withRes = runPipeline().res;
    const withoutPack = packModuleTree(specs, { ...config, reservePerimeterExits: false });
    const withoutDelivery = routeDeliveryRoutes(withoutPack, { beltEntityName: "transport-belt" });
    const withoutRes = rePathToPerimeter(withoutPack, withoutDelivery.strippedChestIds, withoutDelivery.cells, {
      beltEntityName: "transport-belt",
      inserterEntityName: "inserter",
    });
    expect(withRes.skipped).toBeLessThanOrEqual(withoutRes.skipped);
  });
});
