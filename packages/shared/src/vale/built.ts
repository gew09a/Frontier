import { FOOTPRINTS, type ScatterKind, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { BRIDGES } from './brook.ts';
import { AREAS, BARROWS, KEEP, NORTHWATCH_WALL, QUARRY, TOWN, onRamp, galleryDistance, quarryDistance, valeRoadDistance, valeRoadLine, townDistance, type Outline } from './terrain.ts';
import { besideRoads } from '../sense/clear.ts';
import { doorsOf, hasDoor } from '../sense/doors.ts';
import { VALE_KEEPERS } from './people.ts';

/**
 * Everything that stands in Briarvale, laid by hand. Nothing here ever changes while the game runs.
 * Fronts are +z at yaw 0: a building with yaw `facing(...)` looks at that point. Nothing in here may ask how high the
 * land is: the land asks this file where it has to be level (relief.ts).
 */
export const facing = (x: number, z: number, atX: number, atZ: number): number => Math.atan2(atX - x, atZ - z);

const list: Structure[] = [];
let rng = mulberry32(hashString('briarvale'));
/** Every place has its own dice, thrown from here on: whatever is added to one of them, the others keep their looks. */
const dice = (from: number): void => { rng = mulberry32(hashString('briarvale')); for (let i = 0; i < from; i++) rng(); };
const put = (kind: StructureKind, x: number, z: number, yaw = 0, s = 1): void => { const [px, pz, a] = squarely(kind, x, z, yaw); list.push({ kind, x: px, z: pz, yaw: a, s, seed: Math.floor(rng() * 1e9) }); };
/** A gate or a bridge stands squarely across the road that goes through it, with the middle of its opening over the middle of the road. */
function squarely(kind: StructureKind, x: number, z: number, yaw: number): [number, number, number] {
  const line = FOOTPRINTS[kind].k === 'gate' ? valeRoadLine(x, z, 2.6) : null; if (!line) return [x, z, yaw];
  const turn = Math.atan2(Math.sin(line.yaw - yaw), Math.cos(line.yaw - yaw)); return [line.x, line.z, Math.abs(turn) < Math.PI / 2 ? yaw + turn : yaw + turn - Math.sign(turn) * Math.PI];
}
/** Where something was taken away: its throw of the dice is made all the same, or everything after it would change its looks. */
const gone = (n = 1): void => { for (let i = 0; i < n; i++) rng(); };
/** Places relative to a centre, so an area can be read and moved as a whole. */
const at = (cx: number, cz: number) => (kind: StructureKind, dx: number, dz: number, yaw = 0, s = 1): void => put(kind, cx + dx, cz + dz, yaw, s);
/** Of a kind that comes in several looks, this one. */
const put1 = (kind: StructureKind, look: number, x: number, z: number, yaw = 0, s = 1): void => { list.push({ kind, x, z, yaw, s, seed: look }); };
type Spots = readonly (readonly [x: number, z: number, yaw?: number, s?: number])[];
/** Many of the same, each where the hand put it. Left out: turned anyhow. */
const some = (kind: StructureKind, spots: Spots, ox = 0, oz = 0): void => { for (const [x, z, yaw, s] of spots) put(kind, ox + x, oz + z, yaw ?? rng() * 6, s ?? 1); };
/** Pieces end to end from a to b. `leave` drops some of them: what is left of a fence. */
function row(kind: StructureKind, ax: number, az: number, bx: number, bz: number, leave: readonly number[] = []): void {
  const f = FOOTPRINTS[kind], len = Math.hypot(bx - ax, bz - az);
  if (f.k !== 'box') throw new Error(`${kind} does not come in rows`);
  const n = Math.max(1, Math.round(len / (f.hx * 2))), yaw = Math.atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) if (!leave.includes(i)) put(kind, ax + ((bx - ax) * (i + 0.5)) / n, az + ((bz - az) * (i + 0.5)) / n, yaw, len / n / (f.hx * 2));
}
/** Steps up a slope from point to point, one every so many metres, square to the way. `gone`: where the hill has taken some. */
function steps(kind: StructureKind, way: Outline, every: number, gone: (i: number) => boolean = () => false): void {
  let left = 0, n = 0; for (let i = 0; i + 1 < way.length; i++) { const [ax, az] = way[i]!, [bx, bz] = way[i + 1]!, len = Math.hypot(bx - ax, bz - az); for (; left < len; left += every) { if (!gone(n++)) put(kind, ax + ((bx - ax) * left) / len, az + ((bz - az) * left) / len, Math.atan2(bx - ax, bz - az)); } left -= len; }
}
/** The same round several corners. `gaps`: pieces that are missing, counted from the first corner on. */
function along(kind: StructureKind, corners: Outline, gaps: readonly number[] = [], ox = 0, oz = 0): void {
  const f = FOOTPRINTS[kind], half = f.k === 'box' ? f.hx : 1; let k = 0;
  for (let i = 0; i + 1 < corners.length; i++) {
    const [ax, az] = corners[i]!, [bx, bz] = corners[i + 1]!, len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (half * 2))), yaw = Math.atan2(-(bz - az), bx - ax);
    for (let j = 0; j < n; j++) if (!gaps.includes(k++)) put(kind, ox + ax + ((bx - ax) * (j + 0.5)) / n, oz + az + ((bz - az) * (j + 0.5)) / n, yaw, len / n / (half * 2));
  }
}
/**
 * A wall along an outline, with a gate wherever a road goes through and towers at some of the corners.
 * `gates`: where they stand, from the middle, and which way they look. `fallen`: pieces that are gone, as [side, piece].
 */
function enclosure(cx: number, cz: number, outline: Outline, wall: StructureKind, gate: StructureKind, gates: readonly (readonly [dx: number, dz: number, yaw: number])[], tower: StructureKind, corners: readonly number[], fallen: readonly (readonly [side: number, piece: number])[] = [], inset = 0): void {
  const g = FOOTPRINTS[gate];
  if (g.k !== 'gate') throw new Error(`${gate} is no gate`);
  gates = gates.map(([dx, dz, yaw]) => { const [x, z, a] = squarely(gate, cx + dx, cz + dz, yaw); return [x - cx, z - cz, a] as const; });
  for (const [dx, dz, yaw] of gates) put(gate, cx + dx, cz + dz, yaw);
  outline.forEach(([ax, az], side) => {
    const [bx, bz] = outline[(side + 1) % outline.length]!, len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, gone = fallen.filter((f) => f[0] === side).map((f) => f[1]);
    const through = gates.find(([dx, dz]) => Math.abs((dx - ax) * uz - (dz - az) * ux) < 1.2 && (dx - ax) * ux + (dz - az) * uz > 0 && (dx - ax) * ux + (dz - az) * uz < len);
    const run = (from: number, to: number) => { if (to - from > 0.8) row(wall, cx + ax + ux * from, cz + az + uz * from, cx + ax + ux * to, cz + az + uz * to, gone); };
    if (!through) { run(0, len); return; }
    const mid = (through[0] - ax) * ux + (through[1] - az) * uz;
    run(0, mid - g.hx); run(mid + g.hx, len);
  });
  for (const c of corners) { const [dx, dz] = outline[c]!, k = 1 - inset / Math.hypot(dx, dz); put(tower, cx + dx * k, cz + dz * k, Math.atan2(-dx, -dz)); }
}
/** Trees somebody planted, or that everybody knows: they stand where they stand, before the wind has its turn. */
export interface Planted { kind: ScatterKind; x: number; z: number; s: number }
const planted: Planted[] = [];
const plant = (kind: ScatterKind, x: number, z: number, s: number): void => { planted.push({ kind, x, z, s }); };
/** Kept open whatever grows round it: middles of places, spots where people fight or look about. */
const open: { x: number; z: number; r: number }[] = [];
const clear = (...spots: readonly (readonly [x: number, z: number, r: number])[]): void => { for (const [x, z, r] of spots) open.push({ x, z, r }); };

/** The lime tree on Larkwell's square. */
export const LIME = { x: TOWN.x + 14.6, z: TOWN.z + 9.4 } as const;
const NORTH = Math.PI, EAST = Math.PI / 2, WEST = -Math.PI / 2, SOUTH = 0;

// ══ The low country ═════════════════════════════════════════════════════════════

// ── Larkwell ────────────────────────────────────────────────────────────────────
{
  const t = at(TOWN.x, TOWN.z), look = (dx: number, dz: number) => facing(dx, dz, 0, 0);
  const house = (kind: StructureKind, dx: number, dz: number, yaw = look(dx, dz)) => t(kind, dx, dz, yaw);
  enclosure(TOWN.x, TOWN.z, TOWN.outline, 'palisade', 'palisade_gate', [[0, -48, NORTH], [48, 0, EAST], [-48, 0, WEST]], 'watchtower', [0, 1, 4, 5, 8, 10, 12, 13]);
  // The square: water in the middle, and the lime tree that was here before the water. Whoever is waiting for somebody waits under it.
  t('fountain', 0, 0); t('waystone', -9.5, 15.5);
  t('tree_ring', LIME.x - TOWN.x, LIME.z - TOWN.z); plant('oak', LIME.x, LIME.z, 0.95);
  house('guildhall', 0, 28); house('inn', -21, -17); house('store', -25, 9.5, EAST); house('smithy', 19, -17); house('armory', 28, -9.5, facing(28, -9.5, 14, 0));
  house('chapel', 24, 23); house('storehouse', 14.5, 21, NORTH); house('mage_tower', -23, 26);
  // Gate Street: tall, narrow, shoulder to shoulder, with Thornkeep at the end of it like a bad tooth.
  for (const [i, dz] of [-22.6, -28.4, -34.2, -40].entries()) house(i % 2 ? 'townhouse' : 'fine_house', -8.7, dz, EAST);
  house('townhouse', 8.7, -22.6, WEST); house('fine_house', 8.7, -28.4, WEST); house('townhouse', 8.7, -34.2, WEST); house('watch_house', 9.4, -40.6, WEST);
  // Cooper's Row, to the west: through the old gate, from when that was all of Larkwell; low houses, a hall for the bowmen, and the range behind it.
  house('stone_gate', -17.4, 0, EAST); house('longhouse', -33.4, -8.4, SOUTH); house('cottage', -33.4, 9.3, NORTH); house('cottage', -40.4, 9.6, NORTH);
  for (const z of [-20, -15.5, -11]) t('archery_butt', -42, z, EAST);
  t('weapon_rack', -31, -22, SOUTH); t('pelt_rack', -37.4, -12.9, NORTH); t('barrels', -29.2, -4.6); t('crates', -37, 4.6); t('cart', -44.6, 14.6, 0.15);
  // Hammer Row, to the east: iron, horses, and people who hit things so that other things do not get hit.
  house('stables', 39.4, -13.7, SOUTH); t('cart', 36, -7.2, WEST); t('log_pile', 24.5, -20.5, 0.4); t('barrels', 25, -14.5); t('crates', 44.4, -8); t('haystack', 42, -19.4, 0, 0.8);
  // Their straw men can be hit, so they are no buildings: vale/straw.ts.
  t('weapon_rack', 31, 15, NORTH); row('fence', TOWN.x + 30, TOWN.z + 18, TOWN.x + 42, TOWN.z + 18); t('banner', 29.6, 5); t('banner', 42.4, 6.6); t('weapon_rack', 41.6, 14.6, -2.6);
  // The Close, to the south: gardens, a churchyard, and nobody in a hurry.
  house('cottage', -37, 19); house('cottage', -12, 39); house('cottage', 12, 40); house('cottage', -25.5, 34.5); house('cottage', 32, 30.5);
  t('garden', -1, 41.6, 0); t('bench', -5, 37.4, 0.4); t('hedge', -5.6, 44.6, 0.3); t('hedge', 4.8, 45.4, -0.2); plant('appletree', TOWN.x + 4.4, TOWN.z + 43, 0.8); plant('appletree', TOWN.x - 19.4, TOWN.z + 44, 0.85); t('garden', -31.6, 42, 0.5); t('garden', 22.4, 42.6, -0.2);
  for (const [x, z, y] of [[31.4, 20.6, 0.1], [33.6, 21.4, -0.1], [35.8, 21, 0.05], [38.4, 21.6, 0.2], [34, 24.4, 0], [36.4, 24.8, -0.15], [39, 25, 0.1], [41.4, 23.6, 0.3]] as const) t('gravestone', x, z, y);
  t('angel_statue', 44.4, 26.6, -1.9, 0.8); plant('rowan', TOWN.x + 40.6, TOWN.z + 30.6, 0.9);
  // North and east of the street, where the sun does not come before noon.
  house('cottage', 18.6, -29.6, SOUTH); house('townhouse', 26, -32); house('cottage', -29, -33); house('cottage', -20.4, -36, SOUTH);
  // They came over the bridge with what they could carry, on the night when their village burnt, and got as far as the gate. The town feeds them; it has not let them in yet.
  t('tent', 9.6, -59, 2.6); t('tent', 16.4, -54.6, -2.4); t('campfire', 10.8, -53); t('cart', 4.6, -62.4, 1.2); t('crates', 12.8, -56.6); t('bench', 7.6, -53.4, 1.1); t('barrels', 20.4, -51.8); t('log_pile', 14, -50.3, 0.2); t('watch_kettle', 6.4, -56.8, 0.4, 0.8);
  // And on the other side of the road lie those who did not get as far as that.
  t('grave_light', -11.6, -61.4, 0.6); t('grave_light', -21.4, -66.4, 2.2); along('fence', [[-9.4, -56], [-9.6, -66]], [2], TOWN.x, TOWN.z); t('f_shrine', -23, -61.4, 1.2); t('bench', -12.4, -58.6, 0.2);
  // Before the gates: what is meant to stop a charge, and what is meant to stop a thief.
  for (const [x, z, yaw] of [[-7.5, -56.5, 0.15], [57, -7.5, 1.45], [57, 7.5, 1.7], [-57, -7.5, -1.7], [-57, 7.8, -1.4]] as const) t('barricade', x, z, yaw);
  t('gibbet', -11, -66, 0.4);
  // Stalls where the streets come in, tables where the ale comes out, and what stands about in a town that is doing well.
  t('market', 9.5, -8.5, facing(9.5, -8.5, 0, 0)); t('market', 16.8, -5.7, SOUTH); t('market', -9.5, 8.5, facing(-9.5, 8.5, 0, 0));
  t('tavern_table', -20.6, -7.6, 0.75); t('tavern_table', -11.4, -16.4, 1.1); t('tavern_table', -24.2, -7.2, 0.95);
  t('well', -12.4, 4.9); t('notice_board', 5.2, -9.8, SOUTH);
  for (const [x, z] of [[-4.5, -8], [4.8, 8.5], [-8, -4.5], [8, 4], [-3.8, -22], [3.8, -35], [22, 3.8], [36, -3.8], [-22, -3.8], [-30.2, 3.7], [-7.6, 34.4]] as const) t('lamp_post', x, z);
  for (const [x, z] of [[-6.5, 17.5], [6.5, 17.5], [5.6, 0], [-5.6, 0]] as const) t('flower_bed', x, z, rng() * 6);
  t('barrels', -13.4, -21.5); t('crates', -20, 14.5); t('crates', 10, 17.4); t('hedge', -8.2, 22.5, EAST); t('hedge', 8.2, 22.5, EAST); t('statue', 0, 21); t('bench', -7.4, 5.2, 2.2); t('bench', 7, -4.6, -0.95);
  t('signpost', 4.2, -44, 0); t('signpost', -43.5, -4, 0); t('signpost', 39, 5, 0);
  // Outside the walls: people who came too late for a house within them, and who garden as if it were a matter of life and death.
  house('cottage', -73, -21, 0.3); house('cottage', -73, 12.6, NORTH + 0.2); house('cottage', 69.6, -11.7, 0.1); house('cottage', 78, 9, NORTH - 0.1); house('warehouse', 68, 24, NORTH - 0.15); house('stables', -66, -34, 0.25);
  for (const [x, z, y] of [[-82, -26, 0.3], [-64, 21, 0.2], [84, -13, 0.1], [87, 12, -0.1]] as const) t('garden', x, z, y);
  along('fence', [[-88, -31], [-88, -20], [-79, -16]], [3], TOWN.x, TOWN.z); along('fence', [[-60, 14], [-60, 26], [-78, 26]], [2, 4], TOWN.x, TOWN.z); along('fence', [[58.4, -13.6], [64, -17.4], [79, -17], [92, -15.6]], [3], TOWN.x, TOWN.z); along('fence', [[82, 5], [93, 7], [93, 18]], [], TOWN.x, TOWN.z);
  t('haystack', -82, 20); t('log_pile', 62, -14, 1.4); t('crates', 60, 21); t('barrels', 75, 18); t('cart', 60, 31, 0.4); t('horse_line', -78, -2.5, 0.2); t('scarecrow', -82, -25, 1); t('lamp_post', -64, 4.4); t('lamp_post', 64, 4.4);
}

// ── Goldmeadow Farms: two yards, a lane of cottages, and a mill on its hill ─────
dice(196);
{
  const f = at(-152, 186);
  // The Brannocks' yard.
  f('barn', -20, -9, EAST); f('longhouse', 6.4, -22.6, 0.707); f('cottage', -9, 13, facing(-9, 13, 0, 0)); f('stables', -30, 16, EAST + 0.2); f('storehouse', 17, 24, facing(17, 24, 0, 10));
  f('well', -4, 1); f('harvest_wagon', 0.4, -12, 0.9); f('barrels', 14.6, -13); f('crates', -9.5, -3.5); f('log_pile', -13.5, 17.6, 0.6); f('haystack', -29, 4); f('haystack', -26, 7.6); f('hay_cover', 18.8, 0.2, 0.3); f('garden', 22, 12, 0.3);
  along('fence', [[-36, -20], [-38, -2], [-39, 26], [-22, 27]], [4, 9], -152, 186); along('fence', [[-2, -28], [-14, -26], [-18, -20]], [1], -152, 186);
  // The mill, where the wind is, and where one sees it from the town wall.
  const m = at(-112, 178); m('windmill', 0, 0, 0.9, 2); m('cottage', -11.6, 7.4, facing(-11.6, 7.4, 0, -6)); m('storehouse', 12, 9, facing(12, 9, 0, 0)); m('cart', 5, -8.5, 2.1); m('crates', 7.6, 3); m('barrels', -8, 2.4); m('haystack', 14, -1.4);
  along('low_wall', [[-19, 13], [0, 18], [17, 16], [20, 2]], [3, 8, 9], -112, 178);
  // The lane that comes down from the west road, a cottage every thirty paces, and somebody's washing.
  for (const [x, z] of [[-83, 124], [-104, 112.4], [-92.6, 139], [-112.8, 128.4], [-121, 141]] as const) put('cottage', x, z, facing(x, z, -99 + (x + 99) * 0.1, 126 + (z - 126) * 0.3));
  some('garden', [[-82, 132.6, 0.5], [-112, 105, 0.6], [-85, 147, 0.5], [-122, 126, 0.6]]); some('well', [[-103, 121.6]]); some('bench', [[-99, 119.6, 0.4]]); some('lamp_post', [[-94.6, 109.8], [-103.4, 141.4]]);
  along('fence', [[-72, 122], [-68, 134], [-80, 143]], [3]); along('fence', [[-109, 99], [-120, 106], [-116, 116]], [2]); along('fence', [[-129, 131], [-131, 146]], [1]);
  // Fields, right down to the hollow, and the barn that burnt first.
  some('field', [[-201, 202, 0.2, 1.35], [-198.5, 162, -0.1, 1.35], [-168, 238, 0.1, 1.35], [-121, 214, 0.4, 1.35], [-80, 163, 0.5, 1.35], [-150, 232, -0.2, 1.35], [-198, 226, 0.3, 1.35], [-210, 182, 0.15, 1.35], [-159, 147.6, 0.3, 1.35], [-226, 206, -0.1, 1.35], [-55, 203, -0.82, 1.2], [-104, 226, 0.3, 1.35]]);
  put('burnt_barn', -216, 164, 0.7); put('burnt_house', -230, 176, 1.9); put('cart', -211, 151.6, 2.4); put('crow_tree', -222, 153);
  some('scarecrow', [[-201, 202, 1], [-112, 192, -1], [-150, 232, 2], [-210, 182, 0.6], [-104, 226, 2.4]]); some('haystack', [[-190, 216], [-178, 166], [-130.4, 222.4], [-196, 172], [-156.6, 247], [-213, 196.4], [-108, 214], [-140, 150]]);
  along('hedge', [[-168, 148], [-182, 154], [-198, 150]], [3, 6]); along('hedge', [[-128, 232], [-140, 246], [-160, 250]], [2, 7]); along('hedge', [[-228, 192], [-238, 212], [-234, 226]], [4, 9]); along('low_wall', [[-179, 243], [-190, 246], [-206, 250]], [3]); along('low_wall', [[-76, 222], [-86, 232], [-104, 238]], [4]);
  // Poplars, where the lane leaves the road and where the fields end.
  for (const [x, z, s] of [[-79, 116, 0.95], [-72, 128, 1], [-120, 112, 0.9], [-128, 121, 1], [-136, 131, 0.95], [-222, 226, 1], [-229.6, 230.6, 0.9], [-196, 256, 0.95], [-88, 240, 1], [-96, 246, 0.9]] as const) plant('poplar', x, z, s);
  // In the middle of the best wheat: three walls and a chimney. They have ploughed round it.
  put('burnt_house', -70, 184, 1.1); put('crow_tree', -62, 191);
  // King's Knoll: they build him every harvest and burn him on the last night. This year nobody wants to be the one with the torch.
  const k = at(-85, 209); k('straw_king', 0, 0, facing(-85, 209, -100, 150)); some('bench', [[-10, -4.6, 1.15], [-7.6, -8.4, 0.75], [-2.6, -10.8, 0.25], [3.4, -10.4, -0.3]].map(([x, z, y]) => [x!, z!, y!] as const), -85, 209);
  k('market', 9.4, -6.6, facing(9.4, -6.6, 0, 0)); k('barrels', 6.6, -9.4); k('barrels', 11.8, -3.4); k('cart', -12.4, 2.6, 0.5); k('haystack', -8, 7.4); k('haystack', -5, 9.4, 0, 1.2); k('haystack', 7.6, 6.6, 0, 0.9); k('lamp_post', -5.4, -6.4); k('lamp_post', 6, -4.6); k('f_ribbons', -13.4, -2.4); k('f_ribbons', 11.4, 1.6);
  // The chestnut in the yard, and tables for the harvest supper. They were laid in good time, and then the harvest was not finished.
  plant('chestnut', -141.6, 196, 0.8); f('tree_ring', 10.4, 10); f('tavern_table', 4.4, 11.6, 0.5); f('tavern_table', 12.4, 15.4, -0.3); f('tavern_table', 17, 9, 1.3); f('lamp_post', 6.4, 5.4); f('barrels', 2.4, 15); f('horse_line', -19.6, 1.6, 0); f('bench', -5.8, 9, 0.75);
  // Where the lane comes into the farm: a wall on either hand, two poplars, and a board that says whose it is.
  along('low_wall', [[-131, 171], [-134.6, 176.6], [-141.6, 181]], [], 0, 0); plant('poplar', -130.4, 168.4, 0.9); plant('poplar', -137.4, 153, 0.95); put('signpost', -134, 162.4);
  clear([-152, 186, 15], [-141.6, 196, 10], [-112, 178, 17], [-98, 124, 12], [-85, 207, 15]);
}

// ── Cobb's Orchard: a cottage, a press, and five husbands ───────────────────────
dice(374);
/** One apple tree each, and a stone at its foot. */
export const HUSBANDS: readonly (readonly [x: number, z: number])[] = [[-24, 268], [-14.5, 271.5], [-4.5, 272], [4.5, 268.5], [11, 261]];
{
  const o = at(AREAS.orchard.x, AREAS.orchard.z);
  o('cottage', 9, -15.6, facing(9, -15.6, 4, -6)); o('barrels', 3.6, -11.6); o('barrels', 2.2, -13.6); o('crates', -7, -5); o('haystack', 16, 1.4, 0.7, 0.8); o('log_pile', 16.6, -11.4, 1.2); o('signpost', -14.5, -10.5); o('campfire', 0, 0); o('garden', 17, -22, 0.2);
  // Five of them, in the order in which she married them, and what was his before each. The table is laid; nobody has sat down yet.
  for (const [i, [x, z]] of HUSBANDS.entries()) { put('gravestone', x + (i % 2 ? 0.5 : -0.4), z - 2.2, 0.2 * (i - 2), 0.95); plant('appletree', x, z, 1.34 + (i % 3) * 0.1); put1('husband_post', i, x + (i < 2 ? 1.7 : -1.7), z - 2.6, facing(x, z, -5, 262) * 0.6 + NORTH * 0.4); }
  put('long_table', -6.2, 264.4, 0.06); o('bench', -2.6, 3.2, NORTH);
  // The press house and its yard: everything here has been red once.
  o('barn', 38, -10, facing(38, -10, 20, -4)); o('barrels', 24, -8.4); o('barrels', 45.6, -13); o('barrels', 45, 1.6); o('cart', 28, -15, 0.5); o('crates', 46, -5); o('cider_press', 27, 3.6, facing(27, 3.6, 14, 0)); o('apple_heap', 22.6, 6.4); o('apple_heap', 31.4, 5.6, 1); o('storehouse', -37.6, -14.6, facing(-37.6, -14.6, -16, -8));
  // One comes in under them: the avenue she planted for the first one, who liked an entrance.
  for (const [i, [x, z]] of ([[-73.6, 210.4], [-62.8, 203.4], [-66.4, 218.6], [-55, 211.4], [-58.6, 226.8], [-47.4, 219.4], [-50, 233.8], [-39.4, 227.2], [-41.4, 241], [-31, 234.6], [-33, 248.4]] as const).entries()) plant('appletree', x, z, 1.02 + ((i * 5) % 4) * 0.07);
  // And the rows that are nobody in particular, following the hill, with a ladder where she stopped.
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r * 6 + c) % 7 !== 3) plant('appletree', 24 + c * 8.6 + r * 1.6, 264 + r * 8.8 - c * 1.7, 0.92 + ((r * 5 + c * 3) % 4) * 0.06);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) if (r * 5 + c !== 7) plant('appletree', -76 + c * 8.4 - r * 1.4, 258 + r * 8.8 + c * 1.5, 0.92 + ((r * 3 + c) % 4) * 0.06);
  some('apple_ladder', [[-43, 247.4, 0.4], [-52.6, 268.4, 1.6], [30.4, 268.6, 2.2], [56, 264.6, 0.2], [-21.6, 262.4, 2.6], [-66, 219.6, 0.9]]); some('apple_heap', [[-47, 262.6], [44, 268.2], [-36, 243.2], [62, 257]]);
  along('low_wall', [[-86, 250], [-84, 288], [-40, 296]], [5, 11]); along('low_wall', [[18, 298], [48, 297], [82, 286], [80, 250]], [3, 9, 17]); along('fence', [[-34, 262], [-28, 277]], [1]); along('fence', [[-14, 282], [6, 280]], [3]);
  some('skep', [[-56, 252], [-53.6, 250.6], [-51, 250]]); some('haystack', [[52, 246], [-62, 247]]); some('crates', [[40, 274], [-58, 280], [58, 266]]); some('cart', [[66, 257, 1.9], [-28, 238.4, 2.2]]);
  clear([-12, 258, 17], [16, 254, 13], [34, 264, 15], [50, 272, 24], [70, 262, 14], [-60, 272, 24], [-36, 256, 14], [-54, 222, 17], [-34, 240, 14], [-70, 206, 12]);
}

// ── Sowhollow: brambles, and a farm nobody went back for ────────────────────────
dice(458);
{
  const h = at(AREAS.sowhollow.x, AREAS.sowhollow.z);
  // An oak that came over in the storm after the fire. Its root is the door-post: past it one goes down.
  h('fallen_oak', 21, -20.5, 0.62); h('cart', 9, -13, 2.3); h('burnt_house', -20, 13, 0.7); h('rubble', -14, 17.6); h('ruin_wall', -25.5, 6, 1.5); h('scarecrow', 7, 5, 2.4); h('bone_pile', -9, -13); h('chimney_stack', 1.5, 20, 0.6);
  h('burnt_barn', 12, 27, 2.5); h('ruin_house', -36, -13, 1.2); h('well', -8, 9.4); h('crow_tree', 24, 27); h('crow_tree', -30, 23);
  // What they have made of it: three wallows, one inside the other's reach, a bed for the big one, and the hole somebody dug and left in a hurry.
  h('wallow', 4, -4, 0.4, 1.35); h('wallow', -8.4, -5.6, 1.7, 1.05); h('wallow', 14.5, 10.5, 2.6, 1.15); h('wallow', -27, -4, 0.2, 0.95); h('sow_nest', -14.6, 1.6, facing(-14.6, 1.6, 4, -6), 1.1); h('dug_pit', 18.6, -2.6, 0.7);
  // Sties, broken from the inside.
  along('fence', [[-2, 32], [-14, 35], [-17, 42], [-4, 43]], [2, 5], -238, 260); along('fence', [[-42, -4], [-50, 6], [-44, 16]], [3], -238, 260); along('ruin_wall', [[-24, -24], [-38, -26], [-47, -19]], [2, 4], -238, 260); along('fence', [[27, -14], [33, -4]], [1], -238, 260);
  put('skull_gate', -202.6, 239.2, facing(-202.6, 239.2, -190, 232.6));
  // The brambles have the rim: lanes between them, and in the lanes one hears it breathing.
  some('bramble', [[-10, -26], [-5.4, -28.4], [-0.4, -30.2], [-16, -22.6], [32, 6], [34.6, 10.6], [33, 16], [30, 21.6], [-52, -6], [-54, 0], [-26, 32], [-30.4, 36], [18, 42], [23.6, 41.4], [6, 12.6], [2.4, 14.4], [-27.6, -13], [-31.4, -8.4], [25.4, 3.4], [-19, 22.6], [-23.4, 25.6], [-2, -18.6], [10.6, -22.4], [36, -2], [34, -15.4], [-40, 24]], -238, 260);
  some('f_mound', [[26, -10, 1, 0.8], [-22, -13, 2, 0.75], [8, 18, 0, 0.7]], -238, 260); some('bone_pile', [[28, 2], [-32, 4], [1.6, 3]], -238, 260); h('log_pile', 24, 13, 0.4);
  clear([-236, 258, 25], [-252, 274, 15], [-226, 272, 13], [-218, 246, 12]);
}

// ── Fell's Hives: three terraces in the sun ─────────────────────────────────────
dice(517);
{
  const h = at(AREAS.hives.x, AREAS.hives.z), X = -258, Z = 146;
  h('cottage', -8, -7, facing(-8, -7, 4, 0)); h('barrels', -3.4, -10.4); h('signpost', 15.4, -13.6); h('campfire', 1.5, -3.5); h('log_pile', -12.6, -1.6, 1.5); h('storehouse', -22, 2, facing(-22, 2, 0, 4)); h('bench', -4.6, 3, 0.4); h('garden', -18, -14, 0.3); h('cart', -14, -13.4, 0.7);
  // One goes in under a bell. It is for them, not for him.
  h('hive_gate', 18.6, -16, -0.81); along('low_wall', [[21, -13.4], [27, -7], [28, 2]], [3], X, Z); along('low_wall', [[16.2, -18.6], [8, -24], [-6, -25]], [2], X, Z);
  // Three terraces, each held up by a wall with people living in it, and stairs of trodden earth between (relief.ts raises the ground).
  along('bee_bole', [[21, 10.6], [4.4, 12.9]], [], X, Z); along('bee_bole', [[-1, 13], [-13, 12.4], [-26, 9.8]], [], X, Z); along('bee_bole', [[17, 23.6], [11.6, 24.8]], [], X, Z); along('bee_bole', [[6.6, 25.4], [-11, 25.4], [-28, 22]], [], X, Z); along('low_wall', [[10, 37.2], [-8, 37.8], [-25, 35.2]], [3], X, Z);
  h('mother_hive', 9.4, 19, facing(9.4, 19, 26, -18));
  // Along the way in: a bed of lavender on either hand, and hives that stand in it, each with its black ribbon.
  for (const [i, [x, z]] of ([[-221.6, 114.2], [-226.4, 118.4], [-231.4, 122.9]] as const).entries()) for (const side of [-1, 1]) { put1('lavender', (i + (side > 0 ? 1 : 0)) % 2, x + 2.9 * side, z + 3.3 * side, -0.84); put('skep', x + 4.4 * side + 0.8, z + 5 * side - 0.8, -0.8 + side * 0.9); }
  for (const [i, [x, z, y]] of ([[-24, 13.6, 0.2], [-19.4, 14.8, -0.1], [-14.8, 15.8, 0.1], [-10, 16.6, 0], [-20.6, 18.8, 0.1], [-15.4, 20, 0], [-5, 20.6, 0.1], [17, 15.2, 0.3], [-23, 26.6, 0.2], [-17.8, 28, 0], [-12.6, 29, 0.1], [-7.4, 29.6, 0], [-2.2, 29.6, 0], [3, 29.4, -0.1], [-14, 32.6, 0], [-8, 33, 0], [8.6, 28.6, -0.2], [12.4, -4, 0.8], [17.6, 1.4, 0.6]] as const).entries()) put1('lavender', i % 2, X + x, Z + z, NORTH + y);
  for (const [i, [x, z]] of ([[-4, 8], [-0.6, 9.2], [3, 9.8], [6.6, 9.4], [10, 8.2], [-9.6, 8.6], [-3.6, 17], [-0.6, 17.4], [2.6, 17.6], [-10, 21.8], [-1, 22.8], [2.4, 23], [-20, 31.6], [-1.8, 33.4], [1.8, 33.4], [5.4, 32.8], [-22.6, 5.8]] as const).entries()) put1('skep', i % 3, X + x, Z + z, NORTH + ((i * 7) % 5) * 0.12 - 0.24);
  for (const [x, z] of [[-2.6, 4.6], [2.4, 6], [6.8, 5.4], [-7, 5], [20, 6.6], [22, -2], [25, -4.6]] as const) h('flower_bed', x, z, rng() * 6);
  h('f_shrine', 25, 6, WEST); along('fence', [[-30, -8], [-33, 14], [-32, 36], [-14, 41]], [3, 8], X, Z);
  clear([-256, 150, 17], [-262, 172, 20], [-240, 158, 14], [-238, 130, 13], [-272, 162, 12], [-226, 116, 11]);
}

// ── The Southwood: a trapper's yard at its edge, and what stands in the middle ──
dice(624);
{
  const l = at(116, 188);
  l('lodge', -1, 16.4, facing(-1, 16.4, 0, 2)); l('campfire', -2.6, 3); l('pelt_rack', 1.6, 9.6, 2.6); l('pelt_rack', -5.6, 9, -2.4); l('log_pile', 18.6, -2.6, 1.2); l('barrels', 3.6, 11.4); l('signpost', -5.4, -5.2);
  l('cottage', -13, 9, facing(-13, 9, 0, 2)); l('storehouse', 13, -14, facing(13, -14, 2, -2)); l('pelt_rack', -9, 16.6, 2.9); l('pelt_rack', 16, 13, -1.2); l('f_lookout', -18, -3); l('cart', 6.6, -9, 0.4); l('fish_rack', 19.6, -8, 1.2); l('horse_line', -11.6, -1, 1.4);
  along('fence', [[-20, 4], [-22, 18], [-8, 23], [8, 22]], [3, 8], 116, 188); along('fence', [[20, -20], [24, -8]], [], 116, 188);
  // The Old Oak. It was old when the vale had no name; there are ribbons on it from people whose grandchildren are dead.
  plant('oak', 152, 238, 2.35); put('oak_stair', 152, 238, -1.45);
  some('f_ribbons', [[146.6, 233.6], [158, 233], [157.4, 243.6]]); some('bench', [[144.6, 241, EAST + 0.2], [152.6, 229, 0]]); some('f_shrine', [[138.4, 233.4, 1.2]]); some('f_carved', [[162, 240, 2]]); some('candle_cluster', [[148, 232], [155.6, 246], [144.4, 236.6]]); some('low_wall', [[139, 246, 0.9], [166, 232, 2.2]]); some('gravestone', [[164.6, 246, 0.3], [166.8, 244.4, 0.5]]);
  // The den: rock that slid off the hill, and a door in it for something large.
  some('cliff', [[163, 276, 0.7, 1.1], [168.6, 281.6, 0.3, 1.2], [176, 282.6, -0.2, 1.1], [182, 277.6, -0.9, 1.2], [184.4, 270, -1.5, 1.05], [159.4, 268.6, 1.3, 1]]); some('bone_pile', [[170, 262], [176, 272], [165.6, 270.4], [157, 248], [182, 229]]);
  // Woodcutters: gone since the new moon, and the axe still in the block.
  const w = at(198, 238); w('worksite', -11, -11, 0.8); w('tent', 9, 8, facing(9, 8, 0, 0)); w('campfire', 2, 1); w('cart', -3, -9, 1.7); w('f_winch', 8, -6, 0.9); w('log_pile', -12, 0, 0.2); w('log_pile', -17, -4.6, 0.5); w('log_pile', 13, -1, 1.5); w('log_pile', 4, 13, 0.1); w('crates', 12, 4.6);
  for (const [x, z] of [[-18, 4], [-19.4, -17], [-6, -17], [16, -21.4], [18, -10], [20, 10], [10, 20], [-4, 20]] as const) w('felled', x, z, rng() * 6);
  clear([116, 188, 15], [152, 238, 23], [172, 268, 14], [198, 238, 19], [182, 248, 8]);
}

// ── The Smoulder: charcoal burners, keeping their heads down ────────────────────
dice(714);
{
  const c = at(AREAS.smoulder.x, AREAS.smoulder.z), X = AREAS.smoulder.x, Z = AREAS.smoulder.z;
  // One comes in between walls of split wood, higher than one's head: that is what a week costs.
  along('cord_wood', [[-44, -7], [-33, -6.4], [-25, -7.6]], [4], X, Z); along('cord_wood', [[-30.6, 3.6], [-21.4, 4.4]], [], X, Z); along('cord_wood', [[-24, 8.6], [-24.8, 18.4]], [2], X, Z);
  // The clamps: wood under earth, burning for a week without a flame. One has sunk in; whoever sees that has to run for the shovel.
  const CLAMPS = [[-4.4, -15.6, 0, 1.1], [13.4, -12.2, 1, 1.12], [27, -3.4, 0, 1.2], [22.6, -21, 2, 1], [4.4, -30, 0, 1.15], [-18.6, -26.4, 2, 0.95], [36, 14.6, 1, 0.95], [-36, -16.6, 0, 1]] as const;
  for (const [x, z, v, s] of CLAMPS) put1('clamp', v, X + x, Z + z, facing(x, z, 0, 0), s);
  // Screens of hazel on the side the wind is on. It comes from the west, and up here it comes often.
  const screen = (x: number, z: number, turn: number, n: number): void => { for (let i = 0; i < n; i++) { const a = turn + (i - (n - 1) / 2) * 0.56; c('wind_hurdle', x + Math.sin(a) * 5.7, z + Math.cos(a) * 5.7, a); } };
  screen(-4.4, -15.6, -1.9, 3); screen(27, -3.4, -2.3, 2); screen(4.4, -30, -1.5, 3); screen(36, 14.6, -1.2, 2);
  c('drawn_clamp', 9.6, 5.4, 1.1, 1.1); c('coal_sacks', 14.6, 7.6, 0.4); c('coal_sacks', 14.2, 2.4, 2.1); c('coal_sacks', 25.2, 12.8, 0.2); c('coal_sacks', 15.6, 14.8, 1.4); c('cart', 5.6, 11.4, 1.9); c('coal_sacks', 2.6, 10.6, 0.3);
  // The burners' side: two huts of sods, a proper roof for the coldest month, and a fire with three bowls beside it.
  c('sod_hut', -9.4, 12.6, facing(-9.4, 12.6, -1, 3), 1.05); c('sod_hut', -0.6, 18.4, facing(-0.6, 18.4, 0, 3)); c('campfire', -1.4, 4.6); c('lodge', -14.6, 24.4, facing(-14.6, 24.4, -6, 8)); c('storehouse', 21, 20.4, facing(21, 20.4, 10, 6)); c('bench', -4.6, 6.6, 2.1); c('bench', 1.8, 6.2, -2.0); c('barrels', -11.8, 6.8); c('pelt_rack', -5.4, 17.6, 2.8);
  along('cord_wood', [[27.6, 25.6], [35.4, 23.4]], [], X, Z); along('cord_wood', [[-12, -8.2], [-12.6, -16]], [], X, Z); along('cord_wood', [[14.4, -24], [14.8, -32]], [1], X, Z); some('log_pile', [[-20, -13.4, 0.2], [31.6, -12.6, 1], [-28, 26, 1.2], [10.6, 26, 0.4]], X, Z);
  for (const [x, z] of [[-25, -42], [-43, -13], [31, -30], [14, 34], [-6, 34], [40, 4], [-2, -44], [-10, -38], [44, 20], [-34, 24]] as const) c('felled', x, z, rng() * 6);
  clear([238, 196, 20], [262, 188, 15], [250, 176, 14], [226, 212, 12], [232, 172, 12], [212, 194, 10], [272, 208, 10]);
}

// ── Stillmere: a fishing village, a street long, with its feet in the lake ──────
dice(763);
{
  const h = at(172, 68);
  h('cottage', -9, -9, facing(-9, -9, 2, 0)); h('cottage', -13.6, 5.8, facing(-13.6, 5.8, 2, 0)); gone();
  h('dock', 11.8, -9, EAST); h('dock', 13.2, 12, EAST); h('rowboat', 18.4, -14.6, EAST - 0.06); h('rowboat', 19.6, 17, EAST + 0.08); h('rowboat', 16.2, 3.6, 0.1);
  h('fish_rack', 5.5, -4.5, EAST); h('fish_rack', 6, 7.5, EAST); h('barrels', 4.6, -11.8); h('crates', 10.6, 13.9); h('campfire', -3.4, 4); h('lamp_post', 9.5, -7); h('lamp_post', 9.8, 10); h('signpost', 5.6, 13.4);
  // North along the water: the net ground, the boat house, the chapel for those who were not found.
  put('harbour_house', 160, 42, facing(160, 42, 171, 44)); put('stilt_house', 188, 43, WEST); put('stilt_house', 189.8, 30.4, WEST - 0.1); put('chapel', 158, 25, facing(158, 25, 172, 28)); put('warehouse', 149, 62, facing(149, 62, 162, 64)); put('cottage', 164, 10, facing(164, 10, 176, 14)); put('stilt_hut', 191.4, 16.4, WEST - 0.2);
  some('net_rack', [[177, 52, 1.5], [178, 36, 1.5], [180.6, 23, 1.7], [170, 20, 0.4]]); some('boardwalk', [[189, 36.8, EAST], [191.8, 23.6, EAST]]); some('rowboat', [[187.8, 48.6, 0.3], [192.8, 21.4, 1.5], [190.2, 38.9, 1.62]]); some('f_ribs', [[173.6, 5, 0.6]]); some('gravestone', [[150, 24, 0.1], [150.6, 27.6, 0], [150, 31, -0.1], [147, 25.6, 0.1], [147.4, 29.4, 0]]); some('fish_rack', [[166, 35, 0.2], [170.4, 36, 0.1]]); some('barrels', [[166, 48], [178, 28]]); some('lamp_post', [[175.6, 39], [180, 12]]);
  // South, to where the road comes round again.
  put('stilt_house', 201, 98.4, WEST + 0.3); put('cottage', 149.4, 41, facing(149.4, 41, 152, 52)); put('stilt_hut', 207.6, 101.6, -0.3); put('storehouse', 171.7, 120.1, facing(171.7, 120.1, 188, 109)); some('net_rack', [[182.6, 86, 0.9], [189.4, 101.4, 0.7]]); some('boardwalk', [[196.6, 92.4, EAST + 0.1]]); some('rowboat', [[198.6, 90, 1.66], [212.4, 103.4, 1.3]]); some('lamp_post', [[180, 99.6], [195.4, 111.6]]); some('garden', [[164, 110, 0.3], [152, 84, 0.2]]); some('crates', [[190.6, 98]]);
  along('low_wall', [[142, 20], [143, 34], [153, 35]], [2]); along('fence', [[150, 73], [147.6, 85]], []);
  // The square is where the work is: a stall, nets that need mending, a boat that needs more than that, and the bell for whoever is out too long.
  h('market', -5.4, -1.4, EAST); h('bench', 7.6, 1.4, EAST); h('bench', -6.6, 3.4, 1.4); h('net_rack', 1.8, 12.8, 0.5); h('log_pile', -15.8, 11.4, 0.4); h('f_bell', 11.4, 1.4, EAST); h('barrels', 11, -4.2); h('crates', -12.6, -0.6); h('garden', -20, 1.8, 0.1); h('lamp_post', -3.6, -8.8);
  // Supper on the square, whatever came out of the water; and above the path a row of cottages with their backs to the wood.
  h('tavern_table', -2.4, 6.6, 0.5); put('cottage', 155.4, 112, facing(155.4, 112, 157, 102)); put('garden', 147, 110, 0.1); put('lamp_post', 172.4, 100.6); gone(2); put('boat', 212, 91, 2.3); put('net_rack', 176.4, 100.4, 0.3); put('net_rack', 193.8, 105, 0.5); put('crates', 192, 98.6); put('bench', 191.4, 101.4, 1.3); plant('willow', 158.6, 82, 0.86);
  // One comes in between the halves of a boat, under a net with glass in it, and has the whole lake before him.
  put('lake_gate', 153.8, 97.4, facing(153.8, 97.4, 149, 103)); put('lamp_post', 158.4, 98.6); gone(2);
  // Boards along the water from one dock to the other: old women sit there with their feet in it, and children are told not to.
  for (const [x, z, y] of [[189.4, 63.2, 0], [189.6, 69.3, 0.03], [189.5, 75.4, -0.04]] as const) put('boardwalk', x, z, y);
  put1('drying_sail', 1, 180, 52.4, 0.9); put1('drying_sail', 2, 178.4, 31.4, 0.3);
  // Old Stillmere stood where the water is now. The tower was the tallest thing in it, and still is.
  put('drowned_spire', 224, 20, 0.38, 1.25); put('boat', 192.9, 70.4, 0.03);
  clear([172, 68, 24], [170, 42, 14], [174, 22, 14], [184, 100, 14], [153, 28, 9], [153, 97, 10], [162, 87, 9]);
}

// ── The Far Shore: a ferry landing without a ferry ──────────────────────────────
dice(850);
{
  const f = at(270, 100);
  // What is left of the ferry: the posts, the wheel, the bell, and the rope, which goes out into the lake and does not come back.
  f('dock', -5, -8, WEST); f('ferry_post', -1.8, -13.4, WEST); f('candle_boats', 2.4, -5.8, WEST - 0.25); f('lamp_post', -2.8, -4.6); f('signpost', -4.4, 3.4);
  // She lives in the front half of the boat before the last one.
  f('hull_house', 7.6, 4.6, -1.95); f('campfire', -0.2, 4.2); f('fish_rack', 2.2, 9.4, 0.9); f('barrels', 9.4, -0.6); f('bench', 2.0, 1.4, -0.9); f('rowboat', -4.6, -20.6, 0.2); f('net_rack', 8.4, -4, -1.2);
  // The shore light. She keeps it lit for the boat that is on the bottom beside it.
  f('round_tower', -4.6, 15, NORTH, 1.15);
  // Along the strip, bay after bay: what the lake has given back, in the order in which it did.
  some('f_ribs', [[281, 62, 0.5, 1.15], [276.6, 25, 1.2], [279.6, 88.6, 2.2, 0.8]]); some('f_raft', [[272.6, 70, 0.6]]); some('net_rack', [[284, 67, -1.2]]); some('rowboat', [[273, 53, 0.3], [268.4, 43.6, 2.7]]); some('crates', [[284.6, 57]]); some('bone_pile', [[277, 34], [283, 22]]); some('f_cairn', [[276.4, 19.4], [281.4, 103]]); some('candle_cluster', [[284.6, 100, 0], [282.6, 61.4, 1], [279.4, 16.4, 2]]);
  some('driftwood', [[276.4, 67.6, 0.4], [275.8, 83.6, 1.1], [279, 42.6, 1.9], [266.8, 30.4, 1.2], [273.6, 38, 0.9], [272.6, 78, 1.5], [283, 51.4, 1.3]]);
  clear([270, 102, 13], [265.4, 115, 8], [268, 126, 9], [282, 61, 10], [277, 22, 9]);
}

// ── The east road ───────────────────────────────────────────────────────────────
dice(872);
{
  // Where the road bends and one sees the lake for the first time, somebody has been hung up to see it too.
  put('gibbet', 121, 98.4, 0.5); put('crow_tree', 128.8, 98, 1);
  along('low_wall', [[84, 104], [98, 101.4], [110, 98.6]], [3], 0, 0); along('low_wall', [[104, 118.6], [118, 115], [132, 110.4]], [2, 3], 0, 0); along('fence', [[150, 113], [160, 119], [168, 123.6]], [2], 0, 0);
  put('f_shrine', 136, 97, 0.3); put('bench', 138.8, 98.4, 0.2); put('signpost', 86, 118); plant('willow', 142.6, 96.6, 1); plant('poplar', 77.4, 100.6, 1); plant('poplar', 65, 99.4, 0.92);
}

// ── The way out: the last inn before the hills ──────────────────────────────────
dice(893);
// An avenue, planted by the city for its own carriages: poplars two by two from the lake to the gate, and a wall where the ground falls away.
for (const [x, z, s] of [[213.6, 134.6, 1], [218.4, 121.4, 0.95], [228, 137.8, 1.05], [232.4, 124.8, 1], [242.4, 142, 0.95], [246.8, 129, 1.05], [256.8, 145, 1], [262.4, 131.4, 0.9]] as const) plant('poplar', x, z, s);
along('low_wall', [[209, 119.6], [222, 121], [237.6, 124.6], [252.6, 129]], [2, 6], 0, 0);
put('stone_gate', 304, 139.6, EAST); put('round_tower', 304, 129.4); put('round_tower', 304, 149.8); put('cart', 288, 147.5, 1.4); put('signpost', 284, 132.8); put('campfire', 281, 148); put('crates', 292, 148.8); put('lamp_post', 296, 134.4);
put('watch_house', 288, 124, SOUTH + 0.05); put('stables', 272, 154, NORTH + 0.1); put('longhouse', 252, 152, NORTH + 0.3); put('well', 279, 130); put('horse_line', 264, 146, 0.1); put('haystack', 264, 158); put('barrels', 283.6, 127.4); put('lamp_post', 266, 131.8); put('garden', 243, 151, 0.3); put('bench', 274, 129.6, 0.1);
along('stone_wall', [[304, 126.6], [303.8, 121.6]], []); along('stone_wall', [[304, 152.6], [303.8, 157.6]], []); some('cliff', [[303, 116.4, 0.4, 1.1], [299.6, 110, 1.6, 0.95], [303, 163, 2.6, 1.1], [299, 169.4, 4, 0.95]]);
clear([288, 140, 17], [270, 138, 14]);

// ══ Between low and high ════════════════════════════════════════════════════════

// ── The Old North Road: there was a village here until the spring ───────────────
dice(918);
{
  put('signpost', 9, 3); put('cart', -13.5, -28, 0.9); put('crates', -16.4, -25.6); put('ruin_wall', 24, -30, 0.4); put('ruin_wall', 29, -26.5, 1.4); put('rubble', 25.5, -24.5); put('ruin_house', -46.4, 36.8, 0.8); put('rubble', -39.6, 37);
  for (const [k, x, z, s] of [['burnt_house', -28, 51, 1], ['burnt_house', 12, 34, 1.05], ['burnt_house', -13, 16, 1], ['burnt_house', 20, 14, 1.1], ['ruin_house', -20.5, -4.6, 1.15], ['burnt_house', 17, -14, 1], ['burnt_house', -24, -18, 1.05], ['ruin_house', 25, 45, 1]] as const) put(k, x, z, facing(x, z, x * 0.1, z + 3), s);
  put('burnt_barn', -39, 6, 1.3); put('burnt_barn', 34, 32, -1.9); put('well', 9.6, 20); put('f_wagon', 9.4, -5, 1.1); put('f_spill', 11.6, -7.6); put('cart', -7.2, 24.8, 2.6); put('market', 14, 25, WEST, 0.9);
  // It was a street, with a door every eight paces. The fronts still stand to the road; behind them one sees straight through to the hills.
  for (const [x, z, w] of [[-15.2, 49.4, -5], [-13.8, 28.6, -4], [7.6, -28.2, 0], [7.2, 27.2, -2], [-6.8, 9.4, 3], [14, 3.6, 4], [-10, -10.4, 2], [9.2, -19.4, 0]] as const) put('burnt_frame', x, z, facing(x, z, w, z + (rng() - 0.5) * 3));
  for (const [x, z, w] of [[-14.6, 44.6, -6], [16.4, 40.6, -6], [-7.4, 20.4, 0], [12.6, 12.6, 4], [-12.2, -21.4, 0], [17.6, 34.6, -4], [22.4, -4.6, 4]] as const) put('chimney_stack', x, z, facing(x, z, w, z + 2));
  some('rubble', [[-31, 45], [0.6, 52, 1, 0.8], [2.8, 34.2, 2, 0.9], [-9.2, 14.8, 0.6, 0.9], [9.6, 8.8, 1.4, 0.8], [-6.2, -3.6, 0.2, 0.9], [7.2, -12.4, 2.2]]); some('crates', [[-19.4, 49.6], [4.4, 22.4]]); some('barrels', [[2.6, 36.8], [-7.6, -15.4], [9.8, -1]]); some('cart', [[4.6, 55.4, 0.7]]); some('log_pile', [[-17.4, 27.2, 1.4]]);
  along('low_wall', [[11.4, 42.4], [11.2, 46]], []); along('fence', [[-18.6, 31], [-18, 24]], [1]); along('fence', [[14.6, 21], [22.4, 21.6]], [2]);
  // The row of graves is newer than the houses, and longer than the street.
  for (let i = 0; i < 11; i++) put('gravestone', 24 + i * 2.3, -44 + i * 0.7 + (i % 3) * 0.25, 0.2 + (rng() - 0.5) * 0.3, 0.9 + rng() * 0.25);
  for (let i = 0; i < 7; i++) put('gravestone', 27 + i * 2.4, -49 + i * 0.6, 0.2 + (rng() - 0.5) * 0.3, 0.9 + rng() * 0.25);
  put('f_shrine', 21, -41, WEST); put('crow_tree', 28, 4); put('crow_tree', -28, 38); put('crow_tree', 37, -32.6);
  along('low_wall', [[-32, 14], [-28, -10]], [2, 4]); along('ruin_wall', [[28, 22], [30, 6]], [1, 2]); along('fence', [[46, 22], [47, 32], [44, 42]], [2]); along('fence', [[18, -38], [20, -50], [46, -42]], [4, 8]);
  // A table with a cloth on it.
  put('market', -13.6, -52, facing(-13.6, -52, -4, -40), 0.9); put('banner', -17.4, -49.6); put('crates', -16, -52.6); put('host_board', -9, -43.4, 0.5); put('host_banner', -20, -56);
  put('signpost', -8, -31.5);
  clear([0, 30, 15], [2, 0, 14], [-18, 20, 10], [22, 24, 12], [34, -44, 11], [-14, -50, 9], [-20, -10, 9]);
}

// ── The west road, between the lane and the miners ──────────────────────────────
dice(1025);
{
  along('low_wall', [[-92, 98], [-106, 89.6], [-118, 80]], [2, 5], 0, 0); along('fence', [[-112, 100], [-124, 92.6], [-134, 86]], [3], 0, 0); put('f_cairn', -121, 75.6, 0, 1.1); put('cart', -104, 101.6, 1.9); plant('chestnut', -96, 92, 1); plant('fieldelm', -112, 108, 1);
}

// ── Candlepit Quarry: the miners' row, the stone yard, and the hole itself ──────
dice(1039);
{
  const { x: cx, z: cz, floor } = QUARRY, q = at(cx, cz);
  // The edge is what quarrymen leave: two steps of cut rock all round, and gaps only where the ramp and the galleries go through.
  const doors = [11, 4, 13].map((side) => { const [ax, az] = floor[side]!, [bx, bz] = floor[(side + 1) % floor.length]!; return [cx + (ax + bx) / 2, cz + (az + bz) / 2] as const; });
  floor.forEach(([ax, az], side) => {
    const [bx, bz] = floor[(side + 1) % floor.length]!, len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, out = quarryDistance(cx + (ax + bx) / 2 + nx, cz + (az + bz) / 2 + nz) > 0 ? 1 : -1;
    for (const [step, off, room] of [[0, 1.9, 0], [1, 3.7, 1.4]] as const) for (let k = 0, n = Math.max(1, Math.round((len + room) / (step ? 5.4 : 7.2))); k < n; k++) {
      const t = (k + 0.5) / n, x = cx + ax + (bx - ax) * t + nx * off * out, z = cz + az + (bz - az) * t + nz * off * out;
      if (onRamp(x, z) > 0.02 || galleryDistance(x, z) < 5.2 || (step === 0 && doors.some(([mx, mz]) => Math.hypot(x - mx, z - mz) < 6.4))) continue;
      put1('cut_face', (side + k + step) % 3, x, z, Math.atan2(-nx * out, -nz * out), step ? Math.max(0.68, (len / n / 7.2) * 1.08) : Math.max(0.8, len / n / 7.2));
    }
  });
  // And one across every corner, or somebody who comes down from above would sit there between two steps for good.
  floor.forEach(([ax, az], i) => {
    const [px, pz] = floor[(i + floor.length - 1) % floor.length]!, [nx, nz] = floor[(i + 1) % floor.length]!, a = Math.hypot(ax - px, az - pz), b = Math.hypot(ax - nx, az - nz), bx = (ax - px) / a + (ax - nx) / b, bz = (az - pz) / a + (az - nz) / b, l = Math.hypot(bx, bz) || 1;
    if (quarryDistance(cx + ax + bx / l, cz + az + bz / l) <= 0) return;
    for (const [off, s] of [[2.5, 0.6], [4.5, 0.9]] as const) { const x = cx + ax + (bx / l) * off, z = cz + az + (bz / l) * off; if (onRamp(x, z) < 0.02 && galleryDistance(x, z) > 5.2 && !doors.some(([mx, mz]) => Math.hypot(x - mx, z - mz) < 5)) put1('cut_face', i % 3, x, z, Math.atan2(-bx, -bz), s); }
  });
  put1('cut_face', 1, -199.0, 39.0, -EAST - 0.2, 0.72);
  // The ramp was cut too: rock on both hands at the bottom, and further up, where the ground is only ground, logs that hold it back.
  const { mouth: [rx, rz], up: [ux, uz] } = QUARRY, ramp = (kind: StructureKind, along: number, side: number, off: number, s = 1): void => put(kind, cx + rx + ux * along + uz * side * off, cz + rz + uz * along - ux * side * off, Math.atan2(-uz * side, ux * side), s);
  for (const side of [-1, 1]) { for (const a of [-7.6, -0.6]) ramp('cut_face', a, side, 5.8, 0.98); for (const a of [5.2, 9.4, 13.6]) ramp('crib_wall', a, side, 5.4); }
  put('pit_gate', cx + rx + ux * 20.4, cz + rz + uz * 20.4, Math.atan2(ux, uz), 1.34); gone(); q('stone_sled', 12, 8, 0.4); q('stone_sled', -13, -18.4, 2);
  // Tunnels, each in the middle of a side of the pit, looking across it.
  const tunnel = (side: number) => { const [ax, az] = floor[side]!, [bx, bz] = floor[(side + 1) % floor.length]!, len = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, sx = -(bz - az) / len, sz = (bx - ax) / len, k = quarryDistance(cx + mx + sx, cz + mz + sz) < 0 ? 1 : -1; q('mine_entrance', mx + sx * k * 1.6, mz + sz * k * 1.6, Math.atan2(sx * k, sz * k)); };
  tunnel(11); tunnel(4); tunnel(13);
  for (const [x, z, y] of [[-6, -20, 0.3], [14, -14, 1.2], [-18, 12, 2.2], [-19, -39, 0.9], [9, 40, 2.6]] as const) q('scaffold', x, z, y);
  for (const [x, z, y] of [[-3, -8, 0.4], [9, 9, 1.8], [-14, -12, 2.5], [-19, 1, 0.1], [-6, -33, 1.1], [-1, 33, 0.7]] as const) q('ore_cart', x, z, y);
  for (const [x, z] of [[-10, -3], [2, 14], [15, -3], [-22, -8], [-8, 18], [5, -22], [-9, -42], [-6, 42]] as const) q('burrow_hut', x, z, facing(x, z, 0, 0));
  for (const [x, z] of [[-6.5, -4.5], [4.5, 10.5], [11.5, -5], [-17.5, -9.5], [-5, 15], [2, -19], [0, 0], [-22, 8], [18, 6], [-12, -34], [-3, 47], [6, 29], [-16, -28]] as const) q('candle_cluster', x, z, rng() * 6);
  for (const [x, z] of [[-1.5, -4], [7, 14.5], [-12, 8], [12, -20], [0, -40], [-9, 34]] as const) q('rubble', x, z, rng() * 6);
  q('crates', -9, -14.5); q('barrels', 17, 2.5); q('crates', 1.5, 50); q('barrels', -21, -30); q('host_crane', -12, 26, 0.6);
  // Blocks that were paid for. Each has a number on it, and the numbers stop.
  for (const [x, z, y] of [[20, 26, 0.3], [23.6, 24, 1.2], [18.4, 29.4, 2], [-9.6, 21.4, 0.8], [-13.6, 19.6, 1.9], [4, 44, 0.4], [8.6, 47.6, 1.4], [-25.6, -14, 0.2], [-9.6, -28, 1], [0.6, -26.6, 2.2], [-15.4, -44.4, 0.5]] as const) q('cut_stones', x, z, y);
  some('cut_stones', [[-168.4, 78.4, 0.7]]);
  // Beside the rails, from the row to the gate, what was sold and never fetched. Each has a buyer's mark, and most of the marks are Thornkeep's.
  some('cut_stones', [[-171.6, 62.8, 0.4], [-157, 57.2, 1.3], [-160.6, 67.8, 0.3], [-166.8, 66.4, 2], [-168, 50.6, 0.9]]); some('stone_sled', [[-158.4, 73, 1.9]]); some('ore_cart', [[-151.8, 67.4, 1.09], [-170.4, 57.2, 1.13]]);
  // The first gallery: carts that were left where the lights went out, and the lights.
  some('ore_cart', [[-263.4, 15.4, -1.05], [-280.6, 9.4, 0.5], [-286.6, 2.6, 0.1]]); some('rubble', [[-287.4, -1.6, 1, 1.3], [-280.8, 17.2, 0.4]]); some('candle_cluster', [[-260.8, 21.2], [-268.4, 12.2], [-273.6, 14.8], [-279.6, 10.2], [-288.6, 9.6], [-287.4, 18.6], [-281.6, 19], [-285.4, 2.6], [-290.4, 16.4]]); some('crates', [[-282.4, 8.7]]); some('f_ore', [[-290, 11, 0.4]]); some('burrow_hut', [[-283.6, 19.4, 3, 0.8]]);
  // Where the watch keeps an eye on it, at the top of the ramp.
  const c = at(-176, 56); c('tent', -4, 8.5, 2.6); c('campfire', -1, 5.2); c('barricade', -8.5, -10.4, 1.25); c('crates', -8.4, 5); c('signpost', 4, 10.4);
  // Miners' row. Lamps in four windows out of nine.
  for (const [x, z] of [[-133, 66], [-147, 57.4], [-161, 44], [-137.6, 104.4], [-155, 79]] as const) put('cottage', x, z, facing(x, z, x - 4 + (z > 74 ? 9 : 2), z > 74 ? z - 12 : z + 12));
  some('garden', [[-127, 58, 0.5], [-128.6, 108, 0.5]]); some('well', [[-150.6, 74.6]]); some('bench', [[-156.2, 69.2, -2.6]]); some('lamp_post', [[-139, 71], [-164, 49.6]]);
  // The stone yard: what goes up by crane comes down in somebody's wall.
  put('crane', -190, 66, 0.9, 1.7); put('crane', -189.2, 17.5, 0.36, 1.6); put('worksite', -178, 79, 2.4); put('warehouse', -166, 94, facing(-166, 94, -176, 84)); some('rubble', [[-184, 74, 1, 1.2], [-188, 32], [-172, 71, 2], [-196, 78, 0, 1.3]]); some('ore_cart', [[-183, 63.6, 2], [-181, 43, 1.2]]); some('crates', [[-172, 85], [-160, 87]]); some('low_wall', [[-184, 86, 0.8], [-181, 89.4, 0.8]]); put('f_winch', -186, 40, 1.2); put('scaffold', -170, 38, 0.4); some('statue', [[-174, 90, 0.6, 0.8]]);
  // Lord Candle ordered himself nine metres tall and paid as far as the chin. Miners leave a light at his feet; it is cheaper than a chapel.
  const l = at(-153, 101); l('faceless_lord', 0, 0, facing(-153, 101, -124, 74), 1.35); some('candle_cluster', [[3.4, -3.6], [1.2, -4.9], [5.2, -1.6], [2.6, -5.8]], -153, 101); some('rubble', [[-7, 1.4, 1, 1.3], [-4.6, -4.2, 2], [3.4, 5.4, 0.4, 1.2]], -153, 101); l('low_wall', -6.6, 6.2, 0.5); l('low_wall', -2.6, 7.4, 0.2); l('ore_cart', 7.6, 2.6, 0.7); l('crane', 9.8, 8.4, 0.6, 1.3); l('bench', 7.6, -5.4, -2.4);
  clear([-174, 60, 13], [-178, 80, 12], [-148, 72, 13], [-186, 34, 9], [-150, 97, 13], [-139, 92, 11], [-130, 86, 7]);
}

// ── The Tithe Post: what the Host takes, it takes in writing ────────────────────
dice(1198);
{
  const { x, z } = AREAS.tithepost, p = at(x, z);
  enclosure(x, z, [[22, 15], [20, -10], [6, -26], [-14, -29], [-31, -15], [-34, 7], [-19, 23], [4, 25]], 'host_palisade', 'host_gate', [[20.9, 1, 1.654]], 'host_tower', [1, 3, 6], [[4, 1], [4, 2], [6, 2]], 3.2);
  p('host_pavilion', -4, -16, facing(-4, -16, 2, 0), 1.1); p('notice_board', 18.6, -5, EAST); p('campfire', 1.4, 5.8); p('campfire', -15, -6); p('host_hearth', -12.4, 5.4);
  for (const [dx, dz, y] of [[-20, 1, EAST], [-20, 8, EAST], [-22, -13, 0.9], [7.4, -14.4, -0.6], [-4, 18, NORTH], [3, 19, NORTH]] as const) p('host_tent', dx, dz, y);
  // One is let in, stands where the rail says, is written down, and may watch while it is weighed.
  for (const [i, dx] of [13.4, 17.4].entries()) { p('queue_rail', dx, -2.4 - i * 0.2, 0.05); p('queue_rail', dx, 4.4 + i * 0.1, 0.02); } p('queue_rail', 11.2, 0.4, EAST); for (const [dx, dz, y] of [[19, 1.1, 0.03], [15.3, 1, -0.02], [11.8, 2.8, 0.7], [3.4, 1.2, 0.2], [-0.4, -5, 1.4]] as const) p('duckboard', dx, dz, y);
  p('tithe_desk', 6.6, 0.6, EAST); p('tithe_scale', -3.4, 0.4, 1.25);
  for (const [i, [dx, dz, y]] of ([[-9.6, 9.4, 2.6], [-2.6, 11.4, 3], [4.4, 10.4, -2.8], [11, 9.2, -2.4], [3.6, -11.6, 0.4], [-9.4, -8, 0.8], [13, -11.6, -0.5]] as const).entries()) put1('tithe_heap', i % 4, x + dx, z + dz, y);
  p('host_dump', 13.6, 14.4, 0.3); p('host_dump', -13, 14, 1.2); p('host_wagon', 9.4, -7.4, 0.4); p('host_wagon', 28, -7, 1.4); p('host_wagon', 30, 9.6, 1.9); p('host_cage', -11, -21); p('host_cage', -14.6, -19.4); p('host_rack', -13, 1.4, EAST); p('host_banner', 25, -4.6); p('host_banner', 25, 6.4); p('host_banner', 1, -8.4); p('host_scaffold', 36, -9.6, WEST); p('barrels', 8.4, 13.6); p('crates', 0.6, -21);
  for (const [dx, dz, y] of [[33, 5, EAST + 0.2], [33, -4.4, EAST - 0.3], [40, 12, EAST + 0.4], [-42, -2, WEST], [-41, 6, WEST - 0.2]] as const) p('host_stakes', dx, dz, y);
  // Outside they wait in the order in which they came, on the side of the road where the ground is wet: three carts, and what somebody has already unloaded because he was told to.
  put('cart', -44.4, -53, EAST + 0.12); put('f_wagon', -50.4, -54.2, EAST - 0.05); put('cart', -56.6, -55, EAST + 0.3); put1('tithe_heap', 1, -41.2, -43.6, 0.6, 0.8); put1('tithe_heap', 3, -47.4, -44.6, 2, 0.7); put('host_board', -37.6, -43, EAST - 0.4); put('host_banner', -36.4, -52.4); put('host_banner', -52.6, -45); put('bench', -45.6, -57, 0.2); put('campfire', -47.4, -58.6);
  // Whose fields these were is in the ledger, crossed out.
  put('burnt_house', -58, -72.6, 0.4); put('burnt_barn', -46, -80, 1.6); put('crow_tree', -66, -78); along('fence', [[-68, -66], [-62, -84], [-44, -92]], [2, 5, 8]); put('cart', -52, -62.6, 1.2);
  clear([x, z, 21], [x + 34, z + 1, 9], [-56, -74, 10]);
}

// ── Northwatch: what is left of the town watch, behind the best wall it could build ─
dice(1270);
{
  const { x, z } = AREAS.northwatch, n = at(x, z);
  enclosure(x, z, NORTHWATCH_WALL, 'palisade', 'palisade_gate', [[-3.6, 20.1, -0.054], [23.8, -19.05, 2.415], [-10.1, -20.13, -2.92]], 'watchtower', [0, 3, 5, 6, 8], [[0, 1], [0, 2], [1, 0], [1, 5], [2, 1], [2, 2], [2, 3]]);
  n('longhouse', -30, 3, facing(-30, 3, 0, 2)); n('smithy', 17, 7, facing(17, 7, 0, 0)); n('storehouse', 4, -17, facing(4, -17, 0, 0)); n('watch_beacon', -15, 10, facing(-15, 10, -14, 40), 1.15); n('stables', 28, 5.4, NORTH + 0.25);
  n('tent', -19, -8, facing(-19, -8, -8, 0)); n('tent', -26, -9.6, 0.3); n('tent', -33, -8.6, 0.1); n('tent', 13, 15.4, NORTH + 0.3); n('campfire', 0.5, 0.5); n('campfire', -22, -1.6); n('banner', 4.6, 3.4); n('banner', -4.6, 4.2);
  n('weapon_rack', 12.6, -5, -0.7); n('training_dummy', 39.4, -1.4); n('training_dummy', 40, 2); n('training_dummy', 37.4, 5.6); n('stair_tower', 29.6, -4, 0); n('crates', 11.4, 2); n('barrels', -1.6, -18); n('barrels', 21.6, 11.6); n('crates', -10, 12.6); n('waystone', -2.4, 9, 0, 0.8); n('well', 23, -3.4); n('log_pile', -37, 7, 1.4); n('cart', 6.4, 12, 0.4); n('lamp_post', 1.4, 16.4); n('haystack', -25.6, 15); n('horse_line', 20.6, 13.6, -0.35);
  // The middle of it: a map on a cartwheel, a rail with the shields of everybody who still has one, and a kettle that is never empty.
  n('war_table', 7.4, -5.6, 0.5); n('shield_rail', -13.4, -3.4, 1.9); n('shield_rail', -12.6, 1.2, 1.3); n('shield_rail', 8.4, 5.2, -0.5); n('watch_kettle', -5.6, -6.6, 1.2); n('bench', -8.4, -8.6, 0.8); n('bench', -2, -9.4, -0.4); n('banner', -5.4, 17); n('banner', 3, 17.6);
  put('banner', -3.4, -57.6); put('banner', 8.4, -61); put('banner', 0.4, -68.6); put('banner', 12, -70.4);
  // Outside: stakes against the north, and those who held it last.
  for (const [dx, dz, y] of [[26, -30, 0.8], [36.6, -21, 0.8], [-8, -28, 0.1], [-24, -24, 0.2], [4, -31, -0.2], [-40, -15, 0.2]] as const) n('barricade', dx, dz, y);
  for (let i = 0; i < 12; i++) n('gravestone', 31 + (i % 4) * 2.6, 20 + Math.floor(i / 4) * 3.2 + (i % 2) * 0.4, (rng() - 0.5) * 0.3, 0.95); n('f_shrine', 36, 32, NORTH); along('fence', [[28, 16], [42, 17], [43, 30]], [3], x, z);
  put('signpost', -30, -167.6);
  clear([x, z, 28], [x + 35, z + 24, 9]);
}

// ── The Lookout: a beacon on the last rock before the lake ──────────────────────
dice(1375);
{
  const l = at(AREAS.lookout.x, AREAS.lookout.z);
  // Between two alarms they are drilled, which is most of what happens up here.
  l('training_dummy', -6.4, 5.6, NORTH); l('training_dummy', -3.4, 6.2, NORTH + 0.1); l('training_dummy', -0.4, 6.6, NORTH - 0.1); l('shield_rail', 2.6, 2.2, 0.25); l('weapon_rack', -9.4, 2.6, 0.5); l('war_table', 7, -5); l('cord_wood', 13.4, 2.4, 1.3); l('cord_wood', 4.4, 11.6, 0.3); l('barricade', -12.4, 5.6, 1.4);
  l('host_beacon', 9.5, 7, 0.4, 1.15); l('host_tower', -14, 9, 2.4); l('host_tower', 24, -6, -1.4); l('host_pavilion', 13, -11, facing(13, -11, 0, 0)); l('campfire', -1, -9.6); l('host_banner', 3, 7.5); l('host_banner', -6, -2); l('host_dump', 20, 2.6, 0.4); l('log_pile', 16.4, 11, 1.3); l('log_pile', 15.4, 5.4, 1.6); l('host_rack', 4, -14.4, 0.2);
  for (const [dx, dz, y] of [[-8, -13, 0.9], [-14, -8.6, 1.4], [-3, -18, 0.2], [22, -15, -1]] as const) l('host_tent', dx, dz, y);
  for (const [dx, dz, y] of [[-20, 1, WEST], [-19, -8, WEST + 0.3], [-21, 14, -1], [21, 14, 0.6], [27, 8, 1.2]] as const) l('host_stakes', dx, dz, y);
  // The beacon eats a wood in a week. One smells it before one sees it, and one walks through what is left of the wood.
  for (const [x, z, s] of [[144.4, -101.4, 1], [149.4, -98.4, 0.8], [148.4, -116, 1.1], [154.6, -113, 0.9], [141, -106.6, 0.9], [156.4, -90.4, 1], [166.4, -110, 0.8], [172, -92, 1]] as const) plant('stump', x, z, s);
  put('log_pile', 147.6, -106.8, 0.5); put('felled', 152, -117, 0.8); put('felled', 143, -99.4, 2.2); put('cord_wood', 165, -106.6, -0.46); put('cart', 157.4, -108.4, 1.1); clear([150, -108, 12]);
  // Half-way up one goes through what is left of a gate. Somebody in stone points at the water; the Host has hung its hand on him.
  for (const [x, z] of [[156.9, -99], [155.1, -95.2], [161.1, -108], [163, -111.8]] as const) put('ruin_wall', x, z, -2.03); put('statue', 153.4, -101.6, facing(153.4, -101.6, 190, -40), 1.5); put('host_banner', 164.4, -105.6); put('rubble', 160.4, -97.4); put('rubble', 157, -111.6, 1, 0.8);
  // What stood here before was built by people who expected to look at the lake.
  // They had a floor out over the edge then. The Host has laid a new one on the old beams, and a glass at the end of it, and whoever has the watch looks at Stillmere until Stillmere puts its lamps out.
  l('outlook', 4.6, 21.8, 0.06); l('lamp_post', 0.6, 15.6); l('barrels', 9.2, 15.4); l('bench', -3.4, 18, 0.2);
  l('ruin_house', -23.6, -15.4, 0.8, 1.2); along('ruin_wall', [[-34, -6], [-36, 6], [-28, 14]], [2], 196, -90); l('statue', -30, 2, 1.4, 0.9); l('host_cage', 27, -20); l('host_cage', 30.4, -18.6); l('f_cairn', -8.4, 14.6); l('crow_tree', -38, -25);
  along('host_palisade', [[-18, 18], [-6, 21.6]], [], 196, -90); along('host_palisade', [[14, 23.4], [26, 19]], [], 196, -90);
  put('signpost', 121, -122.6);
  // And nothing grows between here and the water that would stand in the way of that.
  clear([196, -92, 21], [168, -96, 10], [201, -57, 13], [196, -46, 12], [210, -46, 13], [202, -34, 13], [216, -34, 13], [208, -22, 13], [194, -24, 11], [222, -24, 10]);
}

// ══ The upland ══════════════════════════════════════════════════════════════════

// ── The Webwood ─────────────────────────────────────────────────────────────────
dice(1409);
{
  const w = at(-186, -126);
  // The Warden's thread goes along the path from his post into the wood, waist-high, from post to post. It stops where he stopped.
  const cord: Outline = [[-6.4, 60], [-4.6, 51], [-1.2, 43.6], [-2.6, 34], [-5.2, 23.4], [-9.4, 13.4], [-14.6, 4.4]];
  for (let i = 0, left = 0; i + 1 < cord.length; i++) { const [ax, az] = cord[i]!, [bx, bz] = cord[i + 1]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 6.4)); for (let k = 0; k < n; k++, left++) put1('red_thread', left % 3 === 1 ? 1 : 0, -186 + ax + ((bx - ax) * (k + 0.5)) / n, -126 + az + ((bz - az) * (k + 0.5)) / n, Math.atan2(-(bz - az), bx - ax), Math.hypot(bx - ax, bz - az) / n / 6.4); }
  // Two doors, both of silk, and both open. Nobody who lives here needs a door.
  w('web_gate', -0.6, 28.4, 0.2); w('web_gate', -16.8, -8, 0.53, 1.2);
  for (const [x, z, y, s] of [[-16, 27, 0.45, 1], [14.4, 24.4, -0.35, 1.05], [11.6, 5, -0.9, 1], [-28, 4.6, 0.95, 1.15], [-1.4, -19, -0.35, 1.2], [-41, -8, 0.6, 1.1], [27, -14, 1.9, 1]] as const) w('web_veil', x, z, y, s);
  for (const [x, z, y] of [[-34, 18, 0.9], [30, 24, 0.5], [-52, 20, 1.1], [44, -22, 0.2], [8, -46, 0.7], [54, 6, 1.2], [36, -44, 0.4], [-66, -10, 1.6], [20, 42, 2]] as const) w('web_wall', x, z, y);
  // What was brought along: a handcart, a deer, and the one who had the end of the thread in his hand.
  for (const [v, x, z, y] of [[1, -13.2, 1.2, 2.2], [0, 5.4, 19.6, 0.6], [2, -21, 13.6, 1.9], [1, 4.2, 9.4, -0.8], [2, 9, -7.4, 0.4], [0, -29.6, -15.4, 2.6], [1, -30.8, -30, 0.3], [1, -25.4, -33.2, -0.6]] as const) put1('silk_shroud', v, -186 + x, -126 + z, y);
  for (const [x, z] of [[-16, 22], [12, 14], [23, -10], [-31, 9], [-11, -22], [36, 25], [-44, -31], [-33, -45], [-20, -40], [5, -42], [51, 13], [40, -30], [-60, 6], [16, 38]] as const) w('cocoon', x, z, rng() * 6);
  // The Silkmother's hollow, closed off by rock but for one side.
  for (const [dx, dz, s] of [[-21.5, 13.5, 1.05], [-27, 6.5, 1.2], [-25, -1.5, 1.1], [-21, -9, 1.2], [-23.5, -17, 1.05], [-16, -22.5, 1.2], [-7, -20.5, 1.1], [0.5, -23.5, 1.2], [8, -18.5, 1.05], [16.5, -14, 1.15], [19.5, -6, 1.1]] as const) w('cliff', -36 + dx, -42 + dz, Math.atan2(dx, dz), s);
  w('bone_pile', -34, -44); w('bone_pile', -42, -36);
  // Four houses and a chapel, where the wood was cleared once. It has been taken back, politely, from the roofs down.
  put('ruin_house', -152, -106, 0.9, 1.15); put('ruin_house', -138, -118, 2.1, 1.1); put('ruin_house', -156, -128, -0.4, 1.2); put('abbey_front', -140, -136, 0.6); put('well', -147, -117); put('ruin_house', -132, -102, -1.6); put('cart', -158, -114, 1.2); put('web_wall', -147, -110, 0.8); put('web_wall', -146, -130, 2.2); put('web_wall', -134, -127, 1.3); some('cocoon', [[-151, -121], [-143, -107], [-129, -109], [-151, -137]]); along('low_wall', [[-164, -104], [-160, -96], [-146, -94]], [2]);
  // The Distaff stands on the scarp behind the wood, and is seen from every path in it.
  put('silk_tree', -161, -207, 0.6); some('cocoon', [[-154.6, -202.6], [-168, -211.4]]); some('bone_pile', [[-156, -212, 1]]); some('web_wall', [[-168.6, -201.4, 0.8]]); clear([-161, -207, 12]);
  // The Warden's post, on the last clean ground.
  const c = at(-180, -56); c('tent', -5.5, 3, 0.9); c('campfire', -1.5, 5.5); c('barricade', -3.5, -5.5, 0.1); c('signpost', 5, 3);
  c('lodge', 14, 4, facing(14, 4, 2, 4)); c('tree_house', 18, -8, 2.2); c('watchtower', -17, -2, 0.6, 1.2); c('storehouse', -21.6, 9.6, facing(-21.6, 9.6, -4, 6)); c('barricade', 7, -14, 0.4); c('barricade', -7, -12.4, -0.3); c('barricade', -18.6, -9.6, -0.5); c('log_pile', 7, 10, 0.3); c('barrels', -9, 10); c('pelt_rack', 4, 12.6, 2.9); c('f_ribbons', -3, -10); c('candle_cluster', 2.6, -7); c('garden', 12, 14, 0.2);
  clear([-181, -54, 16], [-166, -56, 9], [-146, -117, 15], [-222, -168, 19]);
}

// ── Redsash Hold: a border fort, and what moved into it ─────────────────────────
dice(1504);
{
  const b = at(98, -172);
  // A stockade on the two sides one can come from. Behind them they have the rock, and the drop.
  b('spike_gate', 1, 26.5, 0.05); along('spike_wall', [[5.2, 26.3], [13, 25], [31, 14], [34, 2]], [3, 4, 7], 98, -172); along('spike_wall', [[-3.2, 26.8], [-10, 27], [-31, 19], [-40, 2], [-39, -10]], [4, 8, 9], 98, -172); b('watchtower', 29, 11, -2.4); b('watchtower', -28.6, 16.6, 2.3);
  for (const [x, z, s] of [[-36, -24, 1.1], [-30, -32, 1.25], [-22.6, -38, 1.1], [-14, -41, 1.2], [22, -41, 1.15], [29, -37, 1.25], [30, -28, 0.95]] as const) b('cliff', x, z, Math.atan2(x, z), s);
  b('broken_tower', 8, -22, 0.6, 1.4);
  // The old walls, as far as they still go.
  along('castle_wall', [[-6, -32], [-10, -20], [-6, -12]], [2], 98, -172); along('castle_wall', [[20, -30], [23, -18]], [1], 98, -172); b('rubble', 1, -31); b('rubble', 17, -14, 1, 1.2); 
  // Straight ahead of whoever comes in at the gate: the mast. To the left of it their hall, walls of other people's doors, a roof of other people's carpets.
  b('sash_mast', 0.4, 5.6, 0.3); b('carpet_roof', -27.4, -10, 1.05); for (const [u, w, y] of [[-2.2, -3.2, 0], [2.2, -3.2, 0], [-4.5, -1.1, EAST], [4.5, -1.1, -EAST]] as const) { const c = Math.cos(1.05), n = Math.sin(1.05); b('door_wall', -27.4 + u * c + w * n, -10 - u * n + w * c, 1.05 + y, u > 4 || u < -4 ? 1 : 1.08); }
  b('long_table', -26.2, -9.4, 1.05, 0.9); b('loot_pile', -29, -10.9, 1); b('door_wall', 12, 19.6, -0.35); b('door_wall', -14.6, 20.4, 0.4); b('wind_hurdle', 26, 13.4, -1.8);
  const camp = (x: number, z: number, n: number, turn: number, r = 6.8) => { b('campfire', x, z); for (let i = 0; i < n; i++) { const a = turn + (i / (n + 1)) * Math.PI * 2; b('bandit_tent', x + Math.sin(a) * r, z + Math.cos(a) * (r + 0.8), a + Math.PI); } };
  camp(-15, 8, 3, 2.9); camp(18, 8, 3, 4.6); camp(-16, -25, 2, 3.4, 5.4); camp(21, -9, 1, 1.5, 6);
  for (const [x, z, y] of [[-6.6, 31, 0.2], [7.6, 31.6, -0.3], [-4, -8, 0.7], [15, -4, -0.8]] as const) b('barricade', x, z, y);
  for (const [x, z] of [[2, -13.5], [15.5, -27], [-24.6, 11.8], [27, 5]] as const) b('loot_pile', x, z, rng() * 6);
  b('crates', -14, 12.6); b('barrels', 12.5, 12); b('cart', -11, 20.5, 1.1); b('banner', 3.6, -12.8); b('banner', 12.8, -12); b('f_dice', -17, 3); b('weapon_rack', 8, 3, 0.3); b('stables', -32, 5.6, EAST + 0.42); b('gibbet', 7.4, 38.6);
  // The poachers do not sleep where the others can hear them.
  const o = at(43, -187); o('campfire', 0, 0); o('bandit_tent', -6, 4, facing(-6, 4, 0, 0)); o('bandit_tent', 7.6, 3, facing(7.6, 3, 0, 0)); o('bandit_tent', -6, -5, facing(-6, -5, 0, 0)); o('pelt_rack', -10, 0, 1.6); o('pelt_rack', 5, 9, -2.6); o('f_snare', -11, 9); o('bone_pile', 9, 11); o('log_pile', -9.6, 7, 0.2);
  clear([98, -172, 27], [43, -187, 11], [96, -138, 8]);
}

// ── The Barrowfield ─────────────────────────────────────────────────────────────
dice(1577);
{
  const g = at(228, -176);
  for (const b of BARROWS) put('crypt', b.x + Math.sin(b.turn) * (b.long - 2), b.z + Math.cos(b.turn) * (b.long - 2), b.turn);
  // In through the arch, between the stones, to the Mourner. She is ten metres tall, and nobody has ever claimed to have made her.
  put('abbey_arch', 207, -168.6, facing(207, -168.6, 190, -160), 1.15); put('angel_statue', 234, -180, facing(234, -180, 200, -166), 3.3);
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) put('rune_stone', 213.6 + i * 6.2 - k * 1.9, -171.6 - i * 2.6 + k * 4.4, 0.3 * k + i, 0.8 + 0.1 * ((i + k + 3) % 3));
  // Long before one sees a grave one comes in between the old stones, and under the third one, which lies across. Cassian lights the lanterns; he says it is for the late ones.
  put('barrow_door', 170.4, -147.6, facing(170.4, -147.6, 157, -140), 1.05);
  for (const [i, [x, z]] of ([[152.4, -144.2], [158.4, -133.6], [160.6, -148.8], [167.4, -138.8], [177.8, -155.6], [187.4, -144.4], [188.4, -160.4], [193, -166.6]] as const).entries()) put1('old_stone', (i * 3 + 1) % 4, x, z, i * 1.3, 0.9 + (i % 3) * 0.12);
  some('grave_light', [[164.4, -149.4, 0.6], [174.6, -143.2, 2.4], [185.4, -153.4, 2.6], [203.4, -160.4, 2.4], [221.6, -166.4, 2.2], [214.6, -181.4, 0.4], [238, -160, 1.2], [250.6, -176, 2.8]]); some('gravestone', [[163, -154, 0.6], [166.4, -156.6, 0.5], [173, -159.4, 0.7], [160, -127.6, 2.2], [156, -130, 2.4]]);
  // Rows of graves, older and more broken the further north.
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { const x = -26 + c * 5.2 + (rng() - 0.5) * 1.5, z = 27 - r * 6.4 + (rng() - 0.5) * 1.3; if (rng() < 0.24 || Math.hypot(x - 6, z + 4) < 7.4 || Math.hypot(x + 21, z - 7.4) < 7 || (x < 4 && Math.abs(z - 4 + (x + 21) * 0.42) < 4)) continue; g('gravestone', x, z, (rng() - 0.5) * 0.5, 0.9 + rng() * 0.3); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = 36 + c * 4.6 + (rng() - 0.5) * 1.6, z = -2 - r * 5.8 + c * 1.2 + (rng() - 0.5) * 1.4; if (rng() < 0.3 || Math.hypot(x - 46.5, z + 5.2) < 4.6) continue; g('gravestone', x, z, 0.3 + (rng() - 0.5) * 0.5, 0.85 + rng() * 0.3); }
  row('iron_fence', 196, -138, 226, -136, [3]); row('iron_fence', 234, -136, 262, -132, [2, 5]); along('iron_fence', [[199, -178], [190, -186], [188, -204]], [2, 5]); along('iron_fence', [[270, -134], [284, -142]], [1]);
  g('angel_statue', -8.5, 32, 0); g('angel_statue', 9, 33, 0.2); g('angel_statue', 22, -13, -0.8); g('angel_statue', 46, 14, -1.2, 1.2); g('ruin_house', -33, -14, 0.6, 1.2); g('ruin_wall', -24.5, -33, 0.3); g('rubble', -31, -31);
  // The mortuary chapel: three walls and a saint.
  g('abbey_arch', 44, -50, 0.4); g('abbey_wall', 38, -52.4, 0.4); g('abbey_wall', 50, -47.6, 0.4); g('abbey_wall', 35.6, -57.6, 0.4 + EAST); g('abbey_saint', 42.4, -58, 0.4); g('fallen_bell', 47, -54.6);
  g('crow_tree', -36, 10); g('crow_tree', 30, 22); g('crow_tree', 62, -6); g('crow_tree', -2, -46);
  // Where Cassian lives, which is as close as he can stand it.
  const c = at(196, -152); c('campfire', -2, 5); c('tent', -6.5, 2.2, 1.4); c('cottage', -15, 10, facing(-15, 10, -4, 2)); c('garden', -13.4, 18.4, 0.1); c('bench', 2, 8.6, NORTH); c('candle_cluster', 4, -1.6); c('lamp_post', -9.6, -2.4);
  clear([196, -152, 12], [182, -144, 8], [230, -178, 14]);
}

// ── Highfold: sheepfolds up on the moor, and a hearth somebody sweeps ───────────
dice(2074);
{
  const h = at(AREAS.highfold.x, AREAS.highfold.z), X = AREAS.highfold.x, Z = AREAS.highfold.z;
  // The one house up here that is still a house. The step is swept, there is a fire, and nobody has lived in it since the shearing.
  h('cottage', 14, 9, facing(14, 9, 2, -2)); h('campfire', 5.4, 2.2); h('haystack', 20.4, 3.4, 0.4, 0.9); h('log_pile', 9, 14.8, 0.2); h('barrels', 19.6, 12.8); h('bench', 8.6, 5.6, 0.9); h('well', 20, -4.6); h('cart', 28, 9, 2.2);
  // Three folds that share their walls, uphill one after the other, none of them round and none of them empty.
  along('fold_wall', [[-3, 10], [-18, 12], [-23, -3], [-20, -15], [-3, -18]], [2, 8], X, Z); along('fold_wall', [[-23, -3], [-40, -8], [-43, 14], [-18, 19]], [4, 13], X, Z); along('fold_wall', [[-20, -15], [-27, -32], [-4, -37], [3, -21]], [3, 7], X, Z);
  // The gate of the fold is as old as the flock was: every ram they ever had is in it.
  h('horn_arch', -12.4, 11.3, -3.01);
  h('hung_flock', -12.6, 4, 0.5); h('hung_flock', -14, -9.6, 1.9); h('hung_flock', -31, 4.4, 0.2); h('hung_flock', -14.6, -26.6, 0.9); h('hung_flock', 24.6, -13, 2.4);
  for (const [x, z] of [[-8.4, -12.6], [-19, -1], [-35.4, 9.6], [-9, -31], [-27.6, 0.4]] as const) h('cocoon', x, z, rng() * 6);
  h('web_wall', -17, 8.6, 0.1); h('web_wall', -4.6, -13.4, 2.1); h('web_wall', -37, -3, 1.4); h('web_wall', -20, -28, 0.3); h('bone_pile', -9, -2); h('bone_pile', -20, -23);
  h('ruin_house', 32, -12, facing(32, -12, 10, 0), 1.1); along('fold_wall', [[26, -20], [38, -24], [44, -12]], [2], X, Z);
  // They stand along the brow, one for every shepherd. From below one takes them for people, and waves.
  for (const [i, [x, z, y, s]] of ([[27.6, 14.6, 1.2, 1.1], [18, -33, 0.3, 1.5], [2, -44, 0, 1.8], [-34, -38, -0.5, 1.6], [-49, -18, -1.1, 1.9], [-50, 6, -1.6, 1.6], [37, -31, 0.7, 1.3]] as const).entries()) put1('stone_shepherd', i % 3, X + x, Z + z, y, s);
  // Two of them stand at the way in, one on either hand, and one goes in between.
  put1('stone_shepherd', 1, X + 50.6, Z + 3.4, 1.35, 1.5); put1('stone_shepherd', 2, X + 46.4, Z + 16.6, 1.75, 1.4); along('fold_wall', [[58, -4], [52.4, 0.4]], [], X, Z); along('fold_wall', [[47, 19.6], [50.4, 24], [57, 26]], [], X, Z);
  some('f_cairn', [[-44, -29, 0, 1.3]], X, Z); some('rune_stone', [[-34.6, 25, 1.3, 1.1]], X, Z); h('crow_tree', 5, 31);
  clear([X, Z, 23], [X + 26, Z - 4, 15], [X - 30, Z + 4, 14], [X - 12, Z - 27, 13], [X + 30, Z + 14, 13], [X + 10, Z - 38, 12], [X - 40, Z - 28, 11], [X + 2, Z + 24, 9], [X + 49, Z + 10, 10], [X - 50, Z - 18, 12], [X - 51, Z + 5, 12], [X + 2, Z - 46, 11]);
}

// ── Thornkeep ───────────────────────────────────────────────────────────────────
dice(2148);
{
  const k = at(KEEP.x, KEEP.z), [gx, gz] = KEEP.gate;
  enclosure(KEEP.x, KEEP.z, KEEP.outline, 'castle_wall', 'castle_gate', [[gx, gz, 0.02]], 'castle_tower', [0, 1, 3, 5, 7, 8], [[2, 1], [2, 2], [6, 1], [8, 2]]);
  // Fire on either side of the gate: she wants to be found.
  k('ember_brazier', gx - 6.6, gz + 4.4, 0, 1.25); k('ember_brazier', gx + 6.4, gz + 4.8, 0, 1.25); k('ember_brazier', gx - 4.4, gz - 6.4); k('ember_brazier', gx + 4.4, gz - 6.6); for (const [dx, dz] of [[-7.6, 11.4], [6.8, 13.4], [-6.4, 19.6]] as const) k('candle_cluster', gx + dx, gz + dz, dx);
  k('throne_ruin', 0, -19, SOUTH); k('statue', -4.5, -19.6, 0.4); k('statue', 4.5, -19.6, -0.4); k('ember_brazier', -4.2, -13.5); k('ember_brazier', 4.2, -13.5);
  // What one sees from Larkwell: a keep with its roof gone, a tower that is taller than it was meant to be, and a gap where the third stood.
  k('keep', -20.4, -7.4, 0.06); k('abbey_tower', 21.4, -13, -0.2, 2.5); k('broken_tower', 26, 12, 1.2, 1.35);
  row('ruin_wall', KEEP.x - 14, KEEP.z + 3, KEEP.x - 6, KEEP.z + 3); row('ruin_wall', KEEP.x + 6, KEEP.z + 3, KEEP.x + 14, KEEP.z + 3, [0]); along('ruin_wall', [[-12, -27], [12, -28]], [2], KEEP.x, KEEP.z); k('stables', -20, 18, EAST); k('well', 9, 17);
  for (const [x, z] of [[-2, -4], [10, 1], [12, 24], [-8, 27], [16, 5], [2, 8]] as const) k('rubble', x, z, rng() * 6);
  for (const [x, z] of [[-33.6, 12], [9, -30], [-15, -26], [4, -30], [-12, 28], [19, 26], [-6, 14]] as const) k('thorn_wall', x, z, rng() * 6);
  for (const [x, z] of [[-10, 45], [13, 46], [-24, 43], [27, 41], [34, 34], [-34, 36]] as const) k('thorn_wall', x, z, rng() * 6);
  // Before the gate: what is left of the last people who came with a plan.
  k('bone_pile', 2.4, 46.4); k('bone_pile', -12.4, 46.6); k('banner', -5.4, 53.4); k('crow_tree', 19, 50.4); k('rubble', -7.4, 41.4, 1, 1.2); k('rubble', 8.6, 40.6, 2, 1.1); k('gibbet', -13.4, 55.6, 0.8); k('cart', 15.6, 56, 1.1);
  // The lower ward: where the road turns, people lived who thought that the walls were for them.
  put('ruin_house', 12, -186, -1.2, 1.2); put('ruin_house', 16, -204, -1.9, 1.15); put('ruin_house', -40, -190, 1.1, 1.2); put('ruin_house', -46, -176, 1.6, 1.1); along('castle_wall', [[6, -173], [16, -171]], []); along('castle_wall', [[-34, -164], [-46, -162]], [1]); put('castle_tower', -29, -163.4, 0, 0.9); put('rubble', 4, -180); put('rubble', -36, -182); put('crow_tree', 8, -212); put('crow_tree', -52, -196); some('thorn_wall', [[20, -194], [-54, -188], [2, -166]]); put('gibbet', -14, -166); put('cart', -38.4, -177, 2);
  // The old way up went straight at the castle, so that whoever came had to look at it all the time. Half of it has slid; the road goes round.
  steps('broad_step', [[-24.6, -178.6], [-26.6, -188], [-28.6, -197.4], [-31.4, -212.6]], 1.24, (i) => i === 5 || (i > 14 && i < 21) || i === 24); put('statue', -30.4, -183.4, 1.4, 1.25); put('statue', -22, -186.2, -1.9, 1.25); put('ember_brazier', -31, -190.6, 0, 1.1); put('ember_brazier', -23.6, -192, 0, 1.1); put('rubble', -27, -200.4, 0.6, 1.3); put('statue', -34.6, -205.4, 1.2, 1.1);
  // The thorns came up on both sides of the road in one night and met over it. Since then it is a gate, and one goes in under it.
  put('thorn_arch', -23.6, -170.6, -2.9); put('thorn_arch', -25.2, -211.4, -2.13, 1.12); some('thorn_wall', [[-34.4, -171, 1, 1.4], [-14.6, -169, 2, 1.3], [-17.4, -218.6, 0.4, 1.5], [-39, -200, 2.2, 1.4], [-41, -212, 0.8, 1.6], [-14, -212, 1.4, 1.3]]);
  clear([-36, -260, 30], [-2, -200, 12], [-34, -180, 12]);
}

// ── The Paymaster's Camp: the wagon road goes through the middle of it ──────────
dice(2272);
{
  const w = at(AREAS.wagonroad.x, AREAS.wagonroad.z), X = AREAS.wagonroad.x, Z = AREAS.wagonroad.z;
  // Two gates on one road, and a wing at each: one is stopped, turned round, counted, and let go on the other side.
  w('host_gate', 1.2, 25, 3.27 - Math.PI); along('host_palisade', [[6.2, 24.6], [20, 21], [33, 12], [40, -2]], [6], X, Z); w('host_tower', 25, 13.4, 0); w('host_post', -4.6, 25.8);
  w('host_gate', 8.4, -27, 3.45); along('host_palisade', [[3.6, -27], [-14, -26], [-28, -20], [-42, -18]], [7], X, Z); w('host_tower', -19, -20.4, 0); w('host_post', 15.2, -25.4);
  // What one sees through the gate, and is meant to: a counter with a lamp on either side of it, and a way between rails that leads there and nowhere else.
  w('pay_wagon', -11.4, -8.2, facing(-11.4, -8.2, -2.6, 10), 1.18); along('queue_rail', [[-4.4, 8.6], [-9, -0.6]], [], X, Z); along('queue_rail', [[-1.8, 5.6], [-4.4, -0.4], [-6.4, -4]], [1], X, Z); some('duckboard', [[-3.6, 10.4, -1.14], [-5.1, 6.9, -1.16], [-6.6, 3.4, -1.17], [-8.1, -0.2, -1.2]], X, Z);
  w('chest_stack', -18.4, -7.4, 0.5); w('chest_stack', -15.6, -13.6, 1.1); w('name_wall', -8.8, 14.6, facing(-8.8, 14.6, 1, 21)); w('host_board', -3.6, 16.4, 0.4);
  // Whoever is not called waits under the sail. Some have waited since Tuesday.
  w('waiting_sail', 11.2, 5.4, EAST - 0.16); w('campfire', 6.8, -3.4); w('barrels', 15.4, 9.8);
  w('host_pavilion', -22, 5.6, facing(-22, 5.6, -4, 4), 1.1); w('host_hall', -31, -6, EAST, 0.8); w('host_banner', -13.8, 6.2); w('host_banner', -16.8, -2.2); w('host_banner', 4.6, 20.4); w('host_banner', -2.8, 21.2); w('loot_pile', -29.4, 2.4);
  // A street of tents, doors to the middle, and a kettle at the end of it.
  for (const [x, z, y] of [[16.6, -9.4, 0.1], [22, -9.8, -0.06], [27.6, -9.2, 0.05], [18.6, -17.6, NORTH], [23.8, -19.6, NORTH + 0.1], [29.4, -18.6, NORTH - 0.08]] as const) w('host_tent', x, z, y);
  w('host_hearth', 34, -13.8); w('host_rack', 13, -14.6, EAST); w('host_forge', 36.4, -4, WEST); w('host_slag', 33, 5.4);
  // The wagons, side by side with their shafts to the road, and behind them the ones with bars. There is straw in those, and it is fresh.
  w('host_wagon', 15.4, 14.6, 0.35); w('host_wagon', 19.4, 13.4, 0.3); w('host_wagon', -7, 20.4, 2.9); w('host_dump', 21.6, 8.6, 0.3); w('host_dump', -22, -13.2, 1.1);
  w('cage_wagon', 25.6, 5.6, -1.2); w('cage_wagon', 27.4, 0.6, -1.36); w('cage_wagon', 27.8, -4.4, -1.62); w('cage_wagon', 17.2, -35.2, 1.3); w('host_scaffold', 9, 33, 0.2);
  for (const [x, z, y] of [[-7, 33, 0.2], [14, 37, -0.2], [-34, 4, WEST], [38, -10, EAST]] as const) w('host_stakes', x, z, y);
  // They have cut the wood on the slope, so that nobody comes up unseen, and held the bank with what they cut.
  for (const [x, z, y] of [[-13.6, 31.6, 0.12], [-17.9, 31, 0.16], [15.8, 29.6, -0.3], [19.8, 28, -0.42]] as const) w('crib_wall', x, z, y);
  for (const [x, z, s] of [[-13.4, 41.4, 0.9], [-17, 46, 0.8], [-12.6, 51.4, 1.1], [-21, 38, 0.9], [9, 44, 1], [14, 50, 0.8], [7.6, 55, 0.9], [19, 41, 1.1], [-14.6, 58, 0.8], [23, 47, 0.7]] as const) plant('stump', X + x, Z + z, s);
  w('felled', -18, 40.6, 0.6); w('felled', 17, 45.6, 2.1); w('log_pile', -10.6, 36.4, 0.2); w('log_pile', 5.6, 36.8, 1.4); w('host_banner', -5.6, 40); w('host_banner', 3.6, 45); w('host_banner', -7.4, 53.4); clear([X, Z + 44, 24]);
  // By the road down to it: a wagon that did not make the hill.
  put('f_wagon', 154.7, -214.1, 1.3); put('f_spill', 157.8, -211.4); put('signpost', 113, -134.5); put('lamp_post', 137.2, -190); put('host_banner', 131, -148); put('crow_tree', 131.4, -196.6);
  clear([X, Z, 25], [X, Z + 34, 9]);
}
put('signpost', -161.4, 66);

// ── The Lark: where it comes out, and what one crosses it on (brook.ts) ────────
put('spring_head', -48.4, 16.4, 0.98); steps('log_step', [[-126.4, 161.4], [-122.4, 166.9], [-118.6, 169.4]], 1.7); steps('log_step', [[190.4, 109.4], [195.4, 115.2], [199.4, 118.8]], 1.8); for (const b of BRIDGES) put(b.kind, b.x, b.z, b.yaw);


/**
 * Larkwell has grown since: narrow houses wall to wall where there was a gap beside the guildhall, on the Close. Their doors are shut, nobody is
 * looked for there. Written last, so that everything older keeps the look it had.
 */
list.push({ kind: 'gable_house', x: TOWN.x + 11.2, z: TOWN.z + 28.4, yaw: 0.02, s: 1, seed: 6 }, { kind: 'gable_house', x: TOWN.x + 16.1, z: TOWN.z + 28.3, yaw: -0.01, s: 1, seed: 3 });

/**
 * Two of a kind side by side should not have the same look. Everything here was given its dice one by one; now each looks round, and turns
 * a little further until it is unlike its neighbours. Houses stay as they are: people know their doors. So does whatever got its look by hand.
 */
const SET: ReadonlySet<StructureKind> = new Set(['cottage', 'townhouse', 'barn', 'chapel', 'longhouse', 'lodge', 'inn', 'tent', 'crypt', 'gravestone', 'palisade', 'castle_wall', 'spike_wall', 'host_palisade', 'fold_wall', 'fence', 'low_wall', 'red_thread', 'cut_face']);
list.forEach((s, i) => {
  if (SET.has(s.kind) || s.seed < 12) return;
  const near = list.filter((o, k) => k < i && o.kind === s.kind && Math.hypot(o.x - s.x, o.z - s.z) < 16); if (!near.length) return;
  let best = 0, least = Infinity; for (let turn = 0; turn < 12; turn++) { let same = 0; for (const o of near) { const k = 1 / (1 + Math.hypot(o.x - s.x, o.z - s.z)); for (const looks of [2, 3, 4]) if (o.seed % looks === (s.seed + turn) % looks) same += k; } if (same < least - 1e-9) { least = same; best = turn; } }
  list[i] = { ...s, seed: s.seed + best };
});

/** What one climbs belongs to what it was built round, and stays where it is. */
const DECKED: Readonly<Partial<Record<StructureKind, true>>> = { mage_tower: true, oak_stair: true, broken_tower: true, stair_tower: true, keep: true, outlook: true, dock: true, boardwalk: true, tree_ring: true };
/** Nothing stands in a road or half a metre beside it; walls and fences have a gap where one goes through. */
const placed = besideRoads(list, valeRoadDistance, (s) => s.kind in DECKED);
/** Open are the doors behind which there is something or somebody (sense/doors.ts). Within the walls some of the homes as well: one would not believe a town that is shut. */
const doors = doorsOf(placed, VALE_KEEPERS, (s) => (townDistance(s.x, s.z) < 0 ? 'larkwell' : null));
export const VALE_STRUCTURES: readonly Structure[] = placed.map((s) => { const sign = doors.signs.get(s); return hasDoor(s.kind) && !doors.open.has(s) ? { ...s, shut: true } : sign ? { ...s, sign } : s; });
export const VALE_PLANTED: readonly Planted[] = planted;
export const VALE_OPEN: readonly { x: number; z: number; r: number }[] = open;
