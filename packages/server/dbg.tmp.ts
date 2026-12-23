import { PLACES, realmCell, REGIONS, BOOKS } from '@frontier/shared';
import { foundingSites, planOf } from '@frontier/shared/settlements';
import { installRealLand } from './src/world/land.ts';
import { surveyRealm } from './src/world/realm/settle.ts';
installRealLand(); surveyRealm();
console.log('books', BOOKS.map((b) => b.id).join());
const near = (s: any, r: number) => { let sp = 0, st = 0, pe = 0; for (let cx = Math.floor((s.x - r) / 64); cx <= Math.floor((s.x + r) / 64); cx++) for (let cz = Math.floor((s.z - r) / 64); cz <= Math.floor((s.z + r) / 64); cz++) { const c: any = realmCell(cx, cz); if (!c) continue; const inn = (q: any) => Math.hypot(q.x - s.x, q.z - s.z) < r; sp += (c.spawns ?? []).filter(inn).length; st += (c.structures ?? []).filter(inn).length; pe += (c.people ?? []).filter(inn).length; } return `${sp}/${st}/${pe}`; };
for (const s of foundingSites()) { const c = planOf(s).centre; const pl = Object.entries(PLACES).filter(([, p]: any) => Math.hypot(p.x - s.x, p.z - s.z) < 260).map(([k, p]: any) => `${k}@${Math.round(Math.hypot(p.x - s.x, p.z - s.z))}r${p.r}`); console.log(s.id, 'spawns/structures/people <50:', near(c, 50), '<90:', near(c, 90), '<140:', near(c, 140), '<200:', near(c, 200), pl.join(' ')); }
