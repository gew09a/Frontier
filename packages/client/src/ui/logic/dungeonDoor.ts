import { isDungeon, type DungeonId } from '@frontier/shared';
import type { PartyView } from '../../game/party/partyState.ts';

/** Which dungeon this is the door of. */
export function doorOf(def: string): DungeonId | null { const id = def.startsWith('door_') ? def.slice(5) : ''; return isDungeon(id) ? id : null; }

/** Whoever stands about here comes in with me. */
const WITH_ME_M = 60;
/** How many of us there will be in there once I have gone in: those who are inside already, and those beside me at the door. */
export function goingIn(party: PartyView | null, id: DungeonId, at: { x: number; z: number }): number {
  return 1 + (party?.members.filter((m) => !m.isMe && m.id !== null && (m.zone === id || (m.here && Math.hypot(m.x - at.x, m.z - at.z) < WITH_ME_M))).length ?? 0);
}
