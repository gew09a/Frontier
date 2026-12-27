import { contSites, dungeonDoors, isDungeon, ZONES, type ZoneId } from '@frontier/shared';
import type { ClientState } from '../../contracts.ts';
import type { PartyMemberView, PartyView } from '../../game/party/partyState.ts';
import { div, flagOf, placeOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';

/** More than this are never in a party besides me. */
const MATES = 4;

/** Where somebody of my party belongs on the map of `zone`. `exact`: he stands there. Otherwise it is where one goes to get to him. Null: this map does not know. */
export interface MateSpot { x: number; z: number; exact: boolean }
export function spotOfMate(m: Pick<PartyMemberView, 'id' | 'zone' | 'here' | 'x' | 'z'>, zone: ZoneId | string): MateSpot | null {
  if (m.id === null || m.zone === null) return null;
  // Another copy of the same dungeon is another place.
  if (m.zone === zone) return isDungeon(zone) && !m.here ? null : { x: m.x, z: m.z, exact: true };
  if (zone !== 'continent') return null;
  const door = isDungeon(m.zone) ? dungeonDoors().find((d) => d.id === m.zone) : m.zone === 'briarvale' ? contSites().find((s) => s.id === 'briarvale_gate') : undefined;
  return door ? { x: door.x, z: door.z, exact: false } : null;
}
/** "Isolde", or where she is when it is not where the mark stands. */
export const labelOfMate = (m: Pick<PartyMemberView, 'name' | 'zone' | 'dead'>, exact: boolean): string => `${m.name}${!exact && m.zone ? `, ${ZONES[m.zone].name}` : ''}${m.dead ? ', dead' : ''}`;
/** Those this map cannot show. */
export const elsewhere = (party: PartyView | null, zone: string): string[] => (party?.members ?? []).flatMap((m) => {
  if (m.isMe || spotOfMate(m, zone)) return [];
  return [m.id === null || m.zone === null ? `${m.name} is away` : `${m.name} is in ${ZONES[m.zone].name}`];
});

/**
 * Px between the middles of two marks, so that both can be told apart, and how far a mark may leave its place for that: less than half its
 * own width, so that the place still lies under it. On the map of the land a pixel is six metres and more. The height of a name, and how
 * far apart two must stand to share a line.
 */
const APART = 10, ASIDE = 6, LINE = 14, WIDE = 74;
/** A party mostly stands in a heap. The marks make a little room for each other and for mine, and names that would lie on one another go one line down each. */
export function spreadMates(at: readonly { x: number; y: number }[], me: { x: number; y: number } | null): { x: number; y: number; line: number }[] {
  const out = at.map((p) => ({ x: p.x, y: p.y, line: 0 }));
  for (let round = 0; round < 8; round++) for (const [i, a] of out.entries()) {
    for (const b of [...(me ? [me] : []), ...out.slice(0, i)]) {
      let dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
      if (d >= APART) continue;
      // Exactly on one another: each has a side of his own to go to.
      if (d < 0.5) { const w = 0.6 + i * 1.7; dx = Math.cos(w); dy = Math.sin(w); d = 1; }
      a.x = b.x + (dx / d) * APART; a.y = b.y + (dy / d) * APART;
      // Where he is counts for more than whether all of him can be seen.
      const p = at[i]!, ox = a.x - p.x, oy = a.y - p.y, off = Math.hypot(ox, oy);
      if (off > ASIDE) { a.x = p.x + (ox / off) * ASIDE; a.y = p.y + (oy / off) * ASIDE; }
    }
  }
  const done: { x: number; y: number }[] = [];
  for (const a of [...out].sort((p, q) => p.y - q.y)) {
    while (done.some((n) => Math.abs(n.x - a.x) < WIDE && Math.abs(n.y - (a.y + a.line * LINE)) < LINE)) a.line++;
    done.push({ x: a.x, y: a.y + a.line * LINE });
  }
  return out;
}

/** The people of my party on a map: the emblem of their class in a ring of its colour, and their name. The same mark as on the round map (minimap.ts). */
export function createMates(state: ClientState, layer: HTMLElement, note: HTMLElement): { update(zone: string, to: (x: number, z: number) => { x: number; y: number } | null): void } {
  const marks = Array.from({ length: MATES }, () => {
    const el = div('mate', layer), art = div('mate__art', el), name = div('mate__name', el);
    el.hidden = true;
    let cls = '';
    return { line(n: number) { const v = n ? `${10 + n * LINE}px` : ''; if (name.style.top !== v) name.style.top = v; }, at: placeOf(el), shown: shownOf(el), name: textOf(name), dead: flagOf(el, 'is-dead'), there: flagOf(el, 'is-there'), look(v: string) { if (v !== cls) { cls = v; el.dataset.class = v; art.className = `mate__art ${iconClass('cl', v)}`; } } };
  });
  const said = textOf(note), noted = shownOf(note);
  note.className = 'mates__away';
  return {
    update(zone, to) {
      const others = state.party?.members.filter((m) => !m.isMe) ?? [];
      const mine = state.me && state.zone === zone ? to(state.me.x, state.me.z) : null;
      const seen = others.flatMap((m) => {
        const spot = spotOfMate(m, zone), e = spot?.exact && m.id !== null ? state.entities.get(m.id) : undefined, p = spot ? to(e?.x ?? spot.x, e?.z ?? spot.z) : null;
        return p && spot ? [{ m, exact: spot.exact, p }] : [];
      }), places = spreadMates(seen.map((s) => s.p), mine);
      for (const [i, k] of marks.entries()) {
        const s = seen[i], p = places[i];
        k.shown(s !== undefined);
        if (!s || !p) continue;
        k.look(s.m.classId); k.name(labelOfMate(s.m, s.exact)); k.dead(s.m.dead); k.there(!s.exact); k.line(p.line); k.at(p.x, p.y);
      }
      const away = elsewhere(state.party, zone);
      noted(away.length > 0); said(away.join(' · '));
    },
  };
}
