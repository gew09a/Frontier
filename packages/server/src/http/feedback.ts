import type { IncomingMessage } from 'node:http';
import { feedbackLine } from '@frontier/shared';
import { feedbackSchema } from '@frontier/shared/validation';
import type { Identity } from '../auth/accounts.ts';
import type { Persistence } from '../db/persistence.ts';
import { MAX_FEEDBACK_BYTES, readBody } from '../net/validate.ts';
import type { Whereabouts } from '../world/whereabouts.ts';
import { ApiError } from './errors.ts';
import type { RouteContext } from './router.ts';

export interface FeedbackOptions {
  whereabouts(characterId: string): Whereabouts | null;
  /** The log: exactly one line for each. */
  told(line: string): void;
}

/**
 * Something for the developer to read. It is checked, stored, and written into the log once, and there it ends: nothing on this
 * server looks at what it says. Who and where the player is comes from our own books, never from the request.
 */
export function feedbackHandler(signedIn: (req: IncomingMessage, p: Persistence) => Promise<Identity>, o: FeedbackOptions) {
  return async ({ req, res }: RouteContext, p: Persistence): Promise<void> => {
    const { accountId } = await signedIn(req, p);
    const { kind, text, about } = await readBody(req, feedbackSchema, {}, MAX_FEEDBACK_BYTES);
    const who = about ? await p.characters.find(accountId, about.character) : null;
    if (about && !who) throw new ApiError('not_found', 'That character does not exist.');
    const now = who ? o.whereabouts(who.id) : null;
    let context = null;
    if (about) { const { character: _, ...told } = about; context = { ...told, ...now?.at }; }
    const kept = await p.feedback.add({ accountId, characterId: who?.id ?? null, kind, text, name: who?.name ?? null, level: now?.level ?? null, class: now?.classId ?? null, where: now?.where ?? null, context });
    o.told(feedbackLine(kept));
    res.writeHead(204).end();
  };
}
