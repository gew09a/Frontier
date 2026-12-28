import type { StructureKind } from '@frontier/shared';
import type { CityStructureKind, CultureId } from '@frontier/shared/settlements';
import type { Detail } from '../carpentry.ts';
import type { Prop } from '../prop.ts';
import type { KitEntry, OpenKitId, Plume } from '../structures.ts';
import { bench, boat, bridge, crane, footing, FOOTED, garden, jetty, lowWall, quay, steps } from './bits.ts';
import { crest } from './crests.ts';
import { restyle, STYLES, type Style, type StyleId } from './culture.ts';
import { BUILDS, BUILT } from '../../../materials/way.ts';
import { plainly } from '../ways/craft.ts';
import * as mud from './foreign.ts';
import * as mark from './marks.ts';
import { fineHouse, harbourHouse, stables, warehouse, watchHouse, worksite } from './houses.ts';
import { alleyArch, stoneSheep, yardGate } from './street.ts';
import { greatGate, greatTower, minster, townHall, type Crown } from '../town/landmarks.ts';

/** Everything a settlement is made of, in every culture. `structures.ts` takes it in with one line. */
type Foreign = StyleId;
/** What is built differently elsewhere. The rest looks the same everywhere. */
const STYLED = ['cottage', 'longhouse', 'townhouse', 'fine_house', 'inn', 'storehouse', 'smithy', 'chapel', 'armory', 'guildhall', 'stables', 'watch_house', 'warehouse', 'harbour_house', 'market', 'well', 'keep', 'grand_spire', 'stone_wall', 'stone_gate', 'round_tower', 'palisade_gate', 'watchtower', 'footing', 'steps', 'low_wall', 'fence', 'quay', 'windmill', 'banner', 'tent', 'store', 'lodge', 'mage_tower', 'mead_hall', 'palisade', 'barn', 'alley_arch', 'yard_gate', 'gable_house', 'high_house', 'byre', 'tithe_barn', 'tolbooth', 'town_hall', 'minster', 'great_tower', 'great_gate', 'merchant_house', 'lane_arch', 'corner_front', 'outer_stair',
  // The same with the door open: whoever goes in finds the rooms of kit/vale.
  'cottage_open', 'longhouse_open', 'townhouse_open', 'fine_house_open', 'inn_open', 'storehouse_open', 'smithy_open', 'chapel_open', 'armory_open', 'guildhall_open', 'stables_open', 'watch_house_open', 'warehouse_open', 'harbour_house_open', 'store_open', 'lodge_open', 'barn_open'] as const;
type Styled = (typeof STYLED)[number];
/** Whose roofs one looks at. */
const ROOFS: ReadonlySet<string> = new Set(['cottage', 'longhouse', 'townhouse', 'fine_house', 'inn', 'store', 'storehouse', 'smithy', 'armory', 'lodge', 'guildhall', 'stables', 'warehouse', 'harbour_house', 'barn', 'gable_house', 'high_house', 'merchant_house'].flatMap((k) => [k, `${k}_open`]));
/** What stands in the middle of a town, in place of the founder that stands everywhere else. */
export type MarkId = keyof typeof MARK_KIT;
export type CityKitId = CityStructureKind | 'footing' | MarkId | `${Foreign}.${Styled}`;

const one = (build: (v: number, d: Detail) => Prop, plume?: Plume): KitEntry => ({ variants: 1, build, ...(plume ? { plume: () => plume } : {}) });
const many = (variants: number, build: (v: number, d: Detail) => Prop, plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
const smoke = (x: number, y: number, z: number, size = 0.55, soot = 0.25): Plume => ({ at: [x, y, z], size, soot });

const MARK_KIT = {
  mark_sheep: one(stoneSheep), mark_door: one(mark.markDoor), mark_stump: one(mark.markStump), mark_gannet: one(mark.markGannet), mark_bell: one(mark.markBell), mark_step: one(mark.markStep), mark_horse: one(mark.markHorse), mark_carp: one(mark.markCarp), mark_scales: one(mark.markScales),
  mark_hearth: one(mark.markHearth, smoke(0, 4.5, -0.5, 0.45, 0.3)), mark_candle: one(mark.markCandle), mark_ladle: one(mark.markLadle), mark_jug: one(mark.markJug, smoke(0, 3.7, 0, 0.3, 0.6)), mark_anvil: one(mark.markAnvil), mark_whelp: one(mark.markWhelp, smoke(0.4, 1.3, 0.6, 0.12, 0.1)), mark_half: one(mark.markHalf),
} satisfies Record<string, KitEntry>;
const HOME: Readonly<Record<CityStructureKind | 'footing' | MarkId, KitEntry>> = {
  ...MARK_KIT, alley_arch: many(3, alleyArch), yard_gate: many(2, yardGate),
  watch_house: one(watchHouse), stables: one(stables), warehouse: one(warehouse), harbour_house: one(harbourHouse, smoke(3.3, 8.8, -1.4)), fine_house: many(3, fineHouse, (v) => smoke(v === 1 ? -1.7 : 1.75, [11.1, 12, 10.7][v]!, -1.3)),
  quay: many(2, quay), jetty: many(2, jetty), bridge: many(2, bridge), steps: one(steps), worksite: one(worksite), garden: many(3, garden), crane: one(crane), boat: many(3, boat), bench: one(bench), low_wall: many(3, lowWall),
  footing: many(FOOTED.length, footing),
};
const MUD: Readonly<Partial<Record<Styled, KitEntry>>> = {
  cottage: many(3, mud.mudCottage), longhouse: many(3, mud.mudLonghouse), townhouse: many(3, mud.mudTownhouse), fine_house: many(3, mud.mudFine), inn: one(mud.mudInn), storehouse: one(mud.mudStore), smithy: one(mud.mudSmithy, smoke(2.2, 7, -1.4, 0.6, 0.8)), chapel: one(mud.mudChapel),
  armory: one(mud.mudHall), guildhall: one(mud.mudGuildhall), watch_house: one(mud.mudWatch), warehouse: one(mud.mudDepot), harbour_house: one(mud.mudHarbour), stables: one(mud.mudStables),
  town_hall: one(mud.mudTownHall), minster: one(mud.mudMinster), merchant_house: many(4, mud.mudMerchant), gable_house: many(8, mud.mudNarrow), high_house: many(8, mud.mudNarrow), byre: many(3, mud.mudByre), tithe_barn: one(mud.mudBarn), tolbooth: one(mud.mudTolbooth),
  townhouse_open: many(3, mud.mudOpen.townhouse), inn_open: one(mud.mudOpen.inn), store_open: one(mud.mudOpen.store), smithy_open: one(mud.mudOpen.smithy, smoke(1.7, 7, -1.2, 0.6, 0.8)), armory_open: one(mud.mudOpen.armory), storehouse_open: one(mud.mudOpen.storehouse), guildhall_open: many(2, mud.mudOpen.guildhall), lodge_open: one(mud.mudOpen.lodge),
};
const FELT: Readonly<Partial<Record<Styled, KitEntry>>> = { cottage: many(3, mud.yurt, () => smoke(0.2, 3.9, 0, 0.35, 0.3)) };

/** What each country puts on its towers: domes where it seldom rains, roofs over roofs where the snow or the rain is heavy, and spires everywhere else. */
const CROWN: Readonly<Partial<Record<StyleId, Crown>>> = { desert: 'dome', steppe: 'dome', ash: 'dome', north: 'tiers', ice: 'tiers', jungle: 'tiers', marsh: 'tiers' };
const CROWNED: Readonly<Partial<Record<Styled, (v: number, d: Detail, top: Crown) => Prop>>> = { town_hall: townHall, minster, great_tower: greatTower, great_gate: greatGate };

/** Painted: of a country's three walls and three roofs every house takes others, so that no two beside each other are alike. */
const turned = (s: Style, v: number): Style => { const on = <T>(q: readonly [T, T, T], k: number): [T, T, T] => [q[k % 3]!, q[(k + 1) % 3]!, q[(k + 2) % 3]!]; return BUILDS && BUILT === 'paint' ? { ...s, wall: on(s.wall, v), roof: on(s.roof, v * 2 + 1) } : s; };

/** `base`: the kit as it was before, which knows how a cottage is built. */
export function cityKit(base: Readonly<Partial<Record<StructureKind | OpenKitId, KitEntry>>>): Record<CityKitId, KitEntry> {
  const out: Record<string, KitEntry> = { ...HOME };
  for (const [culture, colours] of Object.entries(STYLES)) for (const kind of STYLED) {
    const style: Style = { ...colours, id: culture };
    const own = culture === 'desert' ? MUD[kind] : culture === 'steppe' ? FELT[kind] : undefined, e = own ?? (HOME as Record<string, KitEntry>)[kind] ?? base[kind as StructureKind]!, crowned = CROWNED[kind], top = CROWN[culture as StyleId]; if (!own && crowned && top) { out[`${culture}.${kind}`] = { ...e, build: (v, d) => restyle(crowned(v, d, top), style) }; continue; }
    out[`${culture}.${kind}`] = own ? { ...own, build: (v, d) => own.build(v, d).map((q) => ({ poly: q.poly, paint: { ...q.paint, people: style, ...(q.paint.surf === 'plaster' ? { laid: 'clay' } : q.paint.surf === 'cloth' && culture === 'steppe' ? { laid: 'felt' } : {}) } })) } : { ...e, build: (v, d) => { const plain = plainly(() => e.build(v, d)), own_ = turned(style, v); return ROOFS.has(kind) ? [...restyle(plain, own_), ...crest(culture as StyleId, plain, v, d)] : restyle(plain, own_); } };
  }
  return out as Record<CityKitId, KitEntry>;
}
const STYLED_SET: ReadonlySet<string> = new Set(STYLED);
/** Which model stands for a thing in this country. */
export const styledId = (kind: StructureKind | OpenKitId | 'footing', culture: CultureId | StyleId): string => (culture !== 'vale' && STYLED_SET.has(kind) ? `${culture}.${kind}` : kind);
/** The footing for what stands on it, or -1. */
export const footingOf = (kind: StructureKind): number => FOOTED.indexOf(kind);
