import { CONTINENT } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { armyCommand, armyOf } from '../../packages/server/src/dev/army.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { createArena } from './arena.ts';
installRealLand();
const a = createArena(CONTINENT, 3, { start: 'continent' }), s = a.join('warrior'); s.p.god = true;
teleportPlayer(a.zone, s.p, -1230, -510, Math.PI); for (let i = 0; i < 100; i++) a.run(50);
s.input.yaw = Math.PI; s.input.mz = -1; a.run(500); s.halt(); a.run(500);
console.log(armyCommand(a.zone, s.p, 100, 'come'), a.zone.tick);
for (let t = 0; t < 12; t++) { a.run(1000); const n: Record<string, number> = {}; for (const e of armyOf(a.zone)) { const k = `${e.ai.state}/${e.state}${e.ai.quits ? `:${e.ai.quits}` : ''}`; n[k] = (n[k] ?? 0) + 1; } const d = armyOf(a.zone).map((e) => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z)).sort((x, y) => x - y); console.log(t, JSON.stringify(n), d[0]?.toFixed(0), d.at(-1)?.toFixed(0)); }
process.exit(0);
