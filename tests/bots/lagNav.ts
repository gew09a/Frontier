import { performance } from 'node:perf_hooks';
import { DUNGEONS, groundOf, navField, buildNav, collisionForZone, dungeonZone } from '@frontier/shared';
const def = DUNGEONS.drowned_abbey, zone = collisionForZone(dungeonZone(def)), t = performance.now(), nav = buildNav(zone, groundOf(def.id).inside); console.log('buildNav', (performance.now() - t).toFixed(0), 'ms');
for (let k = 0; k < 3; k++) { const a = performance.now(); for (let i = 0; i < 20; i++) navField(nav, 4 + i * 0.7, -20 + i * 0.3, 120); console.log('navField', ((performance.now() - a) / 20).toFixed(2), 'ms'); }
process.exit(0);
