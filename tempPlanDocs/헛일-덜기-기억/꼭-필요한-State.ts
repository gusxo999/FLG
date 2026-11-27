/** 꼭 필요한 The State — 뒤에 남은 Unit 들에 어떤 값을 놓아도 둘 다 지키거나 둘 다 어기는 The State 를 하나로 묶은 수(뒤에서부터 묶는다)와 지은 수. 판은 느린 판(The parent 2 × 12/s · The child 3 × 9/s · The Belt Line Cap 7.5/s · The Belt Line 넷 · The Interim Rule 끔). `npx vite-node 꼭-필요한-State.ts` */
import { widen, type MachineRules } from "../헛일-덜기-영역-짓기/시험셈/machine";
const s = { parentCount: 2, parentRate: 12, childCount: 3, childRate: 9, lineCap: 7.5 };
const base: MachineRules = { contiguous: false, lastChild: true, lastParent: true, sameOrder: false, adjacent: false, parentAll: true, childCap: true, lineCap: false, shares: false };
for (const [n, r] of [["+childCap", {}], ["+lineCap", { lineCap: true }]] as const) {
  const w = widen(s, 4, { ...base, ...r }, 1e9);
  const U = w.units.length;
  const cls: Map<string, string>[] = Array.from({ length: U + 1 }, () => new Map());
  for (const k of w.levels[U].keys()) cls[U].set(k, "A");
  const minimal: number[] = [];
  for (let t = U - 1; t >= 0; t--) {
    const ids = new Map<string, string>();
    for (const [k, node] of w.levels[t]) {
      const sig = node.edges.map((e) => [e.codes.join(""), cls[t + 1].get(e.next)]).filter(([, c]) => c !== "D").map(([a, c]) => a + ":" + c).sort().join(",");
      if (!sig) { cls[t].set(k, "D"); continue; }
      if (!ids.has(sig)) ids.set(sig, String(ids.size));
      cls[t].set(k, ids.get(sig)!);
    }
    minimal[t] = ids.size;
  }
  console.log(n, "total", w.total, "\n  지은 State  ", w.levels.slice(1, U).map((l) => l.size).join(" · "), "\n  꼭 필요한 State", minimal.slice(1, U).join(" · "));
}
