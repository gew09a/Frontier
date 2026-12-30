import { ENEMIES } from '@frontier/shared';
import type { CharacterDesc } from '../../../contracts.ts';
import type { CharacterDefinition } from '../../characters/body.ts';
import { dog, hound } from './dogs.ts';
import { huesOf } from './hues.ts';
import { lord, lordOf, LORDS } from './lords.ts';
import { SOLDIERS } from './ours.ts';
import { RANKS, type Much, type RankId } from './vhar.ts';

/**
 * Who wears what in the second world. Whoever fights there comes as `front:<somebody>` with the body he has in the tables, which is one of the
 * old Host's; what he is drawn in is found here: his rank, the colours of his country and how much of it he has on (`gear.kit`, from the
 * server: shared/src/frontline/worn.ts). His voice, his blood and his icon stay those of the body. Somebody new needs no line here: he is
 * dressed after his body and his rank, and a captain out of the chests by his name (lords.ts).
 */
type Def = { body?: string; rank?: string; level?: number };
const BY_BODY: Readonly<Record<string, readonly [rank: RankId, way: Parameters<typeof lordOf>[1]]>> = { skirmisher: ['spear', 'axe'], cutthroat: ['militia', 'knives'], poacher: ['slinger', 'sling'], cultist: ['singer', 'staff'], brute: ['breaker', 'big'], champion: ['caller', 'axe'], commander: ['caller', 'axe'] };
/** Halls: who works there, and who is only called something else. */
const ALSO: Readonly<Record<string, RankId>> = { tally_hand: 'hand', tally_sweeper: 'hand', tally_clerk: 'elder', tally_carrier: 'axe', hammer_hand: 'axe', hammer_sweeper: 'hand', hammer_carrier: 'militia', lamp_guard: 'shield', lamp_mended: 'militia' };
/** Slaves who are made to fight or to work for them (shared foes.ts) have nothing of theirs on but what every villager has. */
const SLAVE = /^(elf|dwarf)_/;
/** They live there, but they are nobody's soldiers: run away from us, most of them. */
const NOT_THEIRS = /^outlaw_/;

const made = new Map<string, CharacterDefinition>();
const kept = (key: string, make: () => CharacterDefinition): CharacterDefinition => { let d = made.get(key); if (!d) made.set(key, d = make()); return d; };
const muchOf = (s: string | undefined): Much => Math.max(0, Math.min(2, Math.floor(Number(s)) || 0)) as Much;
const vhar = (who: string, land: string, much: Much, way: Parameters<typeof lordOf>[1] = 'axe'): CharacterDefinition =>
  (who === 'hound' ? kept(`hound/${land}/${much}`, () => hound(huesOf(land), much)) : who === 'dog' ? kept(`dog/${land}`, () => dog(huesOf(land))) : Object.hasOwn(RANKS, who) ? kept(`${who}/${land}/${much}`, () => RANKS[who as RankId](huesOf(land), much)) : kept(`${who}/${land}`, () => lord(lordOf(who, way), huesOf(land))));

/** What somebody is to be drawn in, or null: then he is drawn as in the old world. */
export function wornOf(desc: Pick<CharacterDesc, 'def' | 'gear' | 'level'>): CharacterDefinition | null {
  const [side, much] = (desc.gear?.kit ?? '').split('/'), { def } = desc;
  if (def.startsWith('ours.')) { const who = def.slice(5); return Object.hasOwn(SOLDIERS, who) ? kept(`${who}/ours/${muchOf(much)}`, () => SOLDIERS[who as keyof typeof SOLDIERS](muchOf(much))) : null; }
  // `vhar.<rank or captain>.<land>.<how much>`: to look at one by himself.
  if (def.startsWith('vhar.')) { const [, who, land = 'shore', k] = def.split('.'); return vhar(who!, land, muchOf(k)); }
  if (!def.startsWith('front:')) return null;
  if (def === 'front:hound' || def === 'front:dog') return vhar(def.slice(6), side || 'shore', muchOf(much));
  const who = def.slice(6), e = Object.hasOwn(ENEMIES, def) ? (ENEMIES as Readonly<Record<string, Def>>)[def]! : null, as = e?.body && Object.hasOwn(BY_BODY, e.body) ? BY_BODY[e.body]! : null;
  if (!as || NOT_THEIRS.test(who)) return null;
  // Where the server has not said it (in a hall), whoever is stronger has more on.
  const land = side || 'shore', k = side ? muchOf(much) : desc.level >= 17 ? 2 : desc.level >= 14 ? 1 : 0;
  if (SLAVE.test(who)) return vhar(as[0] === 'slinger' ? 'slinger' : 'hand', land, 0);
  if (Object.hasOwn(RANKS, who)) return vhar(who, land, k);
  if (Object.hasOwn(LORDS, who) || (e!.rank !== undefined && e!.rank !== 'normal' && !Object.hasOwn(ALSO, who) && !/^(tally|hammer|lamp)_/.test(who))) return vhar(who, land, k, as[1]);
  return vhar(ALSO[who] ?? as[0], land, k);
}
