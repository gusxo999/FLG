import { useEffect, useRef, useState } from 'react';
import type { Design, Options } from '../layout/design';
import type { Job } from '../recipe/job';
import type { Ask, Report, Tell } from './bench.worker';

export interface Run { options: Options; design?: Design; report?: Report; ms?: number; running?: { minutes: number; done: number }; fail?: { code: string; task: number } }

/** 후보마다 다르게 주는 것 — 찾는 차례의 씨앗과 바라는 가로 : 세로 */
export const VARIANTS: Options[] = [
  { seed: 1, slim: 1.3 }, { seed: 2, slim: 1 }, { seed: 3, slim: 0.6 }, { seed: 4, slim: 2 }, { seed: 5, slim: 1.3 }, { seed: 6, slim: 0.8 },
];
const NONE: Run[] = [];

/**
 * 일감 하나를 여러 일꾼에게 나눠 준다. 일감이 바뀌면 하던 일을 버리고 새로 시작한다.
 * 결과에는 어느 일감의 것인지를 함께 둔다 — 배치는 번호만 담으므로, 다른 일감의 이름표로 읽으면 틀린 그림이 된다.
 */
export function useBench(job: Job, round: number): Run[] {
  const [held, setHeld] = useState<{ job: Job; round: number; runs: Run[] }>({ job, round, runs: NONE });
  const pool = useRef<Worker[]>([]);
  useEffect(() => {
    let live = true;
    const list = VARIANTS.map((o) => ({ ...o, seed: o.seed! + round * VARIANTS.length }));
    const put = (i: number, r: Partial<Run>) => { if (live) setHeld((old) => (old.job === job && old.round === round ? { ...old, runs: old.runs.map((x, k) => (k === i ? { ...x, ...r } : x)) } : old)); };
    const start = () => {
      setHeld({ job, round, runs: list.map((options) => ({ options })) });
      const crew = Math.min(list.length, Math.max(2, (navigator.hardwareConcurrency || 4) - 2));
      let next = 0;
      const work = (w: Worker) => {
        const i = next++;
        if (i >= list.length) { w.terminate(); return; }
        w.onmessage = ({ data }: MessageEvent<Tell>) => {
          if (data.kind === 'design') put(i, { design: data.design });
          else if (data.kind === 'running') put(i, { running: { minutes: data.minutes, done: data.done } });
          else if (data.kind === 'report') { put(i, { report: data.report, ms: data.ms }); work(w); }
          else { put(i, { fail: { code: data.code, task: data.task } }); work(w); }
        };
        w.onerror = () => { put(i, { fail: { code: 'input', task: -1 } }); };
        w.postMessage({ work: job.work, arms: job.arms, cycle: job.cycle, options: list[i] } satisfies Ask);
      };
      for (let k = 0; k < crew; k++) {
        const w = new Worker(new URL('./bench.worker.ts', import.meta.url), { type: 'module' });
        pool.current.push(w);
        work(w);
      }
    };
    const t = setTimeout(start, 180);
    return () => { live = false; clearTimeout(t); pool.current.forEach((w) => w.terminate()); pool.current = []; };
  }, [job, round]);
  return held.job === job && held.round === round ? held.runs : NONE;
}
