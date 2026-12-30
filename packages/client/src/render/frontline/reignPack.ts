import type { StructureKind } from '@frontier/shared';
import { based } from '../env/kit/base.ts';
import type { KitEntry } from '../env/kit/structures.ts';
import type { Lit } from '../env/kit/wonders/lit.ts';
import { fireOf } from './templeKit.ts';
import { FRONT_KIT } from './kit.ts';

/**
 * On the continent every kind is a draw call of its own, and what says whose land it is comes in a dozen kinds to every village. So they are drawn in three lots: what is
 * small, what is large, and what they and this war had put up already. Nobody else needs to know: a layout names kinds, and a model that is replaced is replaced in FRONT_KIT.
 */
export type ReignPackId = 'reign_small' | 'reign_large' | 'reign_older';
const PACKED: Readonly<Record<ReignPackId, readonly (keyof typeof FRONT_KIT)[]>> = {
  reign_small: ['vhar_banner', 'vhar_burnt_banner', 'vhar_hanging', 'vhar_torch', 'vhar_mask', 'vhar_shackles', 'vhar_streamers', 'vhar_cages', 'vhar_altar', 'vhar_tusk'],
  reign_large: ['vhar_spikes', 'vhar_drum', 'vhar_tusk_gate', 'vhar_great_tusk_gate', 'vhar_firetower', 'vhar_pyre', 'vhar_pyre_cold'],
  reign_older: ['vhar_post', 'vhar_mast', 'vhar_fence', 'vhar_hide', 'field_barricade', 'field_stakes', 'field_lookout', 'field_gate', 'field_stumps'],
};
interface Look { readonly kind: keyof typeof FRONT_KIT; readonly v: number }
const looks = new Map<ReignPackId, Look[]>(), first = new Map<string, { look: ReignPackId; from: number; of: number }>();
for (const id of Object.keys(PACKED) as ReignPackId[]) { const l: Look[] = []; looks.set(id, l); for (const kind of PACKED[id]) { const of = FRONT_KIT[kind].variants; first.set(kind, { look: id, from: l.length, of }); for (let v = 0; v < of; v++) l.push({ kind, v }); } }
export const REIGN_PACKS = Object.fromEntries([...looks].map(([id, l]): [ReignPackId, KitEntry] => [id, { variants: l.length, build: (i, d, plain) => based(l[i]!.kind, FRONT_KIT[l[i]!.kind].build(l[i]!.v, d, plain), d === 1), plume: (i) => FRONT_KIT[l[i]!.kind].plume?.(l[i]!.v) ?? null }])) as Readonly<Record<ReignPackId, KitEntry>>;
/** Under which name it is drawn, and as the how manieth look of that. Null: under its own. */
export function inReign(kind: string, seed: number): { look: ReignPackId; seed: number } | null { const f = first.get(kind); return f ? { look: f.look, seed: f.from + (seed % f.of) } : null; }

const fire = (x: number, y: number, z: number, size: number, reach: number, k = 0.95): Lit => ({ at: [x, y, z], size, warm: 1, k, reach }), pair = (x: number, y: number, z: number, size: number, reach: number): readonly Lit[] => [fire(-x, y, z, size, reach), fire(x, y, z, size, reach)];
/** What burns on them, by kind. One lamp for each fire that is worth it. */
const LIT: Readonly<Partial<Record<StructureKind, readonly Lit[]>>> = {
  vhar_torch: [fire(0, 3.3, 0, 1, 8)], vhar_altar: pair(1.85, 0.7, 0.95, 0.9, 6), vhar_drum: pair(2.7, 1.6, 1.75, 1, 8), vhar_tusk_gate: pair(4.05, 4.3, 0.32, 1.1, 9), vhar_great_tusk_gate: pair(5.9, 6.6, 0.5, 1.8, 13), vhar_firetower: [fire(0, 12.3, 0, 4, 16)],
  vhar_pyre: [fire(...fireOf('vhar_pyre'), 7, 18, 1), fire(0, 1, 11, 0.6, 10, 0.5)], vhar_temple: [fire(...fireOf('vhar_temple'), 17, 0, 1), ...[2, 16, 30].flatMap((z, i) => pair(4.9, [32.4, 18, 3.8][i]!, z, 2, i === 2 ? 14 : 0))],
};
const NONE: readonly Lit[] = [];
/** The lights of a thing by the name it is drawn under, or by its own. */
export const reignLights = (id: string, look: number): readonly Lit[] => LIT[id as StructureKind] ?? LIT[looks.get(id as ReignPackId)?.[look]?.kind as StructureKind] ?? NONE;
/** Every kind that says whose land it is, for whoever measures them. */
export const REIGN_KINDS = [...PACKED.reign_small, ...PACKED.reign_large, 'vhar_temple', 'vhar_temple_cold'] as const;
