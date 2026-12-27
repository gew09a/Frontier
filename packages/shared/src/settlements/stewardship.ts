import { hypot } from '../exact.ts';
import { BUILDINGS, type BuildingDef, type BuildingId } from './buildings.ts';
import { DAY_MS, isOpen } from './growth.ts';
import { FOUNDER_DAYS } from './founding.ts';
import { TOP_STEP, TRACKS, policyRoom, stepsTaken, studyCost, type Track } from './policies.ts';
import { planWithin as whereWithin, type TownPlan as OldPlan } from './before/plan.ts';
import { isLotName, isPlanned, lotsKept, planOf, type LotKind, type PlanSeat } from './plan.ts';
import { STAGES, stageDef } from './stages.ts';
import type { BuiltState, Lay, SettlementState } from './types.ts';

/** Running a place: who may, what comes in, what goes out, and what is built. Pure: every answer is a new state or a reason. */

/** Points somebody has to have earned in a place before it will have them. */
export const CLAIM_STANDING = 150;
/** And before they can speak for it at all: give, vote with their feet, be made a helper. */
export const HELPER_STANDING = 40;
export const MOST_HELPERS = 2;
export const TOP_TAX = 20;
/** A steward who has not been seen for so long has left, whatever they meant to do. */
export const ABSENT_DAYS = 30, WARN_ABSENT_DAYS = 21;
/** Unpaid for so many days: doors close. And after so many, somebody else had better do it. */
export const SHUT_DAYS = 3, LOSE_DAYS = 8;
/** One point of standing for so much copper given, and no more than so many points a day. */
export const COPPER_PER_POINT = 40, MOST_GIVEN_POINTS = 60;
/** What a deed done near the place takes off the time of its works. */
export const WORK_PER_POINT_MS = 2_500;
/** Half of what it cost, when it is torn down. */
export const SALVAGE = 0.5;

/** Has this person any say here, and how much? */
export type Say = 'steward' | 'helper' | null;
export const sayOf = (s: SettlementState, id: string): Say => (s.steward?.id === id ? 'steward' : s.helpers.some((h) => h.id === id) ? 'helper' : null);

export interface ClaimAnswer { ok: boolean; cost: number; text: string }
export function canClaim(s: SettlementState, who: { id: string; standing: number; coins: number; runs: string | null }, clockMs: number): ClaimAnswer {
  const founder = s.founder?.id === who.id, early = clockMs - s.foundedAt < FOUNDER_DAYS * DAY_MS, cost = founder && early ? 0 : stageDef(s.stage).claim;
  const refuse = (text: string): ClaimAnswer => ({ ok: false, cost, text });
  if (s.steward) return refuse(s.steward.id === who.id ? 'You run this place.' : `${s.steward.name} runs this place.`);
  if (s.stage < 3) return refuse('There is nothing here to run yet. It has to be a hamlet first.');
  if (who.runs !== null) return refuse(`You already run ${who.runs}. One is plenty.`);
  if (s.founder && !founder && early) return refuse(`${s.founder.name} founded it, and has the first word for some days yet.`);
  if (who.standing < CLAIM_STANDING) return refuse(`They hardly know you. Do more around here first (${Math.floor(who.standing)} of ${CLAIM_STANDING}).`);
  if (who.coins < cost) return refuse('You cannot pay for it.');
  return { ok: true, cost, text: 'It is yours if you want it.' };
}

// ── Money ───────────────────────────────────────────────────────────────────────

/** Copper a day from everybody who lives there. */
export const incomeOf = (s: SettlementState): number => Math.round(stageDef(s.stage).residents * 1.4 * s.tax * (isOpen(s, 'market') ? 1.25 : 1));
/** Copper a day to keep it all standing. Without a steward the people see to it themselves. */
export const upkeepOf = (s: SettlementState): number => stageDef(s.stage).upkeep + s.built.reduce((sum, b) => sum + (b.shut ? 0 : BUILDINGS[b.kind].upkeep), 0);
/** The purse of the town does not go below nothing, and has a lid. */
export const MOST_TREASURY = 500_000_000;

export interface DayResult { paid: boolean; shut: boolean; reopened: boolean; lost: boolean }
/** A share of a day's taxes and bills. Changes `s`. */
export function settleAccounts(s: SettlementState, days: number): DayResult {
  const out: DayResult = { paid: true, shut: false, reopened: false, lost: false };
  if (!s.steward) { s.owed = 0; return out; }
  const balance = s.treasury + (incomeOf(s) - upkeepOf(s)) * days;
  if (balance >= 0) {
    s.treasury = Math.min(MOST_TREASURY, balance);
    if (s.owed >= SHUT_DAYS) { s.built = s.built.map(open); out.reopened = true; }
    s.owed = 0;
    return out;
  }
  s.treasury = 0;
  const before = s.owed;
  s.owed += days;
  out.paid = false;
  if (before < SHUT_DAYS && s.owed >= SHUT_DAYS) { s.built = s.built.map((b) => (b.kind === 'well' || BUILDINGS[b.kind].lot === 'ring' ? b : { ...b, shut: true })); out.shut = true; }
  out.lost = s.owed >= LOSE_DAYS;
  return out;
}
const open = (b: BuiltState): BuiltState => { const { shut: _, ...rest } = b; return rest; };

/** What of a merchant's price goes to the town: as much as its taxes, and it comes out of the merchant's share. */
export const cutOf = (s: SettlementState, price: number): number => (s.steward ? Math.floor((price * s.tax) / 100) : 0);

// ── Building ────────────────────────────────────────────────────────────────────

export interface BuildAnswer { ok: boolean; text: string; lot?: string }
/** What there is to build on. Which lots a place keeps does not depend on the place, so whoever has no plan of it yet need not wait for one; should one of them be missing after all, `fitBuildings` finds another. */
const lotsOf = (s: PlanSeat): readonly { name: string; kind: LotKind; from: number }[] => (isPlanned(s) ? planOf(s).lots : lotsKept());
/** Lots this building could go on that are still free. For those on the green and around the place there is nothing to choose. */
export function lotsFor(s: SettlementState, def: BuildingDef): string[] {
  if (def.lot === 'green' || def.lot === 'ring') return [def.lot];
  const busy = new Set([...s.built, ...s.works].map((b) => b.lot));
  return lotsOf(s).filter((l) => l.kind === def.lot && l.from <= s.stage && !busy.has(l.name)).map((l) => l.name);
}
export function canBuild(s: SettlementState, kind: BuildingId, lot?: string): BuildAnswer {
  const def = BUILDINGS[kind], refuse = (text: string): BuildAnswer => ({ ok: false, text });
  if (!def) return refuse('Nobody knows how to build that.');
  if (s.stage < def.from) return refuse(`That takes ${stageDef(def.from).a}.`);
  if (s.built.some((b) => b.kind === kind)) return refuse('There is one already.');
  if (s.works.some((w) => w.kind === kind)) return refuse('They are working on it.');
  if (def.needs && !s.built.some((b) => b.kind === def.needs)) return refuse(`First comes ${BUILDINGS[def.needs].name.toLowerCase()}.`);
  if (def.lot === 'shore' && isPlanned(s) && !planOf(s).shore) return refuse('There is no water here that carries a ship.');
  if (s.works.length >= worksOf(s)) return refuse('All hands are busy.');
  if (s.owed > 0) return refuse('First the bills.');
  if (s.treasury < def.cost) return refuse('The treasury cannot pay for that.');
  const free = lotsFor(s, def), at = lot !== undefined && free.includes(lot) ? lot : lot === undefined ? free[0] : undefined;
  return at === undefined ? refuse(free.length === 0 ? 'There is no lot left for it.' : 'That lot is taken.') : { ok: true, text: def.does, lot: at };
}
export const worksOf = (s: SettlementState): number => stageDef(s.stage).works + (isOpen(s, 'seat') ? 1 : 0);

/** Time passes for whoever swings a hammer. Returns what was finished. */
export function advanceWorks(s: SettlementState, ms: number): BuildingId[] {
  if (s.works.length === 0 || ms <= 0) return [];
  const done: BuildingId[] = [];
  s.works = s.works.flatMap((w) => {
    const left = w.left - ms;
    if (left > 0) return [{ ...w, left }];
    done.push(w.kind);
    const old = s.built.find((b) => b.kind === w.kind);
    s.built = old ? s.built.map((b) => { if (b !== old) return b; const { harmed: _, ...rest } = b; return rest; }) : [...s.built, { kind: w.kind, lot: w.lot }];
    return [];
  });
  return done;
}
/** What the people put up by themselves while nobody runs the place. */
export function peopleBuild(s: SettlementState): BuildingId[] {
  if (s.steward) return [];
  const out: BuildingId[] = [];
  for (const def of Object.values(BUILDINGS)) {
    if (def.people === undefined || s.stage < def.people || s.built.some((b) => b.kind === def.id) || s.works.some((w) => w.kind === def.id)) continue;
    const [lot] = lotsFor(s, def);
    if (lot === undefined) continue;
    s.built = [...s.built, { kind: def.id, lot }];
    out.push(def.id);
  }
  return out;
}
type Free = { name: string; kind: LotKind; from: number; x?: number; z?: number };
const onLot = (b: { kind: BuildingId }): boolean => { const { lot } = BUILDINGS[b.kind]; return lot !== 'green' && lot !== 'ring'; };
/** From small to large. Whoever finds no lot of his own size takes a larger one; the shore is the shore. */
const SIZES: readonly LotKind[] = ['s', 'm', 'l'];
const suits = (kind: LotKind | undefined, b: { kind: BuildingId }): boolean => { const { lot } = BUILDINGS[b.kind], own = SIZES.indexOf(lot as LotKind); return kind === lot || (kind !== undefined && own >= 0 && SIZES.indexOf(kind) > own); };
/** The nearest one to a spot, or simply the first where nobody knows the spot. First of its own size, then of the next. */
function nearestFree(all: readonly Free[], stage: number, kind: BuildingId, taken: ReadonlySet<string>, was: { x: number; z: number } | null): Free | undefined {
  const { lot } = BUILDINGS[kind], own = SIZES.indexOf(lot as LotKind), away = (l: Free): number => (was && l.x !== undefined ? hypot(l.x - was.x, l.z! - was.z) : 0);
  for (const size of own < 0 ? [lot] : SIZES.slice(own)) {
    const free = all.filter((l) => l.kind === size && l.from <= stage && !taken.has(l.name)); if (free.length) return free.reduce((m, l) => (away(l) < away(m) ? l : m));
  }
  return undefined;
}
/** After it has shrunk, or after a change of the plan: what has lost its ground moves to another lot, or closes when there is none. `near`: where a lot of an older plan lay, for whoever wants to come to live next to where he was. */
export function fitBuildings(s: SettlementState, near?: (lot: string) => { x: number; z: number } | null): void {
  // What still has a lot of the old plan waits until somebody has looked where that lay (`moveIn`).
  if (!near && isFromBefore(s)) return;
  const all = lotsOf(s), lots = new Map(all.map((l) => [l.name, l])), taken = new Set([...s.built, ...s.works].filter((b) => suits(lots.get(b.lot)?.kind, b)).map((b) => b.lot)), moved = new Map<string, string>();
  const settle = <B extends { kind: BuildingId; lot: string }>(b: B): B => {
    if (!onLot(b) || suits(lots.get(b.lot)?.kind, b)) return b;
    // Whoever mends a building does it where the building has gone.
    const with_ = moved.get(`${b.kind}@${b.lot}`); if (with_) return { ...b, lot: with_ };
    const to = nearestFree(all, s.stage, b.kind, taken, near?.(b.lot) ?? null);
    // No ground left for it: it stays on the steward's list, shut, until there is some.
    if (!to) return { ...b, lot: homeless(b.lot) };
    taken.add(to.name); moved.set(`${b.kind}@${b.lot}`, to.name);
    return { ...b, lot: to.name };
  };
  s.built = s.built.map(settle);
  s.works = s.works.map(settle);
  s.built = s.built.map((b) => {
    const def = BUILDINGS[b.kind], lot = lots.get(b.lot), stands = def.lot === 'green' || (def.lot === 'ring' ? s.stage >= def.from : lot !== undefined);
    if (!stands) return b.shut ? b : { ...b, shut: true };
    return b.shut && s.owed < SHUT_DAYS ? open(b) : b;
  });
}
const homeless = (lot: string): string => (lot.startsWith('-') ? lot : `-${lot}`).slice(0, 12);
/** Does anything of it stand on a lot of the plan there was before the towns grew by rule? */
export const isFromBefore = (s: SettlementState): boolean => [...s.built, ...s.works].some((b) => !isLotName(b.lot));
/** Such a place moves over once: `known` says where its lots were, or the old plan is drawn a last time, in pieces; and every building goes to the nearest free lot of its size. True when that is done. What it costs, how long it still takes and who may do what there stays as it was. */
export function moveIn(s: SettlementState, more: () => boolean, known: ReadonlyMap<string, { x: number; z: number }> | null = null): boolean {
  if (!isFromBefore(s)) return true; if (!isPlanned(s)) return false;
  let lots = known; if (!lots) { const old: OldPlan | null = whereWithin(s, more); if (!old) return false; lots = new Map(old.lots.map((l) => [l.name, l])); }
  fitBuildings(s, (name) => lots.get(name) ?? null); return true;
}

/** Where the lots of its buildings lie now, to the metre. What waits for ground keeps the spot it had. */
export function layOf(s: SettlementState): Lay {
  const lots = new Map(planOf(s).lots.map((l) => [l.name, l])), out: Record<string, readonly [number, number]> = {};
  for (const b of [...s.built, ...s.works]) { if (!onLot(b)) continue; const l = lots.get(b.lot), at = l ? [Math.round(l.x), Math.round(l.z)] as const : s.lay?.[b.lot]; if (at) out[b.lot] = at; }
  return out;
}
/** Less than this and it is the same ground: the plan is worked out to the hand, what is written down to the metre. */
const SAME_M = 2.5;
export interface Moved { kind: BuildingId; /** Metres from where it stood; null when there was no ground left for it. */ m: number | null }
/**
 * The land has been worked over, and the lots lie elsewhere under their old names. Every building goes to the nearest free lot of its size, as measured from
 * where it stood, in the order they were built; `was` says where that was, or null where nobody knows, and then it keeps its lot. Nothing is lost: see
 * `nearestFree`, and what finds no ground at all waits on the steward's list. The plan has to be there already. Says what stands elsewhere now.
 */
export function moveAlong(s: SettlementState, was: (lot: string) => { x: number; z: number } | null): Moved[] {
  const all = planOf(s).lots, lots = new Map(all.map((l) => [l.name, l])), stands = [...s.built, ...s.works].filter(onLot);
  const still = (b: { kind: BuildingId; lot: string }): boolean => { const l = lots.get(b.lot), w = was(b.lot); return l !== undefined && suits(l.kind, b) && (!w || hypot(l.x - w.x, l.z - w.z) < SAME_M); };
  if (stands.every(still)) return [];
  const out: Moved[] = [], moved = new Map<string, string>(), lay: Record<string, readonly [number, number]> = {};
  // Of whom nobody knows where he stood keeps his lot, and nobody else gets it.
  const taken = new Set(stands.filter((b) => !was(b.lot) && still(b)).map((b) => b.lot));
  const settle = <B extends { kind: BuildingId; lot: string }>(b: B): B => {
    if (!onLot(b)) return b; const w = was(b.lot); if (!w && still(b)) return b;
    const with_ = moved.get(`${b.kind}@${b.lot}`); if (with_) return { ...b, lot: with_ };
    // A place that has shrunk still has what stood on its outer lots.
    const to = nearestFree(all, s.stage, b.kind, taken, w) ?? nearestFree(all, s.peak, b.kind, taken, w), lot = to?.name ?? homeless(b.lot);
    if (to) taken.add(lot); else if (w) lay[lot] = [w.x, w.z];
    moved.set(`${b.kind}@${b.lot}`, lot); const m = to && w ? hypot(to.x! - w.x, to.z! - w.z) : to ? 0 : null; if (m === null || m >= SAME_M) out.push({ kind: b.kind, m });
    return { ...b, lot };
  };
  s.built = s.built.map(settle); s.works = s.works.map(settle); s.lay = lay;
  fitBuildings(s); s.lay = layOf(s);
  return out;
}

// ── Policies ────────────────────────────────────────────────────────────────────

export function canStudy(s: SettlementState, track: Track): BuildAnswer & { cost?: number } {
  const def = TRACKS[track], refuse = (text: string): BuildAnswer => ({ ok: false, text });
  if (!def) return refuse('Nobody has heard of that.');
  const step = (s.policy[track] ?? 0) + 1;
  if (s.study) return refuse('One thing after the other.');
  if (step > TOP_STEP) return refuse('There is nothing left to learn about that.');
  if (!isOpen(s, def.needs)) return refuse(`That takes ${BUILDINGS[def.needs].name.toLowerCase()} with its doors open.`);
  if (stepsTaken(s.policy) >= policyRoom(s.stage, isOpen(s, 'seat'))) return refuse(s.stage < STAGES.length - 1 ? 'The place is too small to be known for more.' : 'It is known for enough.');
  const { cost } = studyCost(step);
  return s.treasury < cost ? { ...refuse('The treasury cannot pay for that.'), cost } : { ok: true, text: def.steps[step - 1]!, cost };
}
