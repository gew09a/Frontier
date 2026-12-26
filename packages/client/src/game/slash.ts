import type { DevCommand } from '@frontier/shared';
import type { Look } from '../render/materials/look.ts';
import { GEAR_HELP, readGearSlash } from './gearSlash.ts';
import { lookCalled } from './looks.ts';
import { LIGHTS, type LightId } from '../render/materials/lightSet.ts';
import type { WeatherWish } from '../render/env/showers.ts';

/**
 * Lines in the chat that begin with a slash: tools for whoever builds the world. They only work where
 * the server allows dev commands; `/look`, `/light` and `/weather` change only one's own picture and work everywhere.
 */
export type Slash = { t: 'dev'; cmd: DevCommand } | { t: 'fly'; on: boolean | null } | { t: 'look'; to: Look } | { t: 'weather'; to: WeatherWish } | { t: 'light'; on: boolean | null; set?: LightId | null; test?: true } | { t: 'say'; text: string; error?: boolean };

const HELP = '/look f|before|a|b|c|d|e: how the game looks. /light on|off|sober|grim|painterly|plain: rich light, to compare, and which. /weather rain|clear|auto: over your own head, for this visit. /ready <level> [talent tree]: somebody who has played that far, dressed, taught and in the right country. /xp <1 to 100>: that many times the experience. /event <name>: a set piece of Briarvale, now (stampede, count, lanterns, service, climb, offduty). /fly (or F9): up on the mount and down again. Forward goes where you look, Space up, X down, Shift faster. /goto <region or place>: be there. /speed <1 to 10>: how fast you walk and fly. /level <n>, /heal, /god on|off. /hold list|goto|free|lose|march|captain <name>. /town goto|found|claim|stage <0 to 7>|activity <points>|treasury <copper>|days <n>|standing <points>|finish|raid|remove [name]: settlements. ' + GEAR_HELP;
const bad = (text: string): Slash => ({ t: 'say', text, error: true });

/** Null: not a command, just something to say. */
export function readSlash(line: string): Slash | null {
  const text = line.trim();
  if (!text.startsWith('/')) return null;
  const [name = '', ...words] = text.slice(1).split(/\s+/), rest = words.join(' '), n = Number(rest);
  switch (name.toLowerCase()) {
    case 'help': case 'dev': return { t: 'say', text: HELP };
    case 'look': { const to = lookCalled(rest); return to ? { t: 'look', to } : bad('/look takes f (the usual one), before, a (weathered), b (windswept), c (bold), d (dark painting) or e (ink and wash)'); }
    case 'light': { const to = rest.toLowerCase(); if (to === 'test') return { t: 'light', on: null, test: true }; if (to in LIGHTS || to === 'plain') return { t: 'light', on: true, set: to === 'plain' ? null : (to as LightId) }; const on = ({ on: true, off: false, '': null } as Record<string, boolean | null>)[rest.toLowerCase()]; return on === undefined ? bad('/light takes on, off, test, sober, grim, painterly or plain') : { t: 'light', on }; }
    case 'weather': { const to = ({ rain: 'rain', on: 'rain', clear: 'clear', off: 'clear', dry: 'clear', auto: 'auto', '': 'auto' } as const)[rest.toLowerCase()]; return to ? { t: 'weather', to } : bad('/weather takes rain, clear or auto'); }
    case 'fly': case 'mount': return { t: 'fly', on: rest === 'on' ? true : rest === 'off' ? false : null };
    case 'goto': case 'go': return rest ? { t: 'dev', cmd: { k: 'goto', to: rest.slice(0, 60) } } : bad('Where to? A region or a place: /goto sunscar');
    case 'speed': return rest === '' ? { t: 'dev', cmd: { k: 'speed', factor: 1 } } : n >= 0.1 && n <= 10 ? { t: 'dev', cmd: { k: 'speed', factor: n } } : bad('/speed takes a number from 0.1 to 10');
    case 'level': return Number.isInteger(n) && n >= 1 ? { t: 'dev', cmd: { k: 'level', level: n } } : bad('/level takes a whole number');
    case 'ready': { const level = Number(words[0]), tree = words.slice(1).join(' ').slice(0, 30); return Number.isInteger(level) && level >= 1 && level <= 50 ? { t: 'dev', cmd: { k: 'ready', level, ...(tree ? { tree } : {}) } } : bad('/ready takes a level from 1 to 50, and a talent tree if you like: /ready 20'); }
    case 'event': case 'events': return { t: 'dev', cmd: { k: 'event', ...(rest ? { name: rest.toLowerCase().replace(/[^a-z]/g, '').slice(0, 30) || 'none' } : {}) } };
    case 'xp': return n >= 1 && n <= 100 ? { t: 'dev', cmd: { k: 'xp', factor: n } } : bad('/xp takes a number from 1 to 100');
    case 'coins': return Number.isInteger(n) && n > 0 && n <= 1_000_000 ? { t: 'dev', cmd: { k: 'coins', amount: n } } : bad('/coins takes a whole number of copper, a million at most: 10000 is one gold');
    case 'heal': return { t: 'dev', cmd: { k: 'heal' } };
    case 'god': return { t: 'dev', cmd: { k: 'god', on: rest !== 'off' } };
    case 'town': return readTown(words);
    case 'hold': return readHold(words);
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

const HOLD_DEEDS = ['list', 'goto', 'free', 'lose', 'march', 'captain', 'strength'] as const;
/** `/hold goto Pennygate`, `/hold list hollowdown`, `/hold strength 3`: about the one named, or the nearest. */
function readHold(words: readonly string[]): Slash {
  const what = HOLD_DEEDS.find((d) => d === words[0]?.toLowerCase());
  if (!what) return bad(`/hold takes one of: ${HOLD_DEEDS.join(', ')}`);
  const rest = words.slice(1), n = Number(rest[0]), counted = rest.length > 0 && Number.isInteger(n) && n >= 0 && n <= 100, id = (counted ? rest.slice(1) : rest).join('_').replace(/['’]/g, '').replace(/[^A-Za-z0-9_:-]/g, '-').slice(0, 64);
  return { t: 'dev', cmd: { k: 'hold', do: what, ...(counted ? { n } : {}), ...(id ? { id } : {}) } };
}
