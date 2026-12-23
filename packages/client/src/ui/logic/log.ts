import { countryOf, levelsOfCountry, NODES, zoneOfTale, type RegionId, type ZoneId } from '@frontier/shared';
import type { Task } from '../tracking.ts';

/** The log of quests, sorted as one would tell it: country by country, where I am first, and the easiest first. */
export interface LogGroup { readonly name: string; readonly here: boolean; readonly tasks: readonly Task[] }
export const levelOfTask = (t: Task): number => (t.kind === 'tale' ? t.d.level : t.q.def.minLevel);
const zoneOf = (t: Task): ZoneId => (t.kind === 'tale' ? zoneOfTale(t.d) : 'frontier');

export function groupsOf(all: readonly Task[], zone: ZoneId | null, region: RegionId | null): LogGroup[] {
  const by = new Map<string, { here: boolean; order: number; tasks: Task[] }>();
  for (const t of all) {
    const of = t.kind === 'tale' ? t.d.region : null, name = t.kind === 'tale' ? countryOf(of) : 'The frontier', here = zoneOf(t) === zone && (zone !== 'continent' || of === region);
    let g = by.get(name);
    if (!g) by.set(name, g = { here, order: t.kind === 'tale' ? levelsOfCountry(of)[0] : 99, tasks: [] });
    g.tasks.push(t);
  }
  return [...by].sort(([, a], [, b]) => Number(b.here) - Number(a.here) || a.order - b.order)
    .map(([name, g]) => ({ name, here: g.here, tasks: g.tasks.sort((a, b) => Number(b.ready) - Number(a.ready) || levelOfTask(a) - levelOfTask(b)) }));
}
export const placeOfQuest = (t: Extract<Task, { kind: 'quest' }>): string => NODES[t.q.def.node].name;
