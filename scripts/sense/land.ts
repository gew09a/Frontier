import { BOOKS, settleRealm, type RegionId, type Trouble } from '@frontier/shared';
import { landDrawn, landTroubles } from '../../packages/client/src/render/env/continent/sense.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/** Does the continent make sense, outside its towns? `npx tsx scripts/sense/land.ts [--list] [--kinds] [country …] [rule …]`: how many things break which rule, by country. */
installRealLand(); settleRealm();
const args = process.argv.slice(2), list = args.includes('--list'), kinds = args.includes('--kinds'), ids = BOOKS.map((b) => b.id), where = args.filter((a): a is RegionId => (ids as string[]).includes(a)), only = args.filter((a) => !a.startsWith('--') && !(ids as string[]).includes(a));
const table = new Map<string, Map<string, number>>(), by = new Map<string, number>(); let n = 0;
for (const id of where.length ? where : ids) {
  const drawn = landDrawn(id), t0 = Date.now(), all: Trouble[] = landTroubles(id, drawn, only.length ? new Set(only) : null).filter((t) => only.length === 0 || only.includes(t.rule)); n += drawn.length; if (list || kinds) console.error(id, drawn.length, `${((Date.now() - t0) / 1000).toFixed(0)} s, ${Math.round(process.memoryUsage().rss / 1e6)} MB`);
  for (const t of all) {
    const row = table.get(t.rule) ?? new Map<string, number>(); table.set(t.rule, row); row.set(id, (row.get(id) ?? 0) + 1);
    const k = `${t.rule} ${t.what}${t.rule === 'clip' ? ` / ${/into (\S+)/.exec(t.say)![1]}` : ''}`; by.set(k, (by.get(k) ?? 0) + 1);
    if (list) console.log(`${id} ${t.rule.padEnd(7)} ${t.what.padEnd(16)} ${t.x.toFixed(1).padStart(8)} ${t.z.toFixed(1).padStart(8)}  ${t.say}`);
  }
}
const cols = where.length ? where : ids;
console.log(`${n} things looked at`); console.log(''.padEnd(8), cols.map((c) => c.slice(0, 6).padStart(7)).join(''), '    all');
for (const [rule, row] of table) console.log(rule.padEnd(8), cols.map((c) => String(row.get(c) ?? 0).padStart(7)).join(''), String([...row.values()].reduce((a, b) => a + b, 0)).padStart(7));
if (kinds) for (const [k, c] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 70)) console.log(String(c).padStart(6), k);
process.exit(0);
