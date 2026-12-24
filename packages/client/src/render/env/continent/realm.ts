import { BOOKS, CELL_M, cellKey, cellOf, contHeight, figuresOnLand, homeOf, piecesOfSpan, planOf, regionAt, townPieces, wonderFloors, type RegionId, type RegionPlan, type Room, type Structure, type StructureKind } from '@frontier/shared';
import { structureFeed, type Built } from './feed.ts';
import { FIGURE_MOST, landUniforms } from './ground.ts';
import { styleOf, type StyleId } from '../kit/city/culture.ts';
import { styledId } from '../kit/city/index.ts';
import { KIT, OPENED, type KitId } from '../kit/structures.ts';
import type { Yard } from './ways.ts';

/**
 * What the authors of the regions have built, for the picture: towns, camps, fences, graves. Where all
 * of it stands is known as soon as the land is there (net/land.ts brings the plans along).
 */
const none: readonly Built[] = [];

/** These lie on a slope as it is. Everything else stands upright on the lowest ground under it. */
const FOLLOWS: ReadonlySet<StructureKind> = new Set(['field', 'garden', 'fence', 'hedge', 'low_wall', 'iron_fence', 'spike_wall', 'thorn_wall', 'barricade']);
const STEEPEST = 0.55;
/** What this country has put in the middle of its towns. Where nobody has thought of anything it is the founder. */
const MARKS: Readonly<Partial<Record<RegionId, KitId>>> = { hollowdown: 'mark_sheep', sallowfen: 'mark_door', elderwood: 'mark_stump', skerrow: 'mark_gannet', dawnreach: 'mark_bell', highmarch: 'mark_step', amberveldt: 'mark_horse', jadewater: 'mark_carp', sunscar: 'mark_scales', frostmere: 'mark_hearth', gloamwood: 'mark_candle', palewaste: 'mark_ladle', cinderlands: 'mark_jug', stormcrown: 'mark_anvil', wyrmspine: 'mark_whelp', riven: 'mark_half' };
/** As it is drawn: in the manner of the country, and a field is standing grain that climbs the hill it was sown on. */
function drawn(s: Structure, style: StyleId): Built {
  const h = homeOf(s), shell = h ? OPENED[s.kind]?.[0] : undefined, own = styledId((shell ?? s.kind) as StructureKind, style) as KitId, look = own in KIT ? own : shell;
  if (h && look) return { ...s, look, home: h, style };
  const as = look && look !== s.kind ? { ...s, look } : s;
  if (!FOLLOWS.has(s.kind)) return as;
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), wide = s.kind === 'field' ? 4 * s.s : 1.6 * s.s, deep = s.kind === 'field' ? 3.4 * s.s : 0, at = (r: number, b: number): number => contHeight(s.x + r * c + b * n, s.z - r * n + b * c), cut = (v: number): number => Math.max(-STEEPEST, Math.min(STEEPEST, v));
  const lean = cut((at(wide, 0) - at(-wide, 0)) / (2 * wide)), tilt = deep ? cut((at(0, deep) - at(0, -deep)) / (2 * deep)) : 0;
  return { ...as, ...(s.kind === 'field' ? { look: 'grain' as const } : {}), y: at(0, 0) - 0.04, lean, tilt };
}

/** Under a floor nothing grows, and round a house that people live in not much. */
export function* underRoof(s: Structure, room: Room): Iterable<Yard> {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  for (const [x0, x1, z0, z1] of room.floor) {
    const w = x1 - x0, l = z1 - z0, long = Math.max(w, l), short = Math.min(w, l), k = Math.max(1, Math.round(long / short));
    for (let i = 0; i < k; i++) { const t = ((i + 0.5) / k - 0.5) * long, u = ((x0 + x1) / 2 + (w >= l ? t : 0)) * s.s, v = (z0 + z1) / 2 + (w >= l ? 0 : t); yield { x: s.x + u * c + v * n, z: s.z - u * n + v * c, r: Math.hypot(short, long / k) / 2 + 2.6, grade: 0.34 }; }
  }
}
/** Beaten ground: the square and before every door. The streets are the land's roads. */
export function* yardsOf(plan: RegionPlan): Iterable<Yard> {
  for (const p of plan.places.values()) {
    if (!p.hub) continue;
    const town = p.hub.r > 48;
    yield { ...p.hub.square, r: town ? 12 : 8, grade: town ? 0.7 : 0.34 };
    // Flagstones round what stands in the middle.
    if (town) for (const s of p.hub.structures) if (s.kind === 'statue' || s.kind === 'fountain') yield { x: s.x, z: s.z, r: s.kind === 'fountain' ? 5.6 : 4.2, grade: 1 };
    for (const l of p.hub.lanes) yield { ...l, grade: town ? 0.7 : 0.34 };
    for (const s of p.hub.structures) { const h = homeOf(s); if (h) yield* underRoof(s, h.room); }
    for (const d of p.hub.doors.values()) yield { x: d.x, z: d.z, r: 3.4, grade: town ? 0.5 : 0.34 };
  }
  for (const w of plan.worn) yield { ...w, grade: 0.34 };
  if (plan.hearts.length > 0) { const towns = new Set([...plan.places.values()].flatMap((p) => p.hub?.structures ?? [])); for (const s of plan.structures) { const h = homeOf(s); if (h && !towns.has(s)) yield* underRoof(s, h.room); } }
}

/** Planted for a maze, not for a field: one row of hedge is as high as a boy, two are as high as a man on tiptoe. */
const MAZE = 2.1;
function tall(s: Structure, style: StyleId): Built[] {
  const b = drawn(s, style);
  return s.kind === 'hedge' && s.s >= MAZE ? [b, { ...b, seed: s.seed + 1, y: (b.y ?? 0) + 0.92 }] : [b];
}

/** And round what stands between the houses: nobody grows daisies among the cabbages, and under an arch it is always bare. */
const TROD: Readonly<Partial<Record<StructureKind, number>>> = { garden: 2.5, gravestone: 1.6, alley_arch: 1.9, yard_gate: 2, bench: 1.4, tavern_table: 2, tree_ring: 3.4, statue: 4.2, cart: 1.8, crates: 1.4, barrels: 1.4, log_pile: 1.6, campfire: 2.6, haystack: 1.8, net_rack: 1.8, fish_rack: 1.8, pelt_rack: 1.7, horse_line: 2.6, training_dummy: 1.5, archery_butt: 1.6, weapon_rack: 1.7, awning: 2.6, rune_stone: 1.5, ore_cart: 1.9, candle_cluster: 1.5,
  // Round what Hollowdown is known for (wonders.ts).
  hedge_arch: 3, topiary: 1.9, barge: 3.4, mill_wheel: 3, grand_stand: 4.4, rosette_post: 1.6, basket_heap: 2.6, osier_rack: 2.4, horn_arch: 3.2, straw_ewe: 1.7, ogre_table: 5, aunt_stone: 3, triple_tree: 5, wheel_post: 2.2, penny_hand: 4, hay_cover: 4.2, harvest_wagon: 3.4, tread_crane: 4, tor_stack: 9, skull_gate: 3, grave_light: 1.3, stone_shepherd: 2.4 };

/** Shows it until the returned function is called. */
export function showRealm(): () => void {
  const cells = new Map<number, { s: Structure; region: RegionId }[]>(), ready = new Map<number, readonly Built[]>(), yards: Yard[] = [], marks = new Set<Structure>();
  for (const { id: region } of BOOKS) {
    const p = planOf(region);
    if (!p) continue;
    for (const s of p.structures) { const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k), one = { s, region }; if (l) l.push(one); else cells.set(k, [one]); }
    // A mark stands in a town: whoever stands in the middle of a maze is somebody else.
    for (const q of p.places.values()) for (const s of q.hub?.structures ?? []) if (s.kind === 'statue') marks.add(s);
    yards.push(...yardsOf(p), ...wonderFloors(p));
    for (const s of p.spans.flatMap(piecesOfSpan)) { const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k), one = { s, region }; if (l) l.push(one); else cells.set(k, [one]); }
  }
  // One picture so far. Should there be two, the nearer one has to be chosen while one travels.
  const [picture] = figuresOnLand();
  if (picture) {
    const { box, strokes } = picture; let n = 0;
    for (const s of strokes) for (let i = 1; i < s.length && n < FIGURE_MOST; i++) landUniforms.uFigure.value[n++]!.set(s[i - 1]!.x, s[i - 1]!.z, s[i]!.x, s[i]!.z);
    landUniforms.uFigureN.value = n; landUniforms.uFigureBox.value.set(box.x, box.z, box.hx, box.hz);
  }
  const build = (cx: number, cz: number): readonly Built[] => {
    const own = cells.get(cellKey(cx, cz)) ?? [], town = townPieces(cx, cz); if (own.length + town.length === 0) return none;
    for (const s of town) { const r = TROD[s.kind]; if (!r) continue; structureFeed.trodden++; for (const u of s.kind === 'garden' ? [-1.4, 1.4] : [0]) yards.push({ x: s.x + Math.cos(s.yaw) * u, z: s.z - Math.sin(s.yaw) * u, r, grade: s.kind === 'statue' ? 1 : 0.34 }); }
    const here = own[0]?.region ?? regionAt((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M) ?? 'hollowdown';
    return [...own, ...town.map((s) => ({ s, region: here }))].flatMap(({ s, region }): Built[] => { const mark = marks.has(s) || (s.kind === 'statue' && town.includes(s)) ? MARKS[region] : undefined; return mark ? [{ ...s, look: mark }] : tall(s, styleOf(region)); });
  };
  structureFeed.add({ id: 'realm', structures: (cx, cz) => { const k = cellKey(cx, cz); let l = ready.get(k); if (!l) ready.set(k, l = build(cx, cz)); return l; }, yards: () => yards });
  return () => { structureFeed.remove('realm'); landUniforms.uFigureN.value = 0; };
}
