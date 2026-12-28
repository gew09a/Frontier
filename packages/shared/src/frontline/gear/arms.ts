import type { EnemyDef } from '../../data/enemies.ts';
import type { ThingDef, ThingId } from '../../vale/things.ts';
import { isWild } from './wild.ts';
import type { ArmsId } from './kits.ts';

/**
 * Weapons off the battlefield: somebody big falls, and what he fought with lies there. Whoever takes it up has another pair
 * of buttons (kits.ts) until it comes apart. It is in no bag, it is not saved, and nobody buys it.
 */
export interface ArmsDef { id: ArmsId; name: string; aura: string; /** What is seen in the hands. */ look: string; /** What ends it at once. */ letGo: string; /** What is lying there, and for how long. */ thing: ThingDef; liesMs: number }
const lying = (id: ArmsId, name: string, verb: string): ThingDef => ({ id: id as string as ThingId, name, verb, doing: 'Taking it up', ms: 0, backMs: 0 });
export const ARMS: Readonly<Record<ArmsId, ArmsDef>> = {
  brutes_maul: { id: 'brutes_maul', name: 'Brute\'s Maul', aura: 'arms_brutes_maul', look: 'mainhand/maul_brute/iron', letGo: 'maul_hurl', thing: lying('brutes_maul', 'Brute\'s Maul', 'Take up the maul'), liesMs: 60_000 },
};
export const ARMS_THINGS: Readonly<Record<string, ThingDef>> = Object.fromEntries(Object.values(ARMS).map((a) => [a.id, a.thing]));
/** Which of them somebody has in his hands, by the auras on him: the same question on both sides of the wire. */
export const armsIn = (auras: Iterable<{ readonly id: string }>): ArmsDef | null => { for (const a of auras) if (a.id.startsWith('arms_')) return Object.values(ARMS).find((d) => d.aura === a.id) ?? null; return null; };

const HEAVY = new Set(['e_ground_slam', 'e_bone_cleave', 'e_heavy_blow', 'h_brand']);
/** What somebody leaves behind when he falls: only whoever is big, hits hard and has hands. */
export const armsOf = (d: Pick<EnemyDef, 'id' | 'rank' | 'abilities'>): ArmsId | null => (!isWild(d.id) && d.rank !== 'normal' && d.abilities.some((a) => HEAVY.has(a)) ? 'brutes_maul' : null);
