import type { FeedbackRecord, FeedbackState, NodeId, SiegeOutcome } from '@frontier/shared';
import type { AdminOverview, AuditEntry, DiffEntry, DirectiveRecord, DmStatus, TradeRecord } from '@frontier/shared/admin';
import type { DirectiveStatus, DMDirective, Violation, WorldTelemetrySnapshot } from '@frontier/shared/dm';
import type { CouncilView, Order } from '@frontier/shared/frontline';
import type { Path } from './jsonText.ts';

export interface Issue { path: Path; message: string }

/** Every way a request can go wrong, as one thing with a code to decide by and a sentence to show. */
export class ApiFailure extends Error {
  /** 0: there was no answer at all. */
  readonly status: number;
  readonly code: string;
  readonly issues: readonly Issue[];
  readonly violations: readonly Violation[];
  /** With 'stale' and 'not_pending': how it stands now. */
  readonly record: DirectiveRecord | null;
  constructor(status: number, code: string, message: string, more: { issues?: Issue[]; violations?: Violation[]; record?: DirectiveRecord } = {}) {
    super(message);
    this.status = status; this.code = code; this.issues = more.issues ?? []; this.violations = more.violations ?? []; this.record = more.record ?? null;
  }
}
export const failure = (err: unknown): ApiFailure => (err instanceof ApiFailure ? err : new ApiFailure(0, 'broken', err instanceof Error ? err.message : String(err)));

export interface Checked { violations: Violation[]; diff: DiffEntry[] }
export interface AdminApi {
  overview(): Promise<AdminOverview>;
  status(): Promise<DmStatus>;
  run(provider: 'mock' | 'openai'): Promise<DirectiveRecord>;
  list(q: { status?: DirectiveStatus; limit?: number; before?: string }): Promise<DirectiveRecord[]>;
  get(id: string): Promise<DirectiveRecord>;
  save(id: string, revision: number, directive: DMDirective): Promise<DirectiveRecord>;
  preview(id: string, directive: unknown, signal: AbortSignal): Promise<Checked>;
  approve(id: string, revision: number, note: string): Promise<DirectiveRecord>;
  reject(id: string, revision: number, reason: string): Promise<DirectiveRecord>;
  telemetry(): Promise<{ id: string; snapshot: WorldTelemetrySnapshot }>;
  audit(q: { limit?: number; before?: string }): Promise<AuditEntry[]>;
  feedback(q: { limit?: number; before?: string }): Promise<FeedbackRecord[]>;
  feedbackState(id: string, state: FeedbackState): Promise<unknown>;
  trades(q: { limit?: number; before?: string }): Promise<TradeRecord[]>;
  declareSiege(node: NodeId, intensity: number): Promise<unknown>;
  setSiege(id: string, change: { meter?: number; day?: number }): Promise<unknown>;
  endSiege(id: string, outcome: SiegeOutcome): Promise<unknown>;
  clock(change: { scale?: number | null; advanceDays?: number }): Promise<unknown>;
  /** The game master of the second world, and what one says to him. */
  front(): Promise<CouncilView>;
  frontAsk(ask: FrontAsk): Promise<CouncilView & { id: string | null }>;
}
export type FrontAsk = { do: 'propose'; order: Order | null; why?: string } | { do: 'edit'; id: string; order: Order } | { do: 'yes'; id: string; order: Order; note?: string } | { do: 'no'; id: string; note?: string };

/** `refused` is told when the token turns out to be worthless, whichever request finds out. */
export function createApi(token: string, refused: () => void): AdminApi {
  const call = async <T>(method: 'GET' | 'POST' | 'PUT', path: string, body?: unknown, signal?: AbortSignal): Promise<T> => {
    let res: Response, data: unknown;
    try {
      res = await fetch(`/api/admin${path}`, {
        method, signal: signal ?? null, cache: 'no-store',
        headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      data = await res.json().catch(() => null);
    } catch (err) {
      if (signal?.aborted) throw err;
      throw new ApiFailure(0, 'offline', 'The server does not answer.');
    }
    if (res.ok) return data as T;
    const e = (data as { error?: { code?: string; message?: string; issues?: Issue[]; violations?: Violation[]; record?: DirectiveRecord } } | null)?.error ?? {};
    if (res.status === 401) refused();
    throw new ApiFailure(res.status, e.code ?? 'unknown', e.message ?? `The server answered with an error (${res.status}).`, e);
  };
  const query = (q: Record<string, string | number | undefined>): string => {
    const s = new URLSearchParams(Object.entries(q).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]]))).toString();
    return s && `?${s}`;
  };
  const one = (id: string): string => `/directives/${encodeURIComponent(id)}`;
  return {
    overview: () => call('GET', '/overview'),
    status: () => call('GET', '/dm/status'),
    run: (provider) => call('POST', '/dm/run', { provider }),
    list: async (q) => (await call<{ directives: DirectiveRecord[] }>('GET', `/directives${query(q)}`)).directives,
    get: (id) => call('GET', one(id)),
    save: (id, revision, directive) => call('PUT', one(id), { revision, directive }),
    preview: (id, directive, signal) => call('POST', `${one(id)}/preview`, { directive }, signal),
    approve: (id, revision, note) => call('POST', `${one(id)}/approve`, { revision, ...(note ? { note } : {}) }),
    reject: (id, revision, reason) => call('POST', `${one(id)}/reject`, { revision, reason }),
    telemetry: () => call('GET', '/telemetry/latest'),
    audit: async (q) => (await call<{ entries: AuditEntry[] }>('GET', `/audit${query(q)}`)).entries,
    feedback: async (q) => (await call<{ feedback: FeedbackRecord[] }>('GET', `/feedback${query(q)}`)).feedback,
    feedbackState: (id, state) => call('POST', `/feedback/${encodeURIComponent(id)}/state`, { state }),
    trades: async (q) => (await call<{ trades: TradeRecord[] }>('GET', `/trades${query(q)}`)).trades,
    declareSiege: (node, intensity) => call('POST', '/siege', { node, intensity }),
    setSiege: (id, change) => call('POST', `/siege/${encodeURIComponent(id)}/set`, change),
    endSiege: (id, outcome) => call('POST', `/siege/${encodeURIComponent(id)}/end`, { outcome }),
    clock: (change) => call('POST', '/clock', change),
    front: () => call('GET', '/front'),
    frontAsk: (ask) => call('POST', '/front', ask),
  };
}
