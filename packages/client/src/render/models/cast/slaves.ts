import { ENEMIES, hashString } from '@frontier/shared';
import { irons } from '../irons.ts';
import { oldArm } from '../oldArms.ts';
import { art } from '../store.ts';
import { stuffOf, type Picked } from '../dress.ts';
import type { Part, Role } from './role.ts';

/**
 * Elves and dwarves the Vhar hold as slaves (shared frontline/foes.ts, haunts/foes.ts). They go barefoot in what was left over, unwashed and undyed, with the
 * poorest thing there was to fight or to work with, and iron round the neck and the wrists (irons.ts); no helmet and no armor on any of them, so that one sees from afar whose ears and whose beard that is.
 */
type Race = 'elf_f' | 'elf_m' | 'dwarf_m' | 'dwarf_f';
type People = 'elf' | 'dwarf';
const REGIONS = ['torso', 'neck', 'upper_arms', 'forearms', 'hands', 'hips', 'thighs', 'shins', 'feet'];
/** In the world, whatever scale the one has whose place they take: an elf stands a hand below a Vhar, a dwarf reaches to his ribs. */
const TALL: Readonly<Record<Race, number>> = { elf_f: 1.9, elf_m: 1.96, dwarf_m: 1.5, dwarf_f: 1.44 };
/** How their hair is worn, one for each of the three faces. */
const HAIR: Readonly<Record<Race, readonly (readonly string[])[]>> = {
  elf_f: [['hair_long'], ['hair_waves'], ['hair_rows']], elf_m: [['hair_ponytail'], ['hair_tied'], ['hair_long']],
  dwarf_m: [['hair_rows', 'beard_braids'], ['hair_shag', 'beard_full'], ['hair_tail', 'beard_braids']], dwarf_f: [['hair_crown'], ['hair_sidebraid'], ['hair_bun']],
};
/** Dirt: on the skin, in the hair, and what cloth and leather come to under it. */
const DIRTY: Readonly<Record<People, Picked>> = {
  elf: { skin: '#a98b74', hair: '#33291f', cloth: '#8f7e64', 'second color: trim': '#766650', leather: '#6a5440', metal: '#5a5149' },
  dwarf: { skin: '#83604c', hair: '#4f3b30', cloth: '#806c52', 'second color: trim': '#6a5842', leather: '#5e4a37', metal: '#5a5149' },
};
/** Under the dirt they are not all alike: skin and hair, one row for each of the six there are of a kind. */
const OWN: Readonly<Record<People, readonly (readonly [skin: string, hair: string])[]>> = {
  elf: [['#a98b74', '#33291f'], ['#9a7f6a', '#5a4a38'], ['#b1967f', '#6b5f50'], ['#a08672', '#2a2220'], ['#957762', '#4a3a2a'], ['#ab8f7a', '#7a7064']],
  dwarf: [['#83604c', '#4f3b30'], ['#8c6a54', '#6a4a34'], ['#775543', '#2f2622'], ['#8a6450', '#5e3a2a'], ['#80604e', '#75695c'], ['#7c5a46', '#43342a']],
};
const FACES = ['face', 'face_b', 'face_c'];
/** One knows an elf by his ears, from as far as one fights: a little lighter than the rest of him, before hair that is dark. */
const PALE: Picked = { skin: '#e6bd9c' };
type Slave = readonly [people: People, clothes: readonly string[], holds: string | null];
const SHIFT = ['villager_chest', 'monk_waist', 'monk_legs'], RAGS = ['monk_waist', 'monk_legs'];
/** Who is nobody's: his own clothes, clean, and no iron on him. */
const FREE = new Set(['front:forest_elf']), OWN_CLOTHES = ['druid_chest', 'druid_waist', 'druid_legs', 'druid_feet'];
const SLAVES: Readonly<Record<string, Slave>> = {
  'front:forest_elf': ['elf', OWN_CLOTHES, null],
  'front:elf_sling': ['elf', SHIFT, 'bow_hunting'], 'front:elf_spear': ['elf', SHIFT, 'villager_pitchfork'], 'front:elf_feller': ['elf', SHIFT, 'axe_hatchet'], 'front:elf_gleaner': ['elf', SHIFT, null],
  'front:dwarf_axe': ['dwarf', RAGS, 'axe_hatchet'], 'front:dwarf_spear': ['dwarf', RAGS, 'villager_pitchfork'], 'front:dwarf_digger': ['dwarf', RAGS, '=mainhand/tool_pick/iron'], 'front:dwarf_hauler': ['dwarf', RAGS, null],
};
/** A woman and a man, each with one of three faces. */
export const SLAVES_ALIKE = 6;
export const isSlave = (enemy: string): boolean => Object.hasOwn(SLAVES, enemy);
const kept = new Map<string, Role>();
/** `seed`: who of them it is. Null: it is nobody of them, or the delivery does not have his people. */
export function slaveFor(enemy: string, seed = 0): Part | null {
  const one = SLAVES[enemy], pieces = art()?.pieces; if (!one) return null;
  const [people, clothes, holds] = one, n = hashString(`${enemy} ${seed}`) % SLAVES_ALIKE, races: readonly Race[] = people === 'elf' ? ['elf_f', 'elf_m'] : ['dwarf_m', 'dwarf_f'], race = races.find((r, i) => i === n % 2 && pieces?.[`${r}_torso`]) ?? races[0]!, name = `${enemy}/${n}`; if (!pieces?.[`${race}_torso`]) return null;
  let role = kept.get(name);
  if (!role) {
    const look = n >> 1, face = pieces[`${race}_${FACES[look]}`] ? FACES[look]! : 'face', ears = face.replace('face', 'ears'), arm = holds?.startsWith('=') ? oldArm(holds.slice(1)) : holds, scale = (ENEMIES as Readonly<Record<string, { scale?: number }>>)[enemy]?.scale ?? 1, [skin, hair] = OWN[people][n]!;
    // A shift on a woman, and on a man of the elves; a dwarf woman wears one, too, and her men do not.
    const wears = race === 'dwarf_f' ? SHIFT : clothes;
    const free = FREE.has(enemy), colours = { ...(free ? {} : DIRTY[people]), skin, hair }, coats: Record<string, Picked> = people === 'elf' ? { [`${race}_${ears}`]: PALE } : {}, linen = wears === SHIFT ? stuffOf(`villager_chest_${race}`, 'second color: trim', colours) : null;
    // As with everybody who has nothing over the shoulders (person.ts): an arm in the sleeve, in its colour.
    if (linen) coats[`${race}_upper_arms@shown`] = { skin: linen };
    const worn = [...REGIONS.map((r) => (linen && r === 'upper_arms' ? `${r}@shown` : r)), face, ears, ...HAIR[race][look]!].map((r) => `${race}_${r}`).concat(wears.map((c) => `${c}_${race}`), free ? [] : irons(race) ?? [], arm ?? []).filter((id) => pieces[id.split('@')[0]!]);
    kept.set(name, (role = { worn, height: TALL[race] / scale, colours, coats, rim: '#ffe2bd', rimStrength: 0.45, muzzle: { bone: 'handR', at: [0, 0, 0.6] } }));
  }
  return { name, role };
}
