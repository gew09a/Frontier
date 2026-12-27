import type { DevCommand } from '@frontier/shared';
import { nameKey } from '@frontier/shared/validation';

/**
 * Dev commands on a server where others play: for the owner of the game alone, and only those that touch nobody but himself.
 * Who that is stands in DEV_CHARACTERS: whoever's account owns a character of one of these names has them, with all of his
 * characters. Nobody else can come by such a name (http/api.ts), so nobody comes by the commands.
 */
export type DevRights = 'none' | 'own' | 'all';

/** All kinds, so that a new command has to say here whether it reaches further than the one who gives it. */
const OWN: Readonly<Record<DevCommand['k'], boolean>> = {
  level: true, ready: true, page: true, xp: true, learnAll: true, respec: true, talentTree: true, giveItem: true, giveSet: true, giveGood: true, coins: true, craft: true,
  heal: true, god: true, speed: true, fly: true, goto: true, teleport: true, dungeon: true, dungeonAt: true, tale: true, quest: true, find: true, finds: true,
  // These change the world for everybody in it.
  scene: false, town: false, hold: false, event: false, resetZone: false, kill: false, setNode: false, addNodeXp: false, advanceDays: false, siegeDeclare: false, siegeSet: false, siegeEnd: false, clock: false,
};
export const mayRun = (rights: DevRights, k: DevCommand['k']): boolean => rights === 'all' || (rights === 'own' && OWN[k]);

/** `names`: as in DEV_CHARACTERS. `mine`: the characters of one account. */
export const ownsOneOf = (names: readonly string[], mine: readonly { name: string }[]): boolean => mine.some((c) => names.includes(nameKey(c.name)));
/** What a log says about it. Never what a player has written: these are ids and numbers. */
export const describeDev = (cmd: DevCommand): string => Object.entries(cmd).map(([k, v]) => (k === 'k' ? String(v) : `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)).join(' ').slice(0, 160);
