import { extentOf, trianglesOf, type Drawn, type Ground, type Trouble } from './drawn.ts';
import { INSIDE, isHouse, THROUGH } from './roads.ts';

/** Hung up, laid over, or meant to lean out: nobody expects these to have their feet on the ground. */
const HANGS = /^(ivy|planter|shop_sign|boarded|hand_mark|bunting|washing|tree_lights|shields|candle_cluster|f_ribbons|web_\w+|cocoon|silk_shroud|red_thread|gallery_\w+|rails|mage_\w+|oak_stair|tree_house|outlook|drying_sail)$/;
/** In or over the water: that is the water rule's business. */
const AT_WATER = /dock|boardwalk|jetty|bridge|boat|raft|stilt|drowned|quay|candle_boats|ferry_post|spring_head/;
/** Rock, rubble and what has fallen lies as it lies; a tree goes in as deep as it likes. */
const LIES = /cliff|cut_face|rubble|stones|rock|boulder|^tor$|menhir|wallow|mound|pit$|dug_|nest|bone|driftwood|fallen|felled|log$|stump|step|root|crib_wall|clamp|field|grain|crop_row|garden|grave|bramble|thorn/;
const HANG = 0.15, SUNK = 0.3;
/** Every foot of a thing is on the ground, and nothing has sunk in so far that its door, its seat or its board is under the earth. */
export function onGround(list: readonly Drawn[], g: Ground): Trouble[] {
  const out: Trouble[] = [];
  for (const d of list) {
    if (HANGS.test(d.kind) || AT_WATER.test(d.kind) || INSIDE.test(d.kind)) continue;
    const e = extentOf(d), t = trianglesOf(d); let gap = 0, gx = 0, gz = 0, deep = 0, n = 0;
    // Where it touches down: whatever of it is within a hand of its lowest point there.
    const lows = new Map<number, number>(), key = (x: number, z: number): number => Math.floor((x - e.x0) / 0.5) * 512 + Math.floor((z - e.z0) / 0.5);
    for (let i = 0; i < t.length; i += 3) { const k = key(t[i]!, t[i + 2]!), y = t[i + 1]!; if (y < (lows.get(k) ?? Infinity)) lows.set(k, y); }
    if (!/tree|oak|fir|pine|birch|beech|willow|poplar|spruce|larch|chestnut|elm|snag|rowan|bush|fern|hazel|gorse|mushroom|shroom|twigs|papyrus|skull|shells|stook|lavender/.test(d.kind) && !LIES.test(d.kind)) for (let i = 0; i < t.length; i += 3) {
      const x = t[i]!, y = t[i + 1]!, z = t[i + 2]!; if (y > e.y0 + 0.25 && !(THROUGH.test(d.kind) && y < e.y0 + 0.6)) continue;
      const h = y - g.height(x, z); if (h > gap) { gap = h; gx = x; gz = z; } n++;
    }
    if (gap > HANG && n > 0) out.push({ rule: 'floats', what: d.kind, x: d.x, z: d.z, much: gap, say: `hangs ${gap.toFixed(2)} m over the ground at ${gx.toFixed(1)}, ${gz.toFixed(1)}` });
    const s = Math.sin(d.yaw), c = Math.cos(d.yaw), tall = e.y1 - d.y, spots: [number, number][] = [];
    if (isHouse(d.kind) && d.solid) { for (const u of [-1.2, 0, 1.2]) spots.push([d.x + u * c + (d.solid[1] + 0.4) * s, d.z - u * s + (d.solid[1] + 0.4) * c]); } else if (/bench|table|market|stall|desk|board|post|well|fountain|lamp|statue|brazier|campfire|barrels|crates|cart|wagon|tent|rack|kettle|heap/.test(d.kind)) spots.push([d.x, d.z], [d.x + s * 0.5, d.z + c * 0.5], [d.x - s * 0.5, d.z - c * 0.5]);
    for (const [x, z] of spots) deep = Math.max(deep, g.height(x, z) - d.y);
    const most = isHouse(d.kind) ? SUNK + 0.1 : Math.min(SUNK, Math.max(0.12, tall * 0.25)); if (deep > most) out.push({ rule: 'sunk', what: d.kind, x: d.x, z: d.z, much: deep, say: `${deep.toFixed(2)} m of it are under the ground, of ${tall.toFixed(1)}` });
  }
  return out;
}
