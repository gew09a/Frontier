import { GROWTH_KINDS, isGrowth, type GrowthKind, type HomeScatterKind } from '@frontier/shared';
import { xf } from '../../../materials/geo/index.ts';
import { AUTUMN, BEECH, HEMLOCK, NEEDLES, OAK, SICKLY, bush, distantPine, distantTree, type Leaves } from '../trees.ts';
import { part, type Prop } from '../prop.ts';
import { COLD } from './cold.ts';
import { DRY } from './dry.ts';
import { MILD } from './mild.ts';
import { dressStandIn, growthStandIn } from './standin.ts';
import type { DressKind, WildEntry, WildKind } from './types.ts';

const DRESS_KINDS: readonly DressKind[] = [
  'hazel', 'gorse', 'heatherbush', 'dwarfpine', 'berrybush', 'snowbush', 'sage', 'drybush', 'tumbleweed', 'agave', 'pricklypear', 'laurel', 'bigleaf', 'fernclump', 'thornbush', 'cinderbush', 'blightbush',
  'stones', 'mossstones', 'redstones', 'blackstones', 'emberstones', 'icechips', 'saltplates', 'crystalbuds', 'twigs', 'driftwood', 'bones', 'skull', 'mushrooms', 'gloomshrooms', 'pustules',
  'lilypads', 'papyrus', 'knees', 'breathers', 'seaweed', 'kelp', 'shells', 'firecrack',
];
const GROWN: Readonly<Partial<Record<GrowthKind, WildEntry>>> = { ...MILD, ...COLD, ...DRY };
const LAID: Readonly<Partial<Record<DressKind, WildEntry>>> = {};

export const GROWTH_KIT = Object.fromEntries(GROWTH_KINDS.map((k) => [k, GROWN[k] ?? growthStandIn(k)])) as Readonly<Record<GrowthKind, WildEntry>>;
export const DRESS_KIT = Object.fromEntries(DRESS_KINDS.map((k) => [k, LAID[k] ?? dressStandIn()])) as Readonly<Record<DressKind, WildEntry>>;

/** The models of the old kinds end at two levels; this is what they look like on the horizon. */
const sized = (p: Prop, k: number): Prop => p.map((q) => part(xf(q.poly, { s: k }), { ...q.paint, ...(Array.isArray(q.paint.round) ? { round: [q.paint.round[0] * k, q.paint.round[1] * k, q.paint.round[2] * k] } : {}) }));
const leafy = (h: number, l: Leaves, bare = false) => (v: number): Prop => sized(distantTree(l, 520 + v, bare), h / 7.4);
const needled = (h: number, l: Leaves) => (v: number): Prop => sized(distantPine(l, 500 + v), h / 8.6);
export const HOME_FAR: Readonly<Record<HomeScatterKind, (v: number) => Prop>> = {
  tree: leafy(6.4, OAK), oak: leafy(26, OAK), beech: leafy(29, BEECH), birch: leafy(19, AUTUMN), willow: leafy(16, SICKLY), snag: leafy(18, OAK, true), deadtree: leafy(5, OAK, true),
  pine: needled(7.6, NEEDLES), fir: needled(32, NEEDLES), webtree: needled(28, HEMLOCK), boulder: (v) => bush(1, v, OAK, 1), obsidian: (v) => bush(1, v, OAK, 1),
};
/** New kinds only; the old ones come out of KIT in structures.ts, with HOME_FAR for the horizon. */
export const wildEntry = (k: WildKind): WildEntry | undefined => (isGrowth(k) ? GROWTH_KIT[k] : (DRESS_KIT as Partial<Record<string, WildEntry>>)[k]);
