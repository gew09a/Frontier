import { hashString, type ClassId } from '@frontier/shared';
import type { CharacterDesc } from '../../../contracts.ts';
import { personOf } from '../../characters/outfits/body/person.ts';
import { describeLook } from '../../characters/outfits/contract.ts';
import { CLASSIC } from '../../characters/outfits/dress.ts';
import { paletteOf } from '../../characters/outfits/palettes.ts';
import { huesOf } from '../../frontline/wear/hues.ts';
import { oldArm } from '../oldArms.ts';
import { art } from '../store.ts';
import type { Picked } from '../dress.ts';
import type { Part, Role } from './role.ts';

/**
 * Everybody who is built like a person: a body, what he has on, what he holds. All of it is put together from words; no combination is written down
 * anywhere, and whatever a delivery does not have is simply not on him.
 */
export type Body = 'human_m' | 'human_f';
const REGIONS = ['torso', 'neck', 'upper_arms', 'forearms', 'hands', 'hips', 'thighs', 'shins', 'feet', 'face'] as const;
/** How tall, metres, up to the top of the head. */
const TALL: Readonly<Record<Body, number>> = { human_m: 1.92, human_f: 1.82 };
export type Slot = 'head' | 'shoulders' | 'back' | 'chest' | 'wrists' | 'hands' | 'waist' | 'legs' | 'feet';
const SLOTS: readonly Slot[] = ['chest', 'shoulders', 'wrists', 'waist', 'legs', 'feet', 'hands', 'head', 'back'];

/** Which set of clothes at which place, and in which colours. */
export type Clothes = Partial<Record<Slot, string | { set: string; dye: Picked }>>;
/** All a set has. */
export const suit = (set: string, not: readonly Slot[] = []): Clothes => Object.fromEntries(SLOTS.filter((s) => !not.includes(s)).map((s) => [s, set]));
/** `colours`: all of him, and whatever he has on that is not dyed by itself. */
export interface Person { body: Body; hair?: string | null; beard?: string | null; clothes?: Clothes; /** Pieces of kind weapon; `@back_weapon` behind it, and it hangs there. */ holds?: readonly string[]; colours?: Picked }

const here = (id: string): boolean => art()?.pieces[id] !== undefined;
/** A set may have been made for one build only. */
const piece = (set: string, slot: Slot, body: Body): string => (body === 'human_m' ? `${set}_${slot}` : `${set}_${slot}_${body}`);
export function person(p: Person, more: Partial<Role> = {}): Role {
  const worn: string[] = REGIONS.map((r) => `${p.body}_${r}`), coats: Record<string, Picked> = {}, hair = p.hair === undefined ? (p.body === 'human_m' ? 'hair_waves' : 'hair_bun') : p.hair;
  if (hair) worn.push(`${p.body}_${hair}`);
  if (p.beard && p.body === 'human_m') worn.push(`${p.body}_${p.beard}`);
  for (const s of SLOTS) { const c = p.clothes?.[s]; if (!c) continue; const id = piece(typeof c === 'string' ? c : c.set, s, p.body); worn.push(id); if (typeof c !== 'string') coats[id] = c.dye; }
  // Shirts are made to have something over the shoulders; without it one would look into the armholes, so there is an arm in them.
  if (p.clothes?.chest && !p.clothes.shoulders) worn.splice(worn.indexOf(`${p.body}_upper_arms`), 1, `${p.body}_upper_arms@shown`);
  // A man in his shirt is not a guard: without the coat he looks as ever.
  if (p.clothes?.chest && !worn.some((id) => /_chest(_human_f)?$/.test(id) && here(id))) return { worn: [], height: 1 };
  return { worn: [...worn, ...(p.holds ?? [])].filter((id) => here(id.split('@')[0]!)), height: TALL[p.body], coats, muzzle: { bone: 'handR', at: [0, 0, 0.6] }, ...(p.colours ? { colours: p.colours } : {}), ...more };
}

// ── Colours ─────────────────────────────────────────────────────────────────────
/** Our own side wears what was blue or green once (frontline/wear/hues.ts); red is what the others have on. */
const TEAL: Picked = { cloth: '#336f6c' }, CROSSING: Picked = { cloth: '#5d7894' };
const dyed = (c: Clothes, dye: Picked): Clothes => Object.fromEntries(Object.entries(c).map(([s, w]) => [s, { set: typeof w === 'string' ? w : w.set, dye }]));
const inSteel: Partial<Role> = { rim: '#ffe6bd', rimStrength: 0.35 };

// ── Who is played by whom ───────────────────────────────────────────────────────
type Make = () => Role;
/** Work: a shirt with the sleeves up, trousers, a belt with pouches. A gown. A leather jerkin over the same trousers. Leather all over and gloves. A long robe with a cape. */
const SHIRT: Clothes = { chest: 'ashen_cloth', legs: 'ashen_cloth', feet: 'ashen_cloth', waist: 'ranger_leather' }, GOWN: Clothes = { ...SHIRT, waist: 'ashen_cloth' }, JERKIN: Clothes = { ...SHIRT, chest: 'ranger_leather' };
const FORGE: Clothes = { ...suit('ranger_leather', ['shoulders', 'back']), hands: 'town_guard' }, ROBE = suit('ashen_cloth');
type Townsman = readonly [body: Body, clothes: Clothes, colours: Picked, holds?: readonly string[], more?: { hair?: string | null; beard?: boolean }];
/**
 * Townspeople, by the body they had so far. `folk_warden_m` is the same trade and a man (shared: PersonDef.look). Whoever is not here, children and those wrapped in silk,
 * has nobody who could play him yet, and looks as ever.
 */
const TOWN: Readonly<Record<string, Townsman>> = {
  guard: ['human_m', suit('town_guard'), TEAL, ['worn_sword']],
  // Whoever speaks for the crossing: scales, a cape, and no hat to hide under.
  folk_captain: ['human_m', { ...suit('scale_mail'), shoulders: 'ranger_leather', waist: 'town_guard', wrists: 'town_guard', hands: 'town_guard' }, { cloth: '#3f556b', metal: '#98a0a8', hair: '#7a7268' }, ['worn_sword']],
  folk_corporal: ['human_m', suit('town_guard', ['shoulders']), { cloth: '#5a6a3c' }, ['worn_sword']],
  folk_sergeant: ['human_m', suit('town_guard', ['head']), { ...TEAL, hair: '#7a7268' }, ['worn_sword', 'worn_shield']],
  folk_warden: ['human_f', { ...suit('ranger_leather'), shoulders: 'town_guard' }, { cloth: '#4a5a3a', hair: '#3b2a22' }, ['billhook']],
  folk_knight: ['human_f', suit('scale_mail'), { cloth: '#6e2c3a', metal: '#9aa2ac', hair: '#a67440' }, ['iron_greatsword']],
  folk_huntress: ['human_f', suit('ranger_leather'), { cloth: '#4d5f3a', hair: '#94442a' }, ['ranger_bow']],
  folk_trapper: ['human_m', suit('ranger_leather', ['shoulders']), { cloth: '#6a5a3c', hair: '#5a4a3a' }],
  folk_magister: ['human_m', ROBE, { cloth: '#3c4468', hair: '#b9b2a6' }, ['worn_staff']],
  folk_monk: ['human_m', suit('ashen_cloth', ['shoulders']), { cloth: '#6b5a42', hair: '#5a4a3a' }, [], { hair: null }],
  folk_priestess: ['human_f', ROBE, { cloth: '#cfc3a6', hair: '#6d3d22' }],
  folk_reeve: ['human_f', suit('ashen_cloth', ['wrists']), { cloth: '#4c523c', 'second color: trim': '#8a7a4e', hair: '#8d8780' }],
  folk_smith: ['human_m', FORGE, { cloth: '#5a4030', hair: '#262026' }, ['=mainhand/tool_hammer/iron']],
  folk_armorer: ['human_f', FORGE, { cloth: '#6a4a3a', hair: '#3b2a22' }, ['=mainhand/tool_hammer/iron']],
  folk_innkeeper: ['human_f', GOWN, { cloth: '#7a4a3c', hair: '#6d3d22' }],
  folk_grocer: ['human_f', { ...GOWN, waist: 'ranger_leather' }, { cloth: '#66663e', hair: '#3b2a22' }],
  folk_farmwife: ['human_f', GOWN, { cloth: '#6e5e54', hair: '#a67440' }],
  folk_farmer: ['human_m', SHIRT, { cloth: '#7a6a4a', hair: '#6d3d22' }],
  folk_carter: ['human_m', JERKIN, { cloth: '#6a5236', hair: '#5a4a3a' }],
  folk_miner: ['human_m', JERKIN, { cloth: '#54504a', hair: '#262026' }, ['=mainhand/tool_pick/iron']],
  folk_fisher: ['human_m', SHIRT, { cloth: '#4a5c64', hair: '#8d8780' }],
  folk_peddler: ['human_m', { ...SHIRT, shoulders: 'ranger_leather' }, { cloth: '#5c4a5a', hair: '#3b2a22' }],
  villager: ['human_m', SHIRT, { cloth: '#8a7a5e', hair: '#3b2a22' }, [], { beard: false }],
  merchant: ['human_m', ROBE, { cloth: '#5a3a52', hair: '#3b2a22' }],
  elder: ['human_m', ROBE, { cloth: '#6a6456', hair: '#d6cfc0' }, ['=mainhand/staff_crude/walnut']],
};
const townsman = ([body, clothes, colours, holds = [], { hair, beard = true } = {}]: Townsman, as?: Body): Role => person({ body: as ?? body, clothes, colours, holds: lend(holds), beard: beard ? 'beard_full' : null, ...(hair === null && (as ?? body) === 'human_m' ? { hair } : {}) }, inSteel);
/** `=<look>`: one of our own weapons, lent (oldArms.ts). */
const lend = (holds: readonly string[]): string[] => holds.flatMap((h) => (h.startsWith('=') ? oldArm(h.slice(1)) ?? [] : h));
/** By the word for it: the trade, and behind it `_f` or `_m` where it is not the usual one. */
function trade(word: string): Make | null { const [, name = word, as] = /^(\w+?)_([fm])$/.exec(word) ?? [], one = TOWN[name]; return one ? () => townsman(one, as === 'f' ? 'human_f' : as === 'm' ? 'human_m' : undefined) : null; }
/** Soldiers of the crossing: `k`, how much our people have brought to their barracks (shared frontline/worn.ts). What has not been handed out yet is not on them. */
const soldier = (holds: readonly string[], set: (k: number) => Clothes): ((k: number) => Role) => (k) => person({ body: 'human_m', beard: 'beard_full', clothes: dyed(set(k), CROSSING), holds }, { ...inSteel, rim: '#dbe8ff' });
const line = (k: number): Clothes => (k > 1 ? { ...suit('scale_mail'), head: 'town_guard', hands: 'town_guard' } : suit('town_guard', k > 0 ? ['shoulders'] : ['shoulders', 'wrists', 'hands']));
const OURS: Readonly<Record<string, (k: number) => Role>> = {
  sword: soldier(['worn_sword', 'worn_shield'], line), spear: soldier(['billhook'], line), bill: soldier(['billhook'], line),
};

// ── Players ─────────────────────────────────────────────────────────────────────
/** Which set a style of ours is played by, for as long as there are only four of them; of everything else its kind decides. */
const BY_STYLE: Readonly<Record<string, string>> = { classic_mail: 'town_guard', classic_cloth: 'ashen_cloth', classic_leather: 'ranger_leather', recruit: 'town_guard', footman: 'town_guard', wardmail: 'town_guard', banneret: 'town_guard' };
const BY_KIND: Readonly<Record<string, string>> = { cloth: 'ashen_cloth', leather: 'ranger_leather', mail: 'scale_mail' };
/** And of a weapon. Whatever is not here is held the way ours made it (oldArms.ts). */
const ARMS: Readonly<Record<string, string>> = { sword: 'worn_sword', offblade: 'worn_sword@grip_l', greatsword: 'iron_greatsword', staff: 'worn_staff', bow: 'ranger_bow', shield: 'worn_shield' };
/** An item's four colours in the words of a delivery. */
const dyeOf = (palette: string): Picked => { const p = paletteOf(palette); return { cloth: p.main, 'second color: trim': p.trim, leather: p.hide, metal: p.metal }; };

/** Players, too? Until every one of their garments has somebody who has made it, one may want them as ever: `&players=old`, `&players=new`. */
const PLAYERS = ((): boolean => { const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('players'); return asked ? asked === 'new' : true; })();
/** Whoever plays: his face and hair come from his name, as ever, and everything else from what he has on. `tool`: instead of what is in his hands; `pack`: a crate on his back. */
export function hero(classId: ClassId, seed: number, looks: CharacterDesc['gear'], tool: string | null = null, pack = false): Role {
  const who = personOf(seed, classId), body: Body = who.jaw < 0.95 ? 'human_f' : 'human_m', worn = looks ?? CLASSIC[classId], clothes: Clothes = {}, holds: string[] = [];
  for (const s of SLOTS) {
    const look = worn[s]; if (!look) continue;
    const [, style = '', palette = ''] = look.split('/'), { style: { kind }, paletteId } = describeLook(look), set = BY_STYLE[style] ?? BY_KIND[kind]; if (!set) continue;
    // Gloves and a hat there are only of one kind so far.
    clothes[s] = { set: (s === 'hands' && kind !== 'cloth') || (s === 'head' && kind === 'mail') ? 'town_guard' : set, dye: dyeOf(style.startsWith('classic') ? palette : paletteId) };
  }
  // The one cape there is comes with a hood and a pauldron: whoever has a cloak wears that, in its colours, and nobody sees what is under it.
  if (worn.back) { const { cloth, leather } = dyeOf(worn.back.split('/')[2] ?? ''), under = clothes.shoulders; clothes.shoulders = { set: 'ranger_leather', dye: { ...(typeof under === 'object' ? under.dye : {}), ...(cloth ? { cloth } : {}), ...(leather ? { leather } : {}) } }; }
  // An archer without arrows is a man with a stick.
  if (!tool && /^mainhand\/(bow|crossbow)/.test(worn.mainhand ?? '')) clothes.back = { set: 'ranger_leather', dye: dyeOf(worn.offhand?.split('/')[2] ?? 'walnut') };
  for (const s of ['mainhand', 'offhand'] as const) {
    const look = s === 'mainhand' ? tool ?? worn[s] : tool ? undefined : worn[s]; if (!look) continue;
    const [, style = ''] = look.split('/'), kind = describeLook(look).style.kind, arm = (tool && s === 'mainhand' ? undefined : ARMS[style.replace(/_.*$/, '')] ?? ARMS[kind]) ?? oldArm(look);
    // Both hands are taken, whatever the server says the other one holds.
    if (s === 'offhand' && (kind === 'quiver' || holds.some((h) => ['greatsword', 'staff', 'greataxe', 'maul', 'bow'].includes(art()?.pieces[h]?.weapon ?? '')))) continue;
    if (arm) holds.push(arm);
  }
  const crate = pack ? oldArm('pack') : null; if (crate) holds.push(crate);
  return person({ body, hair: body === 'human_m' && who.cut === 'bald' ? null : undefined, beard: body === 'human_m' && ['full', 'long', 'goatee'].includes(who.beard) ? 'beard_full' : null, clothes, holds, colours: { skin: who.skin, hair: who.hair, iris: who.eyes } } as Person, { rim: '#ffe6cf', rimStrength: 0.4 });
}

// ── The others ──────────────────────────────────────────────────────────────────
/** Those who came with the Host: one piece from head to foot. Theirs is `holds`, or what they were delivered with; `null`: nothing. */
const vhar = (id: string, height: number, tint?: CharacterDesc['tint'], holds?: readonly string[] | null): Role => ({ worn: holds === undefined ? [id] : [`${id}@bare`, ...lend(holds ?? [])], height, rim: '#ffe2bd', rimStrength: 0.6, muzzle: { bone: 'handR', at: [0, 0, 0.7] }, ...(tint ? { tint } : {}) });
type Theirs = readonly [id: string, height: number, holds?: readonly string[] | null];
const SPEAR: Theirs = ['blood_levy', 1.98], ARCHER: Theirs = ['blood_archer', 1.92], CAPTAIN: Theirs = ['tithe_captain', 2.24], WORKER: Theirs = ['blood_levy', 1.94, null];
/** By the enemy's name behind `front:`, then by the body he has in the tables. */
const FRONT: Readonly<Record<string, Theirs>> = {
  axe: ['blood_levy', 2.0, ['=mainhand/greataxe_crude/rust']], shield: ['blood_levy', 2.0, ['worn_sword', 'worn_shield']], militia: ['blood_levy', 1.96, ['worn_sword', 'worn_shield']], hand: WORKER, feller: ['blood_levy', 1.94, ['=mainhand/tool_hatchet/iron']], digger: ['blood_levy', 1.94, ['=mainhand/tool_pick/iron']], gleaner: WORKER, hauler: WORKER, drover: WORKER, elder: ['blood_archer', 1.86, null],
  skirmisher: SPEAR, cutthroat: ['blood_levy', 1.94, ['=mainhand/axe_crude/rust']], poacher: ARCHER, champion: CAPTAIN, commander: ['tithe_captain', 2.4],
};
/** In the first world the same bodies are lent to all kinds of people: soldiers of a company, robbers, poachers. Only these are the Host itself. */
const HOST: Readonly<Record<string, Theirs>> = { skirmisher: SPEAR, champion: CAPTAIN, commander: ['tithe_captain', 2.4], levy_bow: ARCHER, 'host:crossbow': ARCHER };
const HOST_BODIES: Readonly<Record<string, Theirs>> = { host_levy: ['blood_levy', 1.96, ['worn_sword', 'worn_shield']], host_pike: SPEAR, host_ganger: ['tithe_captain', 2.1] };
/** The rest of them, by body: clothes and arms; the colour they have in the tables is that of their cloth. */
const LENT: Readonly<Record<string, readonly [clothes: Clothes, holds: readonly string[], cloth: string]>> = {
  skirmisher: [suit('town_guard', ['shoulders']), ['worn_sword', 'worn_shield'], '#6a4a3a'], cutthroat: [{ ...suit('ranger_leather', ['back', 'shoulders']) }, ['worn_sword'], '#7a3a30'], poacher: [suit('ranger_leather'), ['ranger_bow'], '#5a5a40'],
  champion: [{ ...suit('scale_mail'), hands: 'town_guard' }, ['iron_greatsword'], '#5a2a2a'], guard: [suit('town_guard'), ['worn_sword'], '#6a4a63'], cultist: [suit('ashen_cloth'), ['worn_staff'], '#4a2a2a'],
};

const kept = new Map<string, Role>();
/** The same words give the same role, and it is made once. */
const once = (key: string, make: Make): Role => { let r = kept.get(key); if (!r) { if (kept.size > 400) kept.clear(); kept.set(key, (r = make())); } return r; };
/** By his name, his body, and what the server says he has on. Null: he has clothes on that nobody has made yet. */
export function personFor(body: string, desc: Pick<CharacterDesc, 'kind' | 'gear' | 'def'> & Partial<Pick<CharacterDesc, 'seed' | 'tool' | 'pack'>>, tint?: CharacterDesc['tint']): Part | null {
  const { def, kind } = desc, part = (name: string, make: Make): Part | null => { const role = once(name, make); return role.worn.length > 0 ? { name, role } : null; };
  if (kind === 'player' && !PLAYERS) return null;
  if (kind === 'player') { const looks = desc.gear ? JSON.stringify(desc.gear) : ''; return part(`${def}/${desc.seed ?? 0}/${looks}/${desc.tool ?? ''}/${desc.pack ? 1 : 0}`, () => hero(def as ClassId, desc.seed ?? 0, desc.gear, desc.tool ?? null, desc.pack)); }
  if (body.startsWith('ours.')) { const who = OURS[body.slice(5)], k = Math.max(0, Math.min(2, Number(desc.gear?.kit?.split('/')[1]) || 0)); return who ? part(`${body}/${k}`, () => who(k)) : null; }
  if (kind === 'npc') { const make = tint ? null : trade(body); return make ? part(body, make) : null; }
  if (kind !== 'enemy') return null;
  if (def.startsWith('front:')) {
    const one = /^front:outlaw_/.test(def) ? undefined : FRONT[def.slice(6)] ?? FRONT[body]; if (!one) return null;
    const land = desc.gear?.kit?.split('/')[0] || 'shore', [id, height, holds] = one; return part(`${def}/${land}`, () => vhar(id, height, [huesOf(land).hide, 0.22], holds));
  }
  const host = HOST[def] ?? HOST_BODIES[body]; if (host) return part(`${def}/${body}`, () => vhar(host[0], host[1], tint && [tint[0], Math.min(0.3, tint[1])], host[2]));
  const lent = LENT[body]; if (!lent) return null;
  // One in three of them is a woman, and not all of them have the same hair; but everybody who goes by this name looks alike, or there would be no end of bodies.
  const h = hashString(def), woman = h % 3 === 0;
  return part(`${def}/${body}`, () => person({ body: woman ? 'human_f' : 'human_m', beard: !woman && h % 2 ? 'beard_full' : null, clothes: lent[0], holds: lent[1], colours: { cloth: tint?.[0] ?? lent[2], hair: ['#3b2a22', '#6d3d22', '#262026', '#8d8780'][(h >> 3) % 4]!, skin: ['#c08a60', '#a87a5a', '#8a5a3e', '#b98a6c'][(h >> 5) % 4]! } }, { rim: '#ffd9c0', rimStrength: 0.5 }));
}
/** For a look at them one by one (preview/art-mode.ts). */
export const PEOPLE = (): Readonly<Record<string, Role>> => ({ ...Object.fromEntries(Object.entries(TOWN).map(([k, t]) => [k, townsman(t)])), ...Object.fromEntries(Object.entries(OURS).flatMap(([k, m]) => [0, 1, 2].map((n) => [`ours_${k}_${n}`, m(n)]))), bare: person({ body: 'human_m' }), bare_f: person({ body: 'human_f' }) });
