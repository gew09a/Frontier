import { CELL_M, cellOf, contHeight, contSlope, dry, planOf, reachIn, realmCell, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
/** Where to stand to see a set piece well, for the photographer: `npx tsx scripts/realm/views.ts <region> <kind[/n][@area][:metres]> ...` prints `name:x/z>x/z` lines. */
installRealLand();
const [region, ...kinds] = process.argv.slice(2), p = planOf(region as RegionId)!, hubs = [...p.places.values()].filter((q) => q.hub);
for (const w of kinds) {
  const [rest = '', far = ''] = w.split(':'), [what = '', where] = rest.split('@'), [kind = '', no = '0'] = what.split('/'), D = Number(far) || 30, o = where ? p.places.get(`${region}:${where}`)?.outline : undefined, found = p.structures.filter((s) => s.kind === kind && (!o || reachIn(o, s.x, s.z) < 1) && !hubs.some((h) => reachIn(h.outline, s.x, s.z) < 1.1)), seen: { x: number; z: number }[] = [];
  for (const s of found) if (!seen.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 70)) seen.push(s);
  const s = seen[+no]; if (!s) { console.log(`# ${w}: only ${seen.length}`); continue; }
  const near = p.structures.filter((q) => Math.hypot(q.x - s.x, q.z - s.z) < D), cx = near.reduce((n, q) => n + q.x, 0) / near.length, cz = near.reduce((n, q) => n + q.z, 0) / near.length;
  let best = null as { x: number; z: number } | null, score = -Infinity;
  for (let i = 0; i < 24; i++) for (const d of [D, D * 1.25]) {
    const a = (i / 24) * Math.PI * 2, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
    if (!dry(x, z) || contSlope(x, z) > 0.4 || p.structures.some((q) => Math.hypot(q.x - x, q.z - z) < 5)) continue;
    // Trees and boulders in the way, and whether one looks down on it a little.
    let way = 0; for (let k = 0.1; k < 0.85; k += 0.1) { const px = x + (cx - x) * k, pz = z + (cz - z) * k; for (const t of realmCell(cellOf(px), cellOf(pz)).scatter) if (Math.hypot(t.x - px, t.z - pz) < t.r + 2.4) way++; if (contHeight(px, pz) > contHeight(x, z) + 1.6) way++; }
    const v = Math.min(3, contHeight(x, z) - contHeight(cx, cz)) - way * 1.5; if (v > score) { score = v; best = { x, z }; }
  }
  const area = [...p.places].find(([, q]) => reachIn(q.outline, cx, cz) < 1)?.[0].split(':')[1] ?? 'wild';
  console.log(best ? `see=${region!.slice(0, 4)}_${kind}${no}_${area}:${best.x.toFixed(0)}/${best.z.toFixed(0)}>${cx.toFixed(0)}/${cz.toFixed(0)}` : `# ${w}: nowhere to stand`);
}
void CELL_M;
