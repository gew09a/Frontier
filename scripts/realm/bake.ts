import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BOOKS, bookOf, freshPlan, packPlan, planKey, written } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Writes down where everything in a region stands, so that nobody has to work it out while the game runs.
 * Run after every change to hubs, areas, camps, people, things or the land: npx tsx scripts/realm/bake.ts [region ...]
 * Without names: all whose paper is out of date (`--all`: all of them). `--check`: write nothing, only say which are.
 */
const DIR = new URL('../../packages/shared/assets/realm/', import.meta.url), args = process.argv.slice(2), named = args.filter((a) => !a.startsWith('-'));
installRealLand();
mkdirSync(DIR, { recursive: true });
const fileOf = (id: string): URL => new URL(`${id}.json`, DIR);
const keyIn = (id: string): string => { try { return (JSON.parse(readFileSync(fileOf(id), 'utf8')) as { key: string }).key; } catch { return ''; } };
const books = named.length ? named.map((n) => { const b = bookOf(n); if (!b) throw new Error(`no region called ${n}`); return b; }) : BOOKS.filter((b) => args.includes('--all') || keyIn(b.id) !== planKey(b.id));
if (args.includes('--check')) { console.log(books.length ? `Out of date: ${books.map((b) => b.id).join(', ')}` : 'All plans hold.'); process.exit(books.length ? 1 : 0); }
for (const b of books) {
  const from = performance.now(), plan = freshPlan(b), text = written(packPlan(plan));
  writeFileSync(fileOf(b.id), text);
  console.log(`${b.def.name}: ${plan.structures.length} buildings, ${plan.people.size} people, ${plan.spawns.length} spawns, ${Math.round(text.length / 1024)} kB, ${Math.round(performance.now() - from)} ms`);
  for (const c of plan.complaints) console.log(`  ${c}`);
}
if (!books.length) console.log('All plans hold.');
