import { isTaleReady, regionAt, REGIONS, ZONES, type TaleDef, type WireMateTale } from '@frontier/shared';
import type { PartyMemberView } from '../../game/party/partyState.ts';
import { bearing, metres } from './compass.ts';
import { goalLines } from './tales.ts';

type Someone = Pick<PartyMemberView, 'id' | 'zone' | 'here' | 'dead' | 'x' | 'z'>;
/** Straight on, and then round by the right. */
const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'] as const;

/**
 * What stands over the bars of a friend one does not see: which way he is and how far, or which country he is in. In few letters: it is a small
 * frame, and what the place is called stands on the map. `heading`: where I look (compass.ts). `seen`: he stands before me.
 */
export function mateWord(m: Someone, me: { readonly x: number; readonly z: number }, heading: number, seen: boolean): string {
  if (m.id === null) return 'away';
  if (m.dead) return 'dead';
  if (!m.here) { const r = m.zone === 'continent' ? regionAt(m.x, m.z) : null; return r ? REGIONS[r].name : m.zone ? ZONES[m.zone].name : 'elsewhere'; }
  if (seen) return '';
  const dx = m.x - me.x, dz = m.z - me.z, turn = Math.round((bearing(dx, dz) - heading) / (Math.PI / 4));
  return `${ARROWS[((turn % 8) + 8) % 8]} ${metres(Math.hypot(dx, dz))}`;
}

/** Who of my friends is not through yet with what I have done: what is gathered counts for each alone, and nobody can see it in the other's face. Empty: nobody. */
export function matesLeft(d: TaleDef, tales: readonly WireMateTale[], members: readonly Pick<PartyMemberView, 'who' | 'name' | 'id'>[]): string {
  return tales.flatMap((t) => {
    const m = t.id === d.id && !isTaleReady(d, t.parts) ? members.find((o) => o.who === t.who && o.id !== null) : undefined; if (!m) return [];
    const open = goalLines(d, t.parts).find((l) => !l.done && !l.later && !l.closed);
    return [open && open.of > 1 ? `${m.name} still needs ${open.of - open.have}` : `${m.name} is not done yet`];
  }).join(', ');
}
