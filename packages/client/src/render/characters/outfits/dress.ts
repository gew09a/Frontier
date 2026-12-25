import type { ClassId } from '@frontier/shared';
import type { AnimSet } from '../animator.ts';
import { carryPack } from '../bodies/carry.ts';
import { castGlow } from '../parts.ts';
import { createRig, type Rig } from '../rig.ts';
import { personOf, type Person } from './body/person.ts';
import { REGIONS } from './body/skin.ts';
import { garment, type Garment } from './catalogue.ts';
import { FRAMES } from './frames.ts';
import { merge, type Merged, type Pack } from './pack.ts';
import { beside, paletteOf } from './palettes.ts';
import { animsFor, gripOf } from './stance.ts';
import { NOTHING, stitches } from './tailor.ts';
import { SLOTS, type Company, type Looks, type Question, type Reach, type Region, type Tailor } from './types.ts';

/**
 * From a list of looks to one mesh. Every garment is made once per body, palette and company it is
 * worn in, and kept; dressing somebody is then mostly copying. The making is spread over frames:
 * whoever changes clothes wears the old ones until the new ones are done.
 */

export interface Clothes extends Merged { key: string; anims: AnimSet; reach: Reach; /** Per extra joint of the rig: something hangs from it. */ used: Uint8Array }

const ALONE: Company = { skirt: false, bulk: false, cloak: false, hooded: false };
const HANDS: Reach = { muzzle: { bone: 'handR', at: [0, 0, 0.25] } };
const ALL_REGIONS = Object.keys(REGIONS) as Region[];

/** What somebody wears whose gear the server has not told us: the class as everybody knows it. */
export const CLASSIC: Readonly<Record<ClassId, Looks>> = {
  warrior: suit('classic_mail', 'hero_crimson', { back: 'back/classic_short/hero_crimson', mainhand: 'mainhand/sword_classic/hero_crimson', offhand: 'offhand/shield_classic/hero_crimson' }),
  mage: suit('classic_cloth', 'hero_teal', { mainhand: 'mainhand/staff_classic/hero_teal' }),
  ranger: suit('classic_leather', 'hero_moss', { back: 'back/classic_long/hero_moss', mainhand: 'mainhand/bow_classic/hero_moss', offhand: 'offhand/quiver_classic/hero_moss' }),
};
/** All eight pieces of one style. */
export function suit(style: string, palette: string, more: Looks = {}): Looks {
  return { ...Object.fromEntries(['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'].map((s) => [s, `${s}/${style}/${palette}`])), ...more };
}

const rigs = new Map<ClassId, Rig>();
export const rigOf = (c: ClassId): Rig => { let r = rigs.get(c); if (!r) { r = createRig(FRAMES[c].rig); rigs.set(c, r); } return r; };

/** These speak for themselves. */
const APART: ReadonlySet<string> = new Set(['chest', 'back', 'mainhand', 'offhand']);

interface Step { key: string; make(): Generator<void, Pack> }
interface Plan { key: string; steps: Step[]; anims: AnimSet; reach: Reach; rig: Rig }

const heard = (g: Garment, all: Company): Company => { if (!g.piece.asks) return ALONE; const c = { ...ALONE }; for (const q of g.piece.asks) c[q] = all[q]; return c; };

function planFor(classId: ClassId, p: Person, looks: Looks, pack: boolean): Plan {
  const frame = FRAMES[classId], rig = rigOf(classId), worn: Garment[] = [];
  for (const slot of SLOTS) { const look = looks[slot]; if (look) worn.push(garment(slot, look, classId)); }
  const lead = worn.find((g) => g.slot === 'chest')?.pal;
  if (lead) for (const g of worn) if (!APART.has(g.slot) && g.pal !== lead) { g.pal = beside(g.pal, lead); g.key = `${g.key}~${lead.name}`; }
  const main = worn.find((g) => g.slot === 'mainhand'), off = worn.find((g) => g.slot === 'offhand');
  // An archer without arrows is a man with a stick.
  if (main?.weapon === 'bow' && !off) worn.push(garment('offhand', 'offhand/quiver_plain/walnut', classId));
  // Both hands are taken, whatever the server says the other one holds.
  const both = main && (main.weapon === 'staff' || main.weapon === 'greatsword' || main.weapon === 'greataxe' || main.weapon === 'maul');
  const shown = both && off ? worn.filter((g) => g !== off) : worn;

  const all: Company = { ...ALONE }, hidden = new Set<Region>();
  for (const g of shown) { for (const q of g.piece.tells ?? []) all[q as Question] = true; for (const r of g.piece.hides ?? []) hidden.add(r); }
  if (shown.some((g) => g.slot === 'back')) all.cloak = true;

  const steps: Step[] = [];
  const add = (key: string, home: ClassId, pal: string, company: Company, build: (b: Tailor) => void, held = false): void => { steps.push({ key, make: () => stitches({ rig, home: FRAMES[home], frame, pal: paletteOf(pal), with: company, held }, build) }); };
  for (const r of ALL_REGIONS) if (!hidden.has(r)) add(`${classId}|${r}|${p.key}`, classId, 'undyed', ALONE, (b) => REGIONS[r](b, p));
  for (const g of shown) { const c = heard(g, all); add(`${classId}|${g.key}|${(g.piece.asks ?? []).filter((q) => c[q]).join('+')}`, g.piece.home, g.pal.name, c, g.piece.build, g.slot === 'mainhand' || g.slot === 'offhand'); }
  add(`${classId}|glow`, classId, 'undyed', ALONE, (b) => { for (const n of ['glowR', 'glowL']) castGlow(b, n, 0.085); castGlow(b, 'glowS', 0.12); });
  if (pack) add(`${classId}|pack`, classId, 'undyed', ALONE, (b) => carryPack(b));
  return { key: steps.map((s) => s.key).join('\n'), steps, rig, anims: animsFor(classId, gripOf(classId, main?.weapon, both ? undefined : off?.weapon)), reach: main?.piece.reach ?? off?.piece.reach ?? HANDS };
}

// ── The workshop ────────────────────────────────────────────────────────────────

const PACKS_KEPT = 700, CLOTHES_KEPT = 10;
const packs = new Map<string, Pack>();
const made = new Map<string, { c: Clothes; refs: number }>();

function kept(s: Step): Pack | undefined {
  const p = packs.get(s.key);
  // Moved to the end: the one nobody has asked for the longest goes first.
  if (p) { packs.delete(s.key); packs.set(s.key, p); }
  return p;
}
function keep(s: Step, p: Pack): Pack {
  packs.set(s.key, p);
  if (packs.size > PACKS_KEPT) packs.delete(packs.keys().next().value!);
  return p;
}
/** Goes on with a garment. One bad one must not leave somebody invisible. */
function sewOn(s: Step, g: Generator<void, Pack>): Pack | null {
  try { const r = g.next(); return r.done ? keep(s, r.value) : null; } catch (err) { console.error(`garment ${s.key}`, err); return keep(s, NOTHING); }
}
function pieceOf(s: Step): Pack {
  let p = kept(s) ?? null;
  for (const g = p ? null : s.make(); !p;) p = sewOn(s, g!);
  return p;
}

function finish(plan: Plan): Clothes {
  const m = merge(plan.steps.map(pieceOf)), used = new Uint8Array(plan.rig.extras.length);
  for (const x of plan.rig.extras) if (m.bones.has(x.bone)) used[x.slot] = 1;
  // A link needs the ones above it, the arrow needs the string.
  for (let i = plan.rig.extras.length - 1; i >= 0; i--) { const x = plan.rig.extras[i]!, up = plan.rig.extras.find((e) => e.bone === plan.rig.parent[x.bone]); if (used[x.slot] && up) used[up.slot] = 1; }
  return { ...m, key: plan.key, anims: plan.anims, reach: plan.reach, used };
}

function take(key: string): Clothes | null {
  const m = made.get(key);
  if (!m) return null;
  m.refs++;
  return m.c;
}
/** Give clothes back. The last few nobody wears are kept: people change their mind. */
export function giveBack(c: Clothes): void {
  const m = made.get(c.key);
  if (!m || m.c !== c) return;
  m.refs--;
  let idle = 0;
  for (const v of made.values()) if (v.refs === 0) idle++;
  for (const [k, v] of made) { if (idle <= CLOTHES_KEPT) break; if (v.refs === 0) { v.c.near.dispose(); v.c.far.dispose(); made.delete(k); idle--; } }
}

export interface Fitting { /** Set once they are ready, and then yours: give them back. */ clothes: Clothes | null; failed: boolean; cancelled: boolean }
interface Job { plan: Plan; at: number; /** The garment on the table. */ now: Generator<void, Pack> | null; f: Fitting }
const queue: Job[] = [];

const deliver = (j: Job): void => {
  let c = take(j.plan.key);
  if (!c) { c = finish(j.plan); made.set(j.plan.key, { c, refs: 1 }); }
  j.f.clothes = c;
};

/** Order clothes. `now`: made on the spot, for screens that wait anyway. */
export function order(classId: ClassId, seed: number, looks: Looks | null, o: { pack?: boolean; now?: boolean } = {}): Fitting {
  const plan = planFor(classId, personOf(seed, classId), looks ?? CLASSIC[classId], o.pack ?? false), f: Fitting = { clothes: take(plan.key), failed: false, cancelled: false };
  if (f.clothes) return f;
  const job: Job = { plan, at: 0, now: null, f };
  if (o.now) deliver(job); else queue.push(job);
  return f;
}
export function cancel(f: Fitting | null): void {
  if (!f) return;
  f.cancelled = true;
  if (f.clothes) { giveBack(f.clothes); f.clothes = null; }
}

/** Milliseconds of tailoring per picture. It can run over by one part of a garment. */
const PER_FRAME_MS = 2.5, SHARE = 0.15, MOST_MS = 12, COVERED_MS = 30;
let spent = 0, share = PER_FRAME_MS;
/** How long the last picture took: where there are few of them each has to do more, or a stranger is dressed when he is long past. `covered`: nobody sees the world yet, so there is no picture to be late for. */
export function tailorTime(dt: number, covered: boolean): void { share = covered ? COVERED_MS : Math.max(PER_FRAME_MS, Math.min(MOST_MS, dt * 1000 * SHARE)); }
const asked = new Set<object>();
/** Work on what has been ordered. Called once per picture by everybody who is waiting; together they get one share. Somebody asking a second time means that the next picture has begun. */
export function work(who: object): void {
  if (asked.has(who)) { asked.clear(); spent = 0; }
  asked.add(who);
  while (queue.length > 0 && spent < share) {
    const j = queue[0]!, t = performance.now();
    if (j.f.cancelled) { queue.shift(); continue; }
    try {
      const s = j.plan.steps[j.at];
      if (!s) { queue.shift(); deliver(j); } else if (j.now ? sewOn(s, j.now) : kept(s)) { j.at++; j.now = null; } else j.now ??= s.make();
    } catch (err) { queue.shift(); j.f.failed = true; console.error('clothes', err); }
    spent += performance.now() - t;
  }
  if (queue.length === 0) asked.clear();
}
/** Make the usual clothes of a class ahead of time. */
export function warmClassic(c: ClassId): void { for (const s of planFor(c, personOf(1, c), CLASSIC[c], false).steps) pieceOf(s); }
export const workshop = { get pieces() { return packs.size; }, get outfits() { return made.size; }, get waiting() { return queue.length; }, bytes: () => [...made.values()].reduce((s, m) => s + m.c.bytes, 0) };
