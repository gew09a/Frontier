import { FEEDBACK_DAY, FEEDBACK_FEW, FEEDBACK_FEW_MINUTES, type ClassId, type Feedback, type FeedbackContext, type FeedbackKind, type FeedbackRecord, type FeedbackState } from '@frontier/shared';
import { ApiError } from '../http/errors.ts';
import type { Database } from './database.ts';
import type { Page } from './directives.ts';

export interface NewFeedback {
  accountId: string; characterId: string | null;
  kind: FeedbackKind; text: string;
  name: string | null; level: number | null; class: ClassId | null; where: string | null; context: FeedbackContext | null;
}
export interface FeedbackRows {
  /** Refuses whoever has written a lot already. When it returns, it is stored. */
  add(f: NewFeedback): Promise<Feedback>;
  /** Newest first. */
  list(page: Page): Promise<FeedbackRecord[]>;
  /** False when there is no such feedback. */
  setState(id: string, state: FeedbackState): Promise<boolean>;
}

type Row = Omit<FeedbackRecord, 'at'> & { at: Date };
const COLUMNS = 'id, at, kind, name, level, class_id as "class", place as "where", text, context, state';
const fromRow = (r: Row): FeedbackRecord => ({ ...r, at: r.at.toISOString() });

export function createFeedbackRows(db: Database): FeedbackRows {
  return {
    add: (f) => db.tx(async (sql) => {
      // The account row is the queue: two at once cannot both be the last one allowed. Counted in the table, so that a new start of the server forgives nothing.
      await sql('select 1 from accounts where id = $1 for update', [f.accountId]);
      const { rows: [had] } = await sql<{ few: number; day: number; fewWait: number | null; dayWait: number | null }>(
        `select count(*) filter (where at > now() - $2 * interval '1 minute')::int as few, count(*)::int as day,
           ceil(extract(epoch from min(at) filter (where at > now() - $2 * interval '1 minute') + $2 * interval '1 minute' - now()))::int as "fewWait",
           ceil(extract(epoch from min(at) + interval '1 day' - now()))::int as "dayWait"
         from feedback where account_id = $1 and at > now() - interval '1 day'`, [f.accountId, FEEDBACK_FEW_MINUTES]);
      if (had!.day >= FEEDBACK_DAY) throw new ApiError('rate_limited', `You have written ${FEEDBACK_DAY} times today, and all of it has arrived. Please keep this one until tomorrow.`, Math.max(1, had!.dayWait!));
      if (had!.few >= FEEDBACK_FEW) {
        const minutes = Math.max(1, Math.ceil(had!.fewWait! / 60));
        throw new ApiError('rate_limited', `You have written ${FEEDBACK_FEW} times in the last ${FEEDBACK_FEW_MINUTES} minutes, and all of it has arrived. Please send this one in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`, Math.max(1, had!.fewWait!));
      }
      const { rows: [made] } = await sql<Row>(
        `insert into feedback (account_id, character_id, kind, name, level, class_id, place, text, context) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning ${COLUMNS}`,
        [f.accountId, f.characterId, f.kind, f.name, f.level, f.class, f.where, f.text, f.context === null ? null : JSON.stringify(f.context)]);
      return fromRow(made!);
    }),
    async list({ limit, before }) {
      return (await db.query<Row>(`select ${COLUMNS} from feedback where $1::timestamptz is null or at < $1 order by at desc fetch first $2 rows with ties`, [before ?? null, limit])).rows.map(fromRow);
    },
    async setState(id, state) { return (await db.query('update feedback set state = $2 where id = $1', [id, state])).count === 1; },
  };
}
