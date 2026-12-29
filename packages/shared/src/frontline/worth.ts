import type { EnemyDef } from '../data/enemies.ts';

/**
 * What everybody who fights us over here is worth, on top of how he was drawn up (foes.ts, incidents/foes.ts, gear/beasts.ts). One place for all of them, because
 * they were drawn up for a war that one person could walk through: two thirds of what walks about alone in the old world.
 *
 * Now one of them is a fight between equals as it is there (8 to 10 s, and it costs a third of one's health), two are what one is a match for, five are not,
 * and three people with a shield among them can have those five. Measured with tests/bots/frontPower.ts, held by server/test/frontPower.test.ts.
 */
interface Worth { readonly tough: number; readonly fierce: number }
const WORTH: Readonly<Record<EnemyDef['rank'], Worth>> = { normal: { tough: 1.4, fierce: 2.6 }, elite: { tough: 1, fierce: 2.1 }, champion: { tough: 1.6, fierce: 1.9 }, boss: { tough: 1.6, fierce: 1.6 } };
/** What only comes in heaps, and what lives here and wants nothing of anybody. */
const SMALL: Worth = { tough: 1, fierce: 1.5 };
export const BEAST: Worth = { tough: 1.15, fierce: 1.7 };
/** Gear gives over here what levels give there, and talents not quite as much: so they grow a little slower, and an equal is an equal at 170 as at 100. */
const GROWS = 0.9;

/** Nobody over here grows with every single one who strikes him (`crowd`): whoever commands is made for a size of group (foes.ts `lordScale`). */
export const overHere = ({ crowd: _crowd, ...e }: EnemyDef, w: Worth = e.small ? SMALL : WORTH[e.rank]): EnemyDef => (e.still ? e : { ...e, hp: Math.round(e.hp * w.tough), hpPerLevel: e.hpPerLevel * w.tough * GROWS, power: e.power * w.fierce, powerPerLevel: e.powerPerLevel * w.fierce * GROWS });
export const allOverHere = <K extends string>(all: Readonly<Record<K, EnemyDef>>, beasts = false): Readonly<Record<K, EnemyDef>> => Object.fromEntries((Object.entries(all) as [K, EnemyDef][]).map(([k, e]) => [k, overHere(e, beasts && e.rank === 'normal' && !e.small ? BEAST : undefined)])) as Readonly<Record<K, EnemyDef>>;
