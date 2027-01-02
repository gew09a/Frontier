import { AT_HOME, AURAS, type Service, type TaleAnswer, type TaleOffer } from '@frontier/shared';
import type { TaleStatus } from './tales.ts';

/**
 * How a conversation goes, without the window it goes on in. In the hall somebody says hello and has
 * a list: their tales first, then what else they are there for. Behind a tale lies its page.
 */
export type TalkRow = { readonly t: 'tale'; readonly id: string; readonly status: TaleStatus } | { readonly t: 'service'; readonly what: Service } | /** Something to say to what they have just said. */ { readonly t: 'answer'; readonly tale: string; readonly goal: number; readonly say: string };

const ORDER: readonly TaleStatus[] = ['ready', 'available', 'active', 'full', 'past', 'level', 'resting'];
/** Most urgent first; otherwise in the order they were told. */
export function talkRows(offers: readonly { offer: TaleOffer; status: TaleStatus | null }[], services: readonly Service[], answers: readonly TaleAnswer[] = []): TalkRow[] {
  const tales = offers.flatMap(({ offer, status }): Extract<TalkRow, { t: 'tale' }>[] => (status ? [{ t: 'tale', id: offer.id, status }] : []));
  // In the second world a counter comes first: whoever wants to buy or sell should not have to look for it below six quests.
  const counter = (what: Service): boolean => !AT_HOME && (what === 'trade' || what === 'bank'), row = (what: Service): TalkRow => ({ t: 'service', what });
  return [...answers.map((a): TalkRow => ({ t: 'answer', ...a })), ...services.filter(counter).map(row), ...tales.map((r, i) => ({ r, i })).sort((a, b) => ORDER.indexOf(a.r.status) - ORDER.indexOf(b.r.status) || a.i - b.i).map(({ r }) => r), ...services.filter((s) => !counter(s)).map(row)];
}

/** Beside the button, as long as it is so: a line that flashes by is not read by somebody who is looking at the page. The server says the same. */
export const BAG_FULL = 'Your bag is full. Make room for the reward first.';
export const canAct = (s: TaleStatus): boolean => s === 'available' || s === 'ready';
const talesOf = (rows: readonly TalkRow[]) => rows.filter((r) => r.t === 'tale');
const hasService = (rows: readonly TalkRow[]): boolean => rows.some((r) => r.t === 'service');

/** There is a hall worth going back to. Where one tale is all there is, there is none. */
export const hasHall = (rows: readonly TalkRow[]): boolean => rows.length > 1 || hasService(rows) || rows.some((r) => r.t === 'answer');
/** The tale whose page to open at once: when it is all there is to talk about, or when it is what I came for. Null: the hall. */
export function firstPage(rows: readonly TalkRow[]): string | null {
  if (rows.some((r) => r.t === 'answer')) return null;
  const tales = talesOf(rows), done = tales.filter((r) => r.status === 'ready');
  return !hasHall(rows) && tales[0] ? tales[0].id : done.length === 1 ? done[0]!.id : null;
}
/** Which row Enter chooses in the hall: something to say yes to, else what they are there for, else whatever comes first. */
export function favourite(rows: readonly TalkRow[]): number {
  // Nobody decides by leaning on a key.
  if (rows[0]?.t === 'answer') return -1;
  const act = rows.findIndex((r) => r.t === 'tale' && canAct(r.status));
  if (act >= 0) return act;
  return Math.max(0, rows.findIndex((r) => r.t === 'service'));
}
/** After I have accepted or handed in something: the next page, the hall (null), or nothing left to say. Whoever wants to buy something as well says so by asking again. */
export function goOn(rows: readonly TalkRow[]): { page: string | null } | 'bye' {
  const act = talesOf(rows).filter((r) => canAct(r.status));
  if (act.length === 0) return 'bye';
  return { page: act.length === 1 ? act[0]!.id : null };
}

const { xpMult = 1, durationMs } = AURAS.rested!;
/** What the buttons say, and what comes of it. */
export const SERVICE_TEXT: Readonly<Record<Service, { say: string; note: string }>> = {
  trade: AT_HOME ? { say: 'Show me your wares', note: '' } : { say: 'Trade', note: 'Buy things, and sell what you don\'t need' },
  bank: { say: 'Storage', note: 'Leave things here, or take them out again' },
  train: { say: 'Teach me', note: '' },
  rest: { say: 'A room for the night', note: `${Math.round((xpMult - 1) * 100)}% more experience from kills for ${Math.round(durationMs / 60_000)} minutes. Free` },
  craft: { say: 'Let me work here', note: 'What can be made, of what, and to be taught how' },
  lead: { say: 'I am ready. Lead on', note: 'Stay close. They stop when you fall behind' },
  travel: { say: 'Take me down the Dawnhold Road', note: 'Out of the vale, into Hollowdown' },
  delve: { say: 'Drop me at the way down that suits me', note: 'A shortcut for trying things out. Only on servers that take commands' },
};

/** What Enter does with something finished: whoever is given a better thing than what he wears puts it on in the same breath. Plain handing in stays beside it. */
export const handInWords = (errand: boolean, better: boolean): { main: string; wears: boolean; plain: string | null } => (better ? { main: 'Hand it in and put it on', wears: true, plain: 'Hand it in' } : { main: errand ? 'I came as asked' : 'Hand it in', wears: false, plain: null });
export const paragraphs = (text: string): string[] => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
