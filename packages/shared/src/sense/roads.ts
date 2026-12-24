import { extentOf, overSurface, type Drawn, type Ground, type Trouble } from './drawn.ts';

/** What a road goes over, under or through. Its posts may stand at the edge, never in the way. */
export const THROUGH = /gate|_arch$|^hedge_arch$|bridge|bunting|washing|horn_arch|barrow_door|tree_lights/;
/** What a road is made of, or what lies flat in it. */
export const PART_OF = /^(rails|duckboard|broad_step|log_step|boardwalk|dock|jetty|gallery_frame|gallery_vault)$/;
const HOUSE = /cottage|longhouse|lodge|^inn|townhouse|fine_house|smithy|^store|armory|guildhall|storehouse|warehouse|stables|watch_house|harbour_house|chapel|barn|windmill|mage_tower|stilt_house|reed_hut|stilt_hut|crypt|keep|host_hall|host_pavilion/;
export const isHouse = (kind: string): boolean => HOUSE.test(kind) && !/_in$|_room$|ruin|burnt/.test(kind);

/** Metres that stay free beside a road, and how high somebody on a horse is. Below the first height nobody notices anything. */
export const VERGE = 0.5, HOUSE_M = 1.5;
const OVER = 2.5, UNDER = 0.14;

/** Nothing reaches into a road's drawn width or half a metre beyond, as high as a rider: neither wall nor rock nor signpost. */
export function inRoads(list: readonly Drawn[], g: Ground): Trouble[] {
  const out: Trouble[] = [];
  for (const d of list) {
    if (PART_OF.test(d.kind)) continue;
    const e = extentOf(d), mid = Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / 2; if (g.road((e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2) > mid + HOUSE_M) continue;
    const need = THROUGH.test(d.kind) ? -0.25 : isHouse(d.kind) ? HOUSE_M : VERGE; let least = Infinity, x = 0, z = 0;
    overSurface(d, 0.4, (px, py, pz) => { const r = g.road(px, pz); if (r >= least || r >= need) return; const h = py - g.height(px, pz); if (h > UNDER && h < OVER) { least = r; x = px; z = pz; } });
    if (least < need) out.push({ rule: isHouse(d.kind) ? 'house' : 'road', what: d.kind, x: d.x, z: d.z, much: need - least, say: least < 0 ? `reaches ${(-least).toFixed(1)} m into the road at ${x.toFixed(1)}, ${z.toFixed(1)}` : `stands ${least.toFixed(1)} m from the road` });
  }
  return out;
}
