/**
 * 규칙이 지운 수(`removedOf`)를 화면 밖에서 셈한다 — The Amount 를 읽는 The Rule 을 혼자 켠 셈이 느린 판이 있어(6 × 6 에서 276 초)
 * 줄 표 화면이 그 표를 펼칠 때만 부른다. 받는 것은 품목 줄 하나 · 고른 The Belt Line 수 · The Rule Table · The Count Setting Table, 돌려주는 것은 [RemovedResult] 그대로다.
 */
import { removedOf } from "../../../autoLayout/lineTable/make/removed";
import type { CountSettingRow, ItemLinkInput, RemovedResult, RuleRow } from "../../../autoLayout/lineTable/make/types";

export interface RemovedRequest { input: ItemLinkInput; beltLineCount: number; rules: RuleRow[]; setting: CountSettingRow; timeLimitMs: number }
export type RemovedResponse = { ok: true; result: RemovedResult } | { ok: false; error: string };

self.onmessage = (e: MessageEvent<RemovedRequest>) => {
  const { input, beltLineCount, rules, setting, timeLimitMs } = e.data;
  let out: RemovedResponse;
  try { out = { ok: true, result: removedOf(input, beltLineCount, rules, setting, { until: performance.now() + timeLimitMs, limitMs: timeLimitMs }) }; }
  catch (err) { out = { ok: false, error: (err as Error).message }; }
  (self as unknown as Worker).postMessage(out);
};
