/** Which of the spots in a list a cave fits into best: `WORLD=frontline npx tsx scripts/frontline/cave-spots.ts mouths.json`, a list of [x, z, yaw] by the cave's id; yaw looks out of the rock. For lands/<land>.ts, `wilds`. */
import { readFileSync } from 'node:fs';
import { contHeight, waterAt } from '../../packages/shared/src/index.ts';
import { FRONT_WILDS, planDelve, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { onFoot } from '../../packages/server/test/frontFeet.ts';
installRealLand(); settleFrontline(); const feet = onFoot({ height: contHeight, water: waterAt });
for (const [id, list] of Object.entries(JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as Record<string, [number, number, number][]>)) {
  const w = FRONT_WILDS.find((q) => q.id === id)!, good = list.flatMap(([x, z, yaw]) => { if (!feet.reached(x, z)) return []; const p = planDelve({ ...w, x, z, yaw }, contHeight, false), m = p.mouths[0]!; return p.bank >= 2.6 && p.cover >= 1 && waterAt(m.x, m.z) === null && Math.hypot(m.x - x, m.z - z) < 11 ? [`${x},${z},${yaw.toFixed(2)} bank ${p.bank.toFixed(1)} cover ${p.cover.toFixed(1)}`] : []; });
  console.log(`${id}: ${good.length} of ${list.length}; ${good.slice(0, 5).join(' | ')}`);
}
process.exit(0);
