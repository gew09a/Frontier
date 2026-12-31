import { hashString, type ClassId } from '@frontier/shared';
import type { CharacterDesc } from '../../../contracts.ts';
import { personOf } from '../../characters/outfits/body/person.ts';
import { describeLook } from '../../characters/outfits/contract.ts';
import { CLASSIC } from '../../characters/outfits/dress.ts';
import { paletteOf } from '../../characters/outfits/palettes.ts';
import type { Picked } from '../dress.ts';
import { oldArm } from '../oldArms.ts';
import { art } from '../store.ts';
import { person, type Clothes, type Human, type Person, type Slot } from './person.ts';
import type { Role } from './role.ts';
import { armFor, cloakFor, clothFor } from './wardrobe.ts';

const SLOTS: readonly Slot[] = ['chest', 'shoulders', 'wrists', 'waist', 'legs', 'feet', 'hands', 'head'];
const GREY: ReadonlySet<string> = new Set(['#8d8780', '#d6cfc0']);
/** Our cuts and beards, and which of theirs that is. A bald woman does not exist, and stubble nobody has made. */
const CUTS: Readonly<Record<string, string>> = { crop: 'hair_crop', swept: 'hair_sweep', knot: 'hair_bun', braid: 'hair_sidebraid', tail: 'hair_tail', bob: 'hair_bob', curls: 'hair_shag', long: 'hair_long' }, BEARDS: Readonly<Record<string, string>> = { full: 'beard_full', goatee: 'beard_goatee', long: 'beard_long' };
/** Our skins and our hair are flat colours in the sun; on a painted face with light and shadow of its own they would glow. */
const PAINTED: Readonly<Record<string, string>> = {
  '#f0bf9a': '#cfa58a', '#e3a97f': '#bd8e72', '#d99e74': '#b18265', '#c08a60': '#9c7059', '#a06a46': '#835a45', '#7a4e35': '#64432f', '#a67440': '#8a6a48', '#cfa257': '#a58a5c', '#94442a': '#7a4434', '#d6cfc0': '#a8a096',
};
/** Nothing goes into the other hand. */
const BOTH: ReadonlySet<string> = new Set(['greatsword', 'staff', 'greataxe', 'greathammer', 'maul', 'polearm', 'bow']);
/** An item's four colours in the words of a delivery. */
const dyeOf = (palette: string): Picked => { const p = paletteOf(palette); return { cloth: p.main, 'second color: trim': p.trim, leather: p.hide, metal: p.metal }; };

/** Players, too? Until every one of their garments has somebody who has made it, one may want them as ever: `&players=old`, `&players=new`. */
export const PLAYERS = ((): boolean => { const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('players'); return asked ? asked === 'new' : true; })();
/** Whoever plays: his face and hair come from his name, as ever, and everything else from what he has on. `tool`: instead of what is in his hands; `pack`: a crate on his back. */
export function hero(classId: ClassId, seed: number, looks: CharacterDesc['gear'], tool: string | null = null, pack = false): Role {
  const who = personOf(seed, classId), body: Human = who.jaw < 0.95 ? 'human_f' : 'human_m', worn = looks ?? CLASSIC[classId], clothes: Clothes = {}, holds: string[] = [], dyes: Record<string, Picked> = {}; let light: string | undefined;
  const lookOf = (s: string): { style: string; dye: Picked } | null => { const look = worn[s]; if (!look) return null; const [, style = '', palette = ''] = look.split('/'); return { style, dye: dyeOf(style.includes('classic') ? palette : describeLook(look).paletteId) }; };
  for (const s of SLOTS) { const l = lookOf(s), set = l && clothFor(l.style, s); if (l && set) clothes[s] = { set, dye: l.dye }; }
  const back = lookOf('back'), cloak = back && cloakFor(back.style); if (back && cloak) clothes.back = { set: cloak, dye: back.dye };
  // An archer without arrows is a man with a stick.
  if (!tool && /^mainhand\/(bow|crossbow)/.test(worn.mainhand ?? '')) { const q = lookOf('offhand'); clothes.quiver = { set: (q && armFor(q.style)) ?? 'quiver_leather', dye: q?.dye ?? dyeOf('walnut') }; }
  for (const s of ['mainhand', 'offhand'] as const) {
    const l = tool ? null : lookOf(s), look = s === 'mainhand' ? tool ?? worn[s] : tool ? undefined : worn[s]; if (!look) continue;
    // Both hands are taken, whatever the server says the other one holds.
    if (s === 'offhand' && (clothes.quiver || holds.some((h) => BOTH.has(art()?.pieces[h]?.weapon ?? '')))) continue;
    const made = l && armFor(l.style), arm = made && art()?.pieces[made.split('@')[0]!] ? made : oldArm(look); if (!arm) continue;
    // Steel and the paint on a shield have the colours of the item; glass, wood and leather are as they were made.
    holds.push(arm); if (l && arm === made && !l.style.endsWith('_classic')) dyes[arm] = { ...(l.dye.metal ? { metal: l.dye.metal } : {}), ...(l.dye.cloth && art()?.pieces[arm]?.weapon === 'shield' ? { cloth: l.dye.cloth } : {}) };
    const lit = l && describeLook(look).palette.glow; if (lit && s === 'mainhand') light = lit;
  }
  const crate = pack ? oldArm('pack') : null; if (crate) holds.push(crate);
  // Whoever has grey hair has the face for it, and of the others one in six.
  const age = hashString(`${seed} face`), face = GREY.has(who.hair) || age % 6 === 0 ? 'face_b' : age % 2 ? 'face_c' : 'face';
  return person({ body, face, hair: body === 'human_m' && who.cut === 'bald' ? null : CUTS[who.cut] ?? undefined, beard: BEARDS[who.beard] ?? null, clothes, holds, dyes, colours: { skin: PAINTED[who.skin] ?? who.skin, hair: PAINTED[who.hair] ?? who.hair, iris: who.eyes } } as Person, { rim: '#ffe6cf', rimStrength: 0.4, ...(light ? { light } : {}) });
}

