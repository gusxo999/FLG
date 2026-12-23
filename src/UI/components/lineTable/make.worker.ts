/**
 * 품목 줄 하나의 다섯 걸음(경우의 수 식 초안 1 의 뼈대 · 2026-12-07)을 화면 밖에서 셈한다 — 식은 빠르지만 머신이 많으면 만드는 법의 표가 커서 화면이 멈추지 않게 둔다.
 * 받는 것은 품목 줄 하나, 돌려주는 것은 [MakeResult] 그대로다(식의 걸음은 함수를 빼고 담았다 — bigint · Map 도 structured clone 으로 건넌다).
 */
import { makeItemLink } from "../../../autoLayout/lineTable/make/build";
import type { ItemLinkInput, LinePick, MakeResult } from "../../../autoLayout/lineTable/make/types";

/** `pick` — 원점의 띠에서 고른 줄 수(없으면 바닥) */
export interface MakeRequest { id: number; input: ItemLinkInput; pick?: LinePick }
export type MakeResponse = { id: number; ok: true; result: MakeResult } | { id: number; ok: false; error: string };

self.onmessage = (e: MessageEvent<MakeRequest>) => {
  const { id, input, pick } = e.data;
  let out: MakeResponse;
  try { out = { id, ok: true, result: makeItemLink(input, pick) }; } catch (err) { out = { id, ok: false, error: (err as Error).message }; }
  (self as unknown as Worker).postMessage(out);
};
