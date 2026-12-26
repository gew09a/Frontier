import { z } from 'zod';
import { FEEDBACK_KINDS, FEEDBACK_MAX, FEEDBACK_MIN, FEEDBACK_STATES, plainText, type FeedbackRequest } from '../feedback.ts';

const TOO_LONG = `That is too long: at most ${FEEDBACK_MAX} characters.`;
/** Nothing here is free text: what the client says about itself are names and numbers of its own making. */
const word = (max: number) => z.string().max(max).regex(/^[\w .:+-]*$/);
const pixels = z.number().int().min(0).max(20_000), ms = z.number().min(0).max(60_000);

export const feedbackSchema: z.ZodType<FeedbackRequest> = z.strictObject({
  kind: z.enum(FEEDBACK_KINDS, 'Say first what it is about.'),
  // Cleaned before it is measured: a thousand blanks are not a text.
  text: z.string('Write a few words first.').max(FEEDBACK_MAX * 4, TOO_LONG).transform(plainText).pipe(z.string().min(FEEDBACK_MIN, 'Write a few words first.').max(FEEDBACK_MAX, TOO_LONG)),
  about: z.strictObject({
    character: z.uuid(), quest: z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i).nullable(), version: word(40), browser: word(40),
    width: pixels, height: pixels, quality: word(20), style: word(20), frame: z.strictObject({ mean: ms, worst: ms }).nullable(),
  }).nullable(),
});
export const feedbackIdSchema = z.uuid();
export const adminFeedbackStateSchema = z.strictObject({ state: z.enum(FEEDBACK_STATES) });
