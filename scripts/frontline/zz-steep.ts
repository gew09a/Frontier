import { contSlope, biomeAt } from '../../packages/shared/src/index.ts';
import { settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { CRAFT_NODES } from '../../packages/shared/src/crafts/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand(); settleFrontline();
const steep = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, contSlope(x + Math.sin(a * 0.785) * 8, z + Math.cos(a * 0.785) * 8, 3)); return m; };
for (const n of CRAFT_NODES.filter((n) => n.zone === 'continent' && /strand_iron/.test(n.id) && Math.hypot(n.x + 202, n.z + 878) < 330)) console.log(n.id, Math.round(n.x), Math.round(n.z), 'steep', steep(n.x, n.z).toFixed(2), biomeAt(n.x, n.z), 'away', Math.round(Math.hypot(n.x + 202, n.z + 878)));
