import { randomUUID } from 'node:crypto';
import type { ClassId, ZoneId } from '@frontier/shared';
import { MAX_CHARACTERS, characterIdSchema, nameKey } from '@frontier/shared/validation';
import { ApiError } from '../http/errors.ts';
import type { Database } from './database.ts';
import { inventoryFrom, type CharacterState, type ItemChanges, type ItemRow, type LoadedCharacter } from './state.ts';

/** A character as the selection screen sees it. */
export interface CharacterSummary { id: string; name: string; classId: ClassId; level: number; zone: string; createdAt: string; lastPlayedAt: string | null }

export interface CharacterSave {
  id: string;
  lease: string;
  version: number;
  state: CharacterState;
  items: ItemChanges;
}

export interface CharacterStore {
  list(accountId: string): Promise<CharacterSummary[]>;
  /** Only the ids, for waiting until their saves are through. */
  ids(accountId: string): Promise<string[]>;
  create(accountId: string, name: string, classId: ClassId, zone: ZoneId): Promise<CharacterSummary>;
  /** Null unless it exists, is not deleted and belongs to this account. */
  find(accountId: string, id: string): Promise<{ id: string; name: string } | null>;
  /** Take the character for playing. From now on only saves with the returned lease count. */
  open(accountId: string, id: string): Promise<LoadedCharacter | null>;
  /** One transaction: the row and its items, or nothing. False: superseded by a newer save or a newer lease. */
  save(save: CharacterSave): Promise<boolean>;
  remove(accountId: string, id: string): Promise<boolean>;
}

interface SummaryRow { id: string; name: string; class_id: ClassId; level: number; zone: string; created_at: Date; last_played_at: Date | null }
const SUMMARY = 'id, name, class_id, level, zone, created_at, last_played_at';
const summary = (r: SummaryRow): CharacterSummary => ({
  id: r.id, name: r.name, classId: r.class_id, level: r.level, zone: r.zone, createdAt: r.created_at.toISOString(), lastPlayedAt: r.last_played_at?.toISOString() ?? null,
});

interface CharacterRow {
  name: string; class_id: ClassId; level: number; xp: number; zone: string; x: number | null; z: number | null; yaw: number | null;
  hp: number | null; resource: number | null; save_version: string;
}

export function createCharacterStore(db: Database): CharacterStore {
  /** PostgreSQL would answer a malformed id with an error; to us it is just an id nobody has. */
  const valid = (id: string): boolean => characterIdSchema.safeParse(id).success;

  return {
    async list(accountId) {
      const r = await db.query<SummaryRow>(`select ${SUMMARY} from characters where account_id = $1 and deleted_at is null order by created_at, id`, [accountId]);
      return r.rows.map(summary);
    },

    async ids(accountId) {
      return (await db.query<{ id: string }>('select id from characters where account_id = $1 and deleted_at is null', [accountId])).rows.map((r) => r.id);
    },

    create: (accountId, name, classId, zone) => db.tx(async (sql) => {
      // The account row is the queue: two requests at once cannot both see the last free place.
      await sql('select 1 from accounts where id = $1 for update', [accountId]);
      const have = await sql('select 1 from characters where account_id = $1 and deleted_at is null', [accountId]);
      if (have.count >= MAX_CHARACTERS) throw new ApiError('too_many_characters', `An account holds at most ${MAX_CHARACTERS} characters.`);
      const made = await sql<SummaryRow>(
        `insert into characters (account_id, name, name_key, class_id, zone) values ($1, $2, $3, $4, $5)
         on conflict (name_key) where deleted_at is null do nothing returning ${SUMMARY}`,
        [accountId, name, nameKey(name), classId, zone],
      );
      if (!made.rows[0]) throw new ApiError('name_taken', `The name "${name}" is taken.`);
      return summary(made.rows[0]);
    }),

    async find(accountId, id) {
      if (!valid(id)) return null;
      const r = await db.query<{ id: string; name: string }>('select id, name from characters where id = $1 and account_id = $2 and deleted_at is null', [id, accountId]);
      return r.rows[0] ?? null;
    },

    async open(accountId, id) {
      if (!valid(id)) return null;
      const lease = randomUUID();
      return db.tx(async (sql) => {
        const found = await sql<CharacterRow>(
          `update characters set lease = $3, last_played_at = now() where id = $1 and account_id = $2 and deleted_at is null
           returning name, class_id, level, xp, zone, x, z, yaw, hp, resource, save_version`,
          [id, accountId, lease],
        );
        const c = found.rows[0];
        if (!c) return null;
        const items = await sql<ItemRow>('select uid, base, name, slot, rarity, ilvl, stats, location, bag_pos from character_items where character_id = $1', [id]);
        return {
          id, name: c.name, classId: c.class_id, lease, version: Number(c.save_version),
          state: {
            level: c.level, xp: c.xp, zone: c.zone, at: c.x === null ? null : { x: c.x, z: c.z!, yaw: c.yaw! },
            hp: c.hp, resource: c.resource, inv: inventoryFrom(items.rows),
          },
        };
      });
    },

    async save({ id, lease, version, state, items }) {
      const row = `update characters set save_version = $3, level = $4, xp = $5, zone = $6, x = $7, z = $8, yaw = $9, hp = $10, resource = $11, last_played_at = now()
        where id = $1 and lease = $2 and save_version < $3 and deleted_at is null`;
      const values = [id, lease, version, state.level, state.xp, state.zone, state.at?.x ?? null, state.at?.z ?? null, state.at?.yaw ?? null, state.hp, state.resource];
      if (items.remove !== 'all' && items.remove.length === 0 && items.put.length === 0) return (await db.query(row, values)).count === 1;
      return db.tx(async (sql) => {
        if ((await sql(row, values)).count !== 1) return false;
        if (items.remove === 'all') await sql('delete from character_items where character_id = $1', [id]);
        else if (items.remove.length > 0) await sql('delete from character_items where character_id = $1 and uid = any($2::uuid[])', [id, items.remove]);
        if (items.put.length > 0) {
          await sql(
            `insert into character_items (character_id, uid, base, name, slot, rarity, ilvl, stats, location, bag_pos)
             select $1, i.* from jsonb_to_recordset($2::jsonb) as i(uid uuid, base text, name text, slot text, rarity text, ilvl integer, stats jsonb, location text, bag_pos integer)`,
            [id, JSON.stringify(items.put)],
          );
        }
        return true;
      });
    },

    async remove(accountId, id) {
      if (!valid(id)) return false;
      // Taking the lease away makes any save still on its way miss. The row stays, for support.
      return (await db.query('update characters set deleted_at = now(), lease = null where id = $1 and account_id = $2 and deleted_at is null', [id, accountId])).count === 1;
    },
  };
}
