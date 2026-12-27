/**
 * How much of the dry ground has something with a point within 100 m, without finds and with them:
 * `npx tsx scripts/finds/cover.ts [region ...]`. Stricter than scripts/realm/reasons.ts: what the land has a name for
 * and nobody has put anything into does not count. LEFT stands before a country the test would not let pass (finds.test.ts, on its own grid).
 */
import { HOLDS, REGIONS, REGION_IDS, findsOf, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { counts, thereAlready } from './ground.ts';

installRealLand();
const named = process.argv.slice(2) as RegionId[], pct = (n: number, of: number): string => `${Math.round((100 * n) / of)} %`.padStart(6), STEP = 25;
console.log('country           km2  without finds or holds  with holds  with finds   finds');
/** The share of a country, on the grid of the test. */
const asked = (id: RegionId): number => { const there = [...thereAlready(id, true), ...HOLDS.filter((h) => h.region === id).map((h) => ({ x: h.x, z: h.z, r: h.r })), ...findsOf(id).map((f) => ({ x: f.x, z: f.z, r: 0 }))]; let n = 0, near = 0; for (let x = -5103; x < 5120; x += 37) for (let z = -5103; z < 5120; z += 37) { if (!counts(x, z, id)) continue; n++; if (there.some((s) => Math.hypot(s.x - x, s.z - z) - s.r < 100)) near++; } return near / n; };
let all = 0, had = 0, held = 0, has = 0, sum = 0;
for (const id of named.length ? named : REGION_IDS) {
  const there = thereAlready(id, true), holds = HOLDS.filter((h) => h.region === id), finds = findsOf(id);
  let n = 0, a = 0, b = 0, c = 0;
  for (let x = -5100; x < 5120; x += STEP) for (let z = -5100; z < 5120; z += STEP) {
    if (!counts(x, z, id)) continue;
    n++;
    const one = there.some((s) => Math.hypot(s.x - x, s.z - z) - s.r < 100), two = one || holds.some((h) => Math.hypot(h.x - x, h.z - z) - h.r < 100);
    if (one) a++; if (two) b++; if (two || finds.some((f) => Math.hypot(f.x - x, f.z - z) < 100)) c++;
  }
  console.log(REGIONS[id].name.padEnd(17), ((n * STEP * STEP) / 1e6).toFixed(1).padStart(3), pct(a, n).padStart(22), pct(b, n).padStart(11), pct(c, n).padStart(11), String(finds.length).padStart(7));
  { const t = asked(id); if (t < 0.9) console.log(`LEFT ${id}: only ${(t * 100).toFixed(1)} % of the country has something within 100 m, 90 are asked`); }
  all += n; had += a; held += b; has += c; sum += finds.length;
}
console.log('all'.padEnd(17), ((all * STEP * STEP) / 1e6).toFixed(1).padStart(3), pct(had, all).padStart(22), pct(held, all).padStart(11), pct(has, all).padStart(11), String(sum).padStart(7));
