import { cos, sin } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import { Ground, halvesOf } from './furnish.ts';
import { HALL, colours } from './landmarks.ts';
import { STALLS, over, type MarketSpots } from './market.ts';
import { deepIn, far, from, mix, type Pt } from './shape.ts';
import { straightAhead } from './views.ts';
import type { Door, Market, Street, TownInput } from './types.ts';

/**
 * The middle of a town that grows. Somebody lights a fire; one day there is a fountain in that very place, with the houses of a city round
 * it. So everything that will ever stand there has its place before the first tent goes up, and whoever comes back after a year
 * finds the stone, the board and the well where they were. What is not there yet leaves its ground empty: that is what a green is.
 */
export interface Places {
  /** The first fire, and later whatever the place is proud of. */
  hearth: Door;
  stone: Door; wake: Door; chest: Door; board: Door; crier: Door; well: Door; statue: Door; stocks: Door;
  /** The hall on its pillars; a pond before that. */
  hall: Door | null;
  /** The great tree: it was there before anybody, and nobody has ever dared to fell it. */
  tree: Door | null;
  /** Market stalls, the best places first; tents before that. */
  stalls: Door[];
}
/** Half the ground each of them takes, with the room one needs to stand before it. */
const ROOM = { fountain: [2.9, 2.9], hall: [4.3, 3.1], statue: [1.9, 1.9], stone: [1.6, 1.6], well: [1.8, 1.8], board: [1.4, 1.1], stocks: [1.3, 0.9], tree: [1.5, 1.5], wake: [1.1, 1.1], chest: [0.9, 0.9], stall: [2, 1.6] } as const;
type Spot = readonly [t: number, f: number];

/** `m` may be missing where the land has no room for one: then all of it goes round the fire, as well as it can. */
export function placesOf(o: TownInput, m: Market | null, g: Ground, streets: readonly Street[]): Places {
  const yaw = m ? m.yaw : o.yaw, at: (t: number, f: number) => Pt = m ? over(m) : (t, f) => ({ x: o.x + sin(t * 6.283 + 1) * (4 + f * 16), z: o.z + cos(t * 6.283 + 1) * (4 + f * 16) }), wide = m ? m.hx * 2 : 40;
  const sweep: Spot[] = Array.from({ length: 95 }, (_, i) => [0.07 + (i % 19) * 0.048, 0.14 + Math.floor(i / 19) * 0.18]);
  const put = (what: keyof typeof ROOM, spots: readonly Spot[], turn = 0, any = true): Door | null => {
    const [hx, hz] = ROOM[what]; for (const gap of [0.25, 0]) for (const [t, f] of any ? [...spots, ...sweep] : spots) {
      const p = at(t, f), box = { ...p, yaw: yaw + turn, hx, hz }; if (m && !deepIn(m.rim, p, Math.min(hx, hz) * 0.6)) continue;
      if (g.edge(p) < Math.min(hx, hz) * 0.6 || g.land.wet(p.x, p.z) || g.land.taken?.(p.x, p.z) || !g.free(box, gap)) continue; g.block(box); return { ...p, yaw: yaw + turn };
    }
    return null;
  };
  const middle = { ...at(0.55, 0.5), yaw }, need = (d: Door | null): Door => d ?? middle;
  // One sees the fountain from the high street. It is the fire of the first evening, too, so it chooses first.
  const axis = !m || streets.length === 0 ? [] : Array.from({ length: 65 }, (_, i): Spot => [0.24 + (i % 13) * 0.05, 0.3 + Math.floor(i / 13) * 0.12]).map((q) => ({ q, v: straightAhead(streets, at(...q)) - Math.abs(q[0] - 0.55) * 8 })).sort((a, b) => b.v - a.v).map((c) => c.q);
  const hearth = need(put('fountain', [...axis, [0.58, 0.5], [0.52, 0.5]]));
  // Whoever arrives sees the square before him, and has the hall behind him. The stone stands to one side of him, towards the street.
  const from0 = 0.55, wake = need(put('wake', [[from0 + 0.13, 0.36], [from0 + 0.13, 0.5], [from0 + 0.16, 0.3], [0.78, 0.4], [0.4, 0.4]])), stone = need(put('stone', [[from0 + 0.12, 0.12], [from0 + 0.15, 0.1], [from0 + 0.09, 0.12], [from0 + 0.2, 0.14], [from0 + 0.13, 0.74], [0.36, 0.14]], -0.3));
  const hall = m ? put('hall', [[0.9, 0.56], [0.88, 0.62], [0.9, 0.48], [0.86, 0.6], [0.86, 0.5], [0.92, 0.66], [0.84, 0.66], [0.82, 0.54], [0.8, 0.68], [0.34, 0.5], [0.3, 0.55]], 0, false) : null;
  const board = need(put('board', [[0.5, 0.14], [0.46, 0.14], [0.42, 0.16], [0.8, 0.12], [0.9, 0.12]])), well = need(put('well', [[0.67, 0.8], [0.62, 0.84], [0.74, 0.8], [0.4, 0.4], [0.3, 0.5]])), statue = need(put('statue', [...axis.filter(([t, f]) => far(at(t, f), hearth) > 6), [0.36, 0.46], [0.4, 0.45]]));
  const tree = put('tree', [[0.46, 0.78], [0.42, 0.74], [0.955, 0.3], [0.1, 0.5]]), chest = need(put('chest', [[0.97, 0.7], [0.9, 0.8], [0.12, 0.6]], 1.2)), stocks = need(put('stocks', [[0.5, 0.75], [0.69, 0.4], [0.7, 0.62], [0.42, 0.24]], 0.2));
  const stalls: Door[] = [];
  for (const row of [0, 1, 2]) for (let t = 0.2; t < 0.98 && stalls.length < STALLS[7]!; t += 4.7 / wide) {
    const d = far(at(t, 0), at(t, 1)); if (d < (row === 0 ? 6 : row === 1 ? 11 : 12)) continue;
    const f = row === 0 ? 1 - 3.3 / d : row === 1 ? 1.4 / d : 0.5, turn = row === 1 ? Math.PI : 0, before = from({ ...at(t, f), yaw: yaw + turn }, 0, 2.7); if (!g.free({ ...before, yaw, hx: 0.6, hz: 0.6 }, 0)) continue; const p = put('stall', [[t, f]], turn, false); if (p) { g.keep(before.x, before.z, 0.7); stalls.push(p); }
  }
  const by = from(board, 1.9, 0.8); return { hearth, stone, wake, chest, board, crier: { ...by, yaw }, well, statue, stocks, hall, tree, stalls };
}

/** What stands there by now. `here`: the well, the board, the stalls and so on, as many as have been built. */
export function setPlaces(g: Ground, q: Places, m: Market | null, o: TownInput, here: ReadonlySet<StructureKind>, r: Rng): MarketSpots {
  const { stage } = o, seed = (): number => Math.floor(r() * 1e8), yaw = m ? m.yaw : o.yaw;
  const put = (k: StructureKind, p: Door, turn = 0, s = 1): void => { g.put(k, p.x, p.z, p.yaw + turn, { large: true, any: true, s, seed: seed() }); }, small = (k: StructureKind, p: Pt, turn: number, gap = 0.1): void => { g.put(k, p.x, p.z, yaw + turn, { seed: seed(), gap }); };
  const room = (p: Door, what: keyof typeof ROOM): void => { const [hx, hz] = ROOM[what]; g.keep(p.x, p.z, Math.max(hx, hz) * 0.9); };
  g.keep(q.stone.x, q.stone.z, 1.9); g.keep(q.wake.x, q.wake.z, 1.3); g.keep(q.crier.x, q.crier.z, 0.8);
  const step = (k: string, p: Door, out: number): void => { g.door(k, { ...from(p, 0, out), yaw: p.yaw }); };
  // ── What everybody needs, each in its place for good ──
  if (here.has('fountain')) { put('fountain', q.hearth); step('fountain', q.hearth, 3.3); } else if (stage <= 4) { put('campfire', q.hearth); step('campfire', q.hearth, 1.8); g.patches.push({ x: q.hearth.x, z: q.hearth.z, yaw, hx: stage === 1 ? 2.2 : 3.2, hz: stage === 1 ? 2 : 3, of: stage < 3 ? 'yard' : 'mud' }); } else { put('market_cross', q.hearth); step('market_cross', q.hearth, 2.6); }
  if (here.has('notice_board')) { put('notice_board', q.board); step('notice_board', q.board, 1.7); }
  if (here.has('well')) { put('well', q.well); step('well', q.well, 2); if (stage <= 4) g.patches.push({ x: q.well.x, z: q.well.z, yaw: yaw + 0.4, hx: 2.5, hz: 2.3, of: 'yard' }); const c = from(q.well, -2.6, 0.2); small('trough', c, 1.5); }
  if (here.has('statue')) { put('statue', q.statue); step('statue', q.statue, 2.7); }
  room(q.hearth, 'fountain'); room(q.statue, 'statue'); room(q.well, 'well');
  if (stage < 3) { camp(g, q, o, r); return { stone: q.stone, wake: q.wake, chest: q.chest }; }
  if (q.tree && g.tree(q.tree.x, q.tree.z, 'square', 0.97, 0.9)) for (const a of [0.2, 2.4, 4.4]) { const b = from({ ...q.tree, yaw: yaw + a }, 0, 1.75); g.put('bench', b.x, b.z, yaw + a, { gap: 0 }); }
  const n = here.has('market') ? STALLS[stage]! : 0;
  q.stalls.forEach((p, i) => {
    if (i >= n) return; put('market', p); step('market', p, 2.7);
    const c = from(p, (r() < 0.5 ? 1 : -1) * 1.2, 1.75), e = from(p, 2.6, -0.5); if (r() < 0.8) small('produce', c, p.yaw - yaw, 0); small((['crates', 'barrels', 'sack_heap'] as const)[i % 3]!, e, r() * 6, 0.05);
  });
  if (stage >= 4) put('stocks', q.stocks);
  if (stage >= 5) {
    if (q.hall) { put(HALL[stage] ?? 'tolbooth', q.hall); step('tolbooth', q.hall, 4); }
    if (stage >= 7 && m) colours(g, m, seed());
    for (const p of [from(q.board, -2.4, 0.2), from(q.stone, 2.6, -0.6)]) g.put('lamp_post', p.x, p.z, yaw, { large: true, gap: 0.1, seed: seed() });
  } else if (q.hall) {
    // Where the hall will stand the cattle drink for now, if the ground is level enough for water to stay there.
    const h = q.hall, hs = [0, 1, 2, 3, 4, 5].map((i) => g.land.height(h.x + sin(i * 1.05) * 3.8, h.z + cos(i * 1.05) * 3.2)); if (Math.max(...hs) - Math.min(...hs) < 1) { g.put('pond', h.x, h.z, r() * 6, { s: 0.8, any: true }); g.block({ x: h.x, z: h.z, yaw, hx: 3.8, hz: 3 }); }
  }
  // ── And what lies about where many people are ──
  if (!m) return { stone: q.stone, wake: q.wake, chest: q.chest };
  const at = over(m), first = (k: StructureKind, spots: readonly Spot[], turn: number, gap = 0.3): Pt | null => { for (const [t, f] of spots) { const p = at(t, f); if (g.put(k, p.x, p.z, yaw + turn, { seed: seed(), gap })) return p; } return null; };
  if (stage <= 4) {
    const oven = first('bread_oven', [[0.16, 0.72], [0.22, 0.8], [0.86, 0.74], [0.3, 0.7]], Math.PI * 0.12, 0.4); if (oven) { const c = from({ ...oven, yaw }, 2.2, -0.4); small('log_pile', c, 1.4, 0.05); g.patches.push({ ...from({ ...oven, yaw }, 0, 1.4), yaw, hx: 2, hz: 1.6, of: 'mud' }); }
    const worn = (a: Pt, b: Pt, half: number): void => { const l = far(a, b); if (l < 3) return; const k = (r() - 0.5) * 0.3, c = mix(a, b, 0.5); g.paths.push({ points: [mix(a, b, 1.6 / l), { x: c.x + (b.z - a.z) * k, z: c.z - (b.x - a.x) * k }, mix(b, a, 1.6 / l)], half, laid: false }); };
    worn(at(0.36, -0.1), q.hearth, 0.5); worn(q.hearth, q.well, 0.45); if (oven) worn(q.well, from({ ...oven, yaw }, 0, 2), 0.4); worn(q.board, q.hearth, 0.36); worn(q.wake, q.board, 0.36);
  }
  first('cart', [[0.46, 0.7], [0.5, 0.25], [0.62, 0.3], [0.3, 0.6]], 1.1); first('hand_cart', [[0.3, 0.3], [0.44, 0.3], [0.74, 0.8]], 2); if (stage >= 5) for (const [t, f] of [[0.52, 0.86], [0.74, 0.88], [0.9, 0.84]] as const) { const p = at(t, f); small(r() < 0.5 ? 'barrels' : 'crates', p, r() * 6, 0.3); }
  return { stone: q.stone, wake: q.wake, chest: q.chest };
}

/** Before there are houses: tents round the fire with their backs to the wind, and what people have brought with them. */
function camp(g: Ground, q: Places, o: TownInput, r: Rng): void {
  const wind = r() * 6.28, few = o.stage === 1, seed = (): number => Math.floor(r() * 1e8), on = (a: number, d: number): Pt => ({ x: q.hearth.x + sin(a) * d, z: q.hearth.z + cos(a) * d });
  let up = 0; for (let i = 0; i < 40 && up < (few ? 2 : 6); i++) { const a = wind + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (few ? 0.7 : 0.55) + (r() - 0.5) * 0.2, p = on(a, (few ? 4.8 : 6.4) + (i > 14 ? 2.6 : 0) + r() * 1.4); if (g.edge(p) > 1.4 && g.put('tent', p.x, p.z, a + Math.PI + (r() - 0.5) * 0.4, { large: true, seed: seed(), gap: 0.4 })) up++; }
  const lay = (k: StructureKind, a: number, d: number, turn = 0): void => { for (const s of [0, 0.5, -0.5, 1.1]) { const p = on(wind + a + s, d); if (g.edge(p) > halvesOf(k).hx && g.put(k, p.x, p.z, wind + a + s + turn, { seed: seed(), gap: 0.15 })) return; } };
  lay('log_pile', 2.7, 3.9, 1.2); lay('bench', 0.5, 3.1, Math.PI); lay('bench', -0.7, 3.2, Math.PI); lay('chop_block', 2.2, 4.2); if (few) return;
  lay('cart', 3.1, 7.4, 0.5); lay('barrels', 2.4, 6.2); lay('crates', 2.1, 7); lay('wash_line', -2.5, 9, 0.3); lay('horse_line', 3.7, 10); lay('sack_heap', 2.7, 5.6);
}
