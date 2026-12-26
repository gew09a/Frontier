import { BOOKS, planOf, ruled } from '@frontier/shared';
import { audit, faults } from '../reach.ts';
import { arrowIn } from './arrow.ts';

/**
 * The last word on a country that has been settled: real feet go to everything in it (scripts/reach.ts), and the arrow on the map is asked for
 * the way to every place near a settlement. The same two questions as in tests/integration/reach.test.ts. npx tsx scripts/settle/judge.ts [country ...].
 */
const named = process.argv.slice(2).filter((a) => !a.startsWith('-'));
for (const b of BOOKS) {
  if (!ruled(b.id) || (named.length && !named.includes(b.id))) continue;
  const r = audit(b.id), wrong = faults(r), arrow = arrowIn(b.id); let n = 0;
  for (const i of wrong) console.log(`  ${b.id}: ${i.kind} ${i.id} at ${Math.round(i.x)}, ${Math.round(i.z)}: ${i.state}, ${i.secs} s, before ${i.before}`);
  for (const p of planOf(b.id)!.places.values()) if (!p.hub) { const w = arrow.wrong(p.outline, p.row.levels?.[0] ?? 30); if (w) { n++; console.log(`  ${b.id}: the arrow to ${p.row.id.slice(b.id.length + 1)}, ${w}`); } }
  console.log(`${b.def.name}: ${r.items.length} things walked to, ${wrong.length} with something wrong; ${n} places the arrow does not find well.`);
}
