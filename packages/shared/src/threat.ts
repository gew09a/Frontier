/** Aggro rules. Pure state machine: no clocks, no entities — time is passed in. */

export const THREAT_PER_HEAL = 0.5;
/** A challenger must beat the current target by this much to pull (stops ping-pong). */
export const PULL_MELEE = 1.1;
export const PULL_RANGED = 1.3;

export interface ThreatTable {
  entries: Map<number, number>;
  target: number | null;
  /** Taunt: target is locked until this time. */
  forcedUntil: number;
}

export function createThreatTable(): ThreatTable {
  return { entries: new Map(), target: null, forcedUntil: 0 };
}

export function addThreat(t: ThreatTable, id: number, amount: number): void {
  t.entries.set(id, (t.entries.get(id) ?? 0) + Math.max(0, amount));
}

export function topThreat(t: ThreatTable): { id: number; amount: number } | null {
  let best: { id: number; amount: number } | null = null;
  for (const [id, amount] of t.entries) if (!best || amount > best.amount) best = { id, amount };
  return best;
}

/** Taunt: match the leader's threat (so it sticks afterwards) and force the target for `ms`. */
export function taunt(t: ThreatTable, id: number, now: number, ms: number): void {
  const top = topThreat(t);
  t.entries.set(id, Math.max(t.entries.get(id) ?? 0, top?.amount ?? 0, 1));
  t.target = id;
  t.forcedUntil = now + ms;
}

export function removeThreat(t: ThreatTable, id: number): void {
  t.entries.delete(id);
  if (t.target === id) { t.target = null; t.forcedUntil = 0; }
}

export function clearThreat(t: ThreatTable): void {
  t.entries.clear();
  t.target = null;
  t.forcedUntil = 0;
}

/** Decide who this enemy should be on. `isMelee` tells whether a challenger is in melee range. */
export function selectTarget(t: ThreatTable, now: number, isValid: (id: number) => boolean, isMelee: (id: number) => boolean): number | null {
  for (const id of [...t.entries.keys()]) if (!isValid(id)) removeThreat(t, id);
  if (t.entries.size === 0) { t.target = null; return null; }
  if (t.target !== null && now < t.forcedUntil) return t.target;
  const current = t.target !== null ? t.entries.get(t.target) : undefined;
  if (current === undefined) { t.target = topThreat(t)!.id; return t.target; }
  let best = t.target!, bestAmount = current;
  for (const [id, amount] of t.entries) {
    if (id === t.target) continue;
    if (amount > current * (isMelee(id) ? PULL_MELEE : PULL_RANGED) && amount > bestAmount) { best = id; bestAmount = amount; }
  }
  t.target = best;
  return best;
}

/** 100 = this player is about to pull; >= 100 while not the target means it is imminent. */
export function threatPercent(t: ThreatTable, id: number): number {
  const mine = t.entries.get(id) ?? 0;
  if (t.target === null) return 0;
  if (t.target === id) return 100;
  const cur = t.entries.get(t.target) ?? 0;
  return cur <= 0 ? 0 : Math.min(130, Math.round((mine / cur) * 100));
}
