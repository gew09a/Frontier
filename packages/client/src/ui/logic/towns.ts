import type { WireTask, WireTown } from '@frontier/shared';
import {
  BUILDINGS, BUILDING_IDS, borderOf, foundingSites, isPlanned, nameFor, planOf, seatAt, stageDef, stageName, surveyCountry, worksOf,
  type BuildingDef, type BuildingId, type Country, type Seat, type SettlementState, type Stage,
} from '@frontier/shared/settlements';
import type { TownBook } from '@frontier/shared';

/** What the HUD wants to know about settlements. */

const seatOf = (t: WireTown): Seat => ({ id: t.id, x: t.x, z: t.z, stage: t.stage, ...(t.built.some((b) => b.kind === 'spire' && !b.shut && !b.harmed) ? { far: true } : {}) });
let country: Country | null = null, madeOf = '', lastAll: ReadonlyMap<string, WireTown> | null = null;
/** Whose country is where. Worked out again only when somebody has grown, been founded or gone. */
export function countryNow(all: ReadonlyMap<string, WireTown>): Country {
  if (all === lastAll && country) return country;
  lastAll = all;
  const seats = [...all.values()].map(seatOf), key = seats.map((s) => `${s.id}${s.stage}${s.far ? '!' : ''}`).join();
  if (!country || key !== madeOf) { madeOf = key; country = surveyCountry(seats); borders.clear(); }
  return country;
}
export function countryAt(all: ReadonlyMap<string, WireTown>, x: number, z: number): WireTown | null {
  if (all.size === 0) return null;
  const seat = seatAt(countryNow(all), x, z);
  return seat ? all.get(seat.id) ?? null : null;
}
const borders = new Map<string, { x: number; z: number }[][]>();
/** Closed loops around the country of one place, for the map. */
export function borderNow(all: ReadonlyMap<string, WireTown>, id: string): { x: number; z: number }[][] {
  const c = countryNow(all);
  let b = borders.get(id);
  if (!b) borders.set(id, b = borderOf(c, id));
  return b;
}

/** Places that wait for somebody, under the names they will have: the same as on the server, as long as nobody has taken one. */
export interface WaitingSite { id: string; name: string; x: number; z: number }
let waiting: readonly WaitingSite[] = [], waitingOf: ReadonlyMap<string, WireTown> | null = null;
export function waitingSites(all: ReadonlyMap<string, WireTown>): readonly WaitingSite[] {
  if (all === waitingOf) return waiting;
  waitingOf = all;
  const taken = new Set([...all.values()].map((t) => t.name.toLowerCase()));
  return waiting = foundingSites().filter((s) => !all.has(s.id)).map((s) => { const name = nameFor(s.id, s.region, taken); taken.add(name.toLowerCase()); return { id: s.id, name, x: s.x, z: s.z }; });
}

/** Picture of a settlement by its size, in the family "nd". */
export const stageIcon = (s: number): string => `tier${Math.max(0, Math.min(4, s - 2))}`;
export const lowly = (name: string): string => name.charAt(0).toLowerCase() + name.slice(1);
/** What one sees on the map and on the sign at the gate. */
export const kindOf = (t: WireTown): string => `${stageName(t.stage)}${t.steward ? `, run by ${t.steward}` : ''}`;
const NEWS: readonly string[] = ['', 'The fire stays lit. That is how all of them began.', 'Tents, a crier, and a board with work on it.', 'Houses. One can wake up here now, and somebody could run the place.', 'An inn, guards on the roads, and enough people for a quarrel.', 'Paved streets, and logs around all of it.', 'Stone walls, and streets one can get lost in.', 'There is nothing larger. There never was.'];
/** What everybody near by reads when it has changed its size. */
export const growthNews = (t: WireTown, up: boolean): { title: string; text: string } => (up
  ? { title: t.stage === 1 ? `A fire at ${t.name}` : t.stage === 2 ? `Tents at ${t.name}` : `${t.name} is ${stageDef(t.stage).a} now`, text: NEWS[t.stage]! }
  : { title: `${t.name} is only ${stageDef(t.stage).a} now`, text: 'Too little went on around here, and people have left.' });
/** How it goes on from here, in a sentence. */
export function outlook(t: WireTown, all: ReadonlyMap<string, WireTown>): string {
  if (t.need === 0) return 'It cannot grow any larger. Neither can anything else.';
  const next = stageDef((t.stage + 1) as Stage).a;
  if (t.capBy) { const by = all.get(t.capBy); return `It cannot become ${next} while ${by?.name ?? 'its neighbour'} is ${by ? stageDef(by.stage).a : 'so close'}.`; }
  return `${Math.max(1, Math.ceil(t.need - t.have)).toLocaleString('en')} more to become ${next}. Everything counts that is done in its country: fights, quests, notices, new ground.`;
}

export type BuildState = 'open' | 'shut' | 'harmed' | 'works' | 'can' | 'dear' | 'later' | 'no';
export interface BuildRow { def: BuildingDef; state: BuildState; /** Why not, or how long. */ note: string }
/** Every building there is, and how it stands with it here. Those that can be had come first, then what stands, then what will come. */
export function buildRows(t: WireTown, b: TownBook): BuildRow[] {
  const s = { ...t, works: b.works, built: b.built } as unknown as SettlementState, busy = b.works.length >= worksOf(s), plan = isPlanned(t) ? planOf(t) : null;
  const row = (id: BuildingId): BuildRow => {
    const def = BUILDINGS[id], w = b.works.find((q) => q.kind === id), has = b.built.find((q) => q.kind === id);
    if (w) return { def, state: 'works', note: minutesText(w.left) };
    if (has) return has.harmed ? { def, state: 'harmed', note: 'Has to be mended' } : has.shut ? { def, state: 'shut', note: b.owed > 0 ? 'Closed until the bills are paid' : 'Closed' } : { def, state: 'open', note: 'Open' };
    if (t.stage < def.from) return { def, state: 'later', note: `Takes ${stageDef(def.from).a}` };
    if (def.lot === 'shore' && plan && !plan.shore) return { def, state: 'no', note: 'No water that carries a ship' };
    if (def.needs && !b.built.some((q) => q.kind === def.needs)) return { def, state: 'later', note: `First the ${BUILDINGS[def.needs].name.toLowerCase()}` };
    if (b.treasury < def.cost) return { def, state: 'dear', note: 'More than there is in the treasury' };
    return { def, state: 'can', note: busy ? 'All hands are busy' : `${def.minutes} min` };
  };
  const rank: Readonly<Record<BuildState, number>> = { harmed: 0, works: 1, can: 2, dear: 3, shut: 4, open: 5, later: 6, no: 7 };
  return BUILDING_IDS.map(row).sort((a, c) => rank[a.state] - rank[c.state] || a.def.from - c.def.from);
}
/** Free lots for one building; empty where there is nothing to choose. */
export function freeLots(t: WireTown, b: TownBook, def: BuildingDef): string[] {
  // A place I am nowhere near has not been laid out here. Then the builders choose.
  if (def.lot === 'green' || def.lot === 'ring' || !isPlanned(t)) return [];
  const taken = new Set([...b.built, ...b.works].map((q) => q.lot));
  return planOf(t).lots.filter((l) => l.kind === def.lot && l.from <= t.stage && !taken.has(l.name)).map((l) => l.name);
}

export function minutesText(ms: number): string {
  const m = Math.ceil(ms / 60_000);
  return m <= 1 ? 'a minute' : m < 90 ? `${m} min` : `${Math.round(m / 60)} h`;
}
export function agoText(ms: number): string {
  const m = ms / 60_000;
  return m < 2 ? 'just now' : m < 60 ? `${Math.floor(m)} min ago` : m < 48 * 60 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} days ago`;
}

/** What is to be done for a notice, in the words of the tracker. */
export function taskGoal(w: WireTask, all: ReadonlyMap<string, WireTown>): string {
  const { task: t } = w, here = all.get(t.town)?.name ?? 'the town';
  if (w.state === 'ready' && t.kind !== 'deliver') return `Tell them at the notice board of ${here}`;
  switch (t.kind) {
    case 'cull': return `Anything hostile in the country of ${here}`;
    case 'hunt': return `The big ones in the country of ${here}`;
    case 'scout': return `Look at the places they have marked`;
    case 'patrol': return `Walk the round of ${here}`;
    case 'deliver': return `Bring the crate to ${all.get(t.to ?? '')?.name ?? 'the other end'}`;
  }
}
export const countOf = (w: WireTask): string => (w.task.kind === 'deliver' ? '' : `${Math.min(w.have, w.task.need)}/${w.task.need}`);
