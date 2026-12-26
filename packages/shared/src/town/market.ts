import { cos, sin } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import type { Ground } from './furnish.ts';
import { evenly, far, from, mix, toRim, within, type Pt } from './shape.ts';
import { straightAhead } from './views.ts';
import type { Door, Market, Street, TownInput } from './types.ts';

/**
 * Where people stand together. On the green of a village lies what everybody needs and nobody owns: the pond, the well, the
 * oven, the stocks, the great tree, and between them the paths that feet have made. On the market of a town the same things
 * have turned to stone: the hall on its pillars at the wide end, with the scales under it, the cross where one swears, and the
 * stalls in a row where the wedge is narrow, because that way everybody has to come past.
 */
export const STALLS: readonly number[] = [0, 0, 0, 0, 1, 5, 8, 11];
/** What may stand on it, whatever is wanted elsewhere. */
export const ON_MARKET: ReadonlySet<StructureKind> = new Set<StructureKind>(['fountain', 'well', 'statue', 'notice_board', 'market', 'campfire', 'banner', 'gibbet', 'waystone', 'market_cross', 'tolbooth', 'cistern', 'altar_stone']);
export interface MarketSpots { wake: Door; stone: Door; chest: Door }
/** So far from its narrow end to the wide one (0..1), and so far from the street to the back (0..1). */
type Over = (t: number, f: number) => Pt;
export function over(m: Market): Over {
  const n = (m.wedge ? m.rim.length - 2 : m.rim.length) / 2, front = m.rim.slice(0, n + 1), back = !m.wedge ? [front[0]!, ...m.rim.slice(n + 1).reverse(), front[n]!] : m.rim.slice(n + 1).reverse(), flip = far(front[0]!, back[0]!) > far(front[n]!, back[n]!);
  const on = (l: readonly Pt[], t: number): Pt => { const k = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(k); return mix(l[i]!, l[i + 1]!, k - i); };
  return (t, f) => { const u = flip ? 1 - t : t; return mix(on(front, u), on(back, u), f); };
}

export function setMarket(g: Ground, m: Market, o: TownInput, wanted: readonly StructureKind[], r: Rng, streets: readonly Street[] = []): MarketSpots {
  const at = over(m), { yaw } = m, seed = (): number => Math.floor(r() * 1e8), has = (k: StructureKind): boolean => wanted.includes(k);
  const put = (k: StructureKind, t: number, f: number, turn = 0, opt: Parameters<Ground['put']>[4] = {}): Pt | null => { const p = at(t, f); return g.put(k, p.x, p.z, yaw + turn, { seed: seed(), ...opt }) ? p : null; };
  /** The first of several places where there is room. */
  const first = (k: StructureKind, spots: readonly (readonly [number, number])[], turn = 0, opt: Parameters<Ground['put']>[4] = {}): Pt | null => { for (const [t, f] of spots) { const p = put(k, t, f, turn, opt); if (p) return p; } return null; };
  const door = (k: string, p: Pt, out: number, turn: number): void => { g.door(k, { ...from({ ...p, yaw: yaw + turn }, 0, out), yaw: yaw + turn }); };
  /** Somebody stands by it and is looked for there: so if none of the good spots is free, then anywhere on the place. */
  const anywhere = (k: StructureKind, spots: readonly (readonly [number, number])[]): Pt | null => first(k, spots, 0, { large: true, gap: 0.3 }) ?? first(k, Array.from({ length: 60 }, (_, i) => [0.1 + (i % 12) * 0.073, 0.12 + Math.floor(i / 12) * 0.19] as const), 0, { large: true, gap: 0.08 });
  const spot = (t: number, f: number, turn = 0): Door => ({ ...at(t, f), yaw: yaw + turn });
  const spots: MarketSpots = m.green ? { stone: spot(0.16, 0.3, 0.4), wake: spot(0.24, 0.42), chest: spot(0.5, 0.92, Math.PI) } : { stone: spot(0.95, 0.24, -0.6), wake: spot(0.88, 0.32), chest: spot(0.97, 0.7, 1.2) };
  g.keep(spots.stone.x, spots.stone.z, 1.9); g.keep(spots.wake.x, spots.wake.z, 1.3);
  // Where a road of the land crosses it a cart still gets through.
  for (const w of g.land.roads) if (w.points.some((p) => far(p, m) < 70)) for (const p of evenly(w.points, 2)) if (far(p, m) < 45 && toRim(m.rim, p) < 1) g.keep(p.x, p.z, 1.15);
  const worn = (a: Pt, b: Pt, half = 0.5): void => { const l = far(a, b); if (l < 2) return; const k = (r() - 0.5) * 0.3, c = mix(a, b, 0.5); g.paths.push({ points: [a, { x: c.x + (b.z - a.z) * k, z: c.z - (b.x - a.x) * k }, b], half, laid: false }); };

  if (m.green) {
    // ── A green ──
    const s = Math.min(1, m.hz / 9), level = (t: number, f: number): number => { const c = at(t, f), hs = [0, 1, 2, 3, 4, 5].map((i) => g.land.height(c.x + sin(i * 1.05) * 4.2 * s, c.z + cos(i * 1.05) * 3.6 * s)); return Math.max(...hs) - Math.min(...hs); };
    // Where the ground is most level, and not at all on a hillside.
    const [pt, pf] = ((m.wedge ? [[0.8, 0.52], [0.76, 0.55], [0.84, 0.5]] : [[0.7, 0.56], [0.66, 0.5], [0.74, 0.5], [0.7, 0.44], [0.62, 0.6]]) as [number, number][]).reduce((a, b) => (level(b[0], b[1]) < level(a[0], a[1]) - 0.1 ? b : a)), turn = r() * 6, pond = level(pt, pf) < 0.75 ? put('pond', pt, pf, turn, { s: 0.94 * s, any: true }) : null; if (pond) g.block({ ...pond, yaw, hx: 4.6 * s, hz: 3.6 * s });
    const fire = has('campfire') ? first('campfire', [[0.36, 0.46], [0.42, 0.5], [0.3, 0.6], [0.52, 0.5]], 0, { large: true }) : null; if (fire) { door('campfire', fire, 1.8, 0); g.keep(fire.x, fire.z, 1.7); g.patches.push({ ...fire, yaw, hx: 2.3, hz: 2.2, of: 'mud' }); }
    const wet: StructureKind = has('cistern') ? 'cistern' : 'well', well = has('well') || has('cistern') || !fire ? anywhere(wet, [[0.3, 0.5], [0.24, 0.55], [0.44, 0.4]]) : null; if (well) { door(wet, well, 1.9, 0.5); g.patches.push({ ...well, yaw: yaw + 0.4, hx: 2.5, hz: 2.3, of: 'yard' }); const c = from({ ...well, yaw }, 2.5, -0.6); g.put('trough', c.x, c.z, yaw + 1.3, { seed: seed(), gap: 0.1 }); }
    for (const [k, t, f] of [['statue', 0.46, 0.4], ['altar_stone', 0.46, 0.4], ['fountain', 0.46, 0.4], ['market_cross', 0.47, 0.34]] as const) if (has(k)) { const p = put(k, t, f, 0, { large: true, gap: 0.3 }); if (p) door(k, p, 2.4, 0); }
    // The great tree has been there longer than any of them; under it one sits and waits.
    { const p = at(0.46, 0.76); if (g.tree(p.x, p.z, 'square', 0.97, 1.3)) for (const a of [0.2, 2.4, 4.4]) { const b = from({ ...p, yaw: yaw + a }, 0, 1.75); g.put('bench', b.x, b.z, yaw + a, { gap: 0 }); } }
    const oven = o.stage >= 3 ? first('bread_oven', [[0.16, 0.72], [0.22, 0.8], [0.86, 0.74]], Math.PI * 0.12, { gap: 0.4 }) : null; if (oven) { const c = from({ ...oven, yaw }, 2.2, -0.4); g.put('log_pile', c.x, c.z, yaw + 1.4, { seed: seed(), gap: 0.05 }); g.patches.push({ ...from({ ...oven, yaw }, 0, 1.4), yaw, hx: 2, hz: 1.6, of: 'mud' }); }
    if (has('notice_board')) { const p = anywhere('notice_board', [[0.52, 0.12], [0.42, 0.14], [0.6, 0.16]]); if (p) door('notice_board', p, 1.6, 0); }
    if (o.stage >= 4) { first('stocks', [[0.57, 0.24], [0.4, 0.2], [0.3, 0.2]], 0.3, { gap: 0.3 });
      // Whoever's cow has been in the corn finds her here in the evening, and pays.
      const c = { ...at(0.9, 0.42), yaw: yaw + 0.25 }, q = 2.3; if (g.room(c.x, c.z, 2.4)) { for (const [u, v, u1, v1] of [[-q, -q, q, -q], [q, -q, q, q], [-q, q, -q, -q], [q, q, 0.4, q]] as const) g.run('wattle', from(c, u, v), from(c, u1, v1), seed() % 1000); g.patches.push({ ...c, hx: q, hz: q, of: 'mud' }); const t = from(c, 1.1, -1.4); g.put('trough', t.x, t.z, c.yaw, { s: 0.7, gap: 0 }); } }
    const n = Math.max(STALLS[o.stage]!, wanted.filter((k) => k === 'market').length); for (let i = 0; i < n; i++) { const p = anywhere('market', [[0.4 + i * 0.13, 0.16], [0.25 + i * 0.13, 0.2]]); if (p) door('market', p, 2.2, 0); }
    // By use, not by plan: from the lane to the well, from the well to the oven, and across the corner because it is shorter.
    const inn = at(0.12, 0.05), mid = well ?? fire ?? at(0.4, 0.5); worn(at(0.36, -0.1), mid); if (oven) worn(mid, from({ ...oven, yaw }, 0, 2)); worn(inn, at(0.52, 1.02), 0.42); worn(at(0.54, -0.05), mid, 0.36);
    return spots;
  }
  // ── A market ──
  const deep = (t: number): number => far(at(t, 0), at(t, 1));
  // The hall at the wide end, with room for a wagon on every side of it.
  const hall = o.stage >= 5 ? first('tolbooth', [[0.8, 0.52], [0.76, 0.54], [0.84, 0.5], [0.72, 0.55], [0.86, 0.62], [0.8, 0.68], [0.7, 0.66], [0.86, 0.4], [0.78, 0.4]], 0, { gap: 0.4, large: true }) : null; if (hall) { door('tolbooth', hall, 4, 0); g.block({ ...hall, yaw, hx: 4.2, hz: 2.8 }); }
  // In a city the fountain is what one sees from the high street: it stands where most of that street leads straight to it. Whoever is cast in bronze has the next best place.
  const free = (p: Pt): boolean => (g.edge(p) < -0.2 || within(m.rim, p.x, p.z)) && !(hall && far(p, hall) < 3.4);
  const seen = o.stage >= 6 && streets.length > 0, axis: readonly (readonly [number, number])[] = !seen ? [] : Array.from({ length: 65 }, (_, i) => [0.24 + (i % 13) * 0.05, 0.28 + Math.floor(i / 13) * 0.12] as const).map((q) => { const p = at(q[0], q[1]); return { q, v: straightAhead(streets, p, 110, free) + straightAhead(streets, p) * 0.2 - Math.abs(q[0] - 0.55) * 8 }; }).sort((a, b) => b.v - a.v).map((c) => c.q);
  const proud: StructureKind = seen && has('fountain') ? 'fountain' : has('statue') ? 'statue' : has('altar_stone') ? 'altar_stone' : has('fountain') ? 'fountain' : 'market_cross', cross = first(proud, [...axis, [0.58, 0.5], [0.56, 0.52]], 0, { large: true, gap: 0.2 }); if (cross) { const wide = proud === 'fountain' ? 3.3 : 2.7; door(proud, cross, wide, 0); g.keep(cross.x, cross.z, wide); }
  for (const k of ['statue', 'altar_stone'] as const) if (seen && k !== proud && has(k)) { const c = first(k, axis, 0, { large: true, gap: 1.4 }); if (c) { door(k, c, 2.7, 0); g.keep(c.x, c.z, 2.7); } }
  if (proud !== 'market_cross') { const c = first('market_cross', [[0.36, 0.46], [0.4, 0.45]], 0, { gap: 0.2 }); if (c) g.keep(c.x, c.z, 2.6); }
  const water: StructureKind | null = has('cistern') ? 'cistern' : has('well') ? 'well' : has('fountain') && proud !== 'fountain' && !seen ? 'fountain' : has('campfire') ? 'campfire' : null;
  if (water) { const p = anywhere(water, [[0.67, 0.8], [0.7, 0.2], [0.94, 0.78], [0.66, 0.2]]); if (p) { door(water, p, 2, 0); const c = from({ ...p, yaw }, -2.6, 0.2); g.put('trough', c.x, c.z, yaw + 1.5, { seed: seed(), gap: 0.1 }); } }
  // One row where the wedge narrows, back to the houses, another across from it as soon as there is room for two and a cart.
  const n = Math.max(STALLS[o.stage]!, wanted.filter((k) => k === 'market').length); let stood = 0; const long = m.hx * 2;
  for (const row of [0, 1, 2]) for (let t = 0.24; t < 0.98 && stood < n; t += 4.7 / long) {
    const d = deep(t); if (d < (row === 0 ? 6 : row === 1 ? 11 : 12)) continue;
    const f = row === 0 ? 1 - 3.3 / d : row === 1 ? 1.4 / d : 0.5, turn = row === 1 ? Math.PI : 0, before = from({ ...at(t, f), yaw: yaw + turn }, 0, 2.9); if (!g.room(before.x, before.z, 0.65)) continue; const p = put('market', t, f, turn + (r() - 0.5) * 0.16, { large: true, gap: 0.35 }); if (!p) continue;
    stood++; door('market', p, 2.9, turn); const c = from({ ...p, yaw: yaw + turn }, (r() < 0.5 ? 1 : -1) * 1.2, 1.75), e = from({ ...p, yaw: yaw + turn }, 2.6, -0.5); if (r() < 0.8) g.put('produce', c.x, c.z, yaw + turn, { seed: seed(), gap: 0 }); g.put((['crates', 'barrels', 'sack_heap'] as const)[stood % 3]!, e.x, e.z, r() * 6, { seed: seed(), gap: 0.05 });
  }
  // A market without a stall is none.
  if (stood === 0 && has('market')) { const p = anywhere('market', [[0.4, 0.5], [0.3, 0.5]]); if (p) door('market', p, 2.2, 0); }
  if (has('notice_board')) { const p = anywhere('notice_board', [[0.68, 0.16], [0.62, 0.14], [0.5, 0.14], [0.9, 0.12]]); if (p) door('notice_board', p, 1.7, 0); }
  if (o.stage >= 5) first('stocks', [[0.69, 0.4], [0.7, 0.62], [0.5, 0.75]], 0.2, { gap: 0.3 });
  if (has('banner')) for (const t of [0.71, 0.89]) put('banner', t, 0.2, 0, { large: true });
  if (has('gibbet')) first('gibbet', [[0.3, 0.7], [0.92, 0.8]], 0, { large: true, gap: 0.5 });
  { const p = at(0.955, 0.52); g.tree(p.x, p.z, 'square', 0.6, 1); } first('cart', [[0.46, 0.7], [0.5, 0.25], [0.62, 0.3]], 1.1, { gap: 0.3 }); first('hand_cart', [[0.3, 0.3], [0.44, 0.3]], 2, { gap: 0.3 }); for (const [t, f] of [[0.52, 0.86], [0.74, 0.88], [0.9, 0.84]] as const) put(r() < 0.5 ? 'barrels' : 'crates', t, f, r() * 6, { gap: 0.3 });
  // Light where the watch stands, and where the wedge begins.
  if (o.stage >= 5) { put('lamp_post', 0.71, 0.2, 0, { large: true, gap: 0.1 }); put('lamp_post', 0.3, 0.18, 0, { large: true, gap: 0.1 }); }
  return spots;
}
/** Before there are streets: a fire, tents round it with their backs to the wind, what people have brought with them, and one track that goes past. */
export function setCamp(g: Ground, o: TownInput, r: Rng): MarketSpots {
  const mid = { x: o.x, z: o.z, yaw: o.yaw }, at = (a: number, d: number): Pt => ({ x: o.x + sin(a) * d, z: o.z + cos(a) * d }), seed = (): number => Math.floor(r() * 1e8), tents = o.stage === 1 ? 2 : 6, wind = r() * 6.28;
  // Beside the track, not on it.
  let from0 = mid; for (let i = 0; i < 40; i++) { const p = at(i * 2.4, 3 + i * 0.35); if (g.edge(p) > 5.5) { from0 = { ...p, yaw: o.yaw }; break; } }
  const on = (a: number, d: number): Pt => ({ x: from0.x + sin(a) * d, z: from0.z + cos(a) * d });
  g.put('campfire', from0.x, from0.z, 0, { large: true, any: true }); g.door('campfire', { ...on(wind, 1.8), yaw: wind + Math.PI }); g.keep(from0.x, from0.z, 1.6); g.patches.push({ x: from0.x, z: from0.z, yaw: wind, hx: o.stage === 1 ? 2.4 : 3.8, hz: o.stage === 1 ? 2.2 : 3.6, of: 'yard' });
  for (let i = 0, k = 0; k < tents && i < 30; i++) { const a = wind + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (o.stage === 1 ? 0.8 : 0.62) + (r() - 0.5) * 0.2, p = on(a, (o.stage === 1 ? 4.6 : 6.4) + r() * 1.6); if (g.put('tent', p.x, p.z, a + Math.PI + (r() - 0.5) * 0.4, { large: true, seed: seed(), gap: 0.5 })) { g.door('tent', { ...on(a, 3.4), yaw: a + Math.PI }); k++; } }
  const lay = (k: StructureKind, a: number, d: number, turn = 0): void => { const p = on(wind + a, d); g.put(k, p.x, p.z, wind + a + turn, { seed: seed(), gap: 0.2 }); };
  lay('log_pile', 2.7, 3.2, 1.2); lay('bench', 0.5, 2.3, Math.PI); lay('bench', -0.7, 2.4, Math.PI); lay('chop_block', 2.2, 3.4);
  if (o.stage > 1) { lay('cart', 3.1, 6.6, 0.5); lay('barrels', 2.4, 5.4); lay('crates', 2.1, 6.2); lay('wash_line', -2.5, 8.2, 0.3); lay('horse_line', 3.7, 9.2); lay('sack_heap', 2.7, 5); const b = on(wind + 3.4, 4.6); if (g.put('notice_board', b.x, b.z, wind + 3.4 + Math.PI, { large: true, gap: 0.2 })) g.door('notice_board', { ...on(wind + 3.4, 2.9), yaw: wind + 3.4 }); }
  return { stone: { ...on(wind + 4.2, 5), yaw: wind + 4.2 + Math.PI }, wake: { ...on(wind + 1.2, 2.6), yaw: wind }, chest: { ...on(wind + 3, 4), yaw: wind } };
}
