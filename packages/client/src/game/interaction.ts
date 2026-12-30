import { AT_HOME } from '@frontier/shared';
import { NODE_REACH, nodeById, WORK_NEAR } from '@frontier/shared/crafts';
import type { InteractMeta } from '@frontier/shared';
import { between } from './reach.ts';
import type { GameEntity, GameState } from './State.ts';
import { toolFor } from './tools.ts';

/** How close you must stand to loot or talk. The server decides; this only picks what F means. */
export const INTERACT_RANGE = 4.5;
/** What F already points at stays chosen until something is clearly better, so the prompt holds still. */
const STICKY_M = 0.7;
/** Standing between two people, the one you look at counts as this much nearer. */
const FACING_M = 1.6;
const TARGET_M = 1.2;
/**
 * What matters more counts as this much nearer: loot despawns, a quest is why I am here, and small
 * talk can wait. Without it a trader leaning on the crates would swallow the key press meant for them.
 */
const WORTH_M: Readonly<Record<string, number>> = { loot: 3, deliver: 2.5, take: 2, travel: 0, talk: 0, bank: 0, fixture: 1, find: 0.6, /* Behind whatever is looted, before whatever is said. */ skin: 1.5, gather: 0.6, /* In the second world whoever stands at the bench wants to work, and the smith who leans on it only comes first when she has something for him. */ craft: AT_HOME ? 0.2 : 1.2 };
/** Anything else that can be used is there for a quest: an engine to burn, a standard to tear down. */
const WORTH_QUEST_M = 2;
const MARK_M = 1.5;
/** Somebody without a name of their own has nothing but small talk. */
const NOBODY_M = 1.6;
/** They have to stand right before me: or the first thing F ever offers is a dog behind my back. */
const NOBODY_RANGE = 2.2;
/** And as long as somebody with a golden mark is this near, the key is theirs. */
const MARKED_NEAR_M = 14;
/** Everyone arrives a few steps from the waystone. The first F of a new player must not send them away again. */
const TRAVEL_RANGE = 2;

/** What using this thing would do for me, or null when F should ignore it. */
export function useOf(e: GameEntity, state: Pick<GameState, 'quests'>): 'loot' | 'skin' | NonNullable<InteractMeta['use']> | null {
  if (e.lootable) return 'loot';
  if (e.hide) return 'skin';
  if (e.kind !== 'npc' && e.kind !== 'object') return null;
  const use = (e.meta as Partial<InteractMeta>).use ?? null;
  // The quest log can be a moment ahead of the crate: while I hold one, it must not offer itself again.
  return use === 'take' && state.quests.carrying ? null : use;
}

/** To the edge of him, or of it. */
export const reachTo = (e: GameEntity, me: GameEntity): number => between(me, e) - e.radius;

const BARK_M = 0.2;
/** A tree stands in its own way: one looks at the bark, and not at the middle of the trunk. */
function walledOff(e: GameEntity, me: GameEntity, len: number, walled: (x: number, z: number) => boolean): boolean {
  const tree = typeof e.meta.node === 'string' ? nodeById(e.meta.node)?.tree : undefined, k = tree ? Math.max(0, len - tree.r - BARK_M) / len : 1;
  return walled(me.x + (e.x - me.x) * k, me.z + (e.z - me.z) * k);
}
/** The one thing F would act on now. The prompt shows the same answer. `facing` is where the camera looks. */
export function findInteractable(state: GameState, facing: number, /** Is there a wall between me and that place? */ walled: (x: number, z: number) => boolean = () => false): number | null {
  const me = state.me;
  if (!me || me.state === 'dead') return null;
  const fx = Math.sin(facing), fz = Math.cos(facing);
  let best: number | null = null, awaited = false;
  for (const e of state.entities.values()) if (e.meta.who && e.meta.mark && Math.hypot(e.x - me.x, e.z - me.z) < MARKED_NEAR_M) { awaited = true; break; }
  let bestScore = Infinity;
  for (const e of state.entities.values()) {
    if (e.isSelf || e.kind === 'player') continue;
    const reach = reachTo(e, me), tool = e.kind === 'enemy' && !e.lootable && !e.hide ? toolFor(e, reach, state.tales) : null;
    if (!tool && (reach > INTERACT_RANGE || (e.kind === 'enemy' && !e.lootable && !e.hide))) continue;
    const use = tool ? 'tool' : useOf(e, state);
    if (!use || (use === 'travel' && reach > TRAVEL_RANGE)) continue;
    // The stores, the yard master and the barracks of the second world have something to ask for, and say so: they are not nobody.
    const nobody = !e.meta.who && !e.meta.mark && (AT_HOME || !e.meta.prompt);
    if (use === 'talk' && nobody && (awaited || reach > NOBODY_RANGE || (e.x - me.x) * fx + (e.z - me.z) * fz < 0)) continue;
    const dx = e.x - me.x, dz = e.z - me.z, len = Math.hypot(dx, dz) || 1;
    // Work is done with the hands: one stands before it, and on the same side of the wall.
    if ((use === 'gather' || use === 'craft') && (len > (use === 'craft' ? WORK_NEAR : NODE_REACH) || (use === 'gather' && walledOff(e, me, len, walled)))) continue;
    let score = reach - ((dx * fx + dz * fz) / len) * FACING_M * 0.5;
    score -= WORTH_M[use] ?? WORTH_QUEST_M;
    if (use === 'talk') score += e.meta.mark ? -MARK_M : nobody ? NOBODY_M : 0;
    if (e.id === state.interactId) score -= STICKY_M;
    if (e.id === state.targetId) score -= TARGET_M;
    if (score < bestScore) { best = e.id; bestScore = score; }
  }
  return best;
}
