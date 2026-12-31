import type { DevCommand } from '@frontier/shared';
import { nameKey } from '@frontier/shared/validation';

/**
 * Dev commands on a server where others play: for the owner of the game alone. Who that is stands in DEV_CHARACTERS: whoever's
 * account owns a character of one of these names has them, with all of his characters. Nobody else can come by such a name
 * (http/api.ts), so nobody comes by the commands. No name set: nobody has them. It holds in both worlds: his name in the first one
 * counts in the second as well (db/characters.ts, `known`), and there he may take it for himself, too.
 *
 * 'own': he. 'all': everybody, on a server that runs for building the game (DEV_COMMANDS); what belongs to the desk is not theirs.
 */
export type DevRights = 'none' | 'own' | 'all';

/**
 * How far a command reaches: only himself; the desk of the owner (dev/desk.ts), with which he sees and moves others and which has a few
 * things that everybody feels, each of which says so; or the world of everybody in it, on a server for building the game alone.
 */
type Reach = 'self' | 'desk' | 'world' | /** The world, and all the same for the owner as well. */ 'both';
/** All kinds, so that a new command has to say it here. */
const REACH: Readonly<Record<DevCommand['k'], Reach>> = {
  level: 'self', ready: 'self', page: 'self', xp: 'self', learnAll: 'self', respec: 'self', talentTree: 'self', front: 'self', giveItem: 'self', giveSet: 'self', giveGood: 'self', coins: 'self', craft: 'self',
  heal: 'self', god: 'self', speed: 'self', fly: 'self', goto: 'self', teleport: 'self', dungeon: 'self', dungeonAt: 'self', tale: 'self', quest: 'self', find: 'self', finds: 'self',
  self: 'desk', people: 'desk', person: 'desk', mute: 'desk', unwatch: 'desk', toPoint: 'desk',
  untale: 'desk', spawn: 'desk', remove: 'desk', resetDungeon: 'desk', sky: 'desk', announce: 'desk', health: 'desk', letters: 'desk', accounts: 'desk', kill: 'both',
  scene: 'world', town: 'world', node: 'world', picket: 'world', post: 'world', trouble: 'world', hall: 'world', line: 'world', deep: 'world', master: 'world', war: 'world', hold: 'world', event: 'world', army: 'world', resetZone: 'world', setNode: 'world', addNodeXp: 'world', advanceDays: 'world', siegeDeclare: 'world', siegeSet: 'world', siegeEnd: 'world', clock: 'world',
};
export const mayRun = (rights: DevRights, k: DevCommand['k']): boolean => (rights === 'own' ? REACH[k] !== 'world' : rights === 'all' && REACH[k] !== 'desk');
/** Why not. Null: he is not told that there is such a thing. */
export const refusal = (rights: DevRights, k: DevCommand['k']): string | null => (rights === 'own' ? 'Not here: that would change the world for everybody.' : REACH[k] === 'desk' ? null : 'Dev commands are disabled on this server.');

/** `names`: as in DEV_CHARACTERS. `mine`: the characters of one account. */
export const ownsOneOf = (names: readonly string[], mine: readonly { name: string }[]): boolean => mine.some((c) => names.includes(nameKey(c.name)));
/** What a log says about it. Never what a player has written: these are ids and numbers. */
export const describeDev = (cmd: DevCommand): string => (cmd.k === 'announce' ? `announce length=${cmd.text.length}` : cmd.k === 'accounts' ? `accounts page=${cmd.page} sort=${cmd.sort} filter=${cmd.filter} length=${cmd.q.length}` : Object.entries(cmd).map(([k, v]) => (k === 'k' ? String(v) : `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)).join(' ').slice(0, 160));
