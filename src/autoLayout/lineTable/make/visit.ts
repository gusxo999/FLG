/**
 * Option Table : The Visit Sequence Table — 모듈 하나에서 될 수 있는 Visit Sequence 전부. Module View 의 `Machine Count` 만 읽는다.
 *
 * 들르는 머신을 하나 이상 고르는 길을 모두 내고, 둘 이상이면 차례를 둘(번호가 커지는 쪽 · 작아지는 쪽) 둔다. 번호는 들르는 머신 수가 적은 것부터.
 * Visit Sequence 하나만 읽는 The Rule(The Interim Rule *이어진 번호*)이 켜 있으면 그것이 지운 Visit Sequence 는 행이 되지 않는다 — 번호는 비어 있다.
 */
import type { VisitSequenceRow } from "./types";

/** Visit Sequence 하나 — 셈이 쓰는 꼴. `mask` 의 비트 m − 1 이 머신 m 이다 */
export interface VisitSequence {
  no: number;
  /** 들르는 머신 번호 — 벨트가 들르는 차례대로 */
  seq: number[];
  mask: number;
  min: number;
  max: number;
  /** 마지막으로 들르는 머신 */
  last: number;
  /** 번호가 이어지나 */
  contiguous: boolean;
}

/** 머신이 이만큼보다 많은 끝은 셈하지 않는다 — Visit Sequence 가 2^n 에 가깝게 늘고, The State 의 무리 짝이 2^(N+M) 이다 */
export const MAX_MACHINES = 12;

/** 한 끝에서 될 수 있는 Visit Sequence 전부(지우기 전) */
export function visitSequences(n: number): VisitSequence[] {
  if (n > MAX_MACHINES) throw new Error(`머신 ${n} 대 — 한 끝에 ${MAX_MACHINES} 대보다 많으면 Visit Sequence 를 늘어놓지 않는다`);
  const out: VisitSequence[] = [];
  for (let size = 1; size <= n; size++) {
    for (let mask = 1; mask < 1 << n; mask++) {
      const set: number[] = [];
      for (let m = 1; m <= n; m++) if (mask & (1 << (m - 1))) set.push(m);
      if (set.length !== size) continue;
      const one = (seq: number[]) => out.push({
        no: out.length + 1, seq, mask, min: set[0], max: set[set.length - 1], last: seq[seq.length - 1],
        contiguous: set[set.length - 1] - set[0] + 1 === set.length,
      });
      one(set);
      if (size > 1) one([...set].reverse());
    }
  }
  return out;
}

/** 표의 행 — 남긴 Visit Sequence 마다 들르는 머신 하나씩 */
export function visitRows(module: string, seqs: readonly VisitSequence[]): VisitSequenceRow[] {
  return seqs.flatMap((s) => s.seq.map((m, i) => ({ module, visitSequence: s.no, visitOrder: i + 1, machineNumber: m })));
}
