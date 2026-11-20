/**
 * 작은 선형 계획 — 최대화 c·y, A·y ≤ b, y ≥ 0. 값을 돌려준다(풀 수 없으면 −∞, 끝없으면 +∞).
 *
 * 줄 표([query.ts](./query.ts))가 split belt 후보 하나의 *줄의 양이 움직이는 범위* 가 비어 있지 않은지,
 * 그 범위의 끝이 어디인지를 잴 때 쓴다. 줄의 양은 이어진 값이라 격자로 훑지 않고 부등식으로 푼다
 * (정의 3판 §3.2 · `tempPlanDocs/split-belt-…-정리/끊는-길.cjs` 의 `lpMax` 를 옮겼다).
 *
 * 두 단계 단체법 · Bland 규칙 — 같은 꼭짓점을 맴돌지 않는다. 변수와 식이 수십 개라 이것으로 넉넉하다.
 * 무엇을 모르는 수로 놓고 결과를 어떻게 읽나(같음을 뺀 부등식의 ε · 끝을 넣나)는 `docs/auto-layout/lineTable/선형-계획.md`.
 */
export function lpMax(A: readonly number[][], b: readonly number[], c: readonly number[]): number {
  const m = b.length, n = c.length, E = 1e-9;
  const D = Array.from({ length: m + 2 }, () => new Float64Array(n + 2));
  const B = new Int32Array(m), Nn = new Int32Array(n + 1);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) D[i][j] = A[i][j];
    B[i] = n + i; D[i][n] = -1; D[i][n + 1] = b[i];
  }
  for (let j = 0; j < n; j++) { Nn[j] = j; D[m][j] = -c[j]; }
  Nn[n] = -1; D[m + 1][n] = 1;

  const pivot = (r: number, s: number) => {
    const inv = 1 / D[r][s];
    for (let i = 0; i < m + 2; i++) if (i !== r && D[i][s] !== 0) {
      const f = D[i][s] * inv;
      for (let j = 0; j < n + 2; j++) if (j !== s) D[i][j] -= D[r][j] * f;
      D[i][s] = -f;
    }
    for (let j = 0; j < n + 2; j++) if (j !== s) D[r][j] *= inv;
    D[r][s] = inv;
    const t = B[r]; B[r] = Nn[s]; Nn[s] = t;
  };
  const simplex = (phase: 1 | 2): boolean => {
    const x = phase === 1 ? m + 1 : m;
    for (;;) {
      let s = -1;
      for (let j = 0; j <= n; j++) {
        if (phase === 2 && Nn[j] === -1) continue;
        if (D[x][j] < -E && (s === -1 || Nn[j] < Nn[s])) s = j;
      }
      if (s === -1) return true;
      let r = -1;
      for (let i = 0; i < m; i++) {
        if (D[i][s] < E) continue;
        if (r === -1) { r = i; continue; }
        const a = D[i][n + 1] / D[i][s], q = D[r][n + 1] / D[r][s];
        if (a < q - E || (Math.abs(a - q) <= E && B[i] < B[r])) r = i;
      }
      if (r === -1) return false;
      pivot(r, s);
    }
  };

  let r = 0;
  for (let i = 1; i < m; i++) if (D[i][n + 1] < D[r][n + 1]) r = i;
  if (m > 0 && D[r][n + 1] < -E) {
    pivot(r, n);
    if (!simplex(1) || D[m + 1][n + 1] < -E) return -Infinity;
    for (let i = 0; i < m; i++) if (B[i] === -1) {
      let s = -1;
      for (let j = 0; j <= n; j++) if (s === -1 || D[i][j] < D[i][s] || (D[i][j] === D[i][s] && Nn[j] < Nn[s])) s = j;
      pivot(i, s);
    }
  }
  if (!simplex(2)) return Infinity;
  return D[m][n + 1];
}
