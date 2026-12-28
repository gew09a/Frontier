import type { AccountQuestion, DevAccounts } from '@frontier/shared';
import type { Roll } from '../db/roll.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import type { World } from '../sim/world.ts';
import { spotOf, spotStored } from '../world/whereabouts.ts';
import type { Seat } from './desk.ts';

/**
 * The accounts as the one who runs the game sees them: what the database knows, and laid over it who is here at this moment. Everything
 * that goes out is named here, one thing after the other; what an account is called inside stays inside.
 */
export async function callRoll(world: World, roll: Roll, to: AccountQuestion, seats: readonly Seat[], me: PlayerEntity): Promise<DevAccounts> {
  const here = new Map<string, PlayerEntity[]>();
  for (const { account, player } of seats) if (account !== null) here.set(account, [...here.get(account) ?? [], player]);
  const { counts, hits, since, rows } = await roll.ask(to, [...here.keys()]), mine = seats.find((s) => s.player === me)?.account ?? null;
  return {
    counts, hits, since,
    rows: rows.map((r) => {
      const on = here.get(r.id) ?? [];
      return {
        name: r.name, created: r.created, last: r.last, here: on.at(-1)?.id ?? null, me: r.id === mine, played: Math.round(r.played), more: Math.max(0, r.many - r.characters.length),
        characters: r.characters.map((c) => {
          const p = c.gone ? undefined : on.find((o) => o.name === c.name);
          return { name: c.name, classId: c.class_id, level: p?.level ?? c.level, at: p ? spotOf(world, p) : c.entered ? spotStored(c.zone, c.x === null || c.z === null ? null : { x: c.x, z: c.z }) : null, gone: c.gone, fresh: !c.entered, on: p !== undefined };
        }),
      };
    }),
  };
}
