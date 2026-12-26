import type { ClassId } from './data/types.ts';
import type { ZoneId } from './zones.ts';

/**
 * What players tell the developer. It is text to be read by a person, and nothing in the game, on the server or on the desk does
 * anything because of what it says.
 */
export const FEEDBACK_KINDS = ['broken', 'wrong', 'idea', 'like'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export const FEEDBACK_NAMES: Readonly<Record<FeedbackKind, string>> = { broken: 'Something is broken', wrong: 'Something feels wrong', idea: 'An idea', like: 'I like this' };
/** A note for whoever reads them. Nothing else looks at it. */
export const FEEDBACK_STATES = ['new', 'seen', 'planned', 'done', 'no'] as const;
export type FeedbackState = (typeof FEEDBACK_STATES)[number];

export const FEEDBACK_MIN = 3, FEEDBACK_MAX = 1000;
/** For one account: at most so many in so many minutes, and so many in a day. */
export const FEEDBACK_FEW = 5, FEEDBACK_FEW_MINUTES = 10, FEEDBACK_DAY = 30;

/** Milliseconds from one picture to the next, over the last minute: the mean, and the longest. */
export interface FrameTimes { mean: number; worst: number }

/** What the client adds when its player lets it. Who and where that is, the server looks up by itself. */
export interface FeedbackAbout {
  character: string;
  /** Id of the quest the arrow follows. */
  quest: string | null;
  version: string; browser: string;
  /** Window in CSS pixels. */
  width: number; height: number;
  quality: string;
  /** `classic` or `rich`. */
  style: string;
  frame: FrameTimes | null;
}
export interface FeedbackRequest { kind: FeedbackKind; text: string; /** Null: only the words. */ about: FeedbackAbout | null }

/** Where somebody stands, and how long a message takes to them and back. */
export interface FeedbackPlace { zone: ZoneId; region: string | null; place: string | null; x: number; z: number; ping: number }
export type FeedbackContext = Omit<FeedbackAbout, 'character'> & Partial<FeedbackPlace>;
/** One feedback as it is kept. Whose account it was stays in the database. */
export interface Feedback {
  id: string; at: string; kind: FeedbackKind;
  /** All null when only the words were sent. */
  name: string | null; level: number | null; class: ClassId | null; where: string | null;
  text: string; context: FeedbackContext | null;
}
export interface FeedbackRecord extends Feedback { state: FeedbackState }

/**
 * Characters nobody sees, or that turn a line round: control characters, marks of direction, blanks without width, and the tags and
 * selectors in which a second text can be hidden inside the first. What is read has to be what was written.
 */
const UNSEEN = /(?!\n)[\p{Cc}\u00ad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb\u{e0000}-\u{e0fff}]/gu;
export const plainText = (raw: string): string => raw.replace(/\p{Cs}/gu, '\ufffd').replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n').replace(/\t/g, ' ').replace(UNSEEN, '').replace(/\n{4,}/g, '\n\n\n').trim();

export const FEEDBACK_MARK = '[feedback] ';
const escaped = (s: string): string => { let out = ''; for (let i = 0; i < s.length; i++) out += `\\u${s.charCodeAt(i).toString(16).padStart(4, '0')}`; return out; };
/**
 * One feedback as one line of a log. Whatever could end the line, start another one or play with a terminal is written as an escape,
 * and so is the bracket the mark begins with: the mark stands once in a line, at its very beginning, whatever somebody has written.
 */
export function feedbackLine({ id, at, kind, name, level, class: cls, where, text, context }: Feedback): string {
  return FEEDBACK_MARK + JSON.stringify({ id, at, kind, name, level, class: cls, where, text, context }).replace(/[[\p{C}\p{Zl}\p{Zp}]/gu, escaped);
}
