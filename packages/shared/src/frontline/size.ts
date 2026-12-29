/**
 * How large the places of the enemy are, and for what size of group each is made (the owner, 29 December: "Think about this in terms of group or raid
 * sizes"). Many of them stand there, in squads made for that group; what falls stays down as long as the assault goes on. Scaled by who is in the
 * fight only between SLIGHTLY's two numbers. A leaf: imports nothing.
 */
export type PlaceSize = 'picket' | 'line' | 'post' | 'works' | 'village' | 'warcamp' | 'town';
export interface SizeOf {
  /** The group it is made for. */ readonly people: number;
  /** Men who are out there at once. */ readonly stands: number;
  /** They stand, walk and fight in squads of so many, and a squad comes together. */ readonly squad: readonly [least: number, most: number];
  /** Level ground it wants, metres from its middle, in lobes: no place is a circle. */ readonly room: number;
}
export const PLACE_SIZE: Readonly<Record<PlaceSize, SizeOf>> = {
  /** Between the places, on roads, fords and hills: about 25 of them in a land. */
  picket: { people: 2, stands: 20, squad: [2, 3], room: 26 },
  /** A hundred metres of the defensive line. */
  line: { people: 5, stands: 24, squad: [4, 6], room: 0 },
  post: { people: 5, stands: 70, squad: [4, 6], room: 75 },
  works: { people: 10, stands: 110, squad: [6, 9], room: 105 },
  village: { people: 10, stands: 140, squad: [6, 9], room: 120 },
  warcamp: { people: 15, stands: 180, squad: [8, 12], room: 130 },
  town: { people: 20, stands: 300, squad: [10, 14], room: 210 },
};
/** Of what a fight is made for, by how many are in it: never less, never more. */
export const SLIGHTLY = [0.8, 1.25] as const;

/** Power, the one number there is instead of levels: 100 for what the camp hands out, 170 for the best there is. In the engine it is still a strength of 12 to 19. */
export const powerOf = (strength: number): number => Math.round(strength * 10 - 20);
export const strengthFor = (power: number): number => (power + 20) / 10;
