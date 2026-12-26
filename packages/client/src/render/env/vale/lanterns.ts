import { VALE_STRUCTURES, valeRoadDistance, valeScatter, valeSmall, valeVillages, type StructureKind } from '@frontier/shared';
import { shineOf } from '../continent/lamps.ts';
import { lanternsBeside } from '../continent/lanterns.ts';
import { inPack } from '../kit/structures.ts';
import type { Dressing } from './dressing.ts';

/** Lanterns beside the ways of the three villages, by the rule of every town (continent/lanterns.ts): where neither a lamp nor a window throws any light. */
let made: Dressing[] | null = null;
export function valeLanterns(): readonly Dressing[] {
  if (made) return made;
  const near = (p: { x: number; z: number }, r: number): boolean => valeVillages().some(({ town: t }) => Math.hypot(t.x - p.x, t.z - p.z) < r);
  made = lanternsBeside(
    valeVillages().flatMap(({ town: t }) => t.streets.map((s) => ({ line: s.line, half: s.half + s.more, dark: s.kind === 'main' && t.input.stage >= 5 ? 0 : 8 }))), valeVillages().flatMap(({ town: t }) => (t.market ? [t.market.rim] : [])),
    [...VALE_STRUCTURES, ...valeSmall()].filter((s) => near(s, 150)), valeScatter().filter((t) => t.h > 3 && near(t, 150)), [], valeRoadDistance,
  ).map((b): Dressing => ({ kind: 'crook_light', x: b.x, z: b.z, yaw: b.yaw, s: 1, look: b.seed - inPack('home_trim', 'crook_light', 0) }));
  return made;
}
/** What fires, lamps, windows and lanterns throw on the ground, one circle each. */
const GLOW: Readonly<Partial<Record<StructureKind, number>>> = { clamp: 6, drawn_clamp: 4, pay_wagon: 7, pit_gate: 6, candle_boats: 5, watch_kettle: 5, carpet_roof: 6, candle_cluster: 7.5, campfire: 7, ember_brazier: 6.5, lamp_post: 6.5, palisade_gate: 7, stone_gate: 7.5, burrow_hut: 4 };
export function valeLamps(): { x: number; z: number; r: number }[] {
  const out: { x: number; z: number; r: number }[] = [], put = (kind: string, x: number, z: number, yaw: number): void => { const l = shineOf(kind), own = GLOW[kind as StructureKind]; if (own) out.push({ x, z, r: own }); else if (l) { const c = Math.cos(yaw), n = Math.sin(yaw); out.push({ x: x + l.x * c + l.z * n, z: z - l.x * n + l.z * c, r: l.r }); } };
  // Out in the wild nobody sits behind a window.
  for (const s of VALE_STRUCTURES) if (s.kind in GLOW || valeVillages().some(({ town: t }) => Math.hypot(t.x - s.x, t.z - s.z) < 150)) put(s.kind, s.x, s.z, s.yaw);
  for (const q of valeLanterns()) put(q.kind, q.x, q.z, q.yaw);
  return out;
}
