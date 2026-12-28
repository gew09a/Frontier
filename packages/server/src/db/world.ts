import { randomUUID } from 'node:crypto';
import { NODE_IDS, initialNodeStates, type NodeId, type NodeOwner, type NodeState, type NodeTier, type StrongholdLevel } from '@frontier/shared';
import type { TownChange } from '../world/settlements/types.ts';
import type { WarChange } from '../world/war/types.ts';
import type { WorldSnapshot } from '../world/types.ts';
import { ConfigError } from '../config.ts';
import { writeCharacter, writeCircle, type CharacterSave, type SaveCircle } from './characters.ts';
import type { Database, Sql } from './database.ts';
import { sqlState } from './database.ts';
import { readSettlements, writeSettlements } from './settlements.ts';
import { readWar, writeWar } from './war.ts';
import { readFront, writeFront } from './frontline.ts';
import { WORLD_SCHEMA } from './worldSchema.ts';
import type { FrontChange } from '../world/frontline/types.ts';
import { readSieges, writeSieges, type SiegeChanges } from './sieges.ts';

/** The world as taken out of the database for running it. */
export interface OpenedWorld extends WorldSnapshot { lease: string; version: number; counterBatch: number }

export interface WorldSave extends SiegeChanges {
  lease: string;
  version: number;
  day: number;
  clockMs: number;
  dayMs: number | null;
  nodes: readonly NodeState[];
  /** Settlements of the continent, and what people have done for them. */
  settlements?: TownChange;
  war?: WarChange;
  front?: FrontChange;
  /** How many characters are in the world. */
  online: number;
  /** Characters whose changes belong to the same moment and must not be stored without the nodes, or the other way round. */
  characters: readonly CharacterSave[];
  /** The same for those who have exchanged something, who are stored together or not at all. */
  circles?: readonly SaveCircle[];
}
export interface WorldSaveResult {
  /** False: another server runs this world now. Nothing was stored, the characters included. */
  world: boolean;
  /** Per character, and then per character of every circle: stored, no longer ours, or refused by the database for what it contains. */
  characters: SaveOutcome[];
}
/** `torn`: it was fine, but one it has exchanged something with is no longer ours. */
export type SaveOutcome = 'stored' | 'superseded' | 'torn' | { refused: unknown };

export interface CounterRow { hour: number; counter: string; node: string; detail: string; value: number }
export interface CounterBatch {
  lease: string;
  /** Counts up by one. The same number again means: the same batch, in case it did not arrive. */
  batch: number;
  rows: readonly CounterRow[];
  active: readonly { hour: number; id: string }[];
}

export interface WorldRows {
  open(): Promise<OpenedWorld>;
  save(save: WorldSave): Promise<WorldSaveResult>;
  /** False: another server runs this world now. */
  count(batch: CounterBatch): Promise<boolean>;
}

interface NodeRow {
  id: NodeId; owner: NodeOwner; tier: NodeTier; xp: number; stronghold: StrongholdLevel; stronghold_growth: number; pressure: number; ruined: boolean; pvp_enabled: boolean;
}
const toRow = (n: NodeState): NodeRow => ({
  id: n.id, owner: n.owner, tier: n.tier, xp: n.xp, stronghold: n.stronghold, stronghold_growth: n.strongholdGrowth, pressure: n.pressure, ruined: n.ruined, pvp_enabled: n.pvpEnabled,
});
const fromRow = (r: NodeRow): NodeState => ({
  id: r.id, owner: r.owner, tier: r.tier, xp: r.xp, stronghold: r.stronghold, strongholdGrowth: r.stronghold_growth, pressure: r.pressure, ruined: r.ruined, pvpEnabled: r.pvp_enabled,
});
const AS_NODES = 'jsonb_to_recordset($1::jsonb) as n(id text, owner text, tier smallint, xp double precision, stronghold smallint, stronghold_growth double precision, pressure double precision, ruined boolean, pvp_enabled boolean)';

export function createWorldRows(db: Database, log: (line: string) => void = () => {}): WorldRows {
  return {
    /**
     * Takes the world over, creating it the first time. The lease works like a character's: from now
     * on, whoever had it before writes nothing any more.
     */
    open: () => db.tx(async (sql) => {
      await sql('insert into world_state default values on conflict do nothing');
      const lease = randomUUID();
      const state = await sql<{ day: number; clock_ms: number; day_ms: number | null; save_version: string; counter_batch: string }>('update world_state set lease = $1, online = 0 returning day, clock_ms, day_ms, save_version, counter_batch', [lease]);
      const w = state.rows[0]!;
      let nodes = (await sql<NodeRow>('select id, owner, tier, xp, stronghold, stronghold_growth, pressure, ruined, pvp_enabled from nodes')).rows;
      if (nodes.length === 0 && w.save_version === '0') {
        await sql(`insert into nodes (id, owner, tier, xp, stronghold, stronghold_growth, pressure, ruined, pvp_enabled) select * from ${AS_NODES}`, [JSON.stringify(Object.values(initialNodeStates()).map(toRow))]);
        nodes = Object.values(initialNodeStates()).map(toRow);
      }
      const missing = NODE_IDS.filter((id) => !nodes.some((n) => n.id === id));
      // Filling the gaps would quietly undo what players built, so a person has to look at it.
      if (missing.length > 0) throw new ConfigError(`the world in the database is damaged: ${missing.length} of ${NODE_IDS.length} nodes are missing (${missing.join(', ')}). Nothing was changed. Restore a backup, or start a new world by emptying "sieges", "world_modifiers", "nodes" and "world_state".`);
      return { day: w.day, clockMs: w.clock_ms, dayMs: w.day_ms, nodes: nodes.map(fromRow), ...(await readSieges(sql, log)), settlements: await readSettlements(sql, log), war: await readWar(sql, log), ...(WORLD_SCHEMA ? { front: await readFront(sql, log) } : {}), lease, version: Number(w.save_version), counterBatch: Number(w.counter_batch) };
    }),

    save: ({ lease, version, day, clockMs, dayMs, nodes, settlements, war, front, online, characters, circles = [], ...sieges }) => db.tx(async (sql) => {
      const world = await sql('update world_state set save_version = $2, day = $3, clock_ms = $4, day_ms = $5, online = $6, updated_at = now() where lease = $1 and save_version < $2', [lease, version, day, clockMs, dayMs, online]);
      if (world.count !== 1) return { world: false, characters: [] };
      if (nodes.length > 0) {
        await sql(
          `update nodes set owner = n.owner, tier = n.tier, xp = n.xp, stronghold = n.stronghold, stronghold_growth = n.stronghold_growth,
             pressure = n.pressure, ruined = n.ruined, pvp_enabled = n.pvp_enabled, updated_at = now()
           from ${AS_NODES} where nodes.id = n.id`, [JSON.stringify(nodes.map(toRow))]);
      }
      await writeSieges(sql, sieges);
      if (settlements) await writeSettlements(sql, settlements);
      if (war) await writeWar(sql, war);
      if (front) await writeFront(sql, front);
      const results: WorldSaveResult['characters'] = [];
      for (const c of characters) results.push(await guarded(sql, c));
      for (const c of circles) results.push(...await guardedCircle(sql, c));
      return { world: true, characters: results };
    }),

    count: ({ lease, batch, rows, active }) => db.tx(async (sql) => {
      const mine = await sql('update world_state set counter_batch = $2 where lease = $1 and counter_batch = $2 - 1', [lease, batch]);
      if (mine.count !== 1) {
        // Either this very batch did arrive the last time, or the world is no longer ours.
        return (await sql('select 1 from world_state where lease = $1 and counter_batch = $2', [lease, batch])).count === 1;
      }
      if (rows.length > 0) {
        await sql(
          `insert into world_counters as old (hour, counter, node, detail, value)
           select to_timestamp(c.hour / 1000), c.counter, c.node, c.detail, c.value from jsonb_to_recordset($1::jsonb) as c(hour double precision, counter text, node text, detail text, value double precision)
           on conflict (hour, counter, node, detail) do update set value = old.value + excluded.value`, [JSON.stringify(rows)]);
      }
      if (active.length > 0) {
        await sql(
          `insert into active_characters (hour, character_id) select to_timestamp(a.hour / 1000), a.id from jsonb_to_recordset($1::jsonb) as a(hour double precision, id uuid)
           on conflict do nothing`, [JSON.stringify(active)]);
      }
      return true;
    }),
  };
}

/** One character with impossible data must not keep the world, and everyone else, from being saved. */
async function guarded(sql: Sql, c: CharacterSave): Promise<WorldSaveResult['characters'][number]> {
  await sql('savepoint one_character');
  try {
    return (await writeCharacter(sql, c)) ? 'stored' : 'superseded';
  } catch (err) {
    if (sqlState(err) === null) throw err;
    await sql('rollback to savepoint one_character');
    return { refused: err };
  }
}

/** The same for a circle: one of them who cannot be stored takes the others with him, and nobody else. */
async function guardedCircle(sql: Sql, c: SaveCircle): Promise<WorldSaveResult['characters']> {
  await sql('savepoint one_circle');
  try {
    const lost = await writeCircle(sql, c);
    if (lost.length === 0) return c.saves.map(() => 'stored');
    await sql('rollback to savepoint one_circle');
    return c.saves.map((s) => (lost.includes(s.id) ? 'superseded' : 'torn'));
  } catch (err) {
    if (sqlState(err) === null) throw err;
    await sql('rollback to savepoint one_circle');
    return c.saves.map(() => ({ refused: err }));
  }
}
