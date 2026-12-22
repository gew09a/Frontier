import type { DMDirective, WorldTelemetrySnapshot } from '@frontier/shared/dm';

/** Something that can play the dungeon master. It sees one snapshot and returns one proposal; it has no way to touch the world. */
export interface DmProvider {
  readonly id: 'mock' | 'openai';
  readonly model: string | null;
  /** Null: ready. Otherwise what is missing, in a sentence for the game master. */
  readonly unavailable: string | null;
  /** The answer has passed dmDirectiveSchema, but not the guardrails. Throws ProviderError. */
  propose(snapshot: WorldTelemetrySnapshot, o: { snapshotId: string; signal: AbortSignal }): Promise<DMDirective>;
}

/** The message is for the game master, and goes to the log and the browser: no keys, no bodies. */
export class ProviderError extends Error {}
