import { AREAS, biomeAt, bookOf, PLACES, type BiomeId, type PlaceId } from '@frontier/shared';
import type { IconFamily } from '../icons/index.ts';

/** A picture for every place with a name. Those of Briarvale have one of their own; elsewhere it says what kind of place it is. */
type Icon = readonly [IconFamily, string];
const BY_CAMP: Readonly<Record<string, Icon>> = { barrow: ['ar', 'barrowfield'], graves: ['ar', 'barrowfield'], gallows: ['ar', 'barrowfield'], ruin: ['nd', 'ruin'], bandits: ['ar', 'redsash'], tents: ['nd', 'wild'], watch: ['ar', 'northwatch'], warrens: ['ar', 'candlepit'], jetty: ['ar', 'stillmere'], wreck: ['ar', 'stillmere'], farm: ['ar', 'goldmeadow'], fold: ['ar', 'goldmeadow'] };
const WOODS: ReadonlySet<BiomeId> = new Set(['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle', 'gloam']);
const known = new Map<PlaceId, Icon>();

export function iconOfPlace(id: PlaceId): Icon {
  let icon = known.get(id);
  if (!icon) known.set(id, icon = work(id));
  return icon;
}
function work(id: PlaceId): Icon {
  if (Object.hasOwn(AREAS, id)) return ['ar', id];
  const p = PLACES[id], book = p.region ? bookOf(p.region) : undefined, name = id.slice(id.indexOf(':') + 1);
  if (p.hub) { const kind = book?.draft.hubs[name]?.kind; return kind === 'camp' ? ['ar', 'northwatch'] : ['nd', kind === 'village' ? 'tier1' : kind === 'town' ? 'tier2' : 'tier4']; }
  for (const c of book?.draft.camps ?? []) if (c.area === name && typeof c.look === 'string' && BY_CAMP[c.look]) return BY_CAMP[c.look]!;
  return WOODS.has(biomeAt(p.x, p.z)) ? ['ar', 'southwood'] : ['ar', 'crossways'];
}
