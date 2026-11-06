/**
 * 머신 사이의 주고받음 — 머신마다 자식(이 머신에 재료를 대는 머신)과 부모(이 머신의 산출을 받는 머신)를 그래프에서 낸다
 * (용어사전 *흐름* — 자식 머신 한 대가 부모 머신 한 대에게 품목 하나를 준다). 앱의 움직임은 머신 위에 마우스를 올리면
 * 그 머신 + 바로 아래 자식 + 바로 위 부모를 보인다(계획 `tempPlanDocs/가동률-검사-시간-흐름/움직임.md` §9.6).
 *
 * **이어져 있고 품목이 맞으면 주고받는다고 본다** — 양은 보지 않는다(그것은 가동률 검사의 일이다). 부모의 넣는 팔이
 * 집는 곳에서 거슬러 올라간다.
 *
 *  머신     직결 팔 — 그 머신이 자식이다.
 *  벨트     그 칸에서 상류로(뒤 · 옆 유입, 지하 짝 포함) 거슬러 오르며 지나는 칸마다 거기 놓는 팔을 본다.
 *           벨트 → 벨트 팔이면 그 팔이 집는 칸에서 다시 거슬러 오른다.
 *  상자     공급 상자의 품목은 바깥 공급(`external`)이다. 중계 상자면 상자에 넣는 팔을 본다.
 *
 * 자식은 *자식의 산출 ∩ 부모의 재료* 가 빈 것이 아닐 때만 — 같은 벨트에 다른 품목을 싣는 머신은 자식이 아니다.
 * 분배기는 그래프가 칸마다 곧게 지나는 것으로 보므로(flow-model §5) 분배기를 지나는 관계는 검사와 같이 틀린다.
 */

import type { ArmEnd, FlowGraph } from './graph';

export interface MachineRelations {
  /** 자식 — 머신 번호(`g.machines`) → 그 자식이 대는 품목 */
  children: Map<number, Set<string>>;
  /** 부모 — 머신 번호 → 이 머신이 그 부모에게 대는 품목 */
  parents: Map<number, Set<string>>;
  /** 공급 상자에서 오는 재료 */
  external: Set<string>;
}

/** 머신마다(`g.machines` 와 같은 번호) 자식 · 부모 · 바깥 공급 */
export function machineRelations(g: FlowGraph): MachineRelations[] {
  const rel: MachineRelations[] = g.machines.map(() => ({ children: new Map(), parents: new Map(), external: new Set() }));
  // 벨트 칸마다 거기 놓는 팔
  const dropsOn: number[][] = g.belts.map(() => []);
  g.arms.forEach((a, k) => { if (a.to.kind === 'belt') dropsOn[a.to.cell].push(k); });

  g.machines.forEach((node, m) => {
    const wants = new Set(node.rates?.needs.keys() ?? []);
    if (wants.size === 0) return;
    const seenBelt = new Set<number>(), seenChest = new Set<number>();
    const ends: ArmEnd[] = node.armsIn.map((k) => g.arms[k].from);
    const fromArms = (ks: readonly number[]) => { for (const k of ks) ends.push(g.arms[k].from); };
    while (ends.length > 0) {
      const e = ends.pop()!;
      if (e.kind === 'machine') {
        if (e.m === m) continue;
        const items = [...(g.machines[e.m].rates?.makes.keys() ?? [])].filter((i) => wants.has(i));
        if (items.length === 0) continue;
        const got = rel[m].children.get(e.m) ?? new Set<string>();
        for (const i of items) got.add(i);
        rel[m].children.set(e.m, got);
      } else if (e.kind === 'chest') {
        if (seenChest.has(e.c)) continue;
        seenChest.add(e.c);
        const ch = g.chests[e.c];
        for (const i of ch.role.supply) if (wants.has(i)) rel[m].external.add(i);
        if (ch.role.relay) fromArms(ch.armsIn);
      } else if (e.kind === 'belt') {
        const up = [e.cell];
        while (up.length > 0) {
          const b = up.pop()!;
          if (seenBelt.has(b)) continue;
          seenBelt.add(b);
          fromArms(dropsOn[b]);
          for (const f of g.belts[b].inflows) up.push(f.cell);
        }
      }
    }
  });

  rel.forEach((r, m) => {
    for (const [c, items] of r.children) rel[c].parents.set(m, items);
  });
  return rel;
}
