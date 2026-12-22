import { BOOKS, bookOf, checkRegion } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Reads a region like a tester would and says what is wrong with it.
 * Run: npx tsx scripts/realm/check.ts <region>      (`--draft`: it does not have to be complete yet)
 */
const [name] = process.argv.slice(2).filter((a) => !a.startsWith('-')), book = bookOf(name ?? null);
if (!book) { console.error(`Which region? ${BOOKS.map((b) => b.id).join(', ')}`); process.exit(2); }
installRealLand();
const from = performance.now(), r = checkRegion(book, { finished: !process.argv.includes('--draft') });
console.log(`${book.def.name}: ${Object.entries(r.facts).map(([k, v]) => `${v} ${k}`).join(', ')} (${Math.round(performance.now() - from)} ms)`);
for (const e of r.errors) console.log(`  ERROR ${e}`);
for (const h of r.hints) console.log(`  hint  ${h}`);
console.log(r.errors.length === 0 ? 'Nothing is wrong with it.' : `${r.errors.length} errors, ${r.hints.length} hints.`);
process.exit(r.errors.length === 0 ? 0 : 1);
