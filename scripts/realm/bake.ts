import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { BOOKS, bookOf, forBrowser, freshPlan, packPlan, planKey, written } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Writes down where everything in a region stands, so that nobody has to work it out while the game runs:
 * all of it for the server, and in web/ what a browser needs, packed.
 * Run after every change to hubs, areas, camps, people, things or the land: npx tsx scripts/realm/bake.ts [region ...]
 * Without names: all whose paper is out of date (`--all`: all of them). `--check`: write nothing, only say which are.
 */
const DIR = new URL('../../packages/shared/assets/realm/', import.meta.url), args = process.argv.slice(2), named = args.filter((a) => !a.startsWith('-'));
installRealLand();
const WEB = new URL('web/', DIR);
mkdirSync(WEB, { recursive: true });
const fileOf = (id: string): URL => new URL(`${id}.json`, DIR), webOf = (id: string): URL => new URL(`${id}.bin`, WEB);
const keyIn = (id: string): string => { try { const key = (text: string): string => (JSON.parse(text) as { key: string }).key, a = key(readFileSync(fileOf(id), 'utf8')); return key(inflateSync(readFileSync(webOf(id))).toString()) === a ? a : ''; } catch { return ''; } };
const books = named.length ? named.map((n) => { const b = bookOf(n); if (!b) throw new Error(`no region called ${n}`); return b; }) : BOOKS.filter((b) => args.includes('--all') || keyIn(b.id) !== planKey(b.id));
if (args.includes('--check')) { console.log(books.length ? `Out of date: ${books.map((b) => b.id).join(', ')}` : 'All plans hold.'); process.exit(books.length ? 1 : 0); }
for (const b of books) {
  const from = performance.now(), plan = freshPlan(b), packed = packPlan(plan), text = written(packed), web = deflateSync(written(forBrowser(packed)), { level: 9 });
  writeFileSync(fileOf(b.id), text);
  writeFileSync(webOf(b.id), web);
  console.log(`${b.def.name}: ${plan.structures.length} buildings, ${plan.people.size} people, ${plan.spawns.length} spawns, ${Math.round(text.length / 1024)} kB, for a browser ${(web.length / 1024).toFixed(1)} kB, ${Math.round(performance.now() - from)} ms`);
  for (const c of plan.complaints) console.log(`  ${c}`);
}
if (!books.length) console.log('All plans hold.');
