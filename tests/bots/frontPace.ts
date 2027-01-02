import { pathToFileURL } from 'node:url';
import { AT_HOME, CLASS_IDS, type ClassId } from '@frontier/shared';
import { CRAFT_NODES, KNOWS_STUFF, PATTERN_LIST, billOf, givesAt, levelOf, restsMs, type MaterialDef } from '@frontier/shared/crafts';
import { FRONT_MATERIALS, FRONT_PLAN, LEAVES, PACE, crudeKit, finePowerOf, frontMaterial, powerOf, stepOfStuff } from '@frontier/shared/frontline';
import { suitOf } from './suits.ts';

/**
 * How many hours it takes to be dressed over there: DESIGN-3, section 2, asks for 130 after about 15 and 150 after about 40; since
 * 2 January the first weapon is a matter of minutes, and the plain outfit (about 118) of an evening or two.
 *   WORLD=frontline npx tsx tests/bots/frontPace.ts
 *
 * What is COUNTED: the bills, what every vein gives, how far they lie apart in the country they lie in, how long they rest, what theirs have on them.
 * What is TAKEN FOR GRANTED is in HOUR and nowhere else. Nobody has played it: whoever has seen somebody play changes it there.
 */
export const HOUR = {
  /** Of an hour somebody goes for stuff, hunts, and fights theirs; the rest is roads, talk, the bench, waiting for friends, and standing about. */
  gathers: 0.4, hunts: 0.15, fights: 0.15,
  /** On foot, m/s, and how much longer a way is than it looks. */ run: 7, round: 1.3, /** Bending down, and looking for the next one. */ stoopS: 4,
  /** Of the time among the veins something with teeth or an axe takes so much. In the country of the second step more of it, in that of the third most, and one does not go there alone. */ bitten: [0.25, 0.35, 0.45],
  /** Beasts and men of theirs in an hour of nothing else, for one alone or for each of a group: a bot in crude gear hunts 200 to 240 beasts (tests of the maker of learning in the new wild country). Two in three have a hide on them. */ beasts: 220, hides: 0.66, /** One in four is made of something himself and leaves some of it (wild/takings.ts). */ made: 0.25, men: 80,
  /** Pieces of the rarest there is, in an hour of everything: old beasts, halls, captains. Four to six on each, one of them in an hour or two (gear/did.ts TAKES). */ rarest: 2.5,
  /** So much of what comes in is of a kind one can use just then; the rest is given away or lies there. */ useful: 0.8,
} as const;

/** The countries of the first land: that is where people are for these forty hours. */
const FIRST: ReadonlySet<string> = new Set(FRONT_PLAN.lands[0]!.countries.map((c) => c.id));
/** Where stuff of this step is at home, and lies thickest: whoever wants some goes there, and takes on the way whatever else of the step there is. */
const HOMES = [0, 1, 2, 3].map((s) => new Set(FRONT_MATERIALS.filter((m) => m.region && FIRST.has(m.region) && stepOfStuff(m) === s).map((m) => m.region as string)));
/** Taken by somebody who does nothing else for an hour and always goes to the nearest one that is there: pieces, on average over those countries. */
export function walked(step: number, hours = 1): number {
  const by = new Map<string, typeof CRAFT_NODES[number][]>();
  for (const n of CRAFT_NODES) if (stepOfStuff(n.material) === step && HOMES[step]!.has(n.country)) { const l = by.get(n.country); if (l) l.push(n); else by.set(n.country, [n]); }
  let sum = 0;
  for (const l of by.values()) {
    const back = new Map<string, number>(); let t = 0, p = l[0]!;
    while (t < hours * 3600) {
      let q = null as typeof p | null, d = Infinity;
      for (const o of l) if (o !== p && (back.get(o.id) ?? -1) <= t) { const e = Math.hypot(o.x - p.x, o.z - p.z); if (e < d) { d = e; q = o; } }
      if (!q) { t += 15; continue; }
      t += (d * HOUR.round) / HOUR.run + HOUR.stoopS; back.set(q.id, t + restsMs / 1000); p = q; sum += givesAt(q.material);
    }
  }
  return by.size ? sum / by.size / hours : 0;
}
export interface Income { gathered: number; hides: number; spoils: number; all: number }
/** Pieces of this step in an hour as people spend it. */
export function income(step: 0 | 1 | 2): Income {
  const gathered = HOUR.gathers * (1 - HOUR.bitten[step]) * walked(step, 3), hides = HOUR.hunts * HOUR.beasts * (HOUR.hides * PACE.hide[step] + HOUR.made * LEAVES.one), spoils = HOUR.fights * HOUR.men * PACE.spoils.normal.stuff * 1.5;
  return { gathered, hides, spoils, all: HOUR.useful * (gathered + hides + spoils) };
}
export interface Mark { hour: number; power: number; what: string }
/** Piece by piece, the hands first, then whatever is most of an outfit: when each is done and what one's power is then. Every step from the beginning, with a third back for nothing: what one takes off goes to others or to the soldiers. */
export function course(c: ClassId): Mark[] {
  const marks: Mark[] = [], gear = { ...crudeKit(c, () => 'x').gear }; let hour = 0;
  const hands = { warrior: ['sword', 'shield'], mage: ['staff'], ranger: ['bow', 'quiver'] }[c];
  for (const step of [0, 1, 2] as const) {
    const inn = income(step).all, made = new Set<string>();
    const pieces = [...suitOf(c)].sort((a, b) => Number(hands.includes(b)) - Number(hands.includes(a)) || cost(b, step).pieces - cost(a, step).pieces);
    let ring = 0, ember = 0;
    for (const base of pieces) {
      const k = cost(base, step); hour += Math.max(k.pieces / inn, k.rare / HOUR.rarest);
      const ilvl = levelOf(k.of, k.of.needs + (made.size >= KNOWS_STUFF ? 3 : 0)); made.add(base);
      const at = base === 'ring' ? (ring++ ? 'finger2' : 'finger1') : base === 'ember' ? (ember++ ? 'trinket2' : 'trinket1') : base === 'amulet' ? 'neck' : base === 'cloak' ? 'back' : base === 'shield' || base === 'quiver' ? 'offhand' : hands.includes(base) ? 'mainhand' : /_(head|shoulders|wrists|hands|waist|legs|feet)$/.exec(base)?.[1] ?? 'chest';
      gear[at as keyof typeof gear] = { ...gear[at as keyof typeof gear]!, ilvl };
      marks.push({ hour, power: finePowerOf(gear), what: `${base} ${powerOf(ilvl)}` });
    }
  }
  return marks;
}
const RICH = Object.fromEntries(CRAFT_NODES.map((n) => [n.material.id, 9999]));
function cost(base: string, step: number): { of: MaterialDef; pieces: number; rare: number } {
  const p = PATTERN_LIST.find((x) => x.base === base)!, of = frontMaterial(p.bill[0]![0], step), bill = billOf(p, of, RICH);
  return { of, pieces: bill.filter((l) => !l.rare).reduce((n, l) => n + l.need, 0), rare: bill.filter((l) => l.rare).reduce((n, l) => n + l.need, 0) };
}
/** The hour at which one has this much power, or Infinity. */
export const hourOf = (c: ClassId, power: number): number => course(c).find((m) => m.power >= power)?.hour ?? Infinity;
/** Of what comes in, so much goes into keeping what one has. */
export function upkeep(c: ClassId, step: 0 | 1 | 2): number { const pieces = suitOf(c).reduce((n, b) => n + cost(b, step).pieces, 0); return ((pieces * 2) / 3 / PACE.lastsH[step]) * (HOUR.fights + HOUR.hunts) * 0.75 / income(step).all; }

/** The first weapon, for somebody who has just come ashore: what lies at the camp, taken by somebody who does nothing else and is slow at it. */
export function firstWeapon(base: string): { pieces: number; minutes: number } { const k = cost(base, 0); return { pieces: k.pieces, minutes: ((k.pieces / (walked(0, 1) * (1 - HOUR.bitten[0]) * 0.6)) * 60) + 3 }; }

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (AT_HOME) throw new Error('WORLD=frontline, please');
  for (const s of [0, 1, 2] as const) { const i = income(s); console.log(`step ${s + 1}: somebody who only walks from vein to vein takes ${walked(s, 3).toFixed(0)} pieces an hour; an hour as people spend it brings ${i.all.toFixed(0)} he can use (${i.gathered.toFixed(0)} taken, ${i.hides.toFixed(0)} hides, ${i.spoils.toFixed(1)} off theirs); a whole outfit takes ${CLASS_IDS.map((c) => suitOf(c).reduce((n, b) => n + cost(b, s).pieces, 0)).join(' / ')}${s === 2 ? ` and ${CLASS_IDS.map((c) => suitOf(c).reduce((n, b) => n + cost(b, s).rare, 0)).join(' / ')} of the rarest` : ''}`); }
  console.log('');
  for (const base of ['axe', 'wand', 'staff', 'bow', 'crossbow']) { const f = firstWeapon(base); console.log(`first weapon, ${base}: ${f.pieces} pieces, about ${f.minutes.toFixed(0)} minutes after coming ashore`); }
  console.log(`\n${'hours until'.padEnd(14)}${['a weapon of it', '110', '118', '120', '130', '140', '150', '155'].map((q) => q.padStart(8)).join('')}   kept up with`);
  for (const c of CLASS_IDS) console.log(`${c.padEnd(14)}${course(c)[0]!.hour.toFixed(1).padStart(14)}${[110, 118, 120, 130, 140, 150, 155].map((p) => { const h = hourOf(c, p); return (Number.isFinite(h) ? h.toFixed(1) : 'never').padStart(8); }).join('')}   ${([0, 1, 2] as const).map((s) => `${Math.round(upkeep(c, s) * 100)} %`).join(', ')} of what comes in`);
  console.log(`\nfinished things found: ${(HOUR.fights * HOUR.men * PACE.spoils.normal.gear).toFixed(2)} an hour, one in ${(1 / (HOUR.fights * HOUR.men * PACE.spoils.normal.gear)).toFixed(0)} hours`);
}
