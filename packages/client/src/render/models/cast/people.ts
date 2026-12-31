import { hashString, type ClassId } from '@frontier/shared';
import type { CharacterDesc } from '../../../contracts.ts';
import { huesOf } from '../../frontline/wear/hues.ts';
import { lend, person, suit, type Clothes } from './person.ts';
import { sexOf } from './names.ts';
import { hero, PLAYERS } from './players.ts';
import type { Part, Role } from './role.ts';
import { ARMS, CUTS, faceOf, SKIN, soldier, TOWN, townsman, trade, type Make } from './town.ts';

/** Those who came with the Host: one piece from head to foot. Theirs is `holds`, or what they were delivered with; `null`: nothing. */
const vhar = (id: string, height: number, tint?: CharacterDesc['tint'], holds?: readonly string[] | null): Role => ({ worn: holds === undefined ? [id] : [`${id}@bare`, ...lend(holds ?? [])], height, rim: '#ffe2bd', rimStrength: 0.6, muzzle: { bone: 'handR', at: [0, 0, 0.7] }, ...(tint ? { tint } : {}) });
type Theirs = readonly [id: string, height: number, holds?: readonly string[] | null];
const SPEAR: Theirs = ['blood_levy', 1.98], ARCHER: Theirs = ['blood_archer', 1.92], CAPTAIN: Theirs = ['tithe_captain', 2.24], WORKER: Theirs = ['blood_levy', 1.94, null];
/** Their fists are large and come through a flat shield: theirs have a boss. By the enemy's name behind `front:`, then by the body he has in the tables. */
const FRONT: Readonly<Record<string, Theirs>> = {
  axe: ['blood_levy', 2.0, ['greataxe_stone']], shield: ['blood_levy', 2.0, ['sword_cleaver', 'shield_spiked']], militia: ['blood_levy', 1.96, ['mace_bone', 'worn_shield']], hand: WORKER, feller: ['blood_levy', 1.94, ['axe_hatchet']], digger: ['blood_levy', 1.94, ['=mainhand/tool_pick/iron']], gleaner: WORKER, hauler: WORKER, drover: WORKER, elder: ['blood_archer', 1.86, null],
  skirmisher: SPEAR, cutthroat: ['blood_levy', 1.94, ['axe_bone', 'dagger_ritual@grip_l']], poacher: ARCHER, champion: CAPTAIN, commander: ['tithe_captain', 2.4],
  // Those who keep the altars.
  acolyte: ['blood_archer', 1.94, ['staff_skull']], blood_priest: ['tithe_captain', 2.1, ['staff_skull']],
};
/** In the first world the same bodies are lent to all kinds of people: soldiers of a company, robbers, poachers. Only these are the Host itself. */
const HOST: Readonly<Record<string, Theirs>> = { skirmisher: SPEAR, champion: CAPTAIN, commander: ['tithe_captain', 2.4], levy_bow: ARCHER, 'host:crossbow': ARCHER };
const HOST_BODIES: Readonly<Record<string, Theirs>> = { host_levy: ['blood_levy', 1.96, ['sword_cleaver', 'shield_spiked']], host_pike: SPEAR, host_ganger: ['tithe_captain', 2.1] };
/** The rest of them, by body: clothes and arms; the colour they have in the tables is that of their cloth. */
const LENT: Readonly<Record<string, readonly [clothes: Clothes, holds: readonly string[], cloth: string]>> = {
  skirmisher: [suit('fighter', ['shoulders', 'head']), ['sword_falchion', 'shield_scrap'], '#6a4a3a'], cutthroat: [suit('rogue', ['shoulders']), ['rogue_dagger', 'rogue_dagger_off'], '#7a3a30'], poacher: [{ ...suit('ranger_leather', ['shoulders']), head: 'helm_cap' }, ['bow_hunting'], '#5a5a40'],
  rusk: [{ ...suit('rogue', ['hands']), back: 'cape_tattered' }, ['sword_sabre'], '#4e4438'], champion: [{ ...suit('ironclad'), hands: 'town_guard' }, ['greatsword_slab'], '#5a2a2a'], guard: [suit('town_guard'), ['sword_arming'], '#6a4a63'], cultist: [suit('mage'), ['staff_skull'], '#4a2a2a'],
};

const kept = new Map<string, Role>();
/** The same words give the same role, and it is made once. */
const once = (key: string, make: Make): Role => { let r = kept.get(key); if (!r) { if (kept.size > 400) kept.clear(); kept.set(key, (r = make())); } return r; };
/** By his name, his body, and what the server says he has on. Null: he has clothes on that nobody has made yet. */
export function personFor(body: string, desc: Pick<CharacterDesc, 'kind' | 'gear' | 'def' | 'name'> & Partial<Pick<CharacterDesc, 'seed' | 'tool' | 'pack'>>, tint?: CharacterDesc['tint']): Part | null {
  const { def, kind } = desc, part = (name: string, make: Make): Part | null => { const role = once(name, make); return role.worn.length > 0 ? { name, role } : null; };
  if (kind === 'player' && !PLAYERS) return null;
  if (kind === 'player') { const looks = desc.gear ? JSON.stringify(desc.gear) : ''; return part(`${def}/${desc.seed ?? 0}/${looks}/${desc.tool ?? ''}/${desc.pack ? 1 : 0}`, () => hero(def as ClassId, desc.seed ?? 0, desc.gear, desc.tool ?? null, desc.pack)); }
  if (body.startsWith('ours.')) { const word = body.slice(5), k = Math.max(0, Math.min(2, Number(desc.gear?.kit?.split('/')[1]) || 0)), who = desc.name ? hashString(desc.name) : (desc.seed ?? 0) % 24, sex = sexOf(desc.name); return ARMS[word] ? part(`${body}/${k}/${who}/${sex ?? ''}`, () => soldier(word, k, who, sex)!) : null; }
  if (kind === 'npc') { const make = tint ? null : trade(body, desc.name); return make ? part(`${body}/${desc.name ?? ''}`, make) : null; }
  if (kind !== 'enemy') return null;
  // Outlaws are people of ours, wherever they are.
  const outlaw = def.startsWith('front:outlaw_');
  if (def.startsWith('front:') && !outlaw) {
    const one = FRONT[def.slice(6)] ?? FRONT[body]; if (!one) return null;
    const land = desc.gear?.kit?.split('/')[0] || 'shore', [id, height, holds] = one; return part(`${def}/${land}`, () => vhar(id, height, [huesOf(land).hide, 0.22], holds));
  }
  const host = HOST[def] ?? HOST_BODIES[body]; if (host) return part(`${def}/${body}`, () => vhar(host[0], host[1], tint && [tint[0], Math.min(0.3, tint[1])], host[2]));
  const lent = LENT[body]; if (!lent) return null;
  // One in three of them is a woman, and not all of them have the same hair; but everybody who goes by this name looks alike, or there would be no end of bodies.
  const h = hashString(def), woman = h % 3 === 0 && !outlaw;
  return part(`${def}/${body}`, () => person({ body: woman ? 'human_f' : 'human_m', face: faceOf(h), hair: CUTS[woman ? 'human_f' : 'human_m'][(h >> 7) % 9]!, beard: !woman && h % 2 ? 'beard_full' : null, clothes: lent[0], holds: lent[1], colours: { cloth: tint?.[0] ?? lent[2], hair: ['#3b2a22', '#6d3d22', '#262026', '#8d8780'][(h >> 3) % 4]!, skin: SKIN[woman ? 'human_f' : 'human_m'][(h >> 5) % 6]! } }, { rim: '#ffd9c0', rimStrength: 0.5 }));
}
/** For a look at them one by one (preview/art-mode.ts). */
export const PEOPLE = (): Readonly<Record<string, Role>> => ({ ...Object.fromEntries(Object.entries(TOWN).flatMap(([k, t]) => [[k, townsman(t, 0)], ...t.cuts.map((_, i) => [`${k}_${i}`, townsman(t, i, undefined, false, i)] as const)] as const)), ...Object.fromEntries(Object.keys(ARMS).flatMap((k) => [0, 1, 2].flatMap((n) => [[`ours_${k}_${n}`, soldier(k, n, n, null)!] as const, [`ours_${k}_${n}_f`, soldier(k, n, n, 'f')!] as const]))), bare: person({ body: 'human_m' }), bare_f: person({ body: 'human_f' }) });
