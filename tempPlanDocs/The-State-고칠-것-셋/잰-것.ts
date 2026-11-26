/**
 * 계획서 §1.3 의 표를 잰 스크립트 — `npx vite-node tempPlanDocs/The-State-고칠-것-셋/잰-것.ts <N> <d> <M> <p> <cap> <L> <adjacent 0|1> [between|levels|make]`
 *
 * 모든 The Rule 을 켠 앱의 기본(이어진 번호 · 두 끝에서 같은 차례 를 켬)에서, 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 를
 * 켜나(1) 끄나(0)를 견준다. 두 끝에서 같은 차례 가 켜져 있으면 그것이 지우는 경우는 같으므로(The-State §6.2 곁 사실),
 * 끈 쪽의 The State 수가 곧 문제 3 을 고친 뒤의 수다 — Step 1(2026-11-26) 뒤로는 코드가 그렇게 셈해 켜나 끄나 같다.
 *   between  The Belt Line 사이를 읽는 The Rule 만 켠 셈(`build.ts` 의 countAt 이 The Rule 마다 돌리는 셈)
 *   levels   세 The Rule(The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Belt Line 하나는 The Belt Line Cap 까지)까지 켠 마지막 셈
 *   make     makeItemLink 전체
 * 기억이 모자라면 Node 가 멈춘다 — `NODE_OPTIONS=--max-old-space-size=4096` 으로 한도를 두고 돌렸다(2026-11-26).
 */
import { forward, stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { makeItemLink } from "../../src/autoLayout/lineTable/make/build";
import { ruleTable } from "../../src/autoLayout/lineTable/make/rules";

const a = process.argv.slice(2);
const [N, d, M, p, cap, L] = a.slice(0, 6).map(Number);
const adj = a[6] === "1";
const mode = a[7] ?? "levels";
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const t0 = Date.now();
if (mode === "levels" || mode === "between") {
  const CS = visitSequences(M).filter((s) => s.contiguous), PS = visitSequences(N).filter((s) => s.contiguous);
  const ctx = stateCtx(spec, CS, PS, { lastChild: true, lastParent: true, sameOrder: true, adjacent: adj, amount: mode !== "between" });
  const levels = forward(ctx, L);
  const filled = levels.map((l) => { let n = 0; for (const { count } of l.values()) n += count; return n; });
  console.log(JSON.stringify({ N, d, M, p, cap, L, adj, mode, states: levels.map((l) => l.size), filled, ms: Date.now() - t0, heapMB: Math.round(process.memoryUsage().heapUsed / 1e6) }));
} else {
  const r = makeItemLink({ itemLink: "x", childModule: "x", parentModule: "0", spec }, ruleTable({ adjacent: adj }));
  console.log(JSON.stringify({ N, d, M, p, cap, adj, beltLineCount: r.beltLineCount, stopped: r.stopped, chosen: r.candidate?.lines.map((l) => [l.child, l.parent]), ms: Date.now() - t0, heapMB: Math.round(process.memoryUsage().heapUsed / 1e6) }));
}
