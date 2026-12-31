import { randomUUID } from 'node:crypto';
import { pointsOf } from '@frontier/shared/frontline';
import { AT_HOME, LOOK_SLOTS, starterGear, visibleGear, type ClassId, type EntityFull, type ZoneId } from '@frontier/shared';
import { MAX_CHARACTERS, characterIdSchema, nameKey } from '@frontier/shared/validation';
import { ApiError } from '../http/errors.ts';
import { craftsFrom } from '@frontier/shared/crafts';
import type { Database, Sql } from './database.ts';
import { questLogFrom, type QuestChanges, type QuestRow } from './quests.ts';
import { earningsProblem, itemProblem, quarantine, questProblem, sift } from './rows.ts';
import { actionBarFrom, talentsFrom } from './talents.ts';
import { coinsFrom, findsFrom, goodsFrom, seenFrom, skillsFrom, taleLogFrom, waysFrom, type TaleChanges, type TaleRow } from './tales.ts';
import { writeTrades, type NewTrade } from './trades.ts';
import { readFrontPerson, writeFrontPerson } from './frontline.ts';
import { WORLD_SCHEMA } from './worldSchema.ts';
import { belongingsFrom, hasGaps, type CharacterState, type ItemChanges, type ItemRow, type LoadedCharacter, type WaitingReward } from './state.ts';

/** A character as the selection screen sees it. */
export interface CharacterSummary { id: string; name: string; classId: ClassId; level: number; zone: string; createdAt: string; lastPlayedAt: string | null; /** What can be seen of what it wears: slot -> look, as in EntityFull. */ gear: NonNullable<EntityFull['gear']> }

export interface CharacterSave {
  id: string;
  lease: string;
  version: number;
  state: CharacterState;
  items: ItemChanges;
  quests: QuestChanges;
  tales: TaleChanges;
  /** Waiting rewards that this state already contains. */
  claims: readonly string[];
  /** How long he has been played, all in all. Not what has been added: a save that is repeated must not count twice. Left out: as it is. */
  playedMs?: number;
}

/** Ends a transaction in which somebody was found to be gone. */
class Torn extends Error { readonly lost: string[]; constructor(lost: string[]) { super('no longer ours'); this.lost = lost; } }

const isEmpty = (c: ItemChanges | QuestChanges | TaleChanges): boolean => typeof c.remove !== 'string' && c.remove.length === 0 && c.put.length === 0;

/** Characters that have exchanged something: all of them are written, with what they have exchanged, or none. */
export interface SaveCircle { saves: readonly CharacterSave[]; trades: readonly NewTrade[] }

/**
 * Everything one save has to say, on a connection that is already in a transaction. False: the row
 * was not ours to write any more, and nothing was written.
 */
export async function writeCharacter(sql: Sql, save: CharacterSave): Promise<boolean> {
  if (!(await takeRow(sql, save))) return false;
  await putRest(sql, save);
  return true;
}

/**
 * The same for several at once. What leaves a bag leaves it before anything is put into another: a thing has one row in the whole
 * game, and two that change places would be in each other's way. Whoever is not ours any more is named, and then nothing of this may
 * stay: the caller rolls back.
 */
export async function writeCircle(sql: Sql, { saves, trades }: SaveCircle): Promise<string[]> {
  const lost: string[] = [];
  // Always in the same order, so that two servers cannot stand in each other's way for ever.
  const all = [...saves].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const s of all) if (!(await takeRow(sql, s))) lost.push(s.id);
  if (lost.length > 0) return lost;
  for (const s of all) await putRest(sql, s);
  await writeTrades(sql, trades);
  return [];
}

/** The row itself, and out with what is no longer there. */
async function takeRow(sql: Sql, { id, lease, version, state, items, playedMs }: CharacterSave): Promise<boolean> {
  const row = await sql(
    `update characters set save_version = $3, level = $4, xp = $5, zone = $6, x = $7, z = $8, yaw = $9, hp = $10, resource = $11, coins = $12, goods = $13, skills = $14, seen = $15, talents = $16, action_bar = $17, ways = $18, finds = $19, crafts = $20, played_ms = coalesce($21, played_ms), last_played_at = now()
     where id = $1 and lease = $2 and save_version < $3 and deleted_at is null`,
    [id, lease, version, state.level, state.xp, state.zone, state.at?.x ?? null, state.at?.z ?? null, state.at?.yaw ?? null, state.hp, state.resource, state.inv.coins, JSON.stringify(state.inv.goods), state.skills === null ? null : JSON.stringify(state.skills), [...state.seen],
      JSON.stringify(state.talents), state.bar === null ? null : JSON.stringify(state.bar), [...state.ways], JSON.stringify(state.finds), JSON.stringify(state.crafts), playedMs ?? null],
  );
  if (row.count !== 1) return false;
  if (items.remove === 'all') await sql('delete from character_items where character_id = $1', [id]);
  else if (items.remove.length > 0) await sql('delete from character_items where character_id = $1 and uid = any($2::uuid[])', [id, items.remove]);
  return true;
}

async function putRest(sql: Sql, { id, state, items, quests, tales, claims }: CharacterSave): Promise<void> {
  if (state.front) await writeFrontPerson(sql, id, state.front, state.inv.kept);
  if (items.put.length > 0) {
    await sql(
      `insert into character_items (character_id, uid, base, name, slot, rarity, ilvl, req, stats, look, bind, bound, unique_id, made, location, bag_pos, gear_place)
       select $1, i.* from jsonb_to_recordset($2::jsonb) as i(uid uuid, base text, name text, slot text, rarity text, ilvl integer, req integer, stats jsonb, look text, bind text, bound boolean, unique_id text, made jsonb, location text, bag_pos integer, gear_place text)`,
      [id, JSON.stringify(items.put)],
    );
  }
  if (quests.remove === 'others') await sql('delete from character_quests where character_id = $1 and quest_id <> all($2::text[])', [id, quests.put.map((q) => q.quest_id)]);
  else if (quests.remove.length > 0) await sql('delete from character_quests where character_id = $1 and quest_id = any($2::text[])', [id, quests.remove]);
  if (quests.put.length > 0) {
    await sql(
      `insert into character_quests as old (character_id, quest_id, status, def, progress, cooldown_until, accepted_at)
       select $1, q.*, case when q.status <> 'cooldown' then now() end
       from jsonb_to_recordset($2::jsonb) as q(quest_id text, status text, def jsonb, progress integer, cooldown_until double precision)
       on conflict (character_id, quest_id) do update set status = excluded.status, def = excluded.def, progress = excluded.progress, cooldown_until = excluded.cooldown_until,
         accepted_at = case when excluded.status <> 'cooldown' then coalesce(old.accepted_at, excluded.accepted_at) end`,
      [id, JSON.stringify(quests.put)],
    );
  }
  if (tales.remove === 'others') await sql('delete from character_tales where character_id = $1 and tale_id <> all($2::text[])', [id, tales.put.map((t) => t.tale_id)]);
  else if (tales.remove.length > 0) await sql('delete from character_tales where character_id = $1 and tale_id = any($2::text[])', [id, tales.remove]);
  if (tales.put.length > 0) {
    await sql(
      `insert into character_tales as old (character_id, tale_id, status, parts, again_at)
       select $1, t.tale_id, t.status, case when t.parts is null then null else array(select jsonb_array_elements_text(t.parts)::integer) end, t.again_at
       from jsonb_to_recordset($2::jsonb) as t(tale_id text, status text, parts jsonb, again_at timestamptz)
       on conflict (character_id, tale_id) do update set status = excluded.status, parts = excluded.parts, again_at = excluded.again_at, changed_at = case when old.status = excluded.status then old.changed_at else now() end`,
      [id, JSON.stringify(tales.put)],
    );
  }
  // With the character who got them, so a reward is paid exactly once whatever happens.
  if (claims.length > 0) await sql('update pending_rewards set claimed_at = now() where character_id = $1 and id = any($2::uuid[]) and claimed_at is null', [id, claims]);
}

export interface CharacterStore {
  list(accountId: string): Promise<CharacterSummary[]>;
  /** Only the ids, for waiting until their saves are through. */
  ids(accountId: string): Promise<string[]>;
  /** Under which names this account is known: here, and from the second world also in the first. Where both have a name, whoever has it in the first world is meant. */
  known(accountId: string): Promise<{ name: string }[]>;
  create(accountId: string, name: string, classId: ClassId, zone: ZoneId): Promise<CharacterSummary>;
  /** Null unless it exists, is not deleted and belongs to this account. */
  find(accountId: string, id: string): Promise<{ id: string; name: string; /** Seconds since it was last saved. Null: never played. */ away: number | null } | null>;
  /** Take the character for playing. From now on only saves with the returned lease count. */
  open(accountId: string, id: string): Promise<LoadedCharacter | null>;
  /** One transaction: the row, its items and its quests, or nothing. False: superseded by a newer save or a newer lease. */
  save(save: CharacterSave): Promise<boolean>;
  /** One transaction for all of them, or nothing. Answers with those that are no longer ours: then nothing was written. */
  saveCircle(circle: SaveCircle): Promise<string[]>;
  remove(accountId: string, id: string): Promise<boolean>;
}

interface SummaryRow { id: string; name: string; class_id: ClassId; level: number; zone: string; created_at: Date; last_played_at: Date | null; looks?: Readonly<Record<string, string>> | null }
const SUMMARY = 'id, name, class_id, level, zone, created_at, last_played_at';
/** Rings and trinkets are nobody's business. Who has never been in the world has nothing yet, and will find the starting clothes there. */
const seenOn = (r: SummaryRow): Record<string, string> => (r.last_played_at ? Object.fromEntries(LOOK_SLOTS.flatMap((s) => (r.looks?.[s] ? [[s, r.looks[s]]] : []))) : visibleGear(starterGear(r.class_id, () => '')));
const summary = (r: SummaryRow): CharacterSummary => ({
  gear: seenOn(r),
  id: r.id, name: r.name, classId: r.class_id, level: r.level, zone: r.zone, createdAt: r.created_at.toISOString(), lastPlayedAt: r.last_played_at?.toISOString() ?? null,
});

interface CharacterRow {
  name: string; class_id: ClassId; level: number; xp: number; zone: string; x: number | null; z: number | null; yaw: number | null;
  hp: number | null; resource: number | null; save_version: string;
  coins: number; goods: unknown; skills: unknown; seen: string[]; talents: unknown; action_bar: unknown; ways: string[]; finds: unknown; crafts: unknown; away_ms: number | null; played_ms: number;
}

export function createCharacterStore(db: Database, log: (line: string) => void = () => {}): CharacterStore {
  /** PostgreSQL would answer a malformed id with an error; to us it is just an id nobody has. */
  const valid = (id: string): boolean => characterIdSchema.safeParse(id).success;

  return {
    async list(accountId) {
      const r = await db.query<SummaryRow>(`select ${SUMMARY}, (select jsonb_object_agg(i.gear_place, i.look) from character_items i where i.character_id = characters.id and i.location = 'gear') as looks from characters where account_id = $1 and deleted_at is null order by created_at, id`, [accountId]);
      return r.rows.map(summary);
    },

    async ids(accountId) {
      return (await db.query<{ id: string }>('select id from characters where account_id = $1 and deleted_at is null', [accountId])).rows.map((r) => r.id);
    },

    async known(accountId) {
      const here = 'select c.name from characters c where c.account_id = $1 and c.deleted_at is null';
      return (await db.query<{ name: string }>(WORLD_SCHEMA ? `${here} and not exists (select 1 from public.characters o where o.name_key = c.name_key and o.deleted_at is null and o.account_id <> $1)
        union select o.name from public.characters o where o.account_id = $1 and o.deleted_at is null` : here, [accountId])).rows;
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
      const r = await db.query<{ id: string; name: string; away: number | null }>('select id, name, extract(epoch from now() - last_played_at)::float8 as away from characters where id = $1 and account_id = $2 and deleted_at is null', [id, accountId]);
      return r.rows[0] ?? null;
    },

    async open(accountId, id) {
      if (!valid(id)) return null;
      const lease = randomUUID();
      return db.tx(async (sql) => {
        const found = await sql<CharacterRow>(
          `with before as (select id, extract(epoch from now() - last_played_at) * 1000 as away_ms from characters where id = $1 for update)
           update characters c set lease = $3, last_played_at = now() from before where c.id = before.id and account_id = $2 and deleted_at is null
           returning name, class_id, level, xp, zone, x, z, yaw, hp, resource, save_version, coins, goods, skills, seen, talents, action_bar, ways, finds, crafts, away_ms::float8 as away_ms, played_ms::float8 as played_ms`,
          [id, accountId, lease],
        );
        const c = found.rows[0];
        if (!c) return null;
        // What the game cannot make sense of is put away, not played with.
        const items = sift((await sql<ItemRow>('select uid, base, name, slot, rarity, ilvl, req, stats, look, bind, bound, unique_id, made, location, bag_pos, gear_place from character_items where character_id = $1 order by bag_pos', [id])).rows, itemProblem);
        await quarantine(sql, 'character_items', items.bad.map((b) => ({ key: b.row.uid, problem: b.problem })), id, log);
        const quests = sift((await sql<QuestRow>('select quest_id, status, def, progress, cooldown_until from character_quests where character_id = $1 order by accepted_at, quest_id', [id])).rows, (q) => (q.status === 'cooldown' ? null : questProblem(q.def)));
        await quarantine(sql, 'character_quests', quests.bad.map((b) => ({ key: b.row.quest_id, problem: b.problem })), id, log);
        const tales = (await sql<TaleRow>('select tale_id, status, parts, again_at from character_tales where character_id = $1 order by changed_at, tale_id', [id])).rows, own = belongingsFrom(items.good);
        const rewards = sift((await sql<WaitingReward>('select id, payload from pending_rewards where character_id = $1 and claimed_at is null order by created_at, id', [id])).rows, (r) => earningsProblem(r.payload));
        await quarantine(sql, 'pending_rewards', rewards.bad.map((b) => ({ key: b.row.id, problem: b.problem })), id, log);
        const person = WORLD_SCHEMA ? await readFrontPerson(sql, id) : null, goods = goodsFrom(c.goods), kept = Object.fromEntries(Object.entries(person?.kept ?? {}).flatMap(([g, n]) => (goods[g] ? [[g, Math.min(n, goods[g]!)]] : [])));
        const chosen = talentsFrom(c.talents, c.class_id, AT_HOME ? c.level : pointsOf(person?.front.did));
        if (chosen.problem) log(`talents of ${c.name} (${id}) forgotten: ${chosen.problem}`);
        return {
          id, name: c.name, classId: c.class_id, lease, version: Number(c.save_version), rewards: rewards.good, gaps: hasGaps(items.good), forgot: chosen.problem !== null && person?.front.learned !== null, awayMs: c.away_ms, playedMs: c.played_ms,
          state: {
            level: c.level, xp: c.xp, zone: c.zone, at: c.x === null ? null : { x: c.x, z: c.z!, yaw: c.yaw! },
            hp: c.hp, resource: c.resource, bank: own.bank, inv: { ...own.inv, coins: coinsFrom(c.coins), goods, ...(Object.keys(kept).length > 0 ? { kept } : {}) },
            quests: questLogFrom(quests.good), tales: taleLogFrom(tales), skills: skillsFrom(c.skills, c.class_id), seen: seenFrom(c.seen), ways: waysFrom(c.ways), finds: findsFrom(c.finds), crafts: craftsFrom(c.crafts),
            talents: chosen.talents, bar: actionBarFrom(c.action_bar, c.class_id), claimed: [], ...(person ? { front: person.front } : {}),
          },
        };
      });
    },

    // The usual save is a single statement, and that is a transaction by itself.
    save: (save) => (!save.state.front && isEmpty(save.items) && isEmpty(save.quests) && isEmpty(save.tales) && save.claims.length === 0 ? writeCharacter(db.query, save) : db.tx((sql) => writeCharacter(sql, save))),

    async saveCircle(circle) {
      try {
        return await db.tx(async (sql) => { const lost = await writeCircle(sql, circle); if (lost.length > 0) throw new Torn(lost); return lost; });
      } catch (err) {
        if (err instanceof Torn) return err.lost;
        throw err;
      }
    },

    async remove(accountId, id) {
      if (!valid(id)) return false;
      // Taking the lease away makes any save still on its way miss. The row stays, for support.
      return (await db.query('update characters set deleted_at = now(), lease = null where id = $1 and account_id = $2 and deleted_at is null', [id, accountId])).count === 1;
    },
  };
}
