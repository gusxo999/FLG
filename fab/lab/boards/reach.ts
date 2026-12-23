/**
 * 기존 앱의 가동률 계산기를 지하벨트의 실제 사거리로 돌린다.
 *
 * 기존 앱은 지하벨트의 짝을 늘 여덟 칸 안에서만 찾는다(`docs/analysis/flow-model.md` 의 미결 결함 #5). 아홉 칸 넘게 건너는 판은 줄이 끊긴 것으로 나온다.
 * 기존 앱의 파일은 고치지 않는다. 두 파일을 읽어 그 상수만 바꾼 사본을 git 에 올리지 않는 폴더에 적고, 그 사본을 불러온다.
 * 짝을 이보다 멀리서 찾는 일이 없으려면, 부르는 쪽이 같은 종류의 입구와 출구를 그 종류의 사거리 안에만 놓아야 한다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type * as Simulate from "../../../src/analysis/flow/simulate";

/** 사본의 모든 것 */
export async function reachingAll(tiles: number): Promise<typeof Simulate> {
  const from = "../src/analysis/flow", to = "data/local/flow", up = "../../../../src";
  mkdirSync(to, { recursive: true });
  for (const f of ["graph", "simulate"]) {
    let s = readFileSync(`${from}/${f}.ts`, "utf8").replace(/from '\.\.\/\.\.\//g, `from '${up}/`).replace(/from '\.\/(?!graph')/g, `from '${up}/analysis/flow/`);
    if (f === "graph") { const was = "const MAX_UNDERGROUND_FALLBACK = 8;"; if (!s.includes(was)) throw new Error("기존 앱의 상수가 바뀌었다"); s = s.replace(was, `const MAX_UNDERGROUND_FALLBACK = ${tiles};`); }
    // 여럿이 함께 돌 때 남이 읽는 파일을 다시 쓰지 않는다
    const file = `${to}/${f}.ts`;
    if (!existsSync(file) || readFileSync(file, "utf8") !== s) writeFileSync(file, s);
  }
  return (await import(/* @vite-ignore */ `../../${to}/simulate.ts`)) as typeof Simulate;
}
export const reaching = async (tiles: number): Promise<typeof Simulate.simulateLayout> => (await reachingAll(tiles)).simulateLayout;
