import { hasBegun, type CraftState, type Family } from '@frontier/shared/crafts';
import { AT_HOME, type ServerMsg } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { openGoals } from '../vale/tales.ts';

/** What somebody knows of making things: replaced, never mutated, saved with the character (shared/crafts/state.ts has the rules). */
export function setCrafts(p: PlayerEntity, next: CraftState): void { if (p.crafts !== next) { p.crafts = next; p.outbox.push(tellCrafts(p)); } }
export const tellCrafts = (p: PlayerEntity): Extract<ServerMsg, { t: 'crafts' }> => {
  const now = Date.now();
  return { t: 'crafts', trades: p.crafts.trades, now: p.crafts.now, made: p.crafts.made, taken: Object.fromEntries(Object.entries(p.crafts.taken).filter(([, at]) => at > now).map(([id, at]) => [id, at - now])) };
};
/** Whoever has never asked is not asked: before that a body is only a body. In the other world everybody is cold from the first hour on. */
export const wantsHides = (p: PlayerEntity): boolean => !AT_HOME || hasBegun(p.crafts) || openGoals(p, 'gather').some(({ goal }) => goal.of.some((m) => m.endsWith('_hide')));
export const abilOf = (f: Family): `use_gather_${Family}` => `use_gather_${f}`;
