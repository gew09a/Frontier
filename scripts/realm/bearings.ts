import { AREAS, BOOKS, FINDS, PEOPLE, VALE_TALES, enderOf, holdDef, holdOfGoal, planOf, type TaleDef } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * "It is up north." Is it? Takes every compass word out of the text of a quest and looks whether one of its goals lies there,
 * seen from whoever says it, give or take an eighth of the circle. What it prints is to be read by a person: "the north
 * road" may well run east for a while.   npx tsx scripts/realm/bearings.ts [region ...]
 */
installRealLand();
type Spot = { x: number; z: number };
const only = process.argv.slice(2), NAMES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], WORD = /\b(north|south)(?:[- ]?(east|west))?\b|\b(east|west)\b/gi;
const toward = (a: Spot, b: Spot): number => (Math.atan2(b.x - a.x, a.z - b.z) / (Math.PI / 4) + 8) % 8, apart = (a: number, b: number): number => Math.min(Math.abs(a - b), 8 - Math.abs(a - b));
let odd = 0;
function look(region: string, tales: readonly TaleDef[]): void {
  const plan = region === 'briarvale' ? null : planOf(region as never)!;
  for (const t of tales) {
    const said = [...t.text.matchAll(WORD)].map((m) => ({ word: m[0]!, at: NAMES.indexOf((m[1] ? m[1] + (m[2] ?? '') : m[3]!).toLowerCase()), i: m.index! }));
    if (said.length === 0) continue;
    const from = PEOPLE[t.giver] as Spot, there: { what: string; at: Spot }[] = [];
    for (const g of t.goals as readonly Record<string, never>[]) {
      const hold = holdDef(holdOfGoal(g as never) ?? ''), find = g['t'] === 'find' ? FINDS[g['id'] as never] as Spot | undefined : undefined, who = g['t'] === 'talk' ? PEOPLE[(g['who'] ?? enderOf(t, 'warrior')) as never] as Spot : undefined, area = (g['area'] ?? g['to']) as string | undefined;
      const place = area ? plan?.places.get(area as never)?.outline ?? (AREAS as Record<string, Spot>)[area] : undefined, own = g['at'] as Spot | undefined, thing = g['thing'] ? plan?.things.filter((x) => x.id === g['thing']) : undefined;
      if (hold) there.push({ what: hold.name, at: hold }); else if (find) there.push({ what: String(g['id']).split(':').pop()!, at: find }); else if (who) there.push({ what: `person ${(who as unknown as { name: string }).name}`, at: who });
      else if (own && typeof own.x === 'number') there.push({ what: String(g['label']), at: own }); else if (thing && thing.length > 0) for (const x of thing) there.push({ what: String(g['thing']), at: x }); else if (place) there.push({ what: area!, at: place });
    }
    const off = said.filter((s) => !there.some((g) => apart(toward(from, g.at), s.at) <= 1.05));
    if (off.length === 0 || there.length === 0) continue;
    odd++;
    const names = [...new Map(there.map((g) => [g.what, `${g.what} ${Math.round(Math.hypot(g.at.x - from.x, g.at.z - from.z))} m ${NAMES[Math.round(toward(from, g.at)) % 8]}`])).values()];
    console.log(`${t.id}: ${off.map((s) => `"${t.text.slice(Math.max(0, s.i - 34), s.i + s.word.length + 14).replace(/\s+/g, ' ')}"`).join(' and ')}\n    but ${names.slice(0, 5).join(', ')}`);
  }
}
if (only.length === 0 || only.includes('briarvale')) look('briarvale', VALE_TALES);
for (const b of BOOKS) if (only.length === 0 || only.includes(b.id)) look(b.id, b.tales);
console.log(`${odd} to look at.`);
