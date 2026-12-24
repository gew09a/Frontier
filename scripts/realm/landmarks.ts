import { planOf, lookouts, sees, tallIn, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
/**
 * Whether one always has something to steer by: for every forty metres of road, what tall thing one sees from there, over the
 * hills and past the trees: `npx tsx scripts/realm/landmarks.ts <region ...> [--list]`.
 */
installRealLand();
for (const id of process.argv.slice(2).filter((a) => !a.startsWith('-')) as RegionId[]) {
  const tall = tallIn(id, planOf(id)!.structures), stops = lookouts(id), blind: string[] = [], by = new Map<string, number>();
  for (const { x, z } of stops) { const kinds = new Set(tall.filter((t) => sees(x, z, t)).map((t) => t.kind)); if (!kinds.size) blind.push(`${x.toFixed(0)}/${z.toFixed(0)}`); for (const k of kinds) by.set(k, (by.get(k) ?? 0) + 1); }
  console.log(`${id.padEnd(12)} ${stops.length} stops, ${(100 * (1 - blind.length / Math.max(1, stops.length))).toFixed(0)}% see something tall (${tall.length} there are); ${[...by].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  if (process.argv.includes('--list')) console.log(`  blind: ${blind.join(' ')}`);
}
