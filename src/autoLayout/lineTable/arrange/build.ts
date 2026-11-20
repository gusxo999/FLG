/**
 * 조율 — split belt 후보 하나를 짓고(도형) 놓기 파일로 찍은 뒤(찍기) 다시 읽어 견준다(다시 읽기). 고르지 않고 좌표도 내지 않는다.
 *
 * 지금 범위는 계획서 Step 1 — 품목 하나 · split belt 후보 하나. 어느 split belt 후보를 지을지는 부르는 쪽이 정한다
 * (현재 목표는 *첫 split belt 후보를 시키는 대로* — 사용자 2026-11-11). 못 지으면 까닭을 내고 멈춘다 — 다음 split belt 후보를 지어 보지 않는다.
 */
import { lineRecord } from "../record";
import type { CandidateRow, LinkSpec } from "../types";
import { placeFileOf, type PlaceFile } from "./emit";
import { readBack, type ReadBack } from "./readBack";
import { shapeOf } from "./shape";
import type { ArrangeResult, Built } from "./types";

export type Arranged =
  | { ok: true; built: Built; file: PlaceFile; read: ReadBack; same: boolean }
  | Extract<ArrangeResult, { ok: false }>;

/** 짓고 · 찍고 · 다시 읽는다. `same` — 다시 읽은 줄마다의 child · parent(차례까지)가 받은 split belt 후보와 같다 */
export function arrange(spec: LinkSpec, cand: CandidateRow, title = `The Belt Line ${cand.lineCount} 개`): Arranged {
  const r = shapeOf(spec, cand);
  if (!r.ok) return r;
  const file = placeFileOf(spec, r.built, `${title} — ${lineRecord(cand.lines, null).replace(/\n/g, " / ")}`);
  const read = readBack(file.place);
  const want = cand.lines.map((l) => JSON.stringify({ child: l.child, parent: l.parent })).sort();
  const got = read.lines.map((l) => JSON.stringify({ child: l.child, parent: l.parent })).sort();
  const same = read.problems.length === 0 && want.length === got.length && want.every((w, i) => w === got[i]);
  return { ok: true, built: r.built, file, read, same };
}
