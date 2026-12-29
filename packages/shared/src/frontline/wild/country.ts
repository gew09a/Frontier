import { cos, hypot, sin } from '../../exact.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { WILD_KINDS, type WildKind } from './beasts.ts';
import { levelFor } from './natures.ts';
import type { Nature, WildWay } from './types.ts';

/**
 * Who lives where, worked out of the country alone and always the same: no list of places, so a land drawn anew is full of life as soon as it is
 * there. The country is laid out in squares of 232 m, each of four tiles, and in each square one tile has a herd (with whatever hunts it), one what is
 * small and many, one somebody who has his ground for himself, and one whatever the ground itself has to give: water, old stones, or what lies in the
 * earth. So there is something of each sort within sight nearly everywhere, and never the same mixture twice.
 */
export const TILE_M = 116;
export interface WildOne { readonly key: string; readonly kind: WildKind; readonly x: number; readonly z: number; readonly roam: number; readonly level: number }
export interface WildGroup { readonly id: string; /** The cells ask by its middle. */ readonly x: number; readonly z: number; readonly kind: WildKind; readonly ones: readonly WildOne[] }
/** What one has to know of the ground (ground.ts). A test makes one of its own. */
export interface Ground {
  /** May something wild stand here, and may something that starts a fight? */ free(x: number, z: number, mild: boolean): boolean;
  /** Null: nobody's country. */ nature(x: number, z: number): Nature | null;
  /** By day. */ power(x: number, z: number): number;
  wet(x: number, z: number): boolean;
  /** What stands there from before anybody's time. */ readonly stones: readonly { readonly x: number; readonly z: number; readonly r: number }[];
}

type Part = 'herd' | 'many' | 'few' | 'odd';
/** The four tiles of a square, in every order there is. */
const PARTS: readonly (readonly Part[])[] = (() => { const out: Part[][] = [], go = (have: Part[], left: Part[]): void => { if (!left.length) out.push(have); left.forEach((p, i) => go([...have, p], left.filter((_, k) => k !== i))); }; go([], ['herd', 'many', 'few', 'odd']); return out; })();
/** Under this much power somebody has only just come through: herds, small things and the odd stray, and nothing that comes in a pack. */
const GENTLE = 97;
/** And under this much a pack is a pair: three at once are beyond whoever still wears what the camp hands out (tests/bots/frontEven.ts). */
const PAIRS = 108;
/** And of the small ones that come in heaps so many: in three films with real keys all five deaths were heaps of five to eight Slipper Crabs. */
const FEW_SMALL = 4;
/** How far apart they stand, how far they stray, by the way they live. */
const HOW: Readonly<Record<WildWay, readonly [apart: number, roam: number]>> = { herd: [3.3, 12], pack: [2.6, 11], swarm: [1.9, 6], flock: [2.6, 5], lone: [4, 14], ambush: [8, 2], water: [4.5, 5], stones: [3, 5], giant: [0, 16], back: [4, 13] };
/** A pack lies so far from its herd: near enough to go for it, and far enough that whoever takes a goat has only the goat. */
const HUNTS_M = [25, 30] as const;

function choose(ways: readonly WildWay[], nature: Nature, power: number, night: boolean, rng: () => number): WildKind | null {
  const all = WILD_KINDS.filter((k) => ways.includes(k.way) && k.in.includes(nature) && (k.from ?? 0) <= power && (k.to ?? 999) >= power && (k.when !== (night ? 'day' : 'night'))), dark = all.filter((k) => k.when === 'night'), list = night && dark.length > 0 && rng() < 0.8 ? dark : all;
  let sum = 0; for (const k of list) sum += k.often ?? 1;
  let roll = rng() * sum; for (const k of list) if ((roll -= k.often ?? 1) <= 0) return k;
  return null;
}
/** The first right spot of a tile, or null. `r`: that much room round it is asked for as well, roughly. */
function spotIn(i: number, j: number, g: Ground, mild: boolean, r: number, rng: () => number, ok?: (x: number, z: number) => boolean): { x: number; z: number } | null {
  for (let k = 0; k < 14; k++) {
    const x = (i + 0.08 + rng() * 0.84) * TILE_M, z = (j + 0.08 + rng() * 0.84) * TILE_M;
    if (!g.free(x, z, mild) || (ok && !ok(x, z))) continue;
    if (k < 9 && r > 0 && [0, 1, 2, 3].filter((q) => g.free(x + sin(q * 1.571) * r, z + cos(q * 1.571) * r, mild)).length < 3) continue;
    return { x, z };
  }
  return null;
}
/** Its people round a point, as many as find room. */
function gather(id: string, kind: WildKind, at: { x: number; z: number }, share: number, power: number, g: Ground, rng: () => number): WildGroup | null {
  const [least, most] = kind.n, many = Math.max(1, Math.round((least + Math.floor(rng() * (most - least + 1))) * share)), n = power >= PAIRS ? many : kind.way === 'pack' ? Math.min(2, many) : kind.way === 'swarm' ? Math.min(FEW_SMALL, many) : many, [apart, roam] = HOW[kind.way], turn = rng() * 6.28, ones: WildOne[] = [];
  for (let k = 0, tries = 0; ones.length < n && tries < n * 3; k++, tries++) {
    const a = turn + k * 2.4, d = n === 1 ? 0 : apart * Math.sqrt(k + 0.4), x = at.x + sin(a) * d, z = at.z + cos(a) * d;
    if (g.free(x, z, kind.mild)) ones.push({ key: `${id}.${ones.length}`, kind, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, roam: kind.way === 'herd' && n < 4 ? 9 : roam, level: levelFor(power + kind.more) });
  }
  return ones.length > 0 ? { id, x: at.x, z: at.z, kind, ones } : null;
}

/** Where no army is any more, the country fills up: so often one more herd or swarm in a tile, and so often somebody who had gone for good. */
const AGAIN = { more: 0.45, back: 0.3 } as const;
/**
 * Who lives in this tile, by day or by night. The names of whoever is there at both times are the same, so nobody is born again at dusk.
 * `ours`: the place it belongs to is secured; then there are more of them, and some that are seen nowhere else.
 */
export function wildTile(i: number, j: number, night: boolean, g: Ground, ours = false): readonly WildGroup[] {
  const bi = Math.floor(i / 2), bj = Math.floor(j / 2), order = PARTS[hashString(`square ${bi} ${bj}`) % PARTS.length]!, part = order[(i - bi * 2) + (j - bj * 2) * 2]!, out: WildGroup[] = [];
  const rng = mulberry32(hashString(`wild ${i} ${j}`)), dark = mulberry32(hashString(`wild ${i} ${j} ${night ? 'night' : 'day'}`));
  const put = (tag: string, ways: readonly WildWay[], from: () => number, o: { share?: number; near?: { x: number; z: number }; ok?: (x: number, z: number) => boolean } = {}): WildGroup | null => {
    const mild = ways[0] === 'herd' || ways[0] === 'flock', at = o.near ?? spotIn(i, j, g, mild, ways[0] === 'herd' ? 9 : 4, from, o.ok); if (!at) return null;
    const nature = g.nature(at.x, at.z); if (!nature) return null;
    const power = g.power(at.x, at.z), kind = choose(ways, nature, power, night, from); if (!kind) return null;
    const q = gather(`${i}.${j}.${tag}.${kind.id}`, kind, at, (o.share ?? 1) * (power < GENTLE && !kind.mild ? 0.6 : 1), power, g, from); if (q) out.push(q); return q;
  };
  if (part === 'herd') {
    const herd = put('herd', ['herd'], rng), roll = dark();
    if (herd && g.power(herd.x, herd.z) >= GENTLE && roll < (night ? 0.75 : 0.55)) {
      for (let k = 0; k < 8; k++) { const a = dark() * 6.28, d = HUNTS_M[0] + dark() * (HUNTS_M[1] - HUNTS_M[0]), at = { x: herd.x + sin(a) * d, z: herd.z + cos(a) * d }; if (g.free(at.x, at.z, false)) { put('hunt', ['pack'], dark, { near: at }); break; } }
    }
  } else if (part === 'many') {
    const roll = dark(); put('many', roll < 0.62 ? ['swarm'] : roll < 0.8 && !night ? ['flock'] : ['pack'], dark) ?? put('many', ['swarm', 'flock'], dark);
    if (rng() < 0.25) put('some', ['flock'], rng);
  } else if (part === 'few') {
    const roll = dark(); put('few', roll < 0.22 ? ['giant'] : ['lone'], dark) ?? put('few', ['lone'], dark);
    put('some', rng() < 0.75 ? ['herd'] : ['flock'], rng, { share: 0.55 });
  } else {
    const mx = (i + 0.5) * TILE_M, mz = (j + 0.5) * TILE_M, old = g.stones.find((s) => hypot(s.x - mx, s.z - mz) < TILE_M * 0.8);
    if (old) for (let k = 0; k < 10; k++) { const a = dark() * 6.28, d = old.r + 7 + dark() * 14, at = { x: old.x + sin(a) * d, z: old.z + cos(a) * d }; if (g.free(at.x, at.z, false)) { put('old', ['stones'], dark, { near: at }); break; } }
    const wet = (x: number, z: number): boolean => { for (let q = 0; q < 8; q++) if (g.wet(x + sin(q * 0.785) * 11, z + cos(q * 0.785) * 11)) return true; return false; };
    const pond = put('wet', ['water'], dark, { ok: wet });
    if (!pond) { put('deep', ['ambush'], dark); const more = rng(); if (more < 0.7) put('some', more < 0.25 ? ['flock'] : ['swarm'], rng); } else if (rng() < 0.3) put('some', ['flock'], rng);
  }
  if (ours) {
    const again = mulberry32(hashString(`wild ${i} ${j} ours`));
    if (again() < AGAIN.more) put('more', again() < 0.6 ? ['herd'] : ['swarm'], again, { share: 0.7 });
    if (again() < AGAIN.back) put('back', ['back'], again, { ok: (x, z) => g.power(x, z) >= GENTLE });
  }
  return out;
}
