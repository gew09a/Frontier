import { HOLD_RULES, LOADS, fedBy, gripOn, holdDef, holdsOf, stillAbout, type HoldDef, type HoldOwner, type RegionId } from '@frontier/shared';
import type { HoldNow, WarView } from '../../contracts.ts';
import type { ClientState } from '../../contracts.ts';

/** What the HUD wants to know about the holds of the Host. */
export const ownerOf = (w: WarView) => (id: string): HoldOwner => w.holds.get(id)?.owner ?? 'host';
export const holdIcon = (d: HoldDef, owner: HoldOwner): string => `${owner}_${d.kind}`;
/** People have built a town there: then it is the town that has a sign, a mark and a book. */
export const grownOver = (s: Pick<ClientState, 'towns'>, d: HoldDef): boolean => d.site !== undefined && (s.towns.all.get(d.site)?.stage ?? 0) > 0;
const KINDS: Readonly<Record<HoldDef['kind'], string>> = { watch: 'Beacon', camp: 'Camp', works: 'Works', toll: 'Toll gate', fort: 'Fort', stronghold: 'Stronghold', kiln: 'Where all of it comes from' };
export const kindName = (d: HoldDef): string => (d.trade ? { timber: 'Timber yard', quarry: 'Quarry', mine: 'Mine', tannery: 'Tannery', salt: 'Salt pan', peat: 'Peat cutting', ash: 'Ash pit', fishery: 'Fishery', resin: 'Resin yard', bone: 'Bone yard' }[d.trade] : KINDS[d.kind]);
export const loadOf = (d: HoldDef): string => (d.trade ? LOADS[d.trade] : '');

const MANY = ['next to nobody', 'few', 'enough', 'all it can hold'] as const;
export function span(ms: number): string {
  const m = Math.round(ms / 60_000);
  return m < 1 ? 'a moment' : m < 90 ? `${m} min` : m < 60 * 36 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`;
}
/** One line: whose it is, and how things stand. */
export function standOf(h: HoldNow, now: number): string {
  const ago = h.ago === undefined ? null : span(h.ago + Math.max(0, now - h.at));
  if (h.owner === 'free') return `Free${ago ? ` for ${ago}` : ''}. ${h.strength >= 3 ? 'Well held' : h.strength === 2 ? 'Held' : 'Held by a handful'}`;
  if (h.down) return 'The Host\'s, and nobody gives orders';
  return `The Host's${ago ? ` again for ${ago}` : ''}, with ${MANY[h.strength]} in it`;
}
/** What is left to do for somebody who stands in it. Null: nothing has been begun. */
export function taskOf(d: HoldDef, h: HoldNow): string {
  if (h.owner === 'free') return 'The fire is out. They will want it back';
  const left = stillAbout(d.kind, h.held ?? 0);
  return h.down ? (left > 0 ? `The captain is down. ${left} more, then the fire` : 'The captain is down. Put out the fire') : left > 0 ? `Whoever commands it stands by the fire. ${left} more besides` : 'Bring down whoever commands it, then the fire';
}
/** The board over a hold the Host has. At a gate across a road, until somebody begins with it: whoever keeps to the road is let by, and nobody could know (sim/ai/senses.ts, ON_ROAD_M). */
export const boardOf = (d: HoldDef, h: HoldNow): string => (h.owner === 'free' ? taskOf(d, h) : `${kindName(d)}, level ${d.level}. ${d.kind === 'toll' && !h.down && !h.held ? 'Stay on the road and they let you by' : taskOf(d, h)}`);
export function supplyLine(w: WarView, d: HoldDef): string {
  const up = fedBy(d.id), own = ownerOf(w);
  if (!up) return 'Nobody supplies it. It supplies.';
  const fed = own(up.id) === 'host';
  if (own(d.id) === 'free') return fed ? `They would come from ${up.name}.` : `${up.name} is free as well. Whoever comes has a long way.`;
  return fed ? `Fed from ${up.name}.` : `Cut off: ${up.name} is free.`;
}
const RANK: Readonly<Record<HoldDef['kind'], number>> = { kiln: 0, stronghold: 1, fort: 2, toll: 3, works: 4, camp: 5, watch: 6 };
/** The holds of a country, those that matter first. */
export const holdsIn = (region: RegionId): readonly HoldDef[] => [...holdsOf(region)].sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.level - b.level);
export const gripNow = (w: WarView, region: RegionId): number => gripOn(region, ownerOf(w));
export const nameOf = (id: string): string => holdDef(id)?.name ?? id;
export const weightOf = (d: HoldDef): number => HOLD_RULES[d.kind].weight;
