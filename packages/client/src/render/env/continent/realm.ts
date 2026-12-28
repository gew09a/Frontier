import { addAll, BOOKS, CELL_M, FOOTPRINTS, giants, builtOver, cellKey, cellOf, contHeight, figuresOnLand, homeOf, liftAt, piecesOfSpan, planOf, regionAt, townIsLaid, townOf, townPieces, troddenOf, waterAt, wonderFloors, wonderPieces, WONDER_KINDS, WONDER_NAMES, type WonderKind, type HubPlan, type RegionId, type RegionPlan, type Room, type Structure, type StructureKind } from '@frontier/shared';
import { Line, halfAt, madeOf, toRim, type Town } from '@frontier/shared/town';
import { structureFeed, type Built } from './feed.ts';
import { hungUp } from './flags.ts';
import { lanternsIn } from './lanterns.ts';
import { FIGURE_MOST, landUniforms } from './ground.ts';
import { styleOf, type StyleId } from '../kit/city/culture.ts';
import { footingOf, styledId } from '../kit/city/index.ts';
import { bitOf } from '../kit/town/bits.ts';
import { KIT, OPENED, type KitId } from '../kit/structures.ts';
import { inWonders, isWonder } from '../kit/wonders/index.ts';
import type { Yard } from './ways.ts';

/**
 * What the authors of the regions have built, for the picture: towns, camps, fences, graves. Where all
 * of it stands is known as soon as the land is there (net/land.ts brings the plans along).
 */
const none: readonly Built[] = [];

/** What this country has put in the middle of its towns. Where nobody has thought of anything it is the founder. */
const MARKS: Readonly<Partial<Record<RegionId, KitId>>> = { hollowdown: 'mark_sheep', sallowfen: 'mark_door', elderwood: 'mark_stump', skerrow: 'mark_gannet', dawnreach: 'mark_bell', highmarch: 'mark_step', amberveldt: 'mark_horse', jadewater: 'mark_carp', sunscar: 'mark_scales', frostmere: 'mark_hearth', gloamwood: 'mark_candle', palewaste: 'mark_ladle', cinderlands: 'mark_jug', stormcrown: 'mark_anvil', wyrmspine: 'mark_whelp', riven: 'mark_half' };
/** Houses in a town that stay shut: a level floor above all of the ground under it, a footing below, steps where the door has ended up above the street. */
const flat = (): number => 0;
function shutHouse(s: Structure, style: StyleId, liftOf: (x: number, z: number) => number): Built[] {
  const f = FOOTPRINTS[s.kind]; if (f.k !== 'box') return [drawn(s, style)];
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), hx = f.hx * s.s, at = (u: number, v: number): [number, number] => [s.x + u * c + v * n, s.z - u * n + v * c]; let y = -Infinity, low = Infinity;
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const h = contHeight(...at(u * hx, v * f.hz)); y = Math.max(y, h); low = Math.min(low, h); }
  const door = at(0, f.hz + 0.7), street = contHeight(...door) + liftOf(...door), foot = footingOf(s.kind), own = styledId(s.kind, style) as KitId; y = Math.max(y + 0.02, street + 0.06);
  const out: Built[] = [{ ...s, y, style, ...(own !== s.kind && own in KIT ? { look: own } : {}) }]; if (foot >= 0 && y - low > 0.2) out.push({ ...s, look: styledId('footing', style) as KitId, seed: foot, y: y - 0.02 });
  if (y - street > 0.24) { const at_ = DOOR_AT[s.kind], u = (at_?.[s.seed % at_.length] ?? 0) * s.s, [x, z] = at(u, f.hz + 0.05); out.push({ ...s, x, z, s: 1, look: styledId('steps', style) as KitId, y }); }
  return out;
}
/** Where the door is, by the look its seed gives a house. */
const DOOR_AT: Readonly<Partial<Record<StructureKind, readonly number[]>>> = { cottage: [-1.3, 1.4, -1.3], townhouse: [-0.95, 1.1, -0.95], fine_house: [-0.95, 1.05, -0.95], gable_house: [-1.45, 1.45], high_house: [-1.45, 1.45] };
/** As it is drawn: in the manner of the country, and a field is standing grain that climbs the hill it was sown on. */
function drawn(s: Structure, style: StyleId): Built {
  if (isWonder(s.kind)) return { ...s, ...inWonders(s.kind, s.seed) };
  const h = homeOf(s), shell = h ? OPENED[s.kind]?.[0] : undefined, own = styledId((shell ?? s.kind) as StructureKind, style) as KitId, look = own in KIT ? own : shell;
  if (h && look) return { ...s, look, home: h, style };
  const as = look && look !== s.kind ? { ...s, look } : s;
  // In ash no corn stands: there they have low rows of whatever takes to it.
  return s.kind === 'field' && regionAt(s.x, s.z) !== 'cinderlands' ? { ...as, look: 'grain' } : as;
}

/** Under a floor nothing grows, and round a house that people live in not much. */
export function* underRoof(s: Structure, room: Room): Iterable<Yard> {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  for (const [x0, x1, z0, z1] of room.floor) {
    const w = x1 - x0, l = z1 - z0, long = Math.max(w, l), short = Math.min(w, l), k = Math.max(1, Math.round(long / short));
    for (let i = 0; i < k; i++) { const t = ((i + 0.5) / k - 0.5) * long, u = ((x0 + x1) / 2 + (w >= l ? t : 0)) * s.s, v = (z0 + z1) / 2 + (w >= l ? 0 : t); yield { x: s.x + u * c + v * n, z: s.z - u * n + v * c, r: Math.hypot(short, long / k) / 2 + 2.6, grade: 0.34 }; }
  }
}
/** Under streets, yards and beds of a town out of the builder: nothing grows between the stones, and from afar one still sees where the streets run. */
function* pavedYards(hub: HubPlan): Iterable<Yard> {
  yield* townYards(townOf(hub)!);
  for (const s of hub.structures) { const h = homeOf(s); if (h) yield* underRoof(s, h.room); }
}
export function* townYards(t: Town): Iterable<Yard> {
  const stage = t.input.stage;
  for (const s of t.streets) { const l = s.line; for (let d = 0; d <= l.length; d += 2) { const q = l.on(d); yield { x: q.x, z: q.z, r: halfAt(s, d) + (stage >= 5 ? 0.5 : 0.75), grade: madeOf(s.kind, stage) === 'stones' ? 0.7 : 0.34 }; } }
  if (t.market && !t.market.green) { const { rim, x, z, hx } = t.market; for (let u = -hx - 6; u <= hx + 6; u += 2.6) for (let v = -hx; v <= hx; v += 2.6) { const p = { x: x + u, z: z + v }; if (toRim(rim, p) < -0.4) yield { ...p, r: 2.2, grade: 0.7 }; } }
  for (const q of t.strips) if (q.crop !== 'hay') for (let i = 1; i < q.points.length; i++) { const a = q.points[i - 1]!, b = q.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z); yield { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r: l / 2 + q.half, box: { hx: q.half - 0.25, hz: l / 2 + 0.1, yaw: Math.atan2(b.x - a.x, b.z - a.z) }, grade: 0.34, sharp: true }; }
  for (const q of t.patches) if (q.of !== 'lawn') yield { x: q.x, z: q.z, r: Math.hypot(q.hx, q.hz), box: { hx: q.hx - 0.3, hz: q.hz - 0.3, yaw: q.yaw }, grade: 0.34, sharp: true };
  for (const s of t.small) if (s.kind === 'veg_bed' || s.kind === 'cold_frame') yield { x: s.x, z: s.z, r: 2, box: { hx: 1.7 * s.s, hz: 0.6, yaw: s.yaw }, grade: 0.3, sharp: true };
  // As people tread them everywhere (realm/approach.ts): closer than they are wide, and never quite straight.
  for (const q of t.paths) if (q.track) { const l = new Line(q.points); for (let d = 0; d <= l.length; d += 2.6) { const p = l.on(d), a = Math.sin(p.x * 12.9 + p.z * 78.2) * 43758.5, r = a - Math.floor(a); yield { x: p.x + (r - 0.5) * 0.6, z: p.z + (((r * 7.3) % 1) - 0.5) * 0.6, r: q.half + 0.45 + r * 0.4, grade: 0.34 }; } }
  for (const q of t.paths) if (!q.track) for (let i = 1; i < q.points.length; i++) { const a = q.points[i - 1]!, b = q.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z); yield { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r: l / 2 + q.half, box: { hx: q.half, hz: l / 2, yaw: Math.atan2(b.x - a.x, b.z - a.z) }, grade: 0.34, sharp: true }; }
}
/** Beaten ground: the square and before every door. The streets are the land's roads. */
export function* yardsOf(plan: RegionPlan): Iterable<Yard> {
  for (const p of plan.places.values()) {
    if (!p.hub) continue;
    // Towns out of the builder are worked out when somebody comes near: showRealm asks for theirs then.
    if (p.hub.town) continue;
    const town = p.hub.r > 48;
    yield { ...p.hub.square, r: town ? 12 : 8, grade: town ? 0.7 : 0.34 };
    // Flagstones round what stands in the middle.
    if (town) for (const s of p.hub.structures) if (s.kind === 'statue' || s.kind === 'fountain') yield { x: s.x, z: s.z, r: s.kind === 'fountain' ? 5.6 : 4.2, grade: 1 };
    for (const l of p.hub.lanes) yield { ...l, grade: town ? 0.7 : 0.34 };
    for (const s of p.hub.structures) { const h = homeOf(s); if (h) yield* underRoof(s, h.room); }
    for (const d of p.hub.doors.values()) yield { x: d.x, z: d.z, r: 3.4, grade: town ? 0.5 : 0.34 };
  }
  for (const w of troddenOf(plan)) yield { ...w, grade: 0.34 };
  if (plan.hearts.length > 0) { const towns = new Set([...plan.places.values()].flatMap((p) => p.hub?.structures ?? [])); for (const s of plan.structures) { const h = homeOf(s); if (h && !towns.has(s)) yield* underRoof(s, h.room); } }
}

const SHUT: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'townhouse', 'fine_house', 'longhouse', 'lodge', 'barn', 'inn', 'store', 'smithy', 'armory', 'chapel', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house', 'gable_house', 'high_house', 'byre', 'tithe_barn']);
/** Long and low: they lie along the slope as it is. */
const LONG: ReadonlySet<StructureKind> = new Set<StructureKind>(['veg_bed', 'flower_border', 'bean_row', 'fruit_wall', 'wash_line', 'wattle', 'corn', 'herb_patch']);
const sloped = (s: Structure): Pick<Built, 'y' | 'lean' | 'tilt'> => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), at = (u: number, v: number): number => contHeight(s.x + u * c + v * n, s.z - u * n + v * c); return { y: contHeight(s.x, s.z), lean: (at(1.4, 0) - at(-1.4, 0)) / 2.8, tilt: (at(0, 0.6) - at(0, -0.6)) / 1.2 }; };

/** As high as its lowest bank lets the water stand. */
export const pondAt = (s: Structure): number => Math.max(contHeight(s.x, s.z), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => contHeight(s.x + Math.sin(i * 0.785) * 3.6 * s.s, s.z + Math.cos(i * 0.785) * 3.2 * s.s) - 0.06));
/** Planted for a maze, not for a field: one row of hedge is as high as a boy, two are as high as a man on tiptoe. */
const MAZE = 2.1;
function tall(s: Structure, style: StyleId): Built[] {
  const b = drawn(s, style);
  return s.kind === 'hedge' && s.s >= MAZE ? [b, { ...b, seed: s.seed + 1, lift: 0.92 }] : [b];
}

/** And round what stands between the houses: nobody grows daisies among the cabbages, and under an arch it is always bare. */
const TROD: Readonly<Partial<Record<StructureKind, number>>> = { garden: 2.5, gravestone: 1.6, alley_arch: 1.9, yard_gate: 2, bench: 1.4, tavern_table: 2, tree_ring: 3.4, statue: 4.2, cart: 1.8, crates: 1.4, barrels: 1.4, log_pile: 1.6, campfire: 2.6, haystack: 1.8, net_rack: 1.8, fish_rack: 1.8, pelt_rack: 1.7, horse_line: 2.6, training_dummy: 1.5, archery_butt: 1.6, weapon_rack: 1.7, awning: 2.6, rune_stone: 1.5, ore_cart: 1.9, candle_cluster: 1.5,
  // Round what Hollowdown is known for (wonders.ts).
  hedge_arch: 3, topiary: 1.9, barge: 3.4, mill_wheel: 3, grand_stand: 4.4, rosette_post: 1.6, basket_heap: 2.6, osier_rack: 2.4, eel_creel: 5, horn_arch: 3.2, straw_ewe: 1.7, ogre_table: 5, aunt_stone: 3, triple_tree: 5, wheel_post: 2.2, penny_hand: 4, hay_cover: 4.2, harvest_wagon: 3.4, tread_crane: 4, tor_stack: 9, skull_gate: 3, grave_light: 1.3, stone_shepherd: 2.4,
  // And the Elderwood.
  moss_gate: 4.6, root_throne: 3.4, barrel_stack: 3, resin_still: 3.6, spoon_table: 4.4, great_spoon: 1.3, ear_stone: 2.6, silk_bale: 2.4, great_stump: 4, last_lamp: 1.5, char_ring: 5,
  // And whatever says it itself.
  ...Object.fromEntries(WONDER_NAMES.flatMap((k) => { const { trod } = WONDER_KINDS[k] as WonderKind; return trod ? [[k, trod]] : []; })) };

/** Shows it until the returned function is called. */
export function showRealm(): () => void {
  const cells = new Map<number, { s: Structure; region: RegionId }[]>(), ready = new Map<number, readonly Built[]>(), yards: Yard[] = [], marks = new Set<Structure>(), builder = new Set<Structure>(), boards = new Set<Structure>(), towns: HubPlan[] = [], paved = new Set<HubPlan>(), hung = new Map<number, Built[]>();
  for (const { id: region } of BOOKS) {
    const p = planOf(region);
    if (!p) continue;
    for (const s of p.structures) { const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k), one = { s, region }; if (l) l.push(one); else cells.set(k, [one]); }
    // A mark stands in a town: whoever stands in the middle of a maze is somebody else.
    for (const q of p.places.values()) for (const s of q.hub?.structures ?? []) if (s.kind === 'statue') marks.add(s);
    for (const q of p.places.values()) if (q.hub?.town) { towns.push(q.hub); for (const s of q.hub.structures) builder.add(s); }
    addAll(yards, yardsOf(p)); addAll(yards, wonderFloors(p));
    for (const s of p.spans.flatMap(piecesOfSpan)) { boards.add(s); const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k), one = { s, region }; if (l) l.push(one); else cells.set(k, [one]); }
  }
  addAll(yards, giants.giantWays());
  // One picture so far. Should there be two, the nearer one has to be chosen while one travels.
  const [picture] = figuresOnLand();
  if (picture) {
    const { box, strokes } = picture; let n = 0;
    for (const s of strokes) for (let i = 1; i < s.length && n < FIGURE_MOST; i++) landUniforms.uFigure.value[n++]!.set(s[i - 1]!.x, s[i - 1]!.z, s[i]!.x, s[i]!.z);
    landUniforms.uFigureN.value = n; landUniforms.uFigureBox.value.set(box.x, box.z, box.hx, box.hz);
  }
  /** Towns out of the builder whose streets or fields may reach into this cell. */
  const around = (cx: number, cz: number): HubPlan[] => towns.filter((h) => { const r = (h.far ?? h.r) + CELL_M; return (h.square.x - (cx + 0.5) * CELL_M) ** 2 + (h.square.z - (cz + 0.5) * CELL_M) ** 2 <= r * r; });
  /** A town takes half a second to work out (surveyor.ts). `rough`: until that has been done what stands in the plan, without what lies between the houses and without the height of the kerb. */
  const build = (cx: number, cz: number, rough: boolean): readonly Built[] => {
    const own = cells.get(cellKey(cx, cz)) ?? [], town = rough ? wonderPieces(cx, cz) : townPieces(cx, cz); if (own.length + town.length === 0) return none;
    if (!rough) {
      for (const s of town) { const r = TROD[s.kind]; if (!r || builtOver(s.x, s.z)) continue; structureFeed.trodden++; for (const u of s.kind === 'garden' ? [-1.4, 1.4] : [0]) yards.push({ x: s.x + Math.cos(s.yaw) * u, z: s.z - Math.sin(s.yaw) * u, r, grade: s.kind === 'statue' ? 1 : 0.34 }); }
      for (const h of around(cx, cz)) { if (paved.has(h)) continue; paved.add(h); addAll(yards, pavedYards(h)); structureFeed.trodden++;
        const t = townOf(h);
        for (const b of [...hungUp(h, styleOf(regionAt(h.square.x, h.square.z) ?? 'hollowdown')), ...(t ? lanternsIn(t) : [])]) { const k = cellKey(cellOf(b.x), cellOf(b.z)), l = hung.get(k); if (l) l.push(b); else hung.set(k, [b]); } }
    }
    const liftOf = rough ? flat : liftAt, here = own[0]?.region ?? regionAt((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M) ?? 'hollowdown';
    return [...hung.get(cellKey(cx, cz)) ?? [], ...[...own, ...town.map((s) => ({ s, region: here }))].flatMap(({ s, region }): Built[] => { if (s.kind === 'limb') return []; const mark = marks.has(s) || (s.kind === 'statue' && town.includes(s)) ? MARKS[region] : undefined; if (mark) return [{ ...s, look: mark, lift: liftOf(s.x, s.z) }];
      // Where the river is fire nobody builds of wood.
      if (boards.has(s)) return [{ ...s, look: 'lane_bridge', seed: waterAt(s.x, s.z)?.kind === 'lava' ? 1 : 0 }];
      const bit = bitOf(s.kind, s.seed), up = liftOf(s.x, s.z), style = styleOf(region);
      // Everything small in one box of models; what stands on the stones stands as high as they are.
      if (s.kind === 'pond') return [{ ...s, look: 'town_bits', seed: bit, y: pondAt(s) }];
      if (bit >= 0) return [{ ...s, look: 'town_bits', seed: bit, ...(up ? { lift: up } : {}), ...(LONG.has(s.kind) ? sloped(s) : {}) }];
      if (builder.has(s) && !homeOf(s) && SHUT.has(s.kind)) return shutHouse(s, style, liftOf);
      const list = tall(s, style); return up > 0 ? list.map((b) => (b.home || b.y !== undefined ? b : { ...b, lift: up })) : list; })];
  };
  const known = (cx: number, cz: number): boolean => ready.has(cellKey(cx, cz)) || around(cx, cz).every(townIsLaid);
  structureFeed.add({
    id: 'realm', yards: () => yards, rough: (cx, cz) => !known(cx, cz),
    structures(cx, cz, asKnown = false) { const k = cellKey(cx, cz); let l = ready.get(k); if (l) return l; if (asKnown && !known(cx, cz)) return build(cx, cz, true); ready.set(k, l = build(cx, cz, false)); return l; },
  });
  return () => { structureFeed.remove('realm'); landUniforms.uFigureN.value = 0; };
}
