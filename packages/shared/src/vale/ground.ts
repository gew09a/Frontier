import { brookAt } from './brook.ts';
import { troddenAt } from './dress.ts';
import { valeHeight } from './relief.ts';
import { AREAS, VALE_BOUNDS, areaReach, galleryDistance, keepDistance, lakeAt, quarryDistance, smooth, townDistance, valeRoadDistance, type AreaId } from './terrain.ts';

/**
 * What the ground is made of: shares from 0 to 1. They overlap; what is left over is meadow.
 * Footsteps, trees, ground colour, light and the map all ask here.
 *
 * `forest` is the old broadleaf wood of the low country, `pine` the dark firs of the upland, `heath` the
 * open moor between them. Which one grows where follows the height of the land.
 */
export interface ValeGround { town: number; road: number; farm: number; forest: number; pine: number; heath: number; web: number; stone: number; shore: number; grave: number; blight: number }

/** Slow drifts from 0 to 1, a hundred metres or so across: where a wood opens into a glade. */
const drift = (x: number, z: number): number => 0.5 + 0.28 * Math.sin(x * 0.031 + 1.4 * Math.sin(z * 0.017 + 0.6) + 2.1) + 0.22 * Math.cos(z * 0.039 - 1.2 * Math.sin(x * 0.021) + 0.9);

/** Fields lie at an angle to the map, about 30 by 22 metres each. */
const TILT = 0.35, CT = Math.cos(TILT), ST = Math.sin(TILT), PLOT_X = 30, PLOT_Z = 22;
const plotHash = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Which field a point lies in, how far it is from the field's edge, and where the field's middle is. */
export function plotAt(x: number, z: number): { id: number; edge: number; x: number; z: number } {
  const u = (x * CT - z * ST) / PLOT_X, v = (x * ST + z * CT) / PLOT_Z, a = Math.floor(u), b = Math.floor(v), mu = (a + 0.5) * PLOT_X, mv = (b + 0.5) * PLOT_Z;
  return { id: plotHash(a, b), edge: Math.min((u - a) * PLOT_X, (a + 1 - u) * PLOT_X, (v - b) * PLOT_Z, (b + 1 - v) * PLOT_Z), x: mu * CT + mv * ST, z: mv * CT - mu * ST };
}
/** Farmland ends where a field ends: whole fields are dug or they are not. */
function farmAt(x: number, z: number): number {
  if (Math.abs(x - AREAS.goldmeadow.x) > 130 || Math.abs(z - AREAS.goldmeadow.z) > 130) return 0;
  const p = plotAt(x, z), dug = areaReach('goldmeadow', p.x, p.z) < 1 ? 1 : 0, here = 1 - smooth(0.72, 0.98, areaReach('goldmeadow', x, z));
  return Math.max(here, dug * smooth(0, 1.4, p.edge));
}

/** Height at which the low country ends and the upland begins. In the far north nothing but firs would grow in a hollow either. */
const TREELINE = [14.5, 21] as const;

/** Sand and gravel lie where the Lark reaches in spring; the banks above that are bank. */
function lark(x: number, z: number, wobble: number): number { const { d, y } = brookAt(x, z); return d > 7.5 ? 0 : (1 - smooth(3.6, 6.4, d + wobble * 0.08)) * (1 - smooth(0.7, 1.7, valeHeight(x, z) - y)); }

export function valeGround(x: number, z: number): ValeGround {
  const wobble = Math.sin(x * 0.07 + 1.3) * 5 + Math.sin(z * 0.061 - x * 0.023) * 6;
  const within = (id: AreaId, soft: number) => { const { r } = AREAS[id]; return 1 - smooth(r - soft, r + soft * 0.5, areaReach(id, x, z) * r + wobble); };
  const edge = Math.min(x - VALE_BOUNDS.minX, VALE_BOUNDS.maxX - x, z - VALE_BOUNDS.minZ, VALE_BOUNDS.maxZ - z), way = valeRoadDistance(x, z);
  const web = within('webwood', 26), town = townDistance(x, z);
  const farm = farmAt(x, z), grave = within('barrowfield', 24), blight = 1 - smooth(5, 42, keepDistance(x, z) + wobble * 1.6), stone = Math.max(1 - smooth(10, 19, quarryDistance(x, z) + wobble * 0.5), 1 - smooth(3, 8, galleryDistance(x, z)));
  const south = within('southwood', 24), high = Math.max(smooth(TREELINE[0], TREELINE[1], valeHeight(x, z) + wobble * 0.22), 1 - smooth(-125, -85, z + wobble)) * (1 - south), d = drift(x, z);
  // What claims the ground for itself: no wood and no moor grows over it.
  const free = (1 - web) * (1 - grave) * (1 - blight) * (1 - stone) * (1 - smooth(0.55, 0.95, farm));
  // Glades: rare in the old woods, wide on the upland, none along the edge of the world.
  const rim = 1 - smooth(18, 58, edge + wobble), deep = Math.max(rim, south);
  // Bees and apples want the sun, and sheep want to see who is coming.
  const sunny = Math.max(within('hives', 14), within('orchard', 5)), bare = within('highfold', 16);
  const wood = Math.max(deep, 1 - smooth(0.66, 0.84, d)) * smooth(4, 15, town + wobble * 0.5) * (1 - 0.92 * sunny), moor = Math.max(smooth(0.40, 0.60, d) * (1 - rim), 0.9 * bare);
  return {
    town: 1 - smooth(-5, 1, town),
    road: Math.max(1 - smooth(-0.6, 1.4, way), troddenAt(x, z)),
    farm, web, stone, grave, blight,
    forest: free * (1 - high) * wood,
    pine: free * high * (1 - moor),
    heath: free * high * moor,
    shore: Math.max(1 - smooth(1.02, 1.32, lakeAt(x, z)), lark(x, z, wobble)),
  };
}
