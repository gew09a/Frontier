import type { Doing } from '@frontier/shared';
import { CH, type Channel, type PoseSpec } from '../channels.ts';
import { clip, type Clip, type Key } from '../clip.ts';
import type { RigSpec } from '../rig.ts';
import { legTop, type BeastPlan, type CrawlerPlan } from '../plans.ts';

/**
 * What the stranger bodies do while nobody disturbs them: claws, coils, wings, bellies on the ground. The same rules
 * as in pastimes.ts, where people, spiders and ordinary beasts are: loops, and shapes one can tell from thirty metres.
 */
type Set = Partial<Record<Doing, Clip>>;
type Beat = PoseSpec & { t: number; e?: Key['e'] };
const LOOP = { out: 1 } as const;

const LENGTH = new globalThis.Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz']);
/** A loop round `base` for a body `k` times as long as the one it is written for; every beat names only what it changes. */
const maker = (k: number) => (dur: number, base: PoseSpec, beats: readonly Beat[]): Clip => {
  const named = new globalThis.Set<string>(Object.keys(base)); for (const b of beats) for (const c in b) if (c !== 't' && c !== 'e') named.add(c);
  const long = (p: PoseSpec): PoseSpec => { const o: Record<string, unknown> = { ...p }; for (const c in p) { const v = p[c as Channel]; if (c in CH && LENGTH.has(c as Channel) && typeof v === 'number') o[c] = v * k; } return o as PoseSpec; };
  const rest = long(Object.fromEntries([...named].map((c) => [c, base[c as Channel] ?? 0])) as PoseSpec);
  return clip(dur, [{ t: 0, ...rest }, ...beats.map((b) => ({ ...long(b), t: b.t, ...(b.e ? { e: b.e } : {}) })), { t: 1, ...rest }], LOOP);
};

/** Crabs and scorpions. `r*`/`l*` move the claws from where they are held, `jaw` opens both. */
function claws(p: CrawlerPlan): Set {
  const k = maker((p.claw!.a + p.claw!.b) / 0.95), low: PoseSpec = { hipY: -0.3, limp: 0.12, rx: 0.12, ry: -0.36, rz: -0.06, lx: -0.12, ly: -0.36, lz: -0.06, draw: 0.1 };
  return {
    // One claw picks, the other brings it to the mouth; turn and turn about.
    graze: k(3000, { hipRx: 0.14, hipY: -0.06 }, [{ t: 0.12, rx: 0.1, ry: -0.42, rz: 0.12, jaw: 0.6 }, { t: 0.22, jaw: 0 }, { t: 0.36, rx: 0.42, ry: 0.08, rz: -0.16, rh: 0.9, lx: -0.1, ly: -0.42, lz: 0.12, jaw: 0.5 }, { t: 0.48, rx: 0.42, ry: 0.02, rz: -0.12, rh: 0.9, jaw: 0 }, { t: 0.62, rx: 0, ry: -0.1, rz: 0, rh: 0, lx: -0.42, ly: 0.08, lz: -0.16, lh: -0.9, jaw: 0.4 }, { t: 0.8, lx: -0.42, ly: 0.02, lz: -0.12, lh: -0.9, jaw: 0 }]),
    // Both claws in, and the sand comes out in front.
    dig: k(1500, { hipRx: 0.26, hipY: -0.1 }, [{ t: 0.2, e: 'in', rx: 0.2, ry: -0.46, rz: 0.16, lx: 0, ly: 0.04, lz: -0.1, hipRz: 0.07 }, { t: 0.45, e: 'out', rx: -0.24, ry: -0.2, rz: 0.34, jaw: 0.4 }, { t: 0.62, e: 'in', rx: 0, ry: 0.04, rz: -0.1, lx: -0.2, ly: -0.46, lz: 0.16, hipRz: -0.07, jaw: 0 }, { t: 0.86, e: 'out', lx: 0.24, ly: -0.2, lz: 0.34, jaw: 0.4 }]),
    // Shut up like a box, claws before the face.
    sleep: k(5200, low, [{ t: 0.5, hipY: -0.285, hipRx: 0.015 }]),
    // Look how big I am. No, look how big I am.
    squabble: k(2400, { hipRx: -0.12, hipY: 0.06, jaw: 0.4 }, [{ t: 0.14, e: 'out', hipRx: -0.3, hipY: 0.16, rx: -0.36, ry: 0.7, rz: -0.06, rp: -1, lx: 0.36, ly: 0.7, lz: -0.06, lp: -1, jaw: 1, draw: -0.3 }, { t: 0.26, jaw: 0.1 }, { t: 0.34, jaw: 1 }, { t: 0.42, jaw: 0.1 }, { t: 0.54, e: 'in', hipZ: 0.16, hipRx: 0.02, rx: -0.04, ry: 0.16, rz: 0.3, rp: 0, lx: 0.04, ly: 0.16, lz: 0.3, lp: 0, jaw: 0.9 }, { t: 0.7, hipZ: -0.06, rx: -0.2, ry: 0.4, lx: 0.2, ly: 0.4, jaw: 0.2 }]),
    drink: k(2600, { hipRx: 0.3, hipY: -0.12, rx: -0.1, ry: -0.2, lx: 0.1, ly: -0.2 }, [{ t: 0.3, hipRx: 0.36, jaw: 0.2 }, { t: 0.5, hipRx: 0.28, jaw: 0 }, { t: 0.7, hipRx: 0.36, jaw: 0.2 }]),
  };
}

/** Beetles: no hands to speak of, so the whole front goes down and works. */
const beetle: Set = {
  graze: maker(1)(2600, { hipRx: 0.22, hipY: -0.06, hdRx: 0.2 }, [{ t: 0.14, hdRx: 0.42, jaw: 0.7 }, { t: 0.24, hdRx: 0.24, jaw: 0 }, { t: 0.38, hdRx: 0.42, hdRy: 0.24, jaw: 0.7 }, { t: 0.5, jaw: 0, hdRx: 0.24 }, { t: 0.66, hdRx: 0.42, hdRy: -0.24, jaw: 0.7 }, { t: 0.8, jaw: 0, hdRx: 0.24 }]),
  // Rolling something that matters to it a great deal.
  dig: maker(1)(1300, { hipRx: 0.3, hipY: -0.03 }, [{ t: 0.2, ry: 0.26, rz: 0.14, hipRz: 0.08 }, { t: 0.42, ry: 0, rz: -0.14 }, { t: 0.6, ly: 0.26, lz: 0.14, hipRz: -0.08 }, { t: 0.84, ly: 0, lz: -0.14 }]),
  sleep: maker(1)(5200, { hipY: -0.26, limp: 0.3 }, [{ t: 0.5, hipY: -0.25 }]),
  drink: maker(1)(2400, { hipRx: 0.3, hipY: -0.1, hdRx: 0.26 }, [{ t: 0.3, hdRx: 0.36 }, { t: 0.5, hdRx: 0.24 }, { t: 0.7, hdRx: 0.36 }]),
  squabble: maker(1)(1700, { hipRx: -0.1, hipY: 0.05, jaw: 0.4 }, [{ t: 0.18, e: 'out', hipRx: -0.3, hipY: 0.12, ry: 0.4, ly: 0.4, jaw: 1 }, { t: 0.4, e: 'in', hipRx: 0.1, hipZ: 0.24, ry: 0, ly: 0, jaw: 0.2 }, { t: 0.6, hipZ: 0.2, hipRz: 0.14 }, { t: 0.76, hipZ: 0.1, hipRz: -0.1 }]),
};

/** Snakes: `sp`, `ch`, `hd` shape what is raised, `draw` 1 is the ring behind it. */
function coils(p: { base: readonly [number, number]; head: readonly [number, number] }): Set {
  const k = maker((p.head[0] - p.base[0]) / 1.8), flat: PoseSpec = { hipY: -0.06, spRx: 1.02, chRx: 0.42, hdRx: -0.9, hdRy: 0.1 };
  return {
    // Chin on its own coils, in the sun. The tongue is awake.
    bask: k(6400, flat, [{ t: 0.4, spRx: 0.99, chRy: 0.14 }, { t: 0.46, jaw: 0.14 }, { t: 0.5, jaw: 0 }, { t: 0.54, jaw: 0.14 }, { t: 0.58, jaw: 0 }, { t: 0.8, chRy: -0.12 }]),
    sleep: k(6000, { ...flat, spRx: 1.12, chRx: 0.36, chRy: 0.5, hdRy: 0.4 }, [{ t: 0.5, spRx: 1.1 }]),
    // Up as far as it goes, to and fro: it is only looking, and nobody believes that.
    watch: k(5200, { hipY: 0.14, spRx: -0.24, chRx: -0.1, hdRx: 0.3 }, [{ t: 0.22, spRz: 0.2, chRz: 0.12, chRy: 0.4 }, { t: 0.36, jaw: 0.2 }, { t: 0.4, jaw: 0 }, { t: 0.5, spRz: 0, chRz: 0, chRy: 0 }, { t: 0.74, spRz: -0.2, chRz: -0.12, chRy: -0.4 }, { t: 0.86, jaw: 0.2 }, { t: 0.9, jaw: 0 }]),
    drink: k(2600, { ...flat, spRx: 1.2, chRx: 0.5, hdRx: -0.7, draw: -0.3 }, [{ t: 0.3, hdRx: -0.62, jaw: 0.16 }, { t: 0.5, hdRx: -0.72, jaw: 0 }, { t: 0.7, hdRx: -0.62, jaw: 0.16 }]),
    // Nothing to be seen but sand. It has felt every step since one left the road.
    buried: k(4000, { hipY: -2.6, spRx: 0.36, chRx: -0.5, hdRx: -0.6 }, []),
  };
}

/** Great birds on the ground: they walk like somebody who has lost something. */
function birds(p: BeastPlan): Set {
  const k = maker(legTop(p.hind) / 1.06), stoop: PoseSpec = { hipRx: 0.42, hipY: -0.1, chRx: 0.62, hdRx: 0.1, tailX: 0.2 };
  return {
    graze: k(2600, stoop, [{ t: 0.1, e: 'in3', chRx: 0.95, hdRx: 0.26, jaw: 0.4 }, { t: 0.18, e: 'out', chRx: 0.6, jaw: 0 }, { t: 0.3, e: 'in3', chRx: 0.95, chRy: 0.2, hdRx: 0.26, jaw: 0.4 }, { t: 0.38, e: 'out', chRx: 0.55, chRy: 0.2, jaw: 0 }, { t: 0.5, e: 'out', hipRx: 0.05, chRx: -0.1, chRy: 0, hdRx: -0.1, hdRy: 0.7 }, { t: 0.66, hipRx: 0.05, chRx: -0.1, hdRx: -0.1, hdRy: 0.7 }, { t: 0.72, e: 'out', hdRy: -0.6 }, { t: 0.86, hipRx: 0.1, chRx: 0, hdRy: -0.6 }]),
    // Wings half out over it: mine.
    feed: k(1900, { ...stoop, wFold: -0.45, wUp: 0.35, wCup: -0.3 }, [{ t: 0.14, e: 'in3', chRx: 1, jaw: 0.6 }, { t: 0.22, jaw: 0 }, { t: 0.36, e: 'out', hipZ: -0.12, chRx: 0.4, hdRz: 0.4, wUp: 0.5 }, { t: 0.48, hdRz: -0.35 }, { t: 0.6, e: 'in3', hipZ: 0, chRx: 1, hdRz: 0, jaw: 0.6 }, { t: 0.68, jaw: 0 }, { t: 0.82, e: 'out', chRx: 0.45, chRy: 0.2 }]),
    preen: k(3800, {}, [{ t: 0.12, chRy: 1.2, chRx: 0.3, hdRy: 0.8, hdRx: 0.6, wFoldD: 0.12, wUpD: 0.3 }, ...[0.2, 0.27, 0.34, 0.41, 0.48].map((t, i) => ({ t, chRx: 0.34 + 0.1 * (i % 2), hdRx: 0.6 + 0.2 * (i % 2), jaw: 0.2 * (i % 2) })), { t: 0.6, chRy: 0, chRx: 0, hdRy: 0, hdRx: 0, jaw: 0, wFoldD: 0, wUpD: 0 }, { t: 0.72, wFold: -0.8, wUp: 0.5 }, { t: 0.8, wFold: -0.7, wUp: 0.2 }, { t: 0.88, wFold: -0.8, wUp: 0.5 }]),
    // Down on its breast with the head laid back between the shoulders.
    sleep: k(5000, { hipY: -0.6, hipRx: 0.2, chRx: 0.1, chRy: 1.25, neckS: 0.4, hdRy: 0.9, hdRx: 0.5, wFold: -0.06, wUp: -0.05 }, [{ t: 0.5, hipY: -0.585 }]),
    watch: k(4200, { hipRx: -0.1, chRx: -0.16 }, [{ t: 0.08, e: 'out3', hdRy: 0.8, hdRz: 0.2 }, { t: 0.3, hdRy: 0.8, hdRz: 0.2 }, { t: 0.36, e: 'out3', hdRy: 0.1, hdRz: -0.4 }, { t: 0.55, hdRy: 0.1, hdRz: -0.4 }, { t: 0.6, e: 'out3', hdRy: -0.8, hdRz: 0.1 }, { t: 0.86, hdRy: -0.8, hdRz: 0.1 }]),
    drink: k(3000, { ...stoop, chRx: 0.9 }, [{ t: 0.2, jaw: 0.2 }, { t: 0.4, e: 'out', hipRx: 0, chRx: -0.5, hdRx: -0.3, jaw: 0.1 }, { t: 0.6, hipRx: 0, chRx: -0.5, hdRx: -0.3, jaw: 0 }]),
  };
}

/** Drakes and their kin: a long neck, a long tail, and all day. */
function drakes(p: BeastPlan): Set {
  const k = maker(legTop(p.hind) / 1.66), down: PoseSpec = { hipY: -0.82, chRx: 0.52, hdRx: -0.1, tailY: 0.5, wFold: -0.04, wUp: -0.06 };
  return {
    // Curled up, nose to tail. One of them is always warm.
    sleep: k(6400, { ...down, chRy: 0.75, hdRy: 0.4, neckS: -0.1 }, [{ t: 0.5, hipY: -0.8, chRx: 0.5 }]),
    bask: k(7000, { ...down, chRx: 0.1, wFold: -0.5, wUp: -0.05, wCup: -0.2 }, [{ t: 0.3, chRy: 0.4, hdRy: 0.2 }, { t: 0.42, jaw: 0.3 }, { t: 0.5, jaw: 0 }, { t: 0.75, chRy: -0.4, hdRy: -0.2 }]),
    watch: k(5200, { chRx: -0.16, neckS: 0.1 }, [{ t: 0.16, chRy: 0.6, hdRy: 0.35 }, { t: 0.38, chRy: 0.64, hdRy: 0.45, hdRz: 0.2 }, { t: 0.56, chRy: -0.55, hdRy: -0.3, hdRz: 0 }, { t: 0.84, chRy: -0.6, hdRy: -0.4, hdRz: -0.18 }]),
    preen: k(4800, {}, [{ t: 0.14, chRy: 1.3, chRx: 0.1, neckS: 0.1, hdRy: 0.7, hdRx: 0.5, wUpD: 0.12 }, ...[0.24, 0.32, 0.4, 0.48, 0.56].map((t, i) => ({ t, chRx: 0.12 + 0.07 * (i % 2), hdRx: 0.55 + 0.12 * (i % 2), jaw: 0.14 * (i % 2) })), { t: 0.7, chRy: 0, chRx: 0, neckS: 0, hdRy: 0, hdRx: 0, jaw: 0, wUpD: 0 }, { t: 0.8, wFold: -0.6, wUp: 0.5 }, { t: 0.9, wFold: -0.5, wUp: 0.2 }]),
    drink: k(2800, { hipRx: 0.1, chRx: 0.86, hdRx: -0.1 }, [{ t: 0.3, jaw: 0.2, hdRx: 0 }, { t: 0.5, jaw: 0, hdRx: -0.12 }, { t: 0.7, jaw: 0.2, hdRx: 0 }]),
    feed: k(1900, { hipRx: 0.1, chRx: 0.86, hdRx: 0 }, [{ t: 0.14, jaw: 0.6 }, { t: 0.22, jaw: 0 }, { t: 0.36, hipZ: -0.16, chRx: 0.6, hdRz: 0.5 }, { t: 0.5, hdRz: -0.5 }, { t: 0.66, hipZ: 0, chRx: 0.86, hdRz: 0, jaw: 0.4 }, { t: 0.76, jaw: 0 }]),
  };
}

/** Bellies on the ground already: toads, lurkers, salamanders. They do little, and for a long time. */
function low(p: BeastPlan): Set {
  const k = maker(legTop(p.hind) / 0.88), drop = p.hind.a > 0.5 ? -0.04 : -0.1;
  return {
    // Mouth open, eyes shut, like something that has been a log for years.
    bask: k(6000, { hipY: drop * 0.6, plant: 1, chRx: -0.1, jaw: 0.34 }, [{ t: 0.3, chRx: -0.14, jaw: 0.38 }, { t: 0.62, chRx: -0.1, jaw: 0.36 }, { t: 0.68, e: 'in3', jaw: 0 }, { t: 0.8, jaw: 0, chRy: 0.12 }]),
    sleep: k(5600, { hipY: drop, plant: 1, chRx: 0.1, hdRx: 0.06 }, [{ t: 0.5, hipY: drop + 0.02, spRx: -0.03 }]),
    watch: k(5400, { plant: 1, chRx: -0.12 }, [{ t: 0.2, chRy: 0.3, hdRy: 0.2 }, { t: 0.45, chRy: 0.32, hdRy: 0.2 }, { t: 0.56, chRy: -0.3, hdRy: -0.2 }, { t: 0.84, chRy: -0.32, hdRy: -0.2 }]),
    drink: k(2800, { plant: 1, hipRx: 0.05, chRx: 0.2, hdRx: 0.06 }, [{ t: 0.3, jaw: 0.16 }, { t: 0.5, jaw: 0 }, { t: 0.7, jaw: 0.16 }]),
  };
}

/** Null: an ordinary body, see pastimes.ts. */
export function strangerPastimes(s: RigSpec): Set | null {
  const p = s.plan;
  if (!p) return null;
  if (p.k === 'crawler') return p.claw ? claws(p) : p.legs.length < 4 ? beetle : null;
  if (p.k === 'serpent') return coils(p);
  if (p.k !== 'beast') return {};
  // Four legs under wings lie down like a drake, whatever they are covered with.
  if (p.flyer) return p.hips[1] > -0.3 ? birds(p) : drakes(p);
  return (p.hind.splay ?? 0) > 0.5 ? low(p) : null;
}
