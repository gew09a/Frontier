import type { Role } from './role.ts';

/** Animals, monsters, plants and slimes. Body or enemy → role. */
export const BEASTS: Readonly<Record<string, Role>> = {
  wolf: { worn: ['grey_wolf'], height: 1.32, muzzle: { bone: 'head', at: [0, -0.04, 0.3] }, rim: '#ffe2c0', rimStrength: 0.4 },
  /** Wolves of the snow: the same, bleached. */
  snow_wolf: { worn: ['grey_wolf'], height: 1.32, muzzle: { bone: 'head', at: [0, -0.04, 0.3] }, tint: ['#dfe6ee', 0.62], rim: '#dfe6ee', rimStrength: 0.4 },
};
/** `def`: who he is; `body`: whose body he has in the tables. Null: nobody of ours. */
export const beastFor = (def: string, body: string): Role | null => BEASTS[def] ?? BEASTS[body] ?? null;
