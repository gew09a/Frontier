import { ENEMIES } from '@frontier/shared';
import { irons } from '../irons.ts';
import { oldArm } from '../oldArms.ts';
import { art } from '../store.ts';
import type { Picked } from '../dress.ts';
import type { Part, Role } from './role.ts';

/**
 * Elves and dwarves the Vhar hold as slaves (shared frontline/foes.ts, haunts/foes.ts). They go barefoot in what was left over, unwashed and undyed, with the
 * poorest thing there was to fight or to work with, and iron round the neck and the wrists (irons.ts); no helmet and no armor on any of them, so that one sees from afar whose ears and whose beard that is.
 */
type Race = 'elf_f' | 'dwarf_m';
const REGIONS = ['torso', 'neck', 'upper_arms', 'forearms', 'hands', 'hips', 'thighs', 'shins', 'feet', 'face', 'ears'];
/** In the world, whatever scale the one has whose place they take: an elf stands a hand below a Vhar, a dwarf reaches to his ribs. */
const TALL: Readonly<Record<Race, number>> = { elf_f: 1.9, dwarf_m: 1.5 };
/** What everybody had first; how each wears it stands with his things. */
const HAIR: Readonly<Record<Race, readonly string[]>> = { elf_f: ['hair_long'], dwarf_m: ['hair_rows', 'beard_braids'] };
/** Dirt: on the skin, in the hair, and what cloth and leather come to under it. */
const DIRTY: Readonly<Record<Race, Picked>> = {
  elf_f: { skin: '#a98b74', hair: '#33291f', cloth: '#8f7e64', 'second color: trim': '#766650', leather: '#6a5440', metal: '#5a5149' },
  dwarf_m: { skin: '#83604c', hair: '#4f3b30', cloth: '#806c52', 'second color: trim': '#6a5842', leather: '#5e4a37', metal: '#5a5149' },
};
/** One knows an elf by his ears, from as far as one fights: a little lighter than the rest of him, before hair that is dark. */
const PALE: Picked = { skin: '#e6bd9c' };
type Slave = readonly [race: Race, clothes: readonly string[], holds: string | null, hair: readonly string[]];
const SHIFT = ['villager_chest', 'monk_waist', 'monk_legs'], RAGS = ['monk_waist', 'monk_legs'];
const SLAVES: Readonly<Record<string, Slave>> = {
  'front:elf_sling': ['elf_f', SHIFT, 'bow_hunting', ['hair_tail']], 'front:elf_spear': ['elf_f', SHIFT, 'villager_pitchfork', ['hair_long']], 'front:elf_feller': ['elf_f', SHIFT, 'axe_hatchet', ['hair_rows']], 'front:elf_gleaner': ['elf_f', SHIFT, null, ['hair_shag']],
  'front:dwarf_axe': ['dwarf_m', RAGS, 'axe_hatchet', ['hair_rows', 'beard_braids']], 'front:dwarf_spear': ['dwarf_m', RAGS, 'villager_pitchfork', ['hair_shag', 'beard_full']], 'front:dwarf_digger': ['dwarf_m', RAGS, '=mainhand/tool_pick/iron', ['hair_tail', 'beard_full']], 'front:dwarf_hauler': ['dwarf_m', RAGS, null, ['hair_long', 'beard_braids']],
};
const kept = new Map<string, Role>();
/** Null: it is nobody of them, or the delivery does not have his people. */
export function slaveFor(enemy: string): Part | null {
  const one = SLAVES[enemy], pieces = art()?.pieces; if (!one || !pieces?.[`${one[0]}_torso`]) return null;
  let role = kept.get(enemy);
  if (!role) {
    const [race, clothes, holds, hair] = one, arm = holds?.startsWith('=') ? oldArm(holds.slice(1)) : holds, scale = (ENEMIES as Readonly<Record<string, { scale?: number }>>)[enemy]?.scale ?? 1;
    const worn = [...REGIONS, ...HAIR[race].map((usual, i) => (hair[i] && pieces[`${race}_${hair[i]}`] ? hair[i] : usual))].map((r) => `${race}_${r}`).concat(clothes.map((c) => `${c}_${race}`), irons(race) ?? [], arm ?? []).filter((id) => pieces[id]);
    kept.set(enemy, (role = { worn, height: TALL[race] / scale, colours: DIRTY[race], ...(race === 'elf_f' ? { coats: { elf_f_ears: PALE } } : {}), rim: '#ffe2bd', rimStrength: 0.45, muzzle: { bone: 'handR', at: [0, 0, 0.6] } }));
  }
  return { name: enemy, role };
}
