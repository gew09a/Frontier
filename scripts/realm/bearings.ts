import { BOOKS, VALE_TALES, astray, type TaleDef } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Compass words that are not true: what each quest says when it is handed out and while somebody waits for it, against where it
 * leads (packages/shared/src/realm/bearings.ts). To be read by a person: "the north road" may well run east for a while.
 *   npx tsx scripts/realm/bearings.ts [region ...]
 */
installRealLand();
const only = process.argv.slice(2), look = (name: string, tales: readonly TaleDef[]): number => {
  if (only.length > 0 && !only.includes(name)) return 0;
  const off = tales.flatMap((t) => { const l = astray(t); return l.length ? [{ t, l }] : []; });
  if (off.length > 0) console.log(`\n${name}, ${off.length}`);
  for (const { t, l } of off) console.log(`${t.id.replace('tale:', '')} (from ${t.giver.split(':').pop()})\n${l.map((a) => `    ${a.in}: "${a.said}"`).join('\n')}\n    but ${l[0]!.but}`);
  return off.length;
};
console.log(`\n${look('briarvale', VALE_TALES) + BOOKS.reduce((n, b) => n + look(b.id, b.tales), 0)} to look at.`);
