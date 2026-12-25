import { cos, pow, sin } from '../exact.ts';
import { contRoadDistance, waterAt } from '../continent/index.ts';
import { REGIONS } from '../continent/regions.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { isOpen } from './growth.ts';
import type { SettlementState } from './types.ts';

/**
 * Work on the notice board. Small, repeatable, always in the country of the place that asks for it: this is why
 * people come back, and what they do there is what makes it grow. Which notices hang there changes every few
 * hours and is the same for everybody.
 */
export type TaskKind = 'cull' | 'hunt' | 'scout' | 'deliver' | 'patrol';
export interface TownTask {
  /** `<settlement>|<shift>|<n>`: so that a notice from yesterday cannot be handed in twice. */
  id: string;
  town: string;
  kind: TaskKind;
  title: string; text: string;
  /** Kills, spots to be seen, crates. */
  need: number;
  /** Where to go: for scouting and patrols in this order. Empty: anywhere in the country of the place. */
  spots: readonly { x: number; z: number }[];
  /** Deliveries: which settlement wants it. */
  to?: string;
  /** Copper, before what the place itself adds. */
  pay: number;
  level: number;
}
export interface TaskProgress { task: TownTask; have: number }
export const MOST_TASKS = 4;
/** Notices change this often. */
export const SHIFT_MS = 4 * 3_600_000;
export const SPOT_M = 14;
/** The same work again after so long. */
export const AGAIN_MS = 25 * 60_000;

export const shiftOf = (clockMs: number): number => Math.floor(clockMs / SHIFT_MS);
export const tasksOnBoard = (s: SettlementState): number => (s.stage < 2 ? 0 : s.stage < 4 ? 3 : 4) + (isOpen(s, 'warehouse') ? 1 : 0) + (isOpen(s, 'guildhall') ? 2 : 0);
export const payFactor = (s: SettlementState, kind: TaskKind): number => (1 + 0.05 * Math.max(0, s.stage - 2)) * (isOpen(s, 'guildhall') ? 1.2 : 1) * (kind === 'deliver' && isOpen(s, 'warehouse') ? 1.25 : 1);

/** Copper for an errand of a quarter of an hour, by level: what the same time would have brought in the field, and a little more. */
const wage = (level: number): number => Math.round(40 + 14 * level + 1.6 * pow(level, 1.6));

type Notices = readonly (readonly [title: string, text: string])[];
const CULL: Notices = [
  ['Fewer of Them', 'It is not about any one of them. It is about the number. Bring the number down.'], ['Night Noise', 'Nobody has slept since the new moon. Go out there and make it quiet.'], ['By the Head', 'Paid by the head. You need not bring the heads. The last one did, and we had words.'],
];
const HUNT: Notices = [['The Big Ones', 'The small ones we can throw stones at. This is about the ones that throw them back.'], ['Somebody Has To', 'Three went out after them with a dog. The dog is fine.']];
const SCOUT: Notices = [['What Is Out There', 'We drew a map. Then somebody pointed out that nobody had looked. Go and look.'], ['Pegs in the Ground', 'The surveyor left his pegs and his lunch and has not come back for either. Find the pegs.']];
const PATROL: Notices = [['The Long Way Round', 'Walk the round. Look as if there were more of you.'], ['Lamps and Locks', 'Somebody should be seen out there from time to time. Today that is you.']];
const CARRY: Notices = [['Before It Turns', 'It was fresh when they packed it. Do not stop to look inside.'], ['A Crate and a Letter', 'The crate is heavy and the letter is short. They will understand both.']];

/** The notices of one shift. `others`: places with a board of their own that something could be brought to. */
export function boardOf(s: SettlementState, clockMs: number, others: readonly { id: string; name: string; x: number; z: number; away: number }[]): TownTask[] {
  const shift = shiftOf(clockMs), n = tasksOnBoard(s), [lo, hi] = REGIONS[s.region].levels, out: TownTask[] = [];
  const near = others.filter((o) => o.id !== s.id && o.away < 3_600).sort((a, b) => a.away - b.away).slice(0, 4);
  for (let i = 0; i < n; i++) {
    const id = `${s.id}|${shift}|${i}`, rng = mulberry32(hashString(id)), level = Math.round(lo + (hi - lo) * rng());
    let kind: TaskKind = (['cull', 'scout', 'patrol', 'hunt', 'deliver', 'cull', 'patrol'] as const)[i % 7]!;
    if (kind === 'deliver' && near.length === 0) kind = 'scout';
    const pick = <T>(l: readonly T[]): T => l[Math.floor(rng() * l.length)]!, far = 220 + s.stage * 60;
    const base = { id, town: s.id, kind, level };
    if (kind === 'cull') { const [title, text] = pick(CULL); out.push({ ...base, title, text, need: 8 + Math.floor(rng() * 5), spots: [], pay: wage(level) }); } else if (kind === 'hunt') { const [title, text] = pick(HUNT); out.push({ ...base, title, text, need: 3, spots: [], pay: Math.round(wage(level) * 1.5) }); } else if (kind === 'deliver') { const [title, text] = pick(CARRY), to = near[Math.floor(rng() * near.length)]!; out.push({ ...base, title, text: `${text} It goes to ${to.name}.`, need: 1, spots: [{ x: to.x, z: to.z }], to: to.id, pay: Math.round(wage(level) * (0.6 + to.away / 1_600)) }); } else {
      const spots = kind === 'scout' ? spotsAround(s, rng, 2 + Math.floor(rng() * 2), far) : roundOf(s, rng, 4, far * 0.6), [title, text] = pick(kind === 'scout' ? SCOUT : PATROL);
      out.push({ ...base, title, text, need: spots.length, spots, pay: Math.round(wage(level) * (kind === 'scout' ? 0.9 : 0.75)) });
    }
  }
  return out;
}
const dry = (x: number, z: number): boolean => waterAt(x, z) === null;
function spotsAround(s: Pick<SettlementState, 'x' | 'z'>, rng: () => number, n: number, far: number): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [], a0 = rng() * 6.283;
  for (let i = 0; i < n; i++) for (let t = 0; t < 12; t++) {
    const a = a0 + (i / n) * 6.283 + (rng() - 0.5) * 1.4, d = far * (0.7 + rng() * 0.6), x = Math.round(s.x + sin(a) * d), z = Math.round(s.z + cos(a) * d);
    if (dry(x, z)) { out.push({ x, z }); break; }
  }
  return out.length ? out : [{ x: Math.round(s.x + 60), z: Math.round(s.z) }];
}
/** A walk round the place, on roads where there are any. */
function roundOf(s: Pick<SettlementState, 'x' | 'z'>, rng: () => number, n: number, far: number): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [], a0 = rng() * 6.283, way = rng() < 0.5 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    let best: { x: number; z: number } | null = null, score = Infinity;
    for (let t = 0; t < 14; t++) { const a = a0 + way * (i / n) * 6.283 + (rng() - 0.5) * 0.9, d = far * (0.75 + rng() * 0.5), x = Math.round(s.x + sin(a) * d), z = Math.round(s.z + cos(a) * d), road = contRoadDistance(x, z); if (dry(x, z) && road < score) { score = road; best = { x, z }; } }
    if (best) out.push(best);
  }
  return out.length ? out : [{ x: Math.round(s.x + 60), z: Math.round(s.z) }];
}
