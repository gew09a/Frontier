import { AT_HOME, type DevCommand } from '@frontier/shared';
import type { Look } from '../render/materials/look.ts';
import { GEAR_HELP, readGearSlash } from './gearSlash.ts';
import { lookCalled, worldCalled } from './looks.ts';
import type { World } from '../render/materials/way.ts';
import type { WeatherWish } from '../render/env/showers.ts';

/**
 * Lines in the chat that begin with a slash: tools for whoever builds the world. They only work where
 * the server allows dev commands; `/look`, `/style` and `/weather` change only one's own picture and work everywhere.
 */
export type Slash = { t: 'dev'; cmd: DevCommand } | { t: 'fly'; on: boolean | null } | { t: 'look'; to: Look } | { t: 'style'; to: World } | { t: 'weather'; to: WeatherWish } | { t: 'say'; text: string; error?: boolean };

const HELP = '/style rich|classic: which of the two worlds is built around you; it takes about ten seconds. /look f|before|a|b|c|d|e: how the classic one looks. /weather rain|clear|auto: over your own head, for this visit. /army <how many> [come|away]: soldiers in squads before you, up to a thousand. /ready <level> [talent tree]: somebody who has played that far, dressed, taught and in the right country. /page <number> <country>: to that page of the country\'s story, with everything before it done. /xp <1 to 100>: that many times the experience. /event <name>: a set piece of Briarvale, now (stampede, count, lanterns, service, climb, offduty). /fly (or F9): up on the mount and down again. Forward goes where you look, Space up, X down, Shift faster. /goto <region or place>: be there. /speed <1 to 10>: how fast you walk and fly. /level <n>, /heal, /god on|off. /craft <1 to 50>: that good a hand in both trades, and sixty of every material. /hold list|goto|free|lose|march|captain <name>. On the Far Shore: /node list|goto|camps|captain|phase <phase> <node>, /war alert|fast|raid|attack|goods|reset. /town goto|found|claim|stage <0 to 7>|activity <points>|treasury <copper>|days <n>|standing <points>|finish|raid|remove [name]: settlements. ' + GEAR_HELP;
const bad = (text: string): Slash => ({ t: 'say', text, error: true });

/** Null: not a command, just something to say. */
export function readSlash(line: string): Slash | null {
  const text = line.trim();
  if (!text.startsWith('/')) return null;
  const [name = '', ...words] = text.slice(1).split(/\s+/), rest = words.join(' '), n = Number(rest);
  switch (name.toLowerCase()) {
    case 'help': case 'dev': return { t: 'say', text: HELP };
    case 'look': { const to = lookCalled(rest); return to ? { t: 'look', to } : bad('/look takes f (the usual one), before, a (weathered), b (windswept), c (bold), d (dark painting) or e (ink and wash)'); }
    case 'style': case 'world': { const to = worldCalled(rest); return to ? { t: 'style', to } : bad('/style takes rich or classic'); }
    case 'weather': { const to = ({ rain: 'rain', on: 'rain', clear: 'clear', off: 'clear', dry: 'clear', auto: 'auto', '': 'auto' } as const)[rest.toLowerCase()]; return to ? { t: 'weather', to } : bad('/weather takes rain, clear or auto'); }
    case 'fly': case 'mount': return { t: 'fly', on: rest === 'on' ? true : rest === 'off' ? false : null };
    case 'goto': case 'go': return rest ? { t: 'dev', cmd: { k: 'goto', to: rest.slice(0, 60) } } : bad('Where to? A region or a place: /goto sunscar');
    case 'speed': return rest === '' ? { t: 'dev', cmd: { k: 'speed', factor: 1 } } : n >= 0.1 && n <= 10 ? { t: 'dev', cmd: { k: 'speed', factor: n } } : bad('/speed takes a number from 0.1 to 10');
    case 'level': return Number.isInteger(n) && n >= 1 ? { t: 'dev', cmd: { k: 'level', level: n } } : bad('/level takes a whole number');
    case 'ready': { const level = Number(words[0]), tree = words.slice(1).join(' ').slice(0, 30); return Number.isInteger(level) && level >= 1 && level <= 50 ? { t: 'dev', cmd: { k: 'ready', level, ...(tree ? { tree } : {}) } } : bad('/ready takes a level from 1 to 50, and a talent tree if you like: /ready 20'); }
    case 'page': case 'notch': { const k = Number(words[0]), land = words.slice(1).join(' ').slice(0, 40); return Number.isInteger(k) && k >= 1 && k <= 40 ? { t: 'dev', cmd: { k: 'page', n: k, ...(land ? { land } : {}) } } : bad('/page takes the number of a page and a country: /page 5 hollowdown'); }
    case 'event': case 'events': return { t: 'dev', cmd: { k: 'event', ...(rest ? { name: rest.toLowerCase().replace(/[^a-z]/g, '').slice(0, 30) || 'none' } : {}) } };
    case 'xp': return n >= 1 && n <= 100 ? { t: 'dev', cmd: { k: 'xp', factor: n } } : bad('/xp takes a number from 1 to 100');
    case 'army': { const how = (['stand', 'come', 'away'] as const).find((d) => words.some((w) => w.toLowerCase() === d)), many = Number(words.find((w) => Number.isFinite(Number(w)))); return how === 'away' ? { t: 'dev', cmd: { k: 'army', n: 0, how } } : many >= 1 && many <= 1000 ? { t: 'dev', cmd: { k: 'army', n: Math.round(many), ...(how ? { how } : {}) } } : bad('/army takes how many, up to 1000: /army 300 puts them before you, /army 300 come sends them at you, /army away sends them home'); }
    case 'coins': return Number.isInteger(n) && n > 0 && n <= 1_000_000 ? { t: 'dev', cmd: { k: 'coins', amount: n } } : bad('/coins takes a whole number of copper, a million at most: 10000 is one gold');
    case 'craft': return Number.isInteger(n) && n >= 1 && n <= 50 ? { t: 'dev', cmd: { k: 'craft', hand: n, stores: 60 } } : bad('/craft takes how good a hand you want, from 1 to 50: /craft 5');
    case 'heal': return { t: 'dev', cmd: { k: 'heal' } };
    case 'god': return { t: 'dev', cmd: { k: 'god', on: rest !== 'off' } };
    case 'town': return readTown(words);
    case 'hold': return readHold(words);
    case 'master': { const what = (['list', 'propose', 'yes', 'no'] as const).find((d) => d === (words[0]?.toLowerCase() ?? 'list')), n = Number(words[1]); return AT_HOME ? bad('He sits in The Crossing.') : !what ? bad('/master takes list, propose, yes [number] or no [number]') : { t: 'dev', cmd: { k: 'master', do: what, ...(n >= 1 && n <= 99 ? { n: Math.round(n) } : {}) } }; }
    case 'trouble': return AT_HOME ? bad('There is such trouble only in The Crossing.') : readTrouble(words);
    case 'hall': return AT_HOME ? bad('There are such halls only in The Crossing.') : readHall(words);
    case 'picket': return AT_HOME ? bad('There are pickets only in The Crossing.') : readPicket(words);
    case 'post': { const what = (['list', 'goto', 'them', 'ours', 'none', 'attack', 'grow', 'wagon', 'camp', 'patrol', 'ring', 'push'] as const).find((d) => d === (words[0]?.toLowerCase() ?? 'list')), n = Number(words[1]); return AT_HOME ? bad('There are such outposts only in The Crossing.') : !what ? bad('/post takes list, goto [number], them, ours, none, attack [how many], grow, wagon or push [how many of us]') : { t: 'dev', cmd: { k: 'post', do: what, ...(n >= 0 && n <= 99 ? { n: Math.round(n) } : {}) } }; }
    case 'deep': { const what = (['on', 'off', 'list', 'goto', 'run', 'alarm', 'hide', 'trip', 'die'] as const).find((d) => d === (words[0]?.toLowerCase() ?? 'list')), n = Number(words[1]); return AT_HOME ? bad('That is only in The Crossing.') : !what ? bad('/deep takes on, off, list, goto [number], run, alarm [how many of us], hide, trip or die') : { t: 'dev', cmd: { k: 'deep', do: what, ...(n >= 0 && n <= 99 ? { n: Math.round(n) } : {}) } }; }
    case 'line': { const what = (['list', 'goto', 'open', 'burn', 'shut', 'ours', 'meet'] as const).find((d) => d === (words[0]?.toLowerCase() ?? 'list')), n = Number(words[1]); return AT_HOME ? bad('There is such a line only in The Crossing.') : !what ? bad('/line takes list, goto [number], open, burn, shut, ours [number] or meet [number]') : { t: 'dev', cmd: { k: 'line', do: what, ...(n >= 0 && n <= 99 ? { n: Math.round(n) } : {}) } }; }
    case 'node': case 'war': return AT_HOME ? bad('There is such a war only in The Crossing.') : name.toLowerCase() === 'node' ? readNode(words) : readFront(words);
    default: return readGearSlash(name.toLowerCase(), words) ?? bad(`There is no /${name}. /help lists what there is.`);
  }
}

const TOWN_DEEDS = ['found', 'claim', 'finish', 'remove', 'raid', 'goto', 'stage', 'activity', 'treasury', 'days', 'standing'] as const;
/** `/town stage 5`, `/town goto Harrowcote`, `/town treasury 200000 Hobfield`: about the one named, or the one I am in, or the nearest. */
function readTown(words: readonly string[]): Slash {
  const what = TOWN_DEEDS.find((d) => d === words[0]?.toLowerCase());
  if (!what) return bad(`/town takes one of: ${TOWN_DEEDS.join(', ')}`);
  const rest = words.slice(1), n = Number(rest[0]), counted = rest.length > 0 && Number.isFinite(n), id = (counted ? rest.slice(1) : rest).join('_').replace(/[^A-Za-z0-9_:-]/g, '-').slice(0, 64);
  return { t: 'dev', cmd: { k: 'town', do: what, ...(counted ? { n } : {}), ...(id ? { id } : {}) } };
}

const NODE_DEEDS = ['list', 'goto', 'phase', 'camps', 'captain', 'wake', 'pitch', 'street', 'siege', 'quarter'] as const, POST_DEEDS = ['goto', 'them', 'ours', 'none', 'attack'] as const, PHASES = ['enemy', 'contested', 'staging', 'front', 'pacified'] as const, WAR_DEEDS = ['alert', 'fast', 'reset', 'raid', 'wreck', 'attack', 'goods', 'before', 'away'] as const;
/** `/node goto 1`, `/node phase front 2`, `/node camps`: about the one named or numbered, or the one I stand at. */
function readNode(words: readonly string[]): Slash {
  const what = NODE_DEEDS.find((d) => d === words[0]?.toLowerCase()), to = what === 'phase' ? PHASES.find((d) => d === words[1]?.toLowerCase()) : undefined;
  const n = what === 'wake' ? Number(words[1]) : what === 'street' || what === 'quarter' ? Number(words[1] ?? 1) : what === 'siege' ? Number(words[1] ?? 3) : undefined;
  if (!what || (what === 'phase' && !to) || (n !== undefined && !(n >= 0 && n <= (what === 'quarter' ? 9 : 3)))) return bad(`/node takes list [land], goto <node>, camps, captain, wake 0|1|2|3 <node>, pitch <node>, street 0|1|2|3 <node>, siege 0|1|2|3 <node>, quarter 0 to 9 <node>, or phase ${PHASES.join('|')} <node>`);
  const id = words.slice(to || n !== undefined ? 2 : 1).join('_').replace(/['’]/g, '').replace(/[^A-Za-z0-9_:.-]/g, '-').slice(0, 64);
  return { t: 'dev', cmd: { k: 'node', do: what, ...(to ? { to } : {}), ...(n !== undefined ? { n: Math.round(n) } : {}), ...(id ? { id } : {}) } };
}
/** `/picket goto`, `/picket ours`, `/picket attack`: the nearest one, or the one with this id. */
function readPicket(words: readonly string[]): Slash {
  const what = POST_DEEDS.find((d) => d === words[0]?.toLowerCase()), id = words[1]?.toLowerCase().replace(/[^a-z0-9_:.-]/g, '-').slice(0, 64);
  return what ? { t: 'dev', cmd: { k: 'picket', do: what, ...(id ? { id } : {}) } } : bad('/picket takes goto, them, ours, none or attack, and the id of one if it is not the nearest');
}
const TROUBLE_DEEDS = ['list', 'open', 'goto', 'grow', 'end', 'soon', 'breach'] as const;
/** `/trouble open rift`, `/trouble open rift 2`, `/trouble goto`, `/trouble grow`: the nearest one, or the one with this number. */
function readTrouble(words: readonly string[]): Slash {
  const what = TROUBLE_DEEDS.find((d) => d === (words[0]?.toLowerCase() ?? 'list')), id = words[1]?.toLowerCase().replace(/[^a-z0-9_:.-]/g, '-').slice(0, 64), n = Number(words[2]);
  if (!what || (what === 'open' && !id)) return bad('/trouble takes list, open rift|den|ruin [stage 0 to 2], goto, grow, breach, end [number], or soon');
  return { t: 'dev', cmd: { k: 'trouble', do: what, ...(id ? { id } : {}), ...(words[2] !== undefined && n >= 0 && n <= 9 ? { n: Math.round(n) } : {}) } };
}
const HALL_DEEDS = ['list', 'goto', 'in', 'clear', 'warm', 'break', 'mend'] as const;
/** `/hall goto`, `/hall in`, `/hall clear 3`: the nearest one, or the one named. */
function readHall(words: readonly string[]): Slash {
  const what = HALL_DEEDS.find((d) => d === (words[0]?.toLowerCase() ?? 'list')), n = words.map(Number).find((v) => v >= 1 && v <= 99), id = words.slice(1).find((w) => !Number.isFinite(Number(w)))?.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 64);
  if (!what) return bad('/hall takes list, goto, in, clear [how often], warm, break or mend, and the name of one if it is not the nearest');
  return { t: 'dev', cmd: { k: 'hall', do: what, ...(id ? { id } : {}), ...(n ? { n: Math.round(n) } : {}) } };
}
/** `/war alert 60`, `/war fast 10`, `/war raid`, `/war wreck`, `/war attack 8 Gull Stair`, `/war goods 20`, `/war before larder.0`, `/war reset`. */
function readFront(words: readonly string[]): Slash {
  const what = WAR_DEEDS.find((d) => d === words[0]?.toLowerCase());
  if (!what) return bad('/war takes alert <0 to 100>, fast <1 to 60>, raid, wreck, attack <how many> <node>, goods <how many>, before <node>, or reset');
  const rest = words.slice(1), n = Number(rest[0]), counted = rest.length > 0 && Number.isFinite(n) && n >= 0 && n <= 1000, id = (counted ? rest.slice(1) : rest).join('_').replace(/['’]/g, '').replace(/[^A-Za-z0-9_:.-]/g, '-').slice(0, 64);
  return { t: 'dev', cmd: { k: 'war', do: what, ...(counted ? { n } : {}), ...(id ? { id } : {}) } };
}

const HOLD_DEEDS = ['list', 'goto', 'free', 'lose', 'march', 'captain', 'strength'] as const;
/** `/hold goto Pennygate`, `/hold list hollowdown`, `/hold strength 3`: about the one named, or the nearest. */
function readHold(words: readonly string[]): Slash {
  const what = HOLD_DEEDS.find((d) => d === words[0]?.toLowerCase());
  if (!what) return bad(`/hold takes one of: ${HOLD_DEEDS.join(', ')}`);
  const rest = words.slice(1), n = Number(rest[0]), counted = rest.length > 0 && Number.isInteger(n) && n >= 0 && n <= 100, id = (counted ? rest.slice(1) : rest).join('_').replace(/['’]/g, '').replace(/[^A-Za-z0-9_:-]/g, '-').slice(0, 64);
  return { t: 'dev', cmd: { k: 'hold', do: what, ...(counted ? { n } : {}), ...(id ? { id } : {}) } };
}
