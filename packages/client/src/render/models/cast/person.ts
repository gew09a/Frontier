import { oldArm } from '../oldArms.ts';
import { art } from '../store.ts';
import { stuffOf, type Picked } from '../dress.ts';
import type { Role } from './role.ts';

/**
 * Everybody who is built like a person: a body, what he has on, what he holds. All of it is put together from words; no combination is written down
 * anywhere, and whatever a delivery does not have is simply not on him.
 */
export type Human = 'human_m' | 'human_f';
export type Body = Human | 'elf_m' | 'elf_f' | 'dwarf_m' | 'dwarf_f';
/** What the sleeves of a shirt are made of, by the words of a delivery. */
const SLEEVES: Readonly<Record<string, string>> = { villager: 'second color: trim', merchant: 'second color: trim', blacksmith: 'second color: trim', ranger_leather: 'second color: trim', ashen_cloth: 'cloth', rogue: 'cloth', fighter: 'cloth' };
const REGIONS = ['torso', 'neck', 'upper_arms', 'forearms', 'hands', 'hips', 'thighs', 'shins', 'feet', 'face'] as const;
/** How tall, metres, up to the top of the head. */
const TALL: Readonly<Record<Body, number>> = { human_m: 1.92, human_f: 1.82, elf_m: 1.96, elf_f: 1.9, dwarf_m: 1.5, dwarf_f: 1.44 };
/** What grows on it if nobody says otherwise. */
const HAIR: Readonly<Record<Body, string>> = { human_m: 'hair_waves', human_f: 'hair_bun', elf_m: 'hair_ponytail', elf_f: 'hair_long', dwarf_m: 'hair_rows', dwarf_f: 'hair_crown' };
/** `bag`: what hangs on the belt, beside it and not instead of it; `quiver`: over a cloak, if there is one. */
export type Slot = 'head' | 'shoulders' | 'back' | 'chest' | 'wrists' | 'hands' | 'waist' | 'legs' | 'feet' | 'bag' | 'quiver';
const SLOTS: readonly Slot[] = ['chest', 'shoulders', 'wrists', 'waist', 'legs', 'feet', 'hands', 'head', 'back'];

/** Which set of clothes at which place, and in which colours. */
export type Clothes = Partial<Record<Slot, string | { set: string; dye: Picked }>>;
/** All a set has. */
export const suit = (set: string, not: readonly Slot[] = []): Clothes => Object.fromEntries(SLOTS.filter((s) => !not.includes(s)).map((s) => [s, set]));
/** `colours`: all of him, and whatever he has on that is not dyed by itself. */
export interface Person { body: Body; /** Which of its faces: `face`, `face_b`, `face_c`. */ face?: string; hair?: string | null; beard?: string | null; clothes?: Clothes; /** Pieces of kind weapon; `@back_weapon` behind it, and it hangs there. */ holds?: readonly string[]; /** Of what he holds, by the same words. */ dyes?: Readonly<Record<string, Picked>>; colours?: Picked }

const here = (id: string): boolean => art()?.pieces[id] !== undefined;
/** A set may have been made for one build only. */
const piece = (set: string, slot: Slot, body: Body): string => { const id = `${set}_${slot === 'bag' ? 'waist' : slot === 'quiver' ? 'back' : slot}`; return body === 'human_m' ? id : `${id}_${body}`; };
/** A cloak and what somebody has on his shoulders do not always go together, and then it is the cloak one sees. */
function fitting(clothes: Clothes, body: Body): Clothes {
  const of = (s: Slot): string | null => { const c = clothes[s]; return c ? piece(typeof c === 'string' ? c : c.set, s, body) : null }, back = of('back'), pad = of('shoulders');
  if (!back || !pad || !art()?.pieces[back]?.without?.includes(pad)) return clothes;
  const { shoulders: _, ...rest } = clothes; return rest;
}
export function person(as: Person, more: Partial<Role> = {}): Role {
  const p: Person = as.clothes ? { ...as, clothes: fitting(as.clothes, as.body) } : as;
  const worn: string[] = REGIONS.map((r) => (r === 'face' && p.face && here(`${p.body}_${p.face}`) ? `${p.body}_${p.face}` : `${p.body}_${r}`)), coats: Record<string, Picked> = { ...p.dyes }, usual = HAIR[p.body], hair = p.hair === undefined ? usual : p.hair;
  if (hair) worn.push(`${p.body}_${here(`${p.body}_${hair}`) ? hair : usual}`);
  // Ears are no part of the face where they are not a man's, but belong to that one.
  if (!p.body.startsWith('human')) { const ears = `${p.body}_${(p.face ?? 'face').replace('face', 'ears')}`; worn.push(here(ears) ? ears : `${p.body}_ears`); }
  if (p.beard && p.body.endsWith('_m')) worn.push(`${p.body}_${here(`${p.body}_${p.beard}`) ? p.beard : 'beard_full'}`);
  for (const s of [...SLOTS, 'bag', 'quiver'] as const) { const c = p.clothes?.[s]; if (!c) continue; const id = piece(typeof c === 'string' ? c : c.set, s, p.body) + (s === 'quiver' && p.clothes?.back ? '@over' : ''); worn.push(id); if (typeof c !== 'string') coats[id] = c.dye; }
  // Shirts are made to have something over the shoulders; without it one would look into the armholes, so there is an arm in them, and it has the colour of the sleeve.
  if (p.clothes?.chest && !p.clothes.shoulders) {
    const { chest } = p.clothes, set = typeof chest === 'string' ? chest : chest.set, id = piece(set, 'chest', p.body), arm = `${p.body}_upper_arms@shown`, sleeve = SLEEVES[set] && stuffOf(id, SLEEVES[set], { ...p.colours, ...coats[id] });
    worn.splice(worn.indexOf(`${p.body}_upper_arms`), 1, arm); if (sleeve) coats[arm] = { skin: sleeve };
  }
  // A man in his shirt is not a guard: without the coat he looks as ever.
  if (p.clothes?.chest && !worn.some((id) => /_chest(_[a-z]+_[mf])?$/.test(id) && here(id))) return { worn: [], height: 1 };
  return { worn: [...worn, ...(p.holds ?? [])].filter((id) => here(id.split('@')[0]!)), height: TALL[p.body], coats, muzzle: { bone: 'handR', at: [0, 0, 0.6] }, ...(p.colours ? { colours: p.colours } : {}), ...more };
}

/** What there is of it. `=<look>`: one of our own weapons, lent (oldArms.ts). */
export const lend = (holds: readonly string[]): string[] => holds.flatMap((h) => (h.startsWith('=') ? oldArm(h.slice(1)) ?? [] : here(h.split('@')[0]!) ? h : []));
