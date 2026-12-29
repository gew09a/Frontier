/** `WORLD=frontline npx tsx scripts/frontline/learning.ts`: after how many hours somebody has learned what, and has his points (shared/src/frontline/gear/reckon.ts). */
import { ABILITIES } from '@frontier/shared';
import { reckon } from '@frontier/shared/frontline';

for (const c of ['warrior', 'mage', 'ranger'] as const) for (const company of [false, true]) {
  const r = reckon(c, company);
  console.log(`\n${c}, ${company ? 'with others' : 'alone'}`);
  console.log(`  abilities: ${r.lessons.map(([a, t]) => `${ABILITIES[a]?.name ?? a} ${t.toFixed(1)}`).join(', ')}`);
  console.log(`  points:    ${r.points.map((t) => t.toFixed(1)).join(', ')}`);
}
