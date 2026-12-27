import { readFileSync } from 'node:fs';
import { clock, type Hour } from './valeHour.ts';

/**
 * Several runs of valeHour.ts side by side, line by line as the yardstick has them (docs/vale-hour.md): warrior, mage, ranger, every seed.
 * Run: npx tsx tests/bots/hourTable.ts <file.json> … · With --places: where he fell and beside whom, where he walked alone, what was offered too late or too early.
 */
type Run = Hour & { seed: number; land: string; from: number };
const args = process.argv.slice(2), runs = args.filter((x) => !x.startsWith('--')).map((f) => JSON.parse(readFileSync(f, 'utf8')) as Run), CLASSES = ['warrior', 'mage', 'ranger'] as const;
const by = CLASSES.map((c) => runs.filter((r) => r.classId === c).sort((a, b) => a.seed - b.seed)), cols = CLASSES.filter((_, i) => by[i]!.length > 0);
const row = (label: string, f: (r: Run) => string | number): void => console.log(`| ${label} | ${by.filter((l) => l.length).map((l) => l.map(f).join(', ')).join(' | ')} |`);
const share = (r: Run, w: keyof Run['spent'][number]): number => Math.round((r.spent.reduce((n, x) => n + x[w], 0) / (r.minutes * 60)) * 100);
/** Minutes from one level to the next; the last one he did not finish is left out. */
const took = (r: Run, level: number): number | null => { const a = r.levels.find((l) => l.level === level), b = r.levels.find((l) => l.level === level + 1); return a && b ? Math.round((b.at - a.at) / 6000) / 10 : null; };
/** The longest stretch in which nothing happened that nobody had ordered, counted from the first minute to the last. */
const longest = (r: Run): number => { let last = 0, most = 0; for (const at of [...r.happened.map((h) => h.at), r.minutes * 60_000]) { most = Math.max(most, at - last); last = at; } return Math.round(most / 60_000); };
if (cols.length === 0) { console.log('no runs'); process.exit(1); }
console.log(`${runs[0]!.land}, from level ${[...new Set(runs.map((r) => r.from))].join(', ')}\n\n| | ${cols.join(' | ')} |\n|---|${cols.map(() => '---|').join('')}`);
row('minutes played', (r) => Math.round(r.minutes)); row('level at the end', (r) => r.levels.at(-1)!.level);
const levels = [...new Set(runs.flatMap((r) => r.levels.map((l) => l.level)))].sort((a, b) => a - b);
for (const l of levels) if (runs.some((r) => took(r, l) !== null)) { const all = runs.map((r) => took(r, l)).filter((x) => x !== null); row(`${l} to ${l + 1}, minutes (mean ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(1)})`, (r) => took(r, l) ?? '-'); }
row('quests done', (r) => r.done.length); row('offered', (r) => r.offers.length);
row('- two levels or more below him', (r) => r.offers.filter((o) => o.level >= o.meant + 2).length); row('- two levels or more above him', (r) => r.offers.filter((o) => o.level <= o.meant - 2).length);
row('fullest log', (r) => r.fullest);
row('**deaths**', (r) => r.deaths); row('- one in so many minutes', (r) => (r.deaths ? Math.round(r.minutes / r.deaths) : 'none')); row('- in holds of the Host', (r) => r.falls.filter((f) => f.hold).length);
row('things nobody ordered', (r) => r.happened.length); row('- longest without one, minutes', longest);
row('longest walk with nobody and nothing near, s', (r) => Math.max(0, ...r.bare.map((b) => b.s))); row('- how many over 60 s', (r) => r.bare.filter((b) => b.s > 60).length);
row('walking, %', (r) => share(r, 'walk')); row('fighting, %', (r) => share(r, 'fight')); row('reading, %', (r) => share(r, 'read')); row('- of it words', (r) => Math.round(r.wordsMs / (r.minutes * 600))); row('kills', (r) => r.kills);
if (args.includes('--places')) {
  const count = (l: string[]): string => [...l.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} × ${k}`).join('\n  ');
  console.log(`\nfell:\n  ${count(runs.flatMap((r) => r.falls.map((f) => `${f.where} (level ${f.level}) ${f.by}`)))}`);
  console.log(`\nalone over a minute, ending at:\n  ${count(runs.flatMap((r) => r.bare.filter((b) => b.s > 60).map((b) => `${Math.round(b.x / 50) * 50}, ${Math.round(b.z / 50) * 50}`)))}`);
  console.log(`\noffered two below:\n  ${count(runs.flatMap((r) => r.offers.filter((o) => o.level >= o.meant + 2).map((o) => `${o.id} (${o.meant}) at ${o.level}`)))}\noffered two above:\n  ${count(runs.flatMap((r) => r.offers.filter((o) => o.level <= o.meant - 2).map((o) => `${o.id} (${o.meant}) at ${o.level}`)))}`);
  for (const r of runs) console.log(`\n${r.classId} ${r.seed}: ${r.happened.map((h) => `${h.what} ${clock(h.at)}`).join(', ')}\n  done: ${r.done.map((d) => d.replace(/^tale:\w+:/, '')).join(', ')}`);
}
