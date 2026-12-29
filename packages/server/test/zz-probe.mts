import { FRONT_PLAN as plan, bordersOf } from '@frontier/shared/frontline';
import { installRealLand } from '../src/world/land.ts';
installRealLand(); const all = bordersOf(plan).flatMap((b) => b.stretches), d = (o: {x:number;z:number}) => { let m = 1e9, id = ''; for (const s of all) for (const p of s.points) { const q = Math.hypot(p.x - o.x, p.z - o.z); if (q < m) { m = q; id = s.id; } } return `${Math.round(m)} ${id}`; };
for (const p of plan.pickets) console.log('picket', p.id, p.r, d(p)); for (const p of plan.wilds) console.log('wild', p.id, p.r, d(p));
