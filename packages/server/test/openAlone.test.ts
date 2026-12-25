import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, CROWD, FINDS, cellOf, oneByOne, planOf, realmCell, type RealmSpawn } from '@frontier/shared';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { sendFoes } from '../src/world/finds/fights.ts';
import { slayAt } from './findPlay.ts';
import { walker } from './findWorld.ts';

/** The world can be played alone at every level: shared/src/realm/alone.ts. */
beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);
/** Everybody round the camps and named ones of this country, and on the ground between. */
function around(id: (typeof BOOKS)[number]['id']): RealmSpawn[] {
  const cells = new Set<string>(); for (const s of planOf(id)!.spawns) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) cells.add(`${cellOf(s.x) + i} ${cellOf(s.z) + k}`);
  return [...cells].flatMap((c) => { const [x, z] = c.split(' ').map(Number) as [number, number]; return realmCell(x, z).spawns; });
}
const byCamp = (list: readonly RealmSpawn[]): RealmSpawn[][] => { const m = new Map<string, RealmSpawn[]>(); for (const s of list) { const k = `${s.camp} ${s.area ?? ''}`, l = m.get(k); if (l) l.push(s); else m.set(k, [s]); } return [...m.values()]; };

describe('in the open', () => {
  it.each(BOOKS.map((b) => b.id))('%s: whoever attacks stands alone, or in a camp of three and more', (id) => {
    const all = around(id), angry = all.filter((s) => !s.mild), wild = 100_000, bad: string[] = [];
    for (const l of byCamp(angry)) { const n = oneByOne(l.map((s) => s.enemy)).length; if (n > 1 && (n < CROWD || l[0]!.camp >= wild || l.some((s) => s.named || s.route))) bad.push(`${l.map((s) => s.enemy).join(' and ')} at ${l[0]!.x.toFixed(0)}/${l[0]!.z.toFixed(0)}`); }
    expect(bad).toEqual([]);
    // And so far from the next one that he does not come along.
    const still = angry.filter((s) => !s.route).sort((a, b) => a.x - b.x);
    still.forEach((s, i) => { for (let k = i + 1; k < still.length && still[k]!.x - s.x < 14; k++) { const o = still[k]!; if (o.camp !== s.camp && Math.hypot(o.x - s.x, o.z - s.z) < 14) bad.push(`${s.enemy} and ${o.enemy} at ${s.x.toFixed(0)}/${s.z.toFixed(0)}`); } });
    expect(bad).toEqual([]);
    // They are still there: nobody has been sent away for it.
    expect(angry.length).toBeGreaterThan(planOf(id)!.book.camps.length);
  }, 60_000);
  it('a camp that stays together has nobody sent into it alone', () => {
    for (const b of BOOKS) for (const l of byCamp(planOf(b.id)!.spawns.filter((s) => !s.mild && !s.route))) {
      const who = l.map((s) => s.enemy); if (oneByOne(who).length < CROWD) continue;
      expect(b.tales.filter((t) => !t.hard && t.goals.some((g) => (g.t === 'kill' || g.t === 'useOn' ? g.enemies : g.t === 'collect' ? g.from : []).some((e) => who.includes(e)) && 'area' in g && g.area === l[0]!.area)).map((t) => t.id)).toEqual([]);
      const lies = b.camps.filter((c) => c.area === l[0]!.area && c.who.join() === who.join()).flatMap((c) => Object.keys(c.things));
      expect(b.tales.filter((t) => !t.hard && t.goals.some((g) => g.t === 'use' && lies.includes(g.thing) && !b.things[g.thing]!.draft.n && b.camps.every((c) => !c.things[g.thing] || oneByOne(c.who).length >= CROWD))).map((t) => t.id)).toEqual([]);
    }
  });
  it('nobody calls for help against somebody alone', () => {
    const calls = BOOKS.flatMap((b) => Object.values(b.abilities)).filter((a) => a.effects.some((e) => e.t === 'summon'));
    expect(calls.length).toBeGreaterThan(40); expect(calls.filter((a) => (a.ai.minFoes ?? 0) < 2).map((a) => a.id)).toEqual([]);
  });
  it('and whoever has woken several at a find has them one at a time, the others stand there and watch', () => {
    const g = walker(), f = Object.values(FINDS).find((o) => o.kind === 'bell')!; g.go(f.x + 2, f.z + 2);
    for (const e of g.zone.enemies.values()) if (e.state !== 'dead') slayAt(g, e);
    sendFoes(g.zone, g.p, f, { t: 'foes', who: ['@man', '@man', '@man'] });
    const mine = g.zone.finds!.fights[0]!, up = () => [...mine.foes].map((id) => g.zone.enemies.get(id)!).filter((e) => e.state !== 'dead'), busy = () => up().filter((e) => e.ai.reactAt < Infinity);
    for (const left of [3, 2, 1]) { g.run(6000); expect(up()).toHaveLength(left); expect(busy()).toHaveLength(1); slayAt(g, busy()[0]!); }
    // Whoever hits one of those who watch has them all the same.
    sendFoes(g.zone, g.p, f, { t: 'foes', who: ['@man', '@man'] }); g.run(3000);
    const two = [...g.zone.finds!.fights.at(-1)!.foes].map((id) => g.zone.enemies.get(id)!); expect(two.filter((e) => e.ai.reactAt < Infinity)).toHaveLength(1);
    two.find((e) => e.ai.reactAt === Infinity)!.hp -= 5; g.run(1500); expect(two.filter((e) => e.ai.reactAt < Infinity)).toHaveLength(2);
  }, 60_000);
});
