import { fed } from './feed';
/** 레인 하나를 팔마다 정해 집게 하면 레인의 몇 %까지 쓰나 — 팔의 차례와 거리를 바꿔 가며 잰다: lone.ts <벨트> <틱> <손> */
const [belt, ticks, hand] = process.argv.slice(2).map(Number), arm = { ticks, stack: hand };
const show = (name: string, own: number[], far: boolean, shares: [number, number], cycle = 60) => {
  // 기계는 둘째 물건을 레인보다 많이 먹으려 한다 — 가동률 × 먹는 양이 곧 옮긴 양
  const counts = shares, use = fed(own.length, far, [arm, arm], belt, counts, cycle, (i) => own[i]);
  return `${name} ${far ? '먼' : '가까운'} ${((use * counts[1] * 60) / cycle).toFixed(1)}`;
};
const lane = belt / 2;
for (const cycle of [60, 240]) for (const far of [false, true]) {
  const c: [number, number] = [Math.ceil((lane * 0.4 * cycle) / 60), Math.ceil((lane * 1.1 * cycle) / 60)];
  console.log(`벨트 ${belt} · 팔 ${ticks}틱 손 ${hand} · 한 번 만드는 데 ${cycle}틱 · 레인 ${lane}/s |`, [[0, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0], [0, 1, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0]].map((o) => show(o.join(''), o, far, c, cycle)).join(' | '));
}
