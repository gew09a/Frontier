import { unique } from './make.ts';

/** The Amberveldt: what one gets for things nobody else has done. */
export const AMBER_UNIQUES = [
  // For whoever has handed in the token, and has sat down to the first hot supper in Haysend afterwards (realm/regions/amberveldt/tales/turn.ts, `soup`).
  unique('own_flint_mail', 'Your Own Flint', 'charm', 'epic', 33, 'anvil', 'Lubin has kept it dry. "One flint. Collected."'),
  unique('own_flint_cloth', 'Your Own Flint, in a Handkerchief', 'charm', 'epic', 33, 'whetstone', 'Lubin has kept it dry. "One flint. Collected."'),
  unique('own_flint_leather', 'Your Own Flint, and the Label', 'charm', 'epic', 33, 'westwind', 'Lubin has kept it dry. "One flint. Collected."'),
];
