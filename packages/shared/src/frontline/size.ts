/**
 * How large the places of the enemy are: fixed numbers, whoever is online (the owner, 29 December: "I kind of WANT to feel the pain of not having
 * enough players online"). What a place has is its FORCE; a part of it stands there to be seen, and whoever falls is replaced out of it, at a pace
 * that a few people cannot beat and enough of them can. That pace is what says how many it takes; nothing is locked. A leaf: imports nothing.
 */
export type PlaceSize = 'picket' | 'post' | 'works' | 'village' | 'warcamp' | 'town';
export interface SizeOf {
  /** Men who belong to it when nothing has happened to it. */ readonly force: number;
  /** Of them so many are out there at once. */ readonly stands: number;
  /** They stand, walk and come in squads of so many, and a squad comes together. */ readonly squad: readonly [least: number, most: number];
  /** One who has fallen is replaced after so long, as long as the force lasts. */ readonly refillMs: number;
  /** People it is made for. About half as many get nowhere. */ readonly people: number;
  /** Level ground it wants, metres from its middle, in lobes: no place is a circle. */ readonly room: number;
}
export const PLACE_SIZE: Readonly<Record<PlaceSize, SizeOf>> = {
  /** Between the places, on roads, fords and hills: about 25 of them in a land. */
  picket: { force: 80, stands: 24, squad: [4, 7], refillMs: 9000, people: 4, room: 26 },
  post: { force: 600, stands: 70, squad: [5, 8], refillMs: 4000, people: 8, room: 75 },
  works: { force: 1400, stands: 110, squad: [5, 8], refillMs: 2200, people: 15, room: 105 },
  village: { force: 1800, stands: 140, squad: [5, 9], refillMs: 1800, people: 18, room: 120 },
  warcamp: { force: 3000, stands: 180, squad: [6, 10], refillMs: 1200, people: 25, room: 130 },
  town: { force: 9000, stands: 300, squad: [6, 10], refillMs: 700, people: 35, room: 210 },
};

/** Power, the one number there is instead of levels: 100 for what the camp hands out, 170 for the best there is. In the engine it is still a strength of 12 to 19. */
export const powerOf = (strength: number): number => Math.round(strength * 10 - 20);
export const strengthFor = (power: number): number => (power + 20) / 10;
