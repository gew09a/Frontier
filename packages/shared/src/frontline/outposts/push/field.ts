import { hypot } from '../../../exact.ts';
import { hashString } from '../../../rng.ts';
import { siteNo } from '../net.ts';
import type { OutpostsWar, Push } from '../state.ts';
import type { Net, Side } from '../types.ts';
import { PUSH } from './tuning.ts';
import { warAt } from '../state.ts';

/** What a push means for each site: how strongly it is felt there, and where it is quiet meanwhile. */
export interface PushField {
  /** Of each site: 0 to about 1.3. */ readonly at: Float64Array; /** Which push it is, by number in the list; -1: none. */ readonly of: Int8Array;
  /** Spots worth a camp that one of them threatens: dug in there, near the front or not. */ readonly ahead: ReadonlySet<number>;
  /** So many more in a camp, because they gather there (back.ts). */ readonly gathers: ReadonlyMap<number, number>;
  /** How strong the strongest is: so much do they thin out where nothing is felt of any. */ readonly most: number;
}
const known = new WeakMap<readonly Push[], { side: unknown; field: PushField }>();
/** Null: we push nowhere. The same answer until somebody looks again or something changes hands. */
export function fieldOf(net: Net, o: OutpostsWar, side: readonly (Side | null)[]): PushField | null {
  const list = o.pushes; if (!list?.length) return null; const had = known.get(list); if (had?.side === side) return had.field;
  const at = new Float64Array(net.sites.length), of = new Int8Array(net.sites.length).fill(-1), ahead = new Set<number>(), gathers = new Map<number, number>(), [full, none] = PUSH.before; let most = 0;
  // Whatever of ours has been taken within reach of the middle of a push, and not too long ago, is a part of it.
  const since = (o.sawAt ?? 0) - PUSH.part;
  const lots = list.map((p) => net.sites.flatMap((s, i) => (side[i] !== 'theirs' && (warAt(net, o, i)?.won ?? -Infinity) >= since && hypot(s.x - p.x, s.z - p.z) < PUSH.together * 1.3 ? [s] : [])));
  list.forEach((p, k) => {
    most = Math.max(most, p.force); const tip = net.sites[siteNo(net, p.tip)]!, lot = [...lots[k]!, tip];
    net.sites.forEach((s, i) => { if (hypot(s.x - p.x, s.z - p.z) > PUSH.together * 1.3 + none) return; let m = Infinity; for (const t of lot) m = Math.min(m, hypot(t.x - s.x, t.z - s.z)); const v = p.force * Math.max(0, Math.min(1, (none - m) / (none - full))); if (v > at[i]!) { at[i] = v; of[i] = k; } });
    if (p.party) gathers.set(siteNo(net, p.party.at), p.party.men);
    for (const id of p.ahead) { const i = siteNo(net, id); if (i < 0 || side[i] !== 'theirs') continue; ahead.add(i); if (p.force > at[i]!) { at[i] = p.force; of[i] = k; } }
  });
  const field: PushField = { at, of, ahead, gathers, most }; known.set(list, { side, field }); return field;
}
const camps = new WeakMap<PushField, { of: readonly boolean[]; camp: readonly boolean[] }>();
/** Which spots are camps of theirs: those near their front as ever, and whatever a push threatens further back. */
export function campsWith(f: PushField | null, l: { readonly camp: readonly boolean[]; readonly side: readonly (Side | null)[]; readonly fed: readonly boolean[] }): readonly boolean[] {
  if (!f?.ahead.size) return l.camp; const had = camps.get(f); if (had?.of === l.camp) return had.camp; const camp = l.camp.map((c, i) => c || (f.ahead.has(i) && l.side[i] === 'theirs' && l.fed[i]!)); camps.set(f, { of: l.camp, camp }); return camp;
}
/** So quiet is it there while we push somewhere else, 0 to 1. */
export const quietAt = (f: PushField | null, i: number): number => (!f || f.most < PUSH.men.thins || f.at[i]! > PUSH.men.feels ? 0 : Math.min(1, f.most));
/** So many times as fast do they get up what they mean to build there, up to earthworks. */
export const digsAt = (f: PushField | null, i: number, step: number): number => (f && step <= PUSH.dig.top ? 1 + (PUSH.dig.fast - 1) * Math.min(1, f.at[i]!) : 1);
/** How many sit at a fire on a quiet stretch: nobody at some of them, and patrols go by; one; or two where it matters more. */
export const quietMen = (id: string, worth: number, road: boolean): number => (!road && worth < PUSH.men.plain * 2 && hashString(`quiet ${id}`) % 100 < PUSH.men.bare ? 0 : road || worth >= PUSH.men.plain ? 2 : 1);
