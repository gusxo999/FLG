/**
 * The Split Belt Candidate 만들기를 화면 밖에서 셈한다 — 품목 줄에 따라 몇 초 걸려(U11 의 The Belt Line 넷 · 약 8 초) 화면이 멈추지 않게.
 * 받는 것은 품목 줄 하나와 The Rule Table · The Count Setting Table, 돌려주는 것은 [MakeResult] 그대로다(Map 도 structured clone 으로 건넌다).
 */
import { makeItemLink } from "../../../autoLayout/lineTable/make/build";
import type { CountSettingRow, ItemLinkInput, MakeResult, RuleRow } from "../../../autoLayout/lineTable/make/types";

export interface MakeRequest { id: number; input: ItemLinkInput; rules: RuleRow[]; setting: CountSettingRow }
export type MakeResponse = { id: number; ok: true; result: MakeResult } | { id: number; ok: false; error: string };

self.onmessage = (e: MessageEvent<MakeRequest>) => {
  const { id, input, rules, setting } = e.data;
  let out: MakeResponse;
  try { out = { id, ok: true, result: makeItemLink(input, rules, setting) }; } catch (err) { out = { id, ok: false, error: (err as Error).message }; }
  (self as unknown as Worker).postMessage(out);
};
