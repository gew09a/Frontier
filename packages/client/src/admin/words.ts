import { NODE_IDS, NODES, STRONGHOLD_NAMES, TIER_NAMES, type NodeId } from '@frontier/shared';
import type { DiffEntry, DirectiveRecord, Json } from '@frontier/shared/admin';
import type { DirectiveStatus, DMDirective, Violation } from '@frontier/shared/dm';
import { placeOf, sayAction } from './actions.ts';

/** Plain words for records, changes and times. Pure, so a tired game master's 20 seconds can be tested. */
export const placeName = (id: NodeId | null): string => (id ? NODES[id].name : 'Everywhere');

export const TENSION_TEXT: Readonly<Record<DMDirective['tension'], { label: string; text: string }>> = {
  breather: { label: 'Breather', text: 'Gives players a rest' }, rising: { label: 'Rising', text: 'Builds pressure' },
  climax: { label: 'Climax', text: 'Brings things to a head' }, aftermath: { label: 'Aftermath', text: 'Lets things settle' },
};
export const STATUS_TEXT: Readonly<Record<DirectiveStatus, string>> = { PENDING_APPROVAL: 'Waiting', APPROVED: 'Approved', REJECTED: 'Rejected', SUPERSEDED: 'Replaced', FAILED: 'Failed' };

export function ago(iso: string | null, now: number): string {
  if (!iso) return '';
  const s = Math.round((now - Date.parse(iso)) / 1000);
  if (Number.isNaN(s)) return iso;
  if (s < 45) return 'just now';
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 36 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}
export function clockTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Who asked whom, in one line. */
export function origin(r: DirectiveRecord): string {
  const who = r.provider === 'mock' ? 'the scripted DM' : `the AI DM${r.model ? ` (${r.model})` : ''}`;
  return `Proposed by ${who}, ${r.trigger === 'manual' ? 'because someone asked' : 'on schedule'}, on day ${Math.floor(r.gameDay) + 1}`;
}

// ── What would change ───────────────────────────────────────────────────────────

const isNode = (s: string | undefined): s is NodeId => s !== undefined && (NODE_IDS as readonly string[]).includes(s);
/** The place a change belongs to: named in its path, or else where its action happens. */
export function whereIs(e: DiffEntry, d: DMDirective): NodeId | null {
  const named = e.path.split(/[.:]/).filter(isNode);
  // A patrol belongs to where it arrives.
  return (named.length > 1 ? placeOf(d.actions[e.action]) : named[0]) ?? placeOf(d.actions[e.action]);
}

export interface PlaceGroup { place: NodeId | null; changes: DiffEntry[] }
/** In the order of the directive, everything about one place together. */
export function byPlace(diff: readonly DiffEntry[], d: DMDirective): PlaceGroup[] {
  const out: PlaceGroup[] = [];
  for (const e of diff) {
    const place = whereIs(e, d);
    let g = out.find((x) => x.place === place);
    if (!g) out.push(g = { place, changes: [] });
    g.changes.push(e);
  }
  return out;
}

/**
 * What changes, as data: every touched fact once, as it is and as it would be. Two actions may touch
 * the same fact; then the first knows how it was and the last how it ends.
 */
export function stateBeforeAfter(diff: readonly DiffEntry[]): { before: Record<string, Json>; after: Record<string, Json> } {
  const before: Record<string, Json> = {}, after: Record<string, Json> = {};
  for (const e of diff) { if (!Object.hasOwn(before, e.path)) before[e.path] = e.from; after[e.path] = e.to; }
  return { before, after };
}

const OWNER: Readonly<Record<string, string>> = { ai: 'Enemy', player: 'Players', neutral: 'Contested' };
export function valueText(path: string, v: Json): string {
  const key = path.split('.').at(-1);
  if (v === null || v === '') return 'None';
  if (key === 'stronghold' && typeof v === 'number') return STRONGHOLD_NAMES[v] ?? String(v);
  if (key === 'tier' && typeof v === 'number') return TIER_NAMES[v] ?? String(v);
  if (key === 'owner' && typeof v === 'string') return OWNER[v] ?? v;
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number') return String(Math.round(v * 100) / 100);
  if (typeof v === 'string') return isNode(v) ? '' : v;
  // A whole object says less than the sentence beside it.
  return '';
}
/** Under the heading "Ashen Ford" nobody needs to read "Ashen Ford:" again. */
export function changeText(e: DiffEntry, place: NodeId | null): string {
  const name = place && NODES[place].name;
  const t = name && e.text.startsWith(`${name}: `) ? e.text.slice(name.length + 2) : e.text;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** What the guardrails took out: the action as the DM wrote it, and every reason. */
export interface Trimmed { text: string; reasons: string[] }
export function trimmedText(r: Pick<DirectiveRecord, 'original' | 'trimmed'>): Trimmed[] {
  const out: Trimmed[] = [];
  for (const v of r.trimmed) {
    // Trimming goes in rounds and each counts anew, so an index alone may point at a neighbour.
    const at = r.original.actions[v.index], a = at?.type === v.action ? at : r.original.actions.find((x) => x.type === v.action);
    const text = a ? sayAction(a) : v.action, old = out.find((o) => o.text === text);
    if (!old) out.push({ text, reasons: [v.message] });
    else if (!old.reasons.includes(v.message)) old.reasons.push(v.message);
  }
  return out;
}

// ── What moved while somebody was reading ───────────────────────────────────────

const fresh = (now: readonly string[], before: readonly string[]): string[] => now.filter((x) => !before.includes(x));
/** Numbers that creep with every tick. That they are a little different now is no news; that they are there at all is. */
const CREEPS = /\.(pressure|growth|xp)$/;
const same = (a: DiffEntry, b: DiffEntry): boolean => a.path === b.path && a.action === b.action && (CREEPS.test(a.path) || a.text === b.text);
const other = (a: readonly DiffEntry[], b: readonly DiffEntry[]): string[] => a.filter((x) => !b.some((y) => same(x, y))).map((x) => x.text);
/** Differences between two versions of a directive, as sentences. */
export function editsBetween(a: DMDirective, b: DMDirective): string[] {
  const out: string[] = [];
  if (a.summary !== b.summary) out.push(`The summary now reads: “${b.summary}”`);
  if (a.tension !== b.tension) out.push(`Tension: ${TENSION_TEXT[a.tension]?.label ?? a.tension} became ${TENSION_TEXT[b.tension]?.label ?? b.tension}`);
  if (a.reasoning !== b.reasoning) out.push('The reasoning was rewritten');
  const was = a.actions.map(sayAction), is = b.actions.map(sayAction);
  for (const x of fresh(was, is)) out.push(`No longer: ${x}`);
  for (const x of fresh(is, was)) out.push(`New: ${x}`);
  if (out.length === 0 && JSON.stringify(a) !== JSON.stringify(b)) out.push('Details or the order of the actions changed');
  return out;
}

export interface Moved { title: string; lines: string[] }
/** Null when nothing a decision rests on has changed. */
export function whatMoved(seen: DirectiveRecord, now: DirectiveRecord): Moved | null {
  if (now.status !== 'PENDING_APPROVAL') return { title: `This is no longer open: ${STATUS_TEXT[now.status].toLowerCase()}${now.decidedBy ? ` by ${now.decidedBy}` : ''}`, lines: now.note ? [now.note] : [] };
  if (now.revision !== seen.revision) return { title: `Someone changed this while you were reading (version ${seen.revision} is now ${now.revision})`, lines: editsBetween(seen.directive, now.directive) };
  const lines = [
    ...fresh(now.violations.map((v) => v.message), seen.violations.map((v) => v.message)).map((x) => `Now blocked: ${x}`),
    ...fresh(seen.violations.map((v) => v.message), now.violations.map((v) => v.message)).map((x) => `No longer a problem: ${x}`),
    ...other(seen.diff, now.diff).map((x) => `No longer: ${x}`),
    ...other(now.diff, seen.diff).map((x) => `Now: ${x}`),
  ];
  return lines.length ? { title: 'The world has moved since you opened this', lines } : null;
}

export const blockedIndexes = (v: readonly Violation[]): Set<number> => new Set(v.map((x) => x.index));
