/**
 * 출처 창(FormulaView 의 SourceModal)이 본 차례 — 브라우저의 뒤로 · 앞으로와 같은 규칙이다(2026-12-19 사용자 *"히스토리를 기억해서, 이전페이지 되돌아가기, 다음페이지로 가기"*).
 *   새 출처를 누르면 지금 자리 뒤의 페이지를 버리고 그 뒤에 붙인다. 지금 보는 것을 다시 누르면 늘지 않는다
 *   창을 닫아도 차례는 남는다 — 창이 본문을 가려 닫고 다른 수를 누르는 일이 잦으므로, 그때마다 지우면 되돌아갈 곳이 없다
 */

/** 출처 창의 한 페이지 — 식 속 수(장부의 id)이거나 받은 값 둘로 셈한 변수 */
export interface SrcPage { kind: "num" | "var"; key: string }
export interface SrcHistory { pages: readonly SrcPage[]; at: number; open: boolean }

export const NO_HISTORY: SrcHistory = { pages: [], at: -1, open: false };

/** 출처를 누른다 — 창을 열고 그 페이지로 간다 */
export function visit(h: SrcHistory, kind: SrcPage["kind"], key: string): SrcHistory {
  const cur = h.pages[h.at];
  if (cur && cur.kind === kind && cur.key === key) return h.open ? h : { ...h, open: true };
  return { pages: [...h.pages.slice(0, h.at + 1), { kind, key }], at: h.at + 1, open: true };
}

/** 이전 페이지(−1) · 다음 페이지(+1) — 갈 곳이 없으면 그대로 */
export function move(h: SrcHistory, by: -1 | 1): SrcHistory {
  return h.pages[h.at + by] ? { ...h, at: h.at + by } : h;
}

export const close = (h: SrcHistory): SrcHistory => (h.open ? { ...h, open: false } : h);
