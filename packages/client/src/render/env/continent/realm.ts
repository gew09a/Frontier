import { BOOKS, cellKey, cellOf, contHeight, figuresOnLand, homeOf, planOf, type RegionPlan, type Room, type Structure, type StructureKind } from '@frontier/shared';
import { structureFeed, type Built } from './feed.ts';
import { FIGURE_MOST, landUniforms } from './ground.ts';
import type { Yard } from './ways.ts';

/**
 * What the authors of the regions have built, for the picture: towns, camps, fences, graves. Where all
 * of it stands is known as soon as the land is there (net/land.ts brings the plans along).
 */
const none: readonly Built[] = [];

/** These lie on a slope as it is. Everything else stands upright on the lowest ground under it. */
const FOLLOWS: ReadonlySet<StructureKind> = new Set(['field', 'garden', 'fence', 'hedge', 'low_wall', 'iron_fence', 'spike_wall', 'thorn_wall', 'barricade']);
const STEEPEST = 0.55;
/** As it is drawn: a field is standing grain, and it climbs the hill it was sown on. */
function drawn(s: Structure): Built {
  if (!FOLLOWS.has(s.kind)) return s;
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), wide = s.kind === 'field' ? 4 * s.s : 1.6 * s.s, deep = s.kind === 'field' ? 3.4 * s.s : 0, h = (r: number, b: number): number => contHeight(s.x + r * c + b * n, s.z - r * n + b * c), cut = (v: number): number => Math.max(-STEEPEST, Math.min(STEEPEST, v));
  const lean = cut((h(wide, 0) - h(-wide, 0)) / (2 * wide)), tilt = deep ? cut((h(0, deep) - h(0, -deep)) / (2 * deep)) : 0;
  return { ...s, ...(s.kind === 'field' ? { look: 'grain' as const } : {}), y: h(0, 0) - 0.04, lean, tilt };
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
    for (const l of p.hub.lanes) yield { ...l, grade: town ? 0.7 : 0.34 };
    for (const s of p.hub.structures) { const h = homeOf(s); if (h) yield* underRoof(s, h.room); }
    for (const d of p.hub.doors.values()) yield { x: d.x, z: d.z, r: 3.4, grade: town ? 0.5 : 0.34 };
  }
  for (const w of plan.worn) yield { ...w, grade: 0.34 };
  if (plan.hearts.length > 0) { const towns = new Set([...plan.places.values()].flatMap((p) => p.hub?.structures ?? [])); for (const s of plan.structures) { const h = homeOf(s); if (h && !towns.has(s)) yield* underRoof(s, h.room); } }
}

/** Planted for a maze, not for a field: one row of hedge is as high as a boy, two are as high as a man on tiptoe. */
const MAZE = 2.1;
function tall(s: Structure): Built[] {
  const b = drawn(s);
  return s.kind === 'hedge' && s.s >= MAZE ? [b, { ...b, seed: s.seed + 1, y: (b.y ?? 0) + 0.92 }] : [b];
}

/** Shows it until the returned function is called. */
export function showRealm(): () => void {
  const cells = new Map<number, Structure[]>(), ready = new Map<number, readonly Built[]>(), yards: Yard[] = [];
  for (const b of BOOKS) {
    const p = planOf(b.id);
    if (!p) continue;
    for (const s of p.structures) { const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); }
    yards.push(...yardsOf(p));
  }
  // One picture so far. Should there be two, the nearer one has to be chosen while one travels.
  const [picture] = figuresOnLand();
  if (picture) {
    const { box, strokes } = picture; let n = 0;
    for (const s of strokes) for (let i = 1; i < s.length && n < FIGURE_MOST; i++) landUniforms.uFigure.value[n++]!.set(s[i - 1]!.x, s[i - 1]!.z, s[i]!.x, s[i]!.z);
    landUniforms.uFigureN.value = n; landUniforms.uFigureBox.value.set(box.x, box.z, box.hx, box.hz);
  }
  structureFeed.add({ id: 'realm', structures: (cx, cz) => { const k = cellKey(cx, cz); let l = ready.get(k); if (!l) ready.set(k, l = cells.get(k)?.flatMap(tall) ?? none); return l; }, yards: () => yards });
  return () => { structureFeed.remove('realm'); landUniforms.uFigureN.value = 0; };
}
