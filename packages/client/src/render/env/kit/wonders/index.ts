import { WONDER_KINDS, WONDER_NAMES, type RegionId, type WonderKind, type WonderStructureKind } from '@frontier/shared';
import { based } from '../base.ts';
import type { KitEntry } from '../structures.ts';
import { COAST, COAST_LIT } from './coast.ts';
import { GLOAM, GLOAM_LIT } from './gloam.ts';
import type { Lit } from './lit.ts';
import { RIFTS, RIFTS_LIT } from './rift.ts';
import { WYRM, WYRM_LIT } from './wyrm.ts';
import { CROWN, CROWN_LIT } from './crown.ts';
import { CINDER, CINDER_LIT } from './cinder.ts';
import { PALEWASTE, PALEWASTE_LIT } from './pale.ts';
import { DUSK, DUSK_LIT } from './dusk.ts';
import { FROST, FROST_LIT } from './frost.ts';
import { DUNES, DUNES_LIT } from './dunes.ts';
import { JADE, JADE_LIT } from './jade.ts';
import { VELDT, VELDT_LIT } from './veldt.ts';
import { MARCH, MARCH_LIT } from './march.ts';
import { REACH, REACH_LIT } from './reach.ts';

/** What the places from Skerrow to the Riven are known for. One file for each country; what one runs into stands in shared/realm/wonders/kinds.ts. */
export const WONDER_KIT: Readonly<Record<WonderStructureKind, KitEntry>> = { limb: { variants: 1, build: () => [] }, ...COAST, ...REACH, ...MARCH, ...VELDT, ...JADE, ...DUNES, ...FROST, ...PALEWASTE, ...CINDER, ...CROWN, ...WYRM, ...RIFTS, ...GLOAM, ...DUSK };
/** What of it shines after dark, and how far over the ground. A ship has more than one lamp. */
export const WONDER_LIT: Readonly<Partial<Record<WonderStructureKind, readonly Lit[]>>> = { ...COAST_LIT, ...REACH_LIT, ...MARCH_LIT, ...VELDT_LIT, ...JADE_LIT, ...DUNES_LIT, ...FROST_LIT, ...PALEWASTE_LIT, ...CINDER_LIT, ...CROWN_LIT, ...WYRM_LIT, ...RIFTS_LIT, ...GLOAM_LIT, ...DUSK_LIT };

/** On the continent every name is a draw call of its own, and from a hill one sees half a country: so everything of a country goes under one name. */
export type WonderPackId = `wonders_${RegionId}`;
const rowOf = (k: WonderStructureKind): WonderKind => WONDER_KINDS[k], packOf = (r: RegionId): WonderPackId => `wonders_${r}`;
const looks = new Map<WonderPackId, { kind: WonderStructureKind; v: number }[]>(), first = new Map<WonderStructureKind, number>();
for (const k of WONDER_NAMES) { if (rowOf(k).blank) continue; const id = packOf(rowOf(k).of), l = looks.get(id) ?? []; looks.set(id, l); first.set(k, l.length); for (let v = 0; v < (rowOf(k).looks ?? 1); v++) l.push({ kind: k, v }); }
export const WONDER_PACKS = Object.fromEntries([...looks].map(([id, l]): [WonderPackId, KitEntry] => [id, { variants: l.length, build: (i, d) => based(l[i]!.kind, WONDER_KIT[l[i]!.kind].build(l[i]!.v, d), d === 1), plume: (i) => WONDER_KIT[l[i]!.kind].plume?.(l[i]!.v) ?? null }])) as Readonly<Record<WonderPackId, KitEntry>>;
export const isWonder = (kind: string): kind is WonderStructureKind => kind in WONDER_KINDS;
/** Under which name it is drawn, and as the how manieth look of it. */
export const inWonders = (kind: WonderStructureKind, seed: number): { look: WonderPackId; seed: number } => ({ look: packOf(rowOf(kind).of), seed: first.get(kind)! + (seed % (rowOf(kind).looks ?? 1)) });
/** The lights of a thing by the name it is drawn under. */
export const wonderLights = (id: string, look: number): readonly Lit[] => (isWonder(id) ? WONDER_LIT[id] : WONDER_LIT[looks.get(id as WonderPackId)?.[look]?.kind as WonderStructureKind]) ?? [];
/** Stands about beside the large thing, and is gone from view as soon as any cart. */
export const SMALL_WONDERS: readonly string[] = WONDER_NAMES.filter((k) => rowOf(k).small);
/** So far off somebody with a card sees all of it, metres: the taller the further, for one looks at it from further away. */
export const wholeTo = (kind: string): number | undefined => (isWonder(kind) && !rowOf(kind).small ? Math.max(70, Math.min(170, 30 + ((f) => (f.k === 'none' ? 8 : f.h))(rowOf(kind).foot) * 3)) : undefined);
/** And so far off one still sees that something stands there: 45 times its height, for further away it is a few pixels, and each country in sight is a draw call of its own. What a country is known by is tall enough for the whole of it. */
export const seenTo = (kind: string, s = 1): number | undefined => (isWonder(kind) && !rowOf(kind).small ? Math.max(420, Math.min(1650, ((f) => (f.k === 'none' ? 10 : f.h))(rowOf(kind).foot) * s * 45)) : undefined);
