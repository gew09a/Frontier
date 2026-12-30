import { pathToFileURL } from 'node:url';
import { CLASS_IDS, ENEMY_ABILITIES, type ClassId } from '@frontier/shared';
import { DEEP_ABILITIES, GAP, GAP_DEEP, setDeep } from '@frontier/shared/frontline';
import { NEWCOMER } from './front.ts';
import { fight, type Foe } from './frontPower.ts';
import type { Skill } from './rotations.ts';

/**
 * How far skill carries against power (shared frontline/deep): somebody in crude gear against one soldier, and against two, from the first pickets to the
 * far end of the land. Today's rule and the prototype's, side by side.
 *   WORLD=frontline npx tsx tests/bots/frontDeep.ts [seeds 12] [powers of theirs 115,130,145,165]
 *   MINE=100 what he wears; RANK=1 with the first four abilities, 10 with all there are
 */
/** Of every so many warnings he answers one too late or not at all: the same ones every time. */
const misses = (one: number) => (what: string): boolean => [...what].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % one === 0;
export const PLAYERS: Readonly<Record<string, Skill>> = {
  /** Knows what comes, is quick, and one in thirty catches him all the same. */ 'very good': { dodge: true, interrupt: true, reactionMs: 280, waverMs: 140, misses: misses(30) },
  /** Has played for some weeks. */ practised: { dodge: true, interrupt: true, reactionMs: 420, waverMs: 320, misses: misses(8) },
  /** One of his first evenings (front.ts). */ ordinary: NEWCOMER,
};
/** As they stand about over there: three in five fight hand to hand. */
const ONES = ['front:spear', 'front:axe', 'front:slinger', 'front:spear', 'front:singer', 'front:axe', 'front:hound', 'front:spear'] as const, TWOS = [['front:spear', 'front:axe'], ['front:spear', 'front:slinger'], ['front:axe', 'front:spear']] as const;
export const oneOf = (power: number) => (seed: number): Foe[] => [{ id: ONES[seed % ONES.length]!, power }];
export const twoOf = (power: number) => (seed: number): Foe[] => TWOS[seed % TWOS.length]!.map((id) => ({ id, power }));
/** Trying other numbers without writing them down: CD=5000 between two heavy blows, HURT=1.5 what a heavy blow is worth. */
function tune(): void {
  const { CD, HURT } = process.env;
  for (const id of Object.keys(DEEP_ABILITIES)) { const a = ENEMY_ABILITIES[id] as { cooldownMs: number; effects: { t: string; base?: number; coeff?: number }[] }; if (CD) a.cooldownMs = Number(CD); if (HURT) for (const f of a.effects) if (f.t === 'damage') { f.base! *= Number(HURT); f.coeff! *= Number(HURT); } }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  tune(); const runs = Number(process.argv[2] ?? 12), powers = (process.argv[3] ?? '115,130,145,165').split(',').map(Number), mine = Number(process.env.MINE ?? 100), ranks = (process.env.RANK ?? '1,10').split(',').map(Number);
  for (const deep of (process.env.DEEP ?? '0,1').split(',').map(Number)) {
    setDeep(deep === 1); const g = deep ? GAP_DEEP : GAP;
    console.log(`\n${deep ? 'behind the lines' : 'today'}: ${Math.round(g.per10 * 1000) / 10} % for every 10 of power, at most ${g.most * 100} %. ${runs} seeds, he wears ${mine}. won in a hundred, seconds, health left`);
    for (const rank of ranks) for (const [who, skill] of Object.entries(PLAYERS)) for (const [what, foes] of [['one', oneOf], ['two', twoOf]] as const) {
      console.log(`${rank === 1 ? '4 abilities' : 'all abilities'}, ${who}, ${what}`.padEnd(36) + powers.map((p) => `${p}: ` + CLASS_IDS.map((c: ClassId) => { const r = fight(c, { power: mine, rank }, foes(p), runs, skill); return `${c[0]} ${String(Math.round(r.wins * 100)).padStart(3)}${r.wins ? ` ${r.seconds.toFixed(0)}s ${Math.round(r.left * 100)}%` : ` (${r.lasts.toFixed(0)}s)`}`.padEnd(14); }).join('')).join('| '));
    }
  }
}
