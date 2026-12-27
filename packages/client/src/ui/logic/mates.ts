import { isTaleReady, PLACES, placeAt, regionAt, REGIONS, ZONES, type TaleDef, type WireMateTale, type ZoneId } from '@frontier/shared';
import type { PartyMemberView } from '../../game/party/partyState.ts';
import { goalLines } from './tales.ts';

type Someone = Pick<PartyMemberView, 'id' | 'zone' | 'here' | 'dead' | 'x' | 'z'>;
const STEP_M = 10;
const nameOf = (zone: ZoneId, x: number, z: number): string | null => { const p = placeAt(zone, x, z); return p ? PLACES[p].name : null; };

/** What stands over the bars of a friend one does not see: how far it is to him and where that is, or which country he is in. `seen`: he stands before me. */
export function mateWord(m: Someone, me: { readonly x: number; readonly z: number }, seen: boolean): string {
  if (m.id === null) return 'away';
  if (m.dead) return 'dead';
  if (!m.here) { const r = m.zone === 'continent' ? regionAt(m.x, m.z) : null; return r ? REGIONS[r].name : m.zone ? ZONES[m.zone].name : 'elsewhere'; }
  if (seen) return '';
  const far = `${Math.max(STEP_M, Math.round(Math.hypot(m.x - me.x, m.z - me.z) / STEP_M) * STEP_M)} m`, at = m.zone ? nameOf(m.zone, m.x, m.z) : null;
  return at && at !== nameOf(m.zone!, me.x, me.z) ? `${far}, ${at}` : far;
}

/** Who of my friends is not through yet with what I have done: what is gathered counts for each alone, and nobody can see it in the other's face. Empty: nobody. */
export function matesLeft(d: TaleDef, tales: readonly WireMateTale[], members: readonly Pick<PartyMemberView, 'who' | 'name' | 'id'>[]): string {
  return tales.flatMap((t) => {
    const m = t.id === d.id && !isTaleReady(d, t.parts) ? members.find((o) => o.who === t.who && o.id !== null) : undefined; if (!m) return [];
    const open = goalLines(d, t.parts).find((l) => !l.done && !l.later && !l.closed);
    return [open && open.of > 1 ? `${m.name} still needs ${open.of - open.have}` : `${m.name} is not done yet`];
  }).join(', ');
}
