import { pathToFileURL } from 'node:url';
import { ENEMIES, INVENTORY_SIZE, LESSONS, TALES, compare, enderOf, equip, hashString, mulberry32, rollTable, startingKnown, taleGifts, vendorGear, xpForKill, xpToNext, type ClassId, type EnemyId, type ItemInstance } from '@frontier/shared';
import { setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { refreshKnown } from '../../packages/server/src/world/vale/training.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from './arena.ts';
import { CARELESS, GOOD, PLAY, type Skill } from './rotations.ts';

/**
 * Briarvale's enemies against people as they really are when they get there: gear from the quests
 * and merchants so far, and what their trainer has taught them. Run: npx tsx tests/bots/valeBalance.ts
 */
export const CLASSES3 = ['warrior', 'mage', 'ranger'] as const;

/** What there is to fight at each level on the way through the vale. */
const ROAD: readonly (readonly EnemyId[])[] = [['boar', 'wolf'], ['wolf', 'boar'], ['bogling', 'burrowkin'], ['fusetosser', 'spinner'], ['spinner', 'cutthroat'], ['skeleton', 'poacher'], ['skeleton', 'wight'], ['wight', 'barrow_guard']];
/** Half of all experience comes from quests; the rest is this many bodies, and what they had on them. */
function found(c: ClassId, level: number): ItemInstance[] {
  const rng = mulberry32(hashString(`road:${c}`)), out: ItemInstance[] = [];
  let n = 0;
  for (let l = 1; l < level; l++) {
    const foes = ROAD[Math.min(l, ROAD.length) - 1]!, kills = Math.round(xpToNext(l) / 2 / xpForKill(ENEMIES[foes[0]!].xp, l, l, 1));
    for (let k = 0; k < kills; k++) out.push(...rollTable(ENEMIES[foes[k % foes.length]!].loot, { level: l, classId: c, rng, uid: () => `found:${n++}` }));
  }
  return out;
}

/** What somebody wears by then: whatever was best at the time of what quests paid, the smith sells and the dead had on them. */
export function outfit(p: PlayerEntity, level: number): void {
  // On the first day there is nothing to wear yet.
  if (level === 1) return;
  const paid = Object.values(TALES).filter((t) => t.level < level && !t.hard).flatMap((t) => taleGifts(t, p.classId)), bought = (['weapons', 'armor', 'general'] as const).flatMap((v) => vendorGear(v, p.classId)).filter((i) => i.ilvl <= level && i.rarity === 'common');
  for (const item of [...paid, ...bought, ...found(p.classId, level)]) {
    if (compare(p.inv.gear, item, p.classId).verdict !== 'better') continue;
    const r = equip({ bag: [item], gear: p.inv.gear }, item.uid, { classId: p.classId, level }, INVENTORY_SIZE);
    if (r.ok) p.inv = { ...p.inv, gear: r.gear };
  }
  const known: Record<string, number> = { ...startingKnown(p.classId) };
  for (const l of LESSONS[p.classId]) if (l.level <= level) known[l.abil] = Math.max(known[l.abil] ?? 0, l.rank);
  p.skills = known;
  refreshKnown(p);
}
void enderOf;

export interface Outcome { wins: number; seconds: number; hpLeft: number }
const mean = (v: readonly number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);

/** One or more people against one or more enemies that notice them together. */
export function meet(party: readonly ClassId[], foes: readonly EnemyId[], playerLevel: number, enemyLevel: number, skill: Skill, runs = 24, named = false): Outcome {
  const seconds: number[] = [], hp: number[] = [];
  for (let seed = 1; seed <= runs; seed++) {
    const a: Arena = createArena(emptyField(foes.map((enemy, i) => ({ enemy, x: i * 2.2, z: (i % 2) * 1.5, roam: 0, respawnMs: 1e9, level: enemyLevel }))), seed);
    const crew = party.map((c, i): SimPlayer => { const s = a.join(c, (i % 2 ? 1 : -1) * i * 2.5, i === 0 && c === 'warrior' ? 9 : 16); outfit(s.p, playerLevel); setLevel(a.zone, s.p, playerLevel); if (named) s.p.inv = { ...s.p.inv, goods: { potion: 3 } }; return s; });
    const enemies = () => [...a.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0);
    // Whoever is most hurt first, and whatever was called up before whoever called it.
    const pick = () => enemies().sort((x, y) => Number(y.summoner !== null) - Number(x.summoner !== null) || x.hp - y.hp)[0] ?? null;
    const bossUp = () => enemies().filter((e) => e.summoner === null)[0] ?? pick();
    const from = a.now;
    a.run(300_000, () => {
      crew.forEach((s, i) => {
        if (s.p.state === 'dead' || (i > 0 && a.now - from < 2500)) return;
        // Everybody has a few draughts from the quests by then, and drinks one when it gets tight.
        if (s.p.hp < s.p.stats.maxHp * 0.4 && (s.p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' });
        PLAY[party[i]!](a, s, party.length > 1 ? (i === 0 ? { target: bossUp, tank: true } : { target: pick, friends: () => crew }) : { target: pick }, skill);
      });
      return enemies().length === 0 || crew.every((s) => s.p.state === 'dead') || (a.now - from > 8000 && enemies().every((e) => e.state !== 'combat'));
    });
    const alive = crew.filter((s) => s.p.state !== 'dead');
    if (enemies().length === 0) { seconds.push((a.now - from) / 1000); hp.push(mean(alive.map((s) => s.p.hp / s.p.stats.maxHp))); }
  }
  return { wins: seconds.length / runs, seconds: mean(seconds), hpLeft: mean(hp) };
}

const show = (o: Outcome): string => (o.wins === 0 ? 'dies' : `${o.seconds.toFixed(0).padStart(3)}s ${String(Math.round(o.hpLeft * 100)).padStart(3)}%${o.wins < 1 ? ` w${Math.round(o.wins * 100)}` : ''}`).padEnd(14);

const SINGLES: readonly (readonly [EnemyId, number])[] = [['boar', 1], ['wolf', 1], ['boar', 2], ['wolf', 2], ['bear', 3], ['bogling', 3], ['bogling_caller', 3], ['burrowkin', 3], ['fusetosser', 4], ['spinner', 4], ['spinner', 5], ['cutthroat', 5], ['poacher', 5], ['skeleton', 6], ['wight', 6], ['barrow_guard', 7]];
const PAIRS: readonly (readonly [EnemyId, EnemyId, number])[] = [['wolf', 'wolf', 2], ['bogling', 'bogling', 4], ['bogling', 'bogling_caller', 3], ['burrowkin', 'fusetosser', 4], ['burrowkin', 'burrowkin', 4], ['spinner', 'spinner', 5], ['cutthroat', 'poacher', 6], ['cutthroat', 'cutthroat', 6], ['skeleton', 'wight', 6], ['skeleton', 'skeleton', 7]];
const NAMED: readonly (readonly [EnemyId, number])[] = [['greymaw', 3], ['mudwallow', 4], ['tallowick', 5], ['silkmother', 6], ['rusk', 7], ['hollow_king', 8]];

function main(): void {
  const only = process.argv[2];
  const head = (t: string) => console.log(`\n${t.padEnd(34)}${CLASSES3.map((c) => c.padEnd(14)).join('')}`);
  if (!only || only === 'one') {
    head('one, same level, good play');
    for (const [e, l] of SINGLES) console.log(`${`${e} ${l}`.padEnd(34)}${CLASSES3.map((c) => show(meet([c], [e], l, l, GOOD))).join('')}`);
    head('one, same level, careless');
    for (const [e, l] of SINGLES) console.log(`${`${e} ${l}`.padEnd(34)}${CLASSES3.map((c) => show(meet([c], [e], l, l, CARELESS))).join('')}`);
  }
  if (!only || only === 'two') { head('two at once, same level, good play'); for (const [x, y, l] of PAIRS) console.log(`${`${x} + ${y} ${l}`.padEnd(34)}${CLASSES3.map((c) => show(meet([c], [x, y], l, l, GOOD))).join('')}`); }
  if (!only || only === 'named') {
    head('named, alone, same level');
    for (const [e, l] of NAMED) console.log(`${`${e} ${l}`.padEnd(34)}${CLASSES3.map((c) => show(meet([c], [e], l, l, GOOD, 12, true))).join('')}`);
    head('named, alone, two levels later');
    for (const [e, l] of NAMED) console.log(`${`${e} ${l}`.padEnd(34)}${CLASSES3.map((c) => show(meet([c], [e], l + 2, l, GOOD, 12, true))).join('')}`);
    console.log('\nnamed, warrior mage ranger, same level');
    for (const [e, l] of NAMED) console.log(`${`${e} ${l}`.padEnd(34)}good ${show(meet(CLASSES3, [e], l, l, GOOD, 12, true))} careless ${show(meet(CLASSES3, [e], l, l, CARELESS, 12, true))}`);
    console.log('\nnamed, two of them, same level');
    for (const [e, l] of NAMED) console.log(`${`${e} ${l}`.padEnd(34)}war+mage ${show(meet(['warrior', 'mage'], [e], l, l, GOOD, 12, true))} war+ranger ${show(meet(['warrior', 'ranger'], [e], l, l, GOOD, 12, true))}`);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
