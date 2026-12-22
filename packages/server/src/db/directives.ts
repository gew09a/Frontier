import type { DirectiveRecord } from '@frontier/shared/admin';
import type { DirectiveStatus, WorldTelemetrySnapshot } from '@frontier/shared/dm';
import type { NodeId } from '@frontier/shared';
import type { Database, Sql } from './database.ts';
import { writeAudits, type AuditRecord } from './sieges.ts';

/** The dungeon master's papers: what it saw, what it proposed, and what became of that. */

/** An approval. Stored in the transaction that also stores what it did to the world: see worldSaver.attach. */
export interface DecisionRecord {
  id: string;
  by: string;
  /** Date.now(). */
  at: number;
  /** On world_state.day. */
  day: number;
  note: string | null;
  diff: DirectiveRecord['diff'];
  rumors: { id: string; node: NodeId; text: string }[];
}

export async function writeDecisions(sql: Sql, decisions: readonly DecisionRecord[]): Promise<void> {
  if (decisions.length === 0) return;
  const rows = JSON.stringify(decisions);
  // Unconditional: status and revision were checked before anything was applied, and nobody else gets in between.
  await sql(
    `update dm_directives as t set status = 'APPROVED', decided_by = d.by, decided_at = to_timestamp(d.at / 1000), decided_day = d.day, note = d.note, diff = d.diff, violations = '[]'::jsonb
     from jsonb_to_recordset($1::jsonb) as d(id uuid, by text, at double precision, day double precision, note text, diff jsonb) where t.id = d.id`, [rows]);
  await sql(
    `insert into rumors (id, directive_id, node, text, day, at)
     select r.id, (select id from dm_directives t where t.id = d.id), r.node, r.text, d.day, to_timestamp(d.at / 1000)
     from jsonb_to_recordset($1::jsonb) as d(id uuid, at double precision, day double precision, rumors jsonb), jsonb_to_recordset(d.rumors) as r(id uuid, node text, text text) on conflict (id) do nothing`, [rows]);
}

export interface SnapshotRow { id: string; since: Date; snapshot: WorldTelemetrySnapshot }
export interface Page { limit: number; /** Only what is older than this. */ before?: string | undefined }

export interface DirectiveRows {
  addSnapshot(row: SnapshotRow): Promise<void>;
  latestSnapshot(): Promise<{ id: string; snapshot: WorldTelemetrySnapshot } | null>;
  /** Whatever was waiting until now is replaced by it. */
  propose(d: DirectiveRecord, audit: AuditRecord): Promise<void>;
  /** The next revision. The caller has checked that it is pending. */
  revise(d: DirectiveRecord, audit: AuditRecord): Promise<void>;
  /** For every end but an approval. */
  close(d: DirectiveRecord, day: number, audit: AuditRecord): Promise<void>;
  get(id: string): Promise<DirectiveRecord | null>;
  list(page: Page & { status?: DirectiveStatus | undefined }): Promise<DirectiveRecord[]>;
  /** For the clock: when the last proposal was made, on world_state.day. */
  lastDay(): Promise<number | null>;
  pending(): Promise<number>;
  audits(page: Page): Promise<AuditRecord[]>;
}

const COLUMNS = `id, created_at as "createdAt", day as "gameDay", provider, model, trigger, status, revision, directive, original, trimmed, violations, diff,
  snapshot_id as "snapshotId", decided_by as "decidedBy", decided_at as "decidedAt", note`;
type Row = Omit<DirectiveRecord, 'createdAt' | 'decidedAt'> & { createdAt: Date; decidedAt: Date | null };
const fromRow = (r: Row): DirectiveRecord => ({ ...r, createdAt: r.createdAt.toISOString(), decidedAt: r.decidedAt?.toISOString() ?? null });
const json = JSON.stringify;

export function createDirectiveRows(db: Database): DirectiveRows {
  return {
    async addSnapshot({ id, since, snapshot: s }) {
      await db.query(`insert into telemetry_snapshots (id, taken_at, since, day, active_24h, wipe_rate, active_sieges, snapshot) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, s.takenAt, since.toISOString(), s.gameDay, s.population.active24h, s.combat.wipeRate, s.sieges.active.length, json(s)]);
    },
    async latestSnapshot() {
      return (await db.query<{ id: string; snapshot: WorldTelemetrySnapshot }>('select id, snapshot from telemetry_snapshots order by taken_at desc limit 1')).rows[0] ?? null;
    },
    propose: (d, audit) => db.tx(async (sql) => {
      await sql(`update dm_directives set status = 'SUPERSEDED', decided_by = 'system', decided_at = $1, decided_day = $2, note = 'A newer proposal took its place.' where status = 'PENDING_APPROVAL'`, [d.createdAt, d.gameDay]);
      await sql(`insert into dm_directives (id, created_at, day, provider, model, trigger, status, revision, directive, original, trimmed, violations, diff, snapshot_id)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [d.id, d.createdAt, d.gameDay, d.provider, d.model, d.trigger, d.status, d.revision, json(d.directive), json(d.original), json(d.trimmed), json(d.violations), json(d.diff), d.snapshotId]);
      await writeAudits(sql, [audit]);
    }),
    revise: (d, audit) => db.tx(async (sql) => {
      await sql('update dm_directives set revision = $2, directive = $3, violations = $4, diff = $5 where id = $1', [d.id, d.revision, json(d.directive), json(d.violations), json(d.diff)]);
      await writeAudits(sql, [audit]);
    }),
    close: (d, day, audit) => db.tx(async (sql) => {
      await sql('update dm_directives set status = $2, violations = $3, diff = $4, decided_by = $5, decided_at = $6, decided_day = $7, note = $8 where id = $1', [d.id, d.status, json(d.violations), json(d.diff), d.decidedBy, d.decidedAt, day, d.note]);
      await writeAudits(sql, [audit]);
    }),
    async get(id) {
      const r = (await db.query<Row>(`select ${COLUMNS} from dm_directives where id = $1`, [id])).rows[0];
      return r ? fromRow(r) : null;
    },
    async list({ status, limit, before }) {
      // With ties: two of the same millisecond must not be torn apart by the end of a page.
      const { rows } = await db.query<Row>(`select ${COLUMNS} from dm_directives where ($1::text is null or status = $1) and ($2::timestamptz is null or created_at < $2) order by created_at desc fetch first $3 rows with ties`, [status ?? null, before ?? null, limit]);
      return rows.map(fromRow);
    },
    lastDay: async () => (await db.query<{ day: number | null }>('select max(day) as day from dm_directives')).rows[0]!.day,
    pending: async () => (await db.query<{ n: number }>(`select count(*)::int as n from dm_directives where status = 'PENDING_APPROVAL'`)).rows[0]!.n,
    async audits({ limit, before }) {
      const { rows } = await db.query<Omit<AuditRecord, 'at'> & { at: Date }>(`select id, at, actor, address, action, target, request, ok, before, after, message from admin_audit
        where $1::timestamptz is null or at < $1 order by at desc fetch first $2 rows with ties`, [before ?? null, limit]);
      return rows.map((a) => ({ ...a, at: a.at.getTime() }));
    },
  };
}
