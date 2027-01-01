import { sameRoom, type Kit, type ModeId, type Side } from '@frontier/shared/proving';
import type { ProvingClientMsg, ProvingState } from '@frontier/shared';

/**
 * The server of the Proving Ground saves nothing and is renewed often. So the page remembers what somebody was there, and in which room, and says it again when it is let in anew:
 * also after it has been loaded anew itself, for it is kept in what belongs to this tab alone.
 */
export interface Ticket { room: string; name: string; kit: Kit; side: Side | null; mode: ModeId; fill: boolean; skill: ProvingState['skill']; lineUp: ProvingState['lineUp']; foes: ProvingState['foes']; /** They were in the middle of it. */ going: boolean }
export interface ArenaBack {
  /** There is a line again, and he asks to be let in under this name. */
  knocked(name: string): void;
  /** How things stand there. */
  heard(s: ProvingState, me: number): void;
}
type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const KEY = 'frontier.arena';
/** What was going on is owed that long: the page may be loaded anew while the match is waiting for the others. */
const OWED_MS = 20_000;

export function readTicket(shelf: () => Shelf): Ticket | null { try { const t = JSON.parse(shelf().getItem(KEY) ?? 'null') as Ticket | null; return t && typeof t.room === 'string' && typeof t.name === 'string' ? t : null; } catch { return null; } }
/** He has chosen anew at the door, and wants nothing of what was. */
export function dropTicket(shelf: () => Shelf): void { try { shelf().removeItem(KEY); } catch { /* then there is none */ } }

export function createArenaBack(d: { shelf: () => Shelf; send(m: ProvingClientMsg): void; now(): number }): ArenaBack {
  let name = '', fresh = false, owedUntil = -Infinity;
  return {
    knocked(as) { name = as; fresh = true; },
    heard(s, me) {
      const mine = s.people.find((p) => p.id === me);
      if (!mine) return;
      const t = fresh ? readTicket(d.shelf) : null; fresh = false;
      if (t && sameRoom(t.room, s.room)) {
        if (JSON.stringify(t.kit) !== JSON.stringify(mine.kit)) d.send({ t: 'proving', do: 'kit', kit: t.kit });
        if (t.side !== mine.side) d.send({ t: 'proving', do: 'side', side: t.side });
        if (s.host === me && s.phase === 'waiting') { d.send({ t: 'proving', do: 'anew', mode: t.mode, fill: t.fill, skill: t.skill, lineUp: t.lineUp, foes: t.foes, go: t.going }); if (t.going) owedUntil = d.now() + OWED_MS; }
        // What he has just asked for is on its way: until it is there, the old ticket says it better than how things stand.
        return;
      }
      if (s.phase !== 'waiting') owedUntil = -Infinity;
      const now: Ticket = { room: s.room, name, kit: mine.kit, side: mine.side, mode: s.mode, fill: s.fill, skill: s.skill, lineUp: s.lineUp, foes: s.foes, going: s.phase === 'countdown' || s.phase === 'fighting' || s.phase === 'pause' || d.now() < owedUntil };
      try { d.shelf().setItem(KEY, JSON.stringify(now)); } catch { /* then he chooses again */ }
    },
  };
}

/** The address always leads to where he is: whoever sends it to a friend, or opens it tomorrow, comes into this room. */
export function showRoom(room: string): void {
  if (typeof history === 'undefined') return;
  const url = new URL(location.href); if (url.searchParams.get('room') === room) return;
  url.searchParams.set('room', room); history.replaceState(history.state, '', url);
}
