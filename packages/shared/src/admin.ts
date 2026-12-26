import type { DirectiveStatus, DMDirective, Violation, WorldTelemetrySnapshot } from './dm.ts';
import type { NodeId } from './data/nodes.ts';
import type { Rarity } from './items/types.ts';
import type { WireModifier, WireNode, WireSiege } from './protocol.ts';

/** JSON contract between the GM dashboard and /api/admin/*. Every call needs `Authorization: Bearer <ADMIN_TOKEN>`. */

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

/** One concrete change approving a directive would make, computed by applying it to a copy of the live world. */
export interface DiffEntry {
  /** e.g. "nodes.ashen_ford.stronghold" */
  path: string;
  from: Json;
  to: Json;
  /** Plain English: "Ashen Ford: Wilderness becomes an AI Outpost". */
  text: string;
  /** Index of the action that causes it. */
  action: number;
}

export interface DirectiveRecord {
  id: string;
  createdAt: string;
  gameDay: number;
  provider: 'mock' | 'openai';
  model: string | null;
  trigger: 'manual' | 'schedule';
  status: DirectiveStatus;
  /** Bumped by every edit. Approve/edit/reject must quote the revision they were looking at. */
  revision: number;
  directive: DMDirective;
  /** What the provider actually returned, before guardrails trimmed it and before human edits. */
  original: DMDirective;
  /** Actions the guardrails removed when it was proposed. */
  trimmed: Violation[];
  /** Problems against the world as it is NOW. Non-empty blocks approval. Recomputed on every read while pending. */
  violations: Violation[];
  diff: DiffEntry[];
  snapshotId: string;
  decidedBy: string | null;
  decidedAt: string | null;
  note: string | null;
}

export interface DmStatus {
  providers: { id: 'mock' | 'openai'; available: boolean; model: string | null; reason: string | null }[];
  defaultProvider: 'mock' | 'openai';
  schedule: { enabled: boolean; everyDays: number; nextAtDay: number | null; nextAt: string | null };
  running: boolean;
  lastError: { at: string; message: string } | null;
  pending: number;
}

export interface AdminOverview {
  serverTime: string;
  day: number;
  daysPerRealHour: number;
  online: { id: number; name: string; classId: string; level: number; node: NodeId | null }[];
  tick: { mean: number; p95: number };
  nodes: WireNode[];
  sieges: WireSiege[];
  modifiers: WireModifier[];
  db: boolean;
}

export interface AuditEntry { id: string; at: string; actor: string; action: string; target: string | null; before: Json; after: Json }

/** What one of two players gave in a trade. */
export interface TradedHalf {
  character: string; name: string; level: number;
  items: { uid: string; name: string; rarity: Rarity; ilvl: number }[]; goods: Record<string, number>; coins: number;
  /** All of it, in copper, as a merchant would pay. */
  worth: number;
}
/** Who gave what to whom, and when. */
export interface TradeRecord { id: string; at: string; zone: string; a: TradedHalf; b: TradedHalf; /** Both characters belong to one account. */ own: boolean }

/**
 * GET    /api/admin/overview                          -> AdminOverview
 * GET    /api/admin/dm/status                         -> DmStatus
 * POST   /api/admin/dm/run {provider?}                -> 201 DirectiveRecord (PENDING_APPROVAL); 409 'busy'; 502 'provider_failed'
 * GET    /api/admin/directives?status=&limit=&before= -> { directives: DirectiveRecord[] }
 * GET    /api/admin/directives/:id                    -> DirectiveRecord
 * PUT    /api/admin/directives/:id {revision, directive} -> DirectiveRecord; 409 'stale'; 422 'invalid' {issues}
 * POST   /api/admin/directives/:id/preview {directive}   -> { violations, diff } without saving
 * POST   /api/admin/directives/:id/approve {revision, note?} -> DirectiveRecord (APPROVED, applied); 409 'stale' | 'not_pending'; 422 'violations'
 * POST   /api/admin/directives/:id/reject {revision, reason} -> DirectiveRecord
 * GET    /api/admin/telemetry/latest                  -> { id, snapshot: WorldTelemetrySnapshot }
 * GET    /api/admin/audit?limit=&before=              -> { entries: AuditEntry[] }
 * GET    /api/admin/trades?limit=&before=             -> { trades: TradeRecord[] }
 * plus the M5 siege and clock controls.
 */
export type { WorldTelemetrySnapshot };
