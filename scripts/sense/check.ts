import type { Trouble } from '@frontier/shared';
import { valeDrawn, valeTroubles } from '../../packages/client/src/render/env/vale/sense.ts';

/** Does Briarvale make sense? `npx tsx scripts/sense/check.ts [--list] [rule …]`: how many things break which rule, and with --list which. */
const args = process.argv.slice(2), list = args.includes('--list'), only = args.filter((a) => !a.startsWith('--')), drawn = valeDrawn();
const all: Trouble[] = valeTroubles(drawn).filter((t) => only.length === 0 || only.includes(t.rule)), rules = new Map<string, Trouble[]>();
for (const t of all) { const l = rules.get(t.rule); if (l) l.push(t); else rules.set(t.rule, [t]); }
console.log(`${drawn.length} things looked at`);
for (const [rule, l] of rules) { console.log(`${rule.padEnd(10)} ${l.length}`); if (list) for (const t of l.sort((a, b) => b.much - a.much)) console.log(`  ${t.what.padEnd(16)} ${t.x.toFixed(1).padStart(7)} ${t.z.toFixed(1).padStart(7)}  ${t.say}`); }
process.exit(all.length ? 1 : 0);
