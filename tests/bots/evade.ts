import { hazardPose, hazardTouches, inConvex, type DungeonDef, type DungeonGround, type HazardDef, type HazardPath, type HazardPose } from '../../packages/shared/src/index.ts';

/**
 * Staying out of what moves through a dungeon and of water that strikes. Used by the bots in the
 * simulation and by the pilot that plays in the real client, so it knows only what a client is told.
 */
export interface Flood { pool: string; /** Told from then on, and strikes then. */ from: number; strikes: number }
export interface Perils {
  now: number;
  def: DungeonDef;
  ground: DungeonGround;
  height(x: number, z: number): number;
  hazards: readonly (HazardPath & { id: number; def: HazardDef })[];
  /** Only while somebody fights where the water is. */
  floods: readonly Flood[];
  reactionMs: number;
  /** Did this one get past them? The same answer every time for the same danger. */
  slips(what: string): boolean;
}
export interface Escape { jump: boolean; /** Where to run, now. */ to: { x: number; z: number } | null }

const JUMP_BEFORE_MS = 220;
const pose: HazardPose = { x: 0, z: 0, yaw: 0, r: 0 };

/** Straight there on one's own feet: no wall, no step higher than stairs. */
function walks(v: Perils, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3));
  for (let i = 1, h = v.height(ax, az); i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = v.height(x, z); if (!v.ground.inside(x, z) || y - h > 0.36) return false; h = y; }
  return true;
}

export function escape(v: Perils, x: number, z: number, grounded: boolean): Escape {
  const { now, ground } = v, out: Escape = { jump: false, to: null };
  for (const f of v.floods) {
    if (f.strikes <= now || now < f.from + v.reactionMs || v.slips(`flood${f.strikes}`)) continue;
    const pool = v.def.pools.find((p) => p.id === f.pool)!, level = Math.max(...Object.entries(pool.levels).filter(([k]) => k === 'surge' || k === 'flood').map(([, y]) => y));
    const dry = (px: number, pz: number): boolean => ground.inside(px, pz) && (v.height(px, pz) > level + 0.05 || !pool.shapes.some((q) => inConvex(q, px, pz)));
    if (dry(x, z)) return out;
    // The nearest dry place one can walk to in a straight line, and if there is none the nearest one can see.
    let seen: Escape['to'] = null;
    for (let d = 0.6; d < 26; d += 0.6) for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (!dry(px, pz) || Math.abs(v.height(px, pz) - v.height(x, z)) >= 3) continue;
      if (walks(v, x, z, px, pz)) { out.to = { x: px, z: pz }; return out; }
      seen ??= { x: px, z: pz };
    }
    if (seen) { out.to = seen; return out; }
  }
  // What moves: jump, or be somewhere else.
  const mine = v.hazards.filter((h) => now > h.start - 1400 && now < h.end && !v.slips(`haz${h.id}`));
  // Whoever stands right beside it jumps as it sets off, and not after.
  for (const h of mine) if (h.def.jump && now + JUMP_BEFORE_MS > h.start && grounded) { hazardPose(h.def, h, now + JUMP_BEFORE_MS, pose); if (Math.abs(Math.hypot(x - pose.x, z - pose.z) - pose.r) < 0.8) out.jump = true; }
  const solid = mine.filter((h) => !h.def.jump);
  if (solid.length === 0) return out;
  /** ms until it gets somebody who runs that way, -1 where there is no floor. */
  const risk = (dx: number, dz: number): number => {
    const l = Math.hypot(dx, dz) || 1;
    for (let t = 0; t <= 1500; t += 100) {
      const w = Math.min(l, (6.2 * t) / 1000), px = x + (dx / l) * w, pz = z + (dz / l) * w;
      if (!ground.inside(px, pz)) return -1;
      for (const h of solid) if (now + t >= h.start && now + t <= h.end && hazardTouches(h.def, hazardPose(h.def, h, now + t, pose), px, pz, -0.3)) return t;
    }
    return Infinity;
  };
  const here = risk(0, 0);
  if (here === Infinity) return out;
  let best = here, bx = 0, bz = 0;
  for (const d of [1.5, 3, 4.5, 6.5, 9]) {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = risk(Math.sin(a) * d, Math.cos(a) * d); if (r > best) { best = r; bx = Math.sin(a) * d; bz = Math.cos(a) * d; } }
    if (best === Infinity) break;
  }
  if (bx !== 0 || bz !== 0) out.to = { x: x + bx, z: z + bz };
  return out;
}
