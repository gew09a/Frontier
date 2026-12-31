import { mulberry32, type Rng } from '../../rng.ts';

/**
 * Who comes through the portal: every two to four minutes some of those who are still fleeing, four to twelve of them, out of the light, a look round, somebody waves
 * them on, and then they scatter and are gone behind the tents. It follows from the hour alone, so everybody who stands there sees the same people, and nothing is sent,
 * counted or saved for it: no server knows of them (client render/frontline/refuge/). Nobody comes when nobody is near, because then nobody draws them.
 */
export const COMING = ['family', 'old', 'cart', 'beast', 'craft', 'wounded', 'squad', 'many'] as const;
export type Coming = (typeof COMING)[number];
/** What somebody has with him. `led`: somebody holds his arm. `cart`: he pushes it; `litter`: one of two who carry it; `pack`: a beast of burden. */
export type Load = 'bundle' | 'sack' | 'tools' | 'beam' | 'cart' | 'litter' | 'pack' | 'basket' | 'chest';
export interface Comer {
  readonly look: string; /** Whatever is the same about him goes by this. */ readonly who: number; readonly size: number;
  /** Those with the same number go off together, the first of them leads. */ readonly party: number;
  /** Seconds after the first of all, m/s, metres behind whoever leads, and to the right of him. */ readonly after: number; readonly pace: number; readonly lag: number; readonly aside: number;
  /** Where he stops, from the portal: right, ahead. */ readonly stop: readonly [number, number];
  readonly load?: Load; /** Bent, on a stick, or held up by whoever is beside him. */ readonly weak?: true; readonly soldier?: true;
}
export interface ComingGroup { readonly n: number; readonly kind: Coming; /** ms of the wall clock at which the first one steps out. */ readonly at: number; readonly comers: readonly Comer[]; /** Seconds after which each party leaves. */ readonly leaves: readonly number[] }

/** One in every so many ms, up to so much later: two to four minutes from one to the next. */
export const EVERY_MS = 180_000;
const LATE_MS = 60_000;
/** Nobody of a group is to be seen any more after so many ms. */
export const GONE_MS = 150_000;
/** He steps out this much nearer to the middle than where he stops, behind the light, a little slower than he goes later. */
export const STEP_OUT = { narrow: 0.55, from: -0.5, pace: 0.92 } as const;
/** Seconds after the first of all at which he stands where he stops. */
export const comerStands = (c: Pick<Comer, 'after' | 'pace' | 'stop'>): number => c.after + Math.hypot(c.stop[0] * (1 - STEP_OUT.narrow), c.stop[1] - STEP_OUT.from) / (c.pace * STEP_OUT.pace);
const diceOf = (n: number, what: number): Rng => mulberry32((Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(what, 0x85ebca6b)) >>> 0);
export const comesAt = (n: number): number => n * EVERY_MS + Math.floor(diceOf(n, 1)() * LATE_MS);
/** All eight in some order, then all eight in another; and never the same one twice running. */
const order = (block: number): Coming[] => { const r = diceOf(block, 2), l = [...COMING]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; } return l; };
export function comingKind(n: number): Coming { const N = COMING.length, block = Math.floor(n / N), l = order(block); if (l[0] === order(block - 1).at(-1)) [l[0], l[1]] = [l[1]!, l[0]!]; return l[n - block * N]!; }

const MEN = ['pilgrim', 'villager', 'folk_farmer', 'pilgrim_porter', 'folk_fisher', 'folk_carter'], WOMEN = ['pilgrim_wife', 'folk_farmwife', 'pilgrim_wife', 'folk_innkeeper'], CRAFT = ['folk_smith', 'folk_miner', 'folk_carter', 'folk_trapper', 'villager'], SOLDIERS = ['ours.sword', 'ours.spear', 'ours.bill', 'ours.spear'];
type Draft = Omit<Comer, 'after' | 'stop' | 'who'>;
const one = <T>(r: Rng, l: readonly T[]): T => l[Math.floor(r() * l.length)]!;
const some = (r: Rng, a: number, b: number): number => a + (b - a) * r();
/** Father, mother, what they could carry, and the children between them. */
function family(r: Rng, party: number, children: number, grand = false): Draft[] {
  const pace = some(r, 1.05, 1.3), out: Draft[] = [{ look: one(r, MEN), size: 1, party, pace, lag: 0, aside: 0, load: r() < 0.6 ? 'bundle' : 'chest' }, { look: one(r, WOMEN), size: 1, party, pace, lag: 0.7, aside: 0.95, load: r() < 0.5 ? 'basket' : 'bundle' }];
  for (let i = 0; i < children; i++) out.push({ look: 'folk_child', size: some(r, 0.86, 1.08), party, pace, lag: 1.3 + i * 0.9, aside: i % 2 ? 0.85 : -0.25 }); if (grand) out.push(...led(r, party, pace * 0.8, 3.4)); return out;
}
/** Somebody old, and whoever has him by the arm. */
const led = (r: Rng, party: number, pace: number, lag = 0): Draft[] => [{ look: r() < 0.5 ? 'elder' : 'pilgrim_wife', size: 0.95, party, pace, lag, aside: 0, weak: true }, { look: one(r, r() < 0.5 ? MEN : WOMEN), size: 1, party, pace, lag: lag + 0.12, aside: 0.52, ...(r() < 0.5 ? { load: 'bundle' as const } : {}) }];
const alone = (r: Rng, party: number, load?: Load): Draft => ({ look: one(r, r() < 0.5 ? MEN : WOMEN), size: 1, party, pace: some(r, 1.0, 1.4), lag: 0, aside: 0, ...(load ? { load } : {}) });
const MAKE: Readonly<Record<Coming, (r: Rng) => Draft[]>> = {
  family: (r) => [...family(r, 0, 1 + Math.floor(r() * 3), r() < 0.5), ...(r() < 0.6 ? family(r, 1, 1 + Math.floor(r() * 2)) : [alone(r, 1, 'sack')])],
  old: (r) => [...led(r, 0, 0.75), ...led(r, 1, 0.8), ...(r() < 0.6 ? led(r, 2, 0.7) : [alone(r, 2, 'bundle')]), alone(r, 3, 'basket')],
  cart: (r) => [{ look: one(r, MEN), size: 1, party: 0, pace: 0.95, lag: 0, aside: 0, load: 'cart' }, { look: one(r, WOMEN), size: 1, party: 0, pace: 0.95, lag: 0.3, aside: 1.5 }, { look: 'folk_child', size: 0.95, party: 0, pace: 0.95, lag: 1.5, aside: 1.1 }, ...family(r, 1, Math.floor(r() * 2)), ...(r() < 0.5 ? led(r, 2, 0.8) : [])],
  beast: (r) => [{ look: 'folk_carter', size: 1, party: 0, pace: 1.0, lag: 0, aside: 0 }, { look: r() < 0.5 ? 'front_ox' : 'mount_horse_brown', size: 1, party: 0, pace: 1.0, lag: 2.3, aside: -0.5, load: 'pack' }, { look: one(r, WOMEN), size: 1, party: 0, pace: 1.0, lag: 2.6, aside: 1.3, load: 'basket' }, ...family(r, 1, 1 + Math.floor(r() * 2)), ...(r() < 0.4 ? [alone(r, 2, 'sack')] : [])],
  craft: (r) => [{ look: one(r, CRAFT), size: 1, party: 0, pace: 1.1, lag: 0, aside: 0, load: 'beam' }, { look: one(r, CRAFT), size: 1, party: 0, pace: 1.1, lag: 2.5, aside: 0, load: 'beam' }, ...Array.from({ length: 3 + Math.floor(r() * 3) }, (_, i): Draft => ({ look: one(r, CRAFT), size: 1, party: 1 + (i >> 1), pace: some(r, 1.15, 1.35), lag: (i % 2) * 0.8, aside: (i % 2) * 0.8, load: i % 2 ? 'tools' : 'chest' }))],
  wounded: (r) => [{ look: 'folk_carter', size: 1, party: 0, pace: 0.95, lag: 0, aside: 0, load: 'litter' }, { look: 'villager', size: 1, party: 0, pace: 0.95, lag: 2.1, aside: 0, load: 'litter' }, { look: 'folk_priestess', size: 1, party: 0, pace: 0.95, lag: 1.0, aside: 0.95 }, { look: 'folk_corporal', size: 1, party: 1, pace: 0.65, lag: 0, aside: 0, weak: true }, { look: one(r, WOMEN), size: 1, party: 1, pace: 0.65, lag: 0.1, aside: 0.52 }, ...(r() < 0.6 ? led(r, 2, 0.7) : [])],
  squad: (r) => { const files = 3 + Math.floor(r() * 2); return [{ look: 'folk_sergeant', size: 1, party: 0, pace: 1.45, lag: 0, aside: -1.7, soldier: true }, ...Array.from({ length: files * 2 }, (_, i): Draft => ({ look: SOLDIERS[(i * 3 + files) % SOLDIERS.length]!, size: 1, party: 0, pace: 1.45, lag: 0.6 + (i >> 1) * 1.55, aside: i % 2 ? 0.55 : -0.55, soldier: true }))]; },
  many: (r) => [...family(r, 0, 1), ...led(r, 1, 0.8), alone(r, 2, 'sack'), { ...alone(r, 2, 'chest'), lag: 0.9, aside: 0.9 }, ...family(r, 3, 2), alone(r, 4, 'basket')],
};
/** So many different people of each trade: the same faces come again now and then, and nobody has to sew new clothes for each of them. */
const POOL = 7, MOST = 12, MARCH: readonly [number, number] = [0, 10.5];

export function comingGroup(n: number): ComingGroup {
  const kind = comingKind(n), r = diceOf(n, 3), draft = MAKE[kind](r).slice(0, MOST), parties = Math.max(...draft.map((d) => d.party)) + 1; let after = 0, sway = [0, 0];
  const comers = draft.map((d, i): Comer => {
    const was = draft[i - 1], bound = was !== undefined && was.party === d.party && (d.load === 'beam' || d.load === 'litter' ? was.load === d.load : was.weak === true || d.look.startsWith('front_ox') || d.look.startsWith('mount_'));
    // Close behind one another and never in step. Those of a file two by two; and whoever carries something together, or holds somebody's arm, keeps his distance to the hand's breadth.
    if (was) after += d.soldier ? (i % 2 ? 0.75 : 0.1) : bound ? (d.lag - was.lag) / d.pace : was.party === d.party ? some(r, 0.25, 0.8) : some(r, 1, 2.4); if (!bound) sway = d.soldier ? [0, 0] : [some(r, -0.35, 0.35), some(r, -0.3, 0.3)];
    const wide = (d.party - (parties - 1) / 2) * 2.7, stop: [number, number] = d.soldier ? [MARCH[0] + d.aside, MARCH[1] - d.lag] : [wide + d.aside + sway[0]!, 8.6 - d.lag * 0.95 - (d.party % 2) * 1.6 + sway[1]!];
    return { ...d, who: Math.floor(r() * POOL), after: Math.round(after * 100) / 100, stop };
  });
  // Nobody sets off before all of his have come and had a breath.
  const ready = Array.from({ length: parties }, (_, p) => Math.max(...comers.filter((c) => c.party === p).map((c) => comerStands(c) - c.lag / c.pace))); let was = 0;
  return { n, kind, at: comesAt(n), comers, leaves: ready.map((t, p) => (was = Math.round(Math.max(t + (kind === 'squad' ? 5.5 : some(r, 2.4, 4.6)), was + some(r, 0.8, 2.2) * (p ? 1 : 0)) * 10) / 10)) };
}
/** Whoever is out of it at this moment, or null; and the number of the one after. */
export function comingNow(now: number): { group: ComingGroup | null; next: number } { const n = Math.floor(now / EVERY_MS), l = comesAt(n) <= now ? n : n - 1; return { group: now - comesAt(l) < GONE_MS ? comingGroup(l) : null, next: comesAt(l + 1) }; }
