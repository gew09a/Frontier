import type { AuraDef } from '../data/types.ts';

/**
 * How a fight between people differs from one against enemies. Abilities are made for enemies, which have far more health than a
 * person and mind being stunned far less. One table, to be turned here and nowhere else; measured by tests/bots/proving/duels.ts.
 */
export const PVP = {
  /** What a blow is worth against another person, and what healing is worth while people fight each other. */
  damage: 0.35, healing: 0.45,
  /** Nobody is held longer than this, ms: he cannot do anything; he can hardly walk; he walks slower. */
  most: { helpless: 3000, held: 4000, slowed: 6000 },
  /** The same kind of hold again within so long, counted from the end of the last one, lasts this share of it, and from then on nothing at all. */
  again: { withinMs: 15_000, shares: [1, 0.5, 0.25] },
} as const;

/** What counts as one kind of hold: stuns with stuns, and whatever nails somebody down with the same. Slows only end sooner. */
export type HoldKind = 'helpless' | 'held' | 'slowed';
/** Slower than this is as good as nailed down. */
const HELD = 0.4;
export function holdKind(def: AuraDef): HoldKind | null {
  return !def.harmful ? null : def.stun ? 'helpless' : def.speedMult === undefined || def.speedMult >= 1 ? null : def.speedMult <= HELD ? 'held' : 'slowed';
}

/** How often this kind has been put on somebody, and until when that is remembered. */
export type Memory = Partial<Record<HoldKind, { n: number; until: number }>>;
/** How long this one lasts on a person, ms, and remembers it. 0: it does not take any more. */
export function lastsOn(memory: Memory, def: AuraDef, now: number): number {
  const kind = holdKind(def);
  if (!kind) return def.durationMs;
  const whole = Math.min(def.durationMs, PVP.most[kind]);
  if (kind === 'slowed') return whole;
  const old = memory[kind], n = old && old.until > now ? old.n : 0, ms = Math.round(whole * (PVP.again.shares[n] ?? 0));
  // What did not take does not count either, or whoever goes on trying would keep him safe for ever.
  if (ms > 0) memory[kind] = { n: n + 1, until: now + ms + PVP.again.withinMs };
  return ms;
}
