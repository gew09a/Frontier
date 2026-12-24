import type { StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import type { Ground } from './furnish.ts';
import { from, type Pt } from './shape.ts';
import type { Door, Market, TownInput } from './types.ts';

/**
 * The market place has an order: what the town is proud of stands in the middle, on the side of the street; the stalls stand
 * back to back in rows with room for two baskets between them; in the corners trees grow out of rings of stone; the well is
 * where the houses are, for those who live there. Posts keep the carts out.
 */
const STALLS: readonly number[] = [0, 0, 0, 0, 2, 5, 8, 12];
/** What may stand on it, whatever is wanted elsewhere. */
export const ON_MARKET: ReadonlySet<StructureKind> = new Set<StructureKind>(['fountain', 'well', 'statue', 'notice_board', 'market', 'campfire', 'banner', 'gibbet', 'waystone']);
export interface MarketSpots { wake: Door; stone: Door; chest: Door }

export function setMarket(g: Ground, m: Market, o: TownInput, wanted: readonly StructureKind[], r: Rng): MarketSpots {
  const at = (u: number, v: number): Pt => from(m, u, v), { hx, hz, yaw } = m, big = o.stage >= 5, side = r() < 0.5 ? 1 : -1, seed = (): number => Math.floor(r() * 1e8), has = (k: StructureKind): boolean => wanted.includes(k);
  const put = (k: StructureKind, u: number, v: number, turn = 0, opt: Parameters<Ground['put']>[4] = {}): boolean => { const p = at(u, v); return g.put(k, p.x, p.z, yaw + turn, { seed: seed(), ...opt }) !== null; };
  const door = (k: string, u: number, v: number, turn: number): void => { g.door(k, { ...at(u, v), yaw: yaw + turn }); };
  // The way in from the street stays open, and so does the middle aisle.
  const spots: MarketSpots = { stone: { ...at(-side * (hx - 3.2), hz - 2.8), yaw: yaw + side * 0.9 }, wake: { ...at(-side * (hx - 6.6), hz - 5.4), yaw }, chest: { ...at(side * (hx - 1.6), -hz + 3), yaw: yaw - side * 1.57 } };
  g.keep(spots.stone.x, spots.stone.z, 1.9); g.keep(spots.wake.x, spots.wake.z, 1.3);
  // ── What the place is proud of, and the water ──
  const proud: StructureKind | null = has('statue') ? 'statue' : has('fountain') ? 'fountain' : has('campfire') ? 'campfire' : has('well') ? 'well' : null, pu = big ? -side * hx * 0.22 : 0, pv = big ? hz * 0.12 : 0;
  if (proud) { put(proud, pu, pv, 0, { large: true, any: true }); door(proud, pu + 2.6, pv + 1, 0); g.keep(at(pu, pv).x, at(pu, pv).z, proud === 'fountain' ? 3.6 : 2.9); }
  const water: StructureKind | null = has('fountain') && proud !== 'fountain' ? 'fountain' : has('well') && proud !== 'well' ? 'well' : null;
  if (water) { const u = -side * (hx - 5), v = -hz + 4.6; if (put(water, u, v, 0, { large: true, gap: 0.4 })) { door(water, u + side * 2.2, v + 1.2, 0); put('trough', u + side * 0.2, v - 2.4, 0, { gap: 0.2 }); } }
  // ── Trees in their rings, each with somewhere to sit ──
  const rings: [number, number][] = big ? [[side * (hx - 4), hz - 4], [-side * (hx - 11.5), -hz + 4]] : [[side * (hx - 3.6), -hz + 3.4]];
  for (const [u, v] of rings) if (put('tree_ring', u, v, r() * 6, { gap: 0.6 })) { const p = at(u, v); g.trees.push({ ...p, on: 'square', roll: r() }); for (const a of [0, Math.PI]) { const b = from({ ...p, yaw: yaw + a + 0.4 }, 0, 3.1); g.put('stone_bench', b.x, b.z, yaw + a + 0.4, { gap: 0.05 }); } }
  // ── Stalls: rows across the place, back to back, aisles between them ──
  const n = Math.max(STALLS[o.stage]!, wanted.filter((k) => k === 'market').length); let stood = 0;
  for (const [v, turn] of [[-hz * 0.34 + 1.35, 0], [-hz * 0.34 - 1.35, Math.PI], [hz * 0.5, Math.PI], [-hz * 0.34 - 6.6, 0]] as const) for (let k = 0; k < 5 && stood < n; k++) {
    const u = side * (hx - 3.4 - k * 4.5); if (Math.abs(u) > hx - 2.4 || (u * side < -hx * 0.05 && big) || Math.abs(v) > hz - 2) continue;
    if (!put('market', u, v, turn, { large: true, gap: 0.5 })) continue;
    stood++; const out = turn ? -1 : 1; door('market', u, v + out * 2.3, turn);
    if (r() < 0.75) put('produce', u + 1.2 * (r() < 0.5 ? 1 : -1), v + out * 1.75, turn, { gap: 0 });
    if (k % 2 === 0) put(r() < 0.5 ? 'crates' : r() < 0.5 ? 'barrels' : 'sack_heap', u + side * 2.75, v - out * 0.3, 0, { gap: 0.05 });
  }
  // ── The board where everybody comes past, a cart, somewhere to sit ──
  if (has('notice_board')) for (const [u, v, turn] of [[-side * (hx * 0.36), hz - 1.4, Math.PI], [side * (hx * 0.3), hz - 1.4, Math.PI], [0, hz - 1.2, 0]] as const) if (put('notice_board', u, v, turn, { large: true, gap: 0.3 })) { door('notice_board', u, v - 1.7, Math.PI); break; }
  if (has('banner')) { put('banner', pu + 3.2, pv + 1.4, 0, { large: true }); put('banner', pu - 3.2, pv + 1.4, 0, { large: true }); }
  if (has('gibbet')) { put('gibbet', side * hx * 0.1, -hz + 2.4, 0, { large: true, gap: 0.5 }); }
  if (big) { put('cart', side * (hx * 0.12), -hz * 0.55, 0.5, { gap: 0.3 }); put('hand_cart', -side * hx * 0.45, -hz * 0.1, 1.2, { gap: 0.3 }); for (const [u, v, t] of [[pu, pv - 3.6, Math.PI], [pu - 3.8, pv, -Math.PI / 2], [pu + 3.8, pv, Math.PI / 2]] as const) put('stone_bench', u, v, t, { gap: 0.2 }); }
  // ── Light in the corners, posts along the street ──
  if (big) { for (const u of [-hx + 1, hx - 1]) for (const v of [-hz + 1.2, hz - 1.1]) put('lamp_post', u, v, 0, { large: true, gap: 0.1 }); for (let u = -hx + 1.6; u < hx - 1; u += 2.35) if (Math.abs(u) > 2.4) put('bollard', u, hz - 0.35, 0, { gap: 0 }); }
  return spots;
}

/** Before there are streets: a fire, tents round it with their backs to the wind, what people have brought with them, and one track that goes past. */
export function setCamp(g: Ground, o: TownInput, r: Rng): MarketSpots {
  const mid = { x: o.x, z: o.z, yaw: o.yaw }, at = (a: number, d: number): Pt => ({ x: o.x + Math.sin(a) * d, z: o.z + Math.cos(a) * d }), seed = (): number => Math.floor(r() * 1e8), tents = o.stage === 1 ? 2 : 6, wind = r() * 6.28;
  // Beside the track, not on it.
  let from0 = mid; for (let i = 0; i < 40; i++) { const p = at(i * 2.4, 3 + i * 0.35); if (g.edge(p) > 5.5) { from0 = { ...p, yaw: o.yaw }; break; } }
  const on = (a: number, d: number): Pt => ({ x: from0.x + Math.sin(a) * d, z: from0.z + Math.cos(a) * d });
  g.put('campfire', from0.x, from0.z, 0, { large: true, any: true }); g.door('campfire', { ...on(wind, 1.8), yaw: wind + Math.PI }); g.keep(from0.x, from0.z, 1.6); g.patches.push({ x: from0.x, z: from0.z, yaw: wind, hx: o.stage === 1 ? 2.4 : 3.8, hz: o.stage === 1 ? 2.2 : 3.6, of: 'yard' });
  for (let i = 0, k = 0; k < tents && i < 30; i++) { const a = wind + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (o.stage === 1 ? 0.8 : 0.62) + (r() - 0.5) * 0.2, p = on(a, (o.stage === 1 ? 4.6 : 6.4) + r() * 1.6); if (g.put('tent', p.x, p.z, a + Math.PI + (r() - 0.5) * 0.4, { large: true, seed: seed(), gap: 0.5 })) { g.door('tent', { ...on(a, 3.4), yaw: a + Math.PI }); k++; } }
  const lay = (k: StructureKind, a: number, d: number, turn = 0): void => { const p = on(wind + a, d); g.put(k, p.x, p.z, wind + a + turn, { seed: seed(), gap: 0.2 }); };
  lay('log_pile', 2.7, 3.2, 1.2); lay('bench', 0.5, 2.3, Math.PI); lay('bench', -0.7, 2.4, Math.PI); lay('chop_block', 2.2, 3.4);
  if (o.stage > 1) { lay('cart', 3.1, 6.6, 0.5); lay('barrels', 2.4, 5.4); lay('crates', 2.1, 6.2); lay('wash_line', -2.5, 8.2, 0.3); lay('horse_line', 3.7, 9.2); lay('sack_heap', 2.7, 5); const b = on(wind + 3.4, 4.6); if (g.put('notice_board', b.x, b.z, wind + 3.4 + Math.PI, { large: true, gap: 0.2 })) g.door('notice_board', { ...on(wind + 3.4, 2.9), yaw: wind + 3.4 }); }
  return { stone: { ...on(wind + 4.2, 5), yaw: wind + 4.2 + Math.PI }, wake: { ...on(wind + 1.2, 2.6), yaw: wind }, chest: { ...on(wind + 3, 4), yaw: wind } };
}
