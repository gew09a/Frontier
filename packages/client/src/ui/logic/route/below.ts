import { UNDER_M, buildNav, contHeight, navField, theMouths, underlandOf, wayLength, wayPoint, type Cave, type Mouth, type NavField, type NavGrid } from '@frontier/shared';
import type { Goal } from '../quests.ts';
import type { Lead } from './guide.ts';

/** The way to something in a cave, and out of one: to the mouth first, and down there past the corners. Everything in true places; `sheet` says who is below. */
type Me = { x: number; z: number; sheet?: number };
/** Past the line, or the arrow would let go of one before one has stepped over it. */
const OVER_M = 1.6, LOOK_M = 11;

/** The mouth between here and that sheet, nearest to me. */
function mouthTo(me: Me, sheet: number): Mouth | null {
  const at = me.sheet ?? 0; let best: Mouth | null = null, near = Infinity;
  for (const m of theMouths()) if ((m.from === at && m.to === sheet) || (m.to === at && m.from === sheet)) { const d = Math.hypot(m.x - me.x, m.z - me.z); if (d < near) { near = d; best = m; } }
  return best;
}
/** What I have to go to for that: the goal itself, or the mouth between us. */
export function goalFrom(me: Me, g: Goal): Goal {
  const at = me.sheet ?? 0, there = g.under ?? 0;
  if (at === there || !Number.isFinite(g.r)) return g;
  const m = mouthTo(me, there) ?? mouthTo(me, at === 0 ? 1 : at - 1);
  if (!m) return g;
  const k = m.from === at ? OVER_M : -OVER_M;
  return { ...g, x: m.x + Math.sin(m.yaw) * k, z: m.z + Math.cos(m.yaw) * k, r: 0.5, under: at };
}

const grids = new WeakMap<Cave, NavGrid>();
let field: NavField | null = null, to = '';
const out: Lead = { x: 0, z: 0, away: 0 };
/** Down in a cave: which way there, and how far it is. Null: nobody knows better than straight on. */
export function leadBelow(me: Me, g: Goal): Lead | null {
  const at = me.sheet ?? 0, under = at > 0 ? underlandOf('continent', contHeight) : null, off = at * UNDER_M, cave = under?.caveAt(me.x + off, me.z);
  if (!under || !cave) return null;
  let grid = grids.get(cave);
  if (!grid) {
    const { sheet: s } = cave;
    grids.set(cave, grid = buildNav({ bounds: { minX: s.minX + off, minZ: s.minZ, maxX: s.minX + off + s.cols / 2, maxZ: s.minZ + s.rows / 2 }, height: under.height, query: (x, z) => under.query(x, z) ?? [], climb: 1.1 }, (x, z) => !under.rock(x, z)));
  }
  const key = `${cave.def.id} ${Math.round(g.x)} ${Math.round(g.z)}`;
  if (key !== to || !field || field.grid !== grid) { to = key; field = navField(grid, g.x + off, g.z, 400); }
  const p = wayPoint(field, me.x + off, me.z, LOOK_M), far = wayLength(field, me.x + off, me.z);
  if (!p || !Number.isFinite(far)) return null;
  out.x = p.x - off; out.z = p.z; out.away = far;
  return out;
}
