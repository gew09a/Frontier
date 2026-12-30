import { FRONT_PLAN } from '@frontier/shared/frontline';

/** What a land says of a spot, as readLand hands it out or as the game asks for it. */
export interface Lie { height(x: number, z: number): number; water(x: number, z: number): { depth: number } | null }
/** Where somebody on foot gets to from the portal: squares of two metres, never up anything steeper than 0.84, never through deep water. */
export function onFoot(land: Lie): { reached(x: number, z: number): boolean; all(): Generator<{ x: number; z: number }> } {
  const STEP = 2, xs = FRONT_PLAN.nodes.map((n) => n.x), zs = FRONT_PLAN.nodes.map((n) => n.z), ROUND = 1900, X0 = Math.min(...xs) - ROUND, Z0 = Math.min(...zs) - ROUND, N = Math.ceil((Math.max(...xs) + ROUND - X0) / STEP), M = Math.ceil((Math.max(...zs) + ROUND - Z0) / STEP), seen = new Uint8Array(N * M);
  const cell = (x: number, z: number): number => Math.round((x - X0) / STEP) + N * Math.round((z - Z0) / STEP), q = [cell(FRONT_PLAN.start.x, FRONT_PLAN.start.z)], high = new Float32Array(N * M).fill(NaN), at = (i: number): number => (Number.isNaN(high[i]!) ? high[i] = land.height(X0 + STEP * (i % N), Z0 + STEP * Math.floor(i / N)) : high[i]!);
  seen[q[0]!] = 1;
  while (q.length) {
    const i = q.pop()!, c = i % N, r = Math.floor(i / N), h = at(i);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const u = c + a, v = r + b, j = v * N + u; if (u < 1 || v < 1 || u >= N - 1 || v >= M - 1 || seen[j]) continue;
      if (at(j) - h > 0.84 * STEP || (land.water(X0 + STEP * u, Z0 + STEP * v)?.depth ?? 0) > 1.2) continue;
      seen[j] = 1; q.push(j);
    }
  }
  return { reached: (x, z) => seen[cell(x, z)] === 1, *all() { for (let i = 0; i < N * M; i++) if (seen[i]) yield { x: X0 + STEP * (i % N), z: Z0 + STEP * Math.floor(i / N) }; } };
}
