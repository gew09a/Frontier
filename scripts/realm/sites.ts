import { REGIONS, contHeight, contRoadDistance, sitesOf, surveyOf, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { shoreDistance } from '../../packages/shared/src/realm/ground.ts';

/** What the land offers an author. Run: npx tsx scripts/realm/sites.ts <region> */
const region = process.argv[2] as RegionId;
if (!REGIONS[region]) { console.error(`Which region? ${Object.keys(REGIONS).join(', ')}`); process.exit(2); }
installRealLand();
const s = surveyOf(region)!, list = sitesOf(region), n: Record<string, number> = {}, way = (dx: number, dz: number): string => ['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'][Math.round(((Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8]!, town = list.find((x) => x.kind === 'town' || x.kind === 'capital')!;
console.log(`${REGIONS[region].name}, levels ${REGIONS[region].levels.join(' to ')}: ${s.maxX - s.minX} by ${s.maxZ - s.minZ} m. "${REGIONS[region].blurb}"\nEach site by its own id or by kind and number. Distances are from the town.\n`);
for (const x of list) { const i = n[x.kind] = (n[x.kind] ?? 0) + 1, d = Math.hypot(x.x - town.x, x.z - town.z), road = contRoadDistance(x.x, x.z), sea = shoreDistance(x.x, x.z); console.log(`${`${x.kind}#${i}`.padEnd(13)} ${x.id.padEnd(26)} ${(x.name ?? '').padEnd(24)} ${d < 1 ? '' : `${Math.round(d)} m ${way(x.x - town.x, x.z - town.z)}`.padEnd(10)} height ${Math.round(contHeight(x.x, x.z))}${road < 20 ? ', by a road' : ''}${sea < 50 ? `, water ${sea} m off` : ''}, room ${x.r} m`); }
