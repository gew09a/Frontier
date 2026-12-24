import { FINDS, FIND_KINDS, FIND_REGIONS, FIND_SETS, REGIONS, findsOf, setOf, type FindDef, type FindId, type FindKindId, type FindState, type RegionId } from '@frontier/shared';
import { iconClass } from '../icons/index.ts';

/** What the windows and the map say about finds. Pure. */
export type Known = ReadonlyMap<string, FindState>;

const LOOK: Readonly<Record<string, string>> = {
  wagon: 'take', wreck: 'take', courier: 'take', hollow: 'take', cellar: 'take', cache: 'take', perch: 'take', raft: 'take', bones: 'take', page: 'read', stone: 'read', grave: 'read', chart: 'read', notice: 'read', shrine: 'bless', spring: 'bless', ribbons: 'bless', view: 'view',
  hermit: 'folk', tinker: 'folk', deserter: 'folk', dicer: 'folk', drover: 'folk', runaway: 'folk', rope: 'view', idol: 'choose', well: 'choose', riddle: 'choose', bell: 'choose', snare: 'choose', quarrel: 'choose', mired: 'choose', hunt: 'choose', heart: 'choose', beast: 'fight', den: 'fight', bait: 'fight', mound: 'fight', eyrie: 'fight', captive: 'fight', herb: 'grow', ore: 'grow', fishing: 'grow', bees: 'grow', fruit: 'grow',
};
export const findIcon = (k: FindKindId): string => iconClass('fd', LOOK[k] ?? 'take');
export const isFound = (known: Known, id: string): boolean => (known.get(id) ?? 0) >= 1;

export interface Tally { region: RegionId; name: string; have: number; of: number }
export function tallyOf(known: Known, region: RegionId): Tally { const all = findsOf(region); return { region, name: REGIONS[region].name, have: all.filter((f) => isFound(known, f.id)).length, of: all.length }; }
export const tallies = (known: Known): Tally[] => FIND_REGIONS.map((r) => tallyOf(known, r));

export interface KindLine { kind: FindKindId; name: string; have: number; of: number }
/** What there is of each kind in a country; those one has seen none of are not named, only counted. */
export function kindLines(known: Known, region: RegionId): { seen: KindLine[]; unseen: number } {
  const by = new Map<FindKindId, KindLine>();
  for (const f of findsOf(region)) { const k = FIND_KINDS[f.kind], l = by.get(f.kind) ?? { kind: f.kind, name: k.many, have: 0, of: 0 }; l.of++; if (isFound(known, f.id)) l.have++; by.set(f.kind, l); }
  const all = [...by.values()];
  return { seen: all.filter((l) => l.have > 0).map((l) => (l.of === 1 ? { ...l, name: FIND_KINDS[l.kind].one } : l)).sort((a, b) => b.have / b.of - a.have / a.of || (a.name < b.name ? -1 : 1)), unseen: all.filter((l) => l.have === 0).length };
}
export interface SetLine { id: string; name: string; parts: readonly (string | null)[]; whole: string | null; blurb: string }
export const setLines = (known: Known, region: RegionId): SetLine[] => Object.values(FIND_SETS).filter((s) => s.region === region).map((s) => { const parts = s.members.map((m) => ((known.get(m.id) ?? 0) >= 2 ? s.parts[m.set!.part]! : null)); return { id: s.id, name: s.name, blurb: s.blurb, parts, whole: parts.length > 0 && parts.every((x) => x !== null) ? s.whole : null }; });
/** What is still open there: maps read and not dug for, graves nobody has been told of. */
export function loose(known: Known, region: RegionId): { chart: FindDef[]; grave: FindDef[] } {
  const all = findsOf(region);
  return { chart: all.filter((f) => f.kind === 'chart' && (known.get(f.id) ?? 0) >= 2 && f.link && (known.get(f.link) ?? 0) < 2), grave: all.filter((f) => f.text.kin && known.get(f.id) === 2) };
}

const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
const DIRS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'] as const;
/** "About four hundred steps north-east": how a scrap of map says where to dig. */
export function wayOf(f: FindDef): string {
  const to = f.link ? FINDS[f.link as FindId] : undefined;
  if (!to) return 'Somewhere near here';
  const dx = to.x - f.x, dz = to.z - f.z, steps = Math.max(1, Math.round(Math.hypot(dx, dz) / 0.8 / 100)), dir = DIRS[(Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) + 8) % 8]!;
  return `${NUMBER[steps] ? NUMBER[steps]![0]!.toUpperCase() + NUMBER[steps]!.slice(1) : steps} hundred steps to the ${dir}`;
}
/** What one reads there: with the way put in, where there is one. */
export const readingOf = (f: FindDef): string => (setOf(f) ? f.text.text ?? '' : (f.text.text ?? '').replace('{way}', wayOf(f)));
