/**
 * Every find of a country with its id, for whoever sends people to one: `npx tsx scripts/finds/list.ts <region> [kind ...]`.
 * With --near x z: the ten closest to a point.
 */
import { FINDS, FIND_KINDS, REGIONS, findsOf, sitesOf, type FindDef, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

installRealLand();
// `| head` hangs up early, and that is nobody's mistake.
process.stdout.on('error', () => process.exit(0));
const args = process.argv.slice(2), near = args.indexOf('--near'), at = near < 0 ? null : { x: Number(args[near + 1]), z: Number(args[near + 2]) };
const [region, ...kinds] = (near < 0 ? args : args.slice(0, near)) as [RegionId, ...string[]];
if (!REGIONS[region]) { console.log(`Which country? ${Object.keys(REGIONS).join(' ')}`); process.exit(1); }
const sites = sitesOf(region).filter((s) => s.kind !== 'founding' && s.kind !== 'bridge' && s.name);
const from = (f: FindDef): string => { const [s] = [...sites].sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z)); return s ? `${Math.round(Math.hypot(s.x - f.x, s.z - f.z))} m from ${s.name}` : ''; };
let list = findsOf(region).filter((f) => !kinds.length || kinds.includes(f.kind));
if (at) list = [...list].sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)).slice(0, 10);
for (const f of list) console.log(`find('${f.kind}_${f.n}')`.padEnd(22), String(f.level).padStart(2), `${Math.round(f.x)} ${Math.round(f.z)}`.padEnd(12), f.name.padEnd(36), FIND_KINDS[f.kind].one.padEnd(24), from(f), f.link ? `-> ${FINDS[f.link]!.kind}_${FINDS[f.link]!.n}` : '');
console.log(`${list.length} finds`);
