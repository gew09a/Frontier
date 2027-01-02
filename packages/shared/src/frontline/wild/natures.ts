import { alike } from '../../continent/nearBiomes.ts';
import { hypot } from '../../exact.ts';
import type { BiomeId } from '../../continent/api.ts';
import { hashString } from '../../rng.ts';
import { LAID_EXITS } from '../laid.ts';
import { NEAR_LANDS } from '../near/lands.ts';
import { FRONT_PLAN } from '../plan.ts';
import { strengthFor } from '../size.ts';
import type { LandDef } from '../types.ts';
import { WILD_KINDS, type WildKind } from './beasts.ts';
import type { Nature } from './types.ts';

/** Countries that are something of their own, whatever grows there. Any other goes by what grows on the spot, so a country drawn tomorrow needs no line. */
const OF_COUNTRY: Readonly<Record<string, Nature>> = { f_strand: 'strand', f_longgrass: 'grass', f_bellows: 'fire', f_underbough: 'wood', f_shoulder: 'high', f_teeth: 'salt', f_fen: 'fen', f_falls: 'falls', f_steps: 'steps', f_drums: 'drums', f_seat: 'seat', f_larder: 'field', f_forest: 'wood', f_highwood: 'wood' };
const OF_BIOME: Readonly<Record<BiomeId, Nature>> = alike({
  meadow: 'field', downs: 'field', oasis: 'field', marsh: 'fen', broadleaf: 'wood', oldgrowth: 'wood', mangrove: 'fen', jungle: 'wood', conifer: 'wood', taiga: 'wood', beach: 'strand', seacliff: 'strand', heath: 'strand', saltflat: 'salt',
  alpine: 'high', tundra: 'high', glacier: 'high', scree: 'high', snowpeak: 'high', steppe: 'grass', scrub: 'grass', savanna: 'grass', dunes: 'grass', mesa: 'fire', badlands: 'fire', ashland: 'fire', lavafield: 'fire', gloam: 'seat', blight: 'seat', stormrock: 'seat', rift: 'seat',
});
/** A patch of these is what it is, in any country. */
const STRONG: ReadonlySet<BiomeId> = new Set<BiomeId>(['oldgrowth', 'jungle', 'ashland', 'lavafield', 'marsh', 'snowpeak', 'glacier']);
/** Where everybody begins and on the plains behind it, wood is wood: wolves and hinds under the trees, goats and flax outside of them. */
const WOODS_IN: ReadonlySet<string> = new Set(['f_strand', 'f_longgrass']), WOODS: ReadonlySet<BiomeId> = new Set<BiomeId>(['conifer', 'broadleaf']);
export const natureOf = (country: string, biome: BiomeId): Nature => (STRONG.has(biome) || (WOODS_IN.has(country) && WOODS.has(biome)) ? OF_BIOME[biome] : OF_COUNTRY[country] ?? OF_BIOME[biome]);
/** Those of a country who come in packs, for whoever sends some (incidents/). */
export function packsOf(country: string | null): readonly WildKind[] {
  const packs = WILD_KINDS.filter((k) => k.way === 'pack' && k.when !== 'night'), n = country === null ? undefined : OF_COUNTRY[country], here = n ? packs.filter((k) => k.in.includes(n)) : [];
  return here.length ? here : packs;
}

// ── How strong the country is ───────────────────────────────────────────────────

/**
 * Danger grows with the way one has come: from the portal, or in a later land from the place behind its gate, to the land's main place. In power
 * (DESIGN-3, section 2). Around the portal it is less than anybody wears who has just come through.
 */
export const WILD_POWER = { first: [88, 165], later: [130, 172], /** Up and down from one stretch of country to the next. */ sway: 6, most: 175 } as const;
const SWAY_M = 420;
const corner = (i: number, j: number): number => (hashString(`wild ${i} ${j}`) % 1000) / 499.5 - 1;
function sway(x: number, z: number): number {
  const u = x / SWAY_M, v = z / SWAY_M, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  return (corner(i, j) * (1 - a) + corner(i + 1, j) * a) * (1 - b) + (corner(i, j + 1) * (1 - a) + corner(i + 1, j + 1) * a) * b;
}
/** `least`, `most`: what the country itself says (lands/), where it says something. */
interface Reach { x: number; z: number; d: number; near: number; far: number; least: number; most: number }
let reaches: { of: unknown; by: Map<string, Reach> } | null = null;
function reachOf(country: string): Reach | null {
  if (reaches?.of !== FRONT_PLAN) {
    const by = new Map<string, Reach>();
    FRONT_PLAN.lands.forEach((l: LandDef, i) => {
      const from = i === 0 ? FRONT_PLAN.portal : l.nodes[0]!, seat = l.nodes.find((n) => n.ring === 4) ?? l.nodes.at(-1)!, [near, far] = i === 0 ? WILD_POWER.first : WILD_POWER.later;
      for (const c of l.countries) by.set(c.id, { x: from.x, z: from.z, d: Math.max(1, hypot(seat.x - from.x, seat.z - from.z)), near, far, least: c.power?.[0] ?? 0, most: c.power?.[1] ?? WILD_POWER.most });
    });
    for (const n of NEAR_LANDS) { const e = LAID_EXITS.find((q) => q.id === n.exit) ?? { x: n.door![0], z: n.door![1] }; for (const c of n.countries) by.set(c.id, { x: e.x, z: e.z, d: 4000, near: c.power?.[0] ?? WILD_POWER.later[0], far: c.power?.[1] ?? WILD_POWER.later[1], least: c.power?.[0] ?? 0, most: c.power?.[1] ?? WILD_POWER.most }); }
    reaches = { of: FRONT_PLAN, by };
  }
  return reaches.by.get(country) ?? null;
}
/** What lives wild at this place has so much power, by day. */
export function wildPower(x: number, z: number, country: string): number {
  const r = reachOf(country); if (!r) return WILD_POWER.first[0];
  const t = Math.min(1.1, hypot(x - r.x, z - r.z) / r.d);
  // Beside the portal nothing sways: whoever comes through for the first time meets the same small things wherever he turns.
  return Math.max(r.least, Math.min(r.most, r.near + (r.far - r.near) * t + sway(x, z) * WILD_POWER.sway * Math.min(1, t * 6)));
}
/** The same as a strength of the engine. */
export const wildStrength = (x: number, z: number, country: string): number => levelFor(wildPower(x, z, country));
export const levelFor = (power: number): number => Math.max(10, Math.round(strengthFor(power) * 10) / 10);
