import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance, contSites, contSlope, waterAt } from '../../continent/index.ts';
import { HAUNTS } from '../haunts/list.ts';
import { linkBetween, pointOn } from '../paths.ts';
import { FRONT_PLAN } from '../plan.ts';
import { isTaken } from '../taken.ts';
import { inFrame, type Frame } from './anchor.ts';
import { JOBS } from './list.ts';
import type { BurnJob, FreeJob, JobDef, TrailJob, WalkJob } from './types.ts';

/** Where a job is on the land: the same answer for the server, the page and the tests. */
const BY_ID = new Map(JOBS.map((j) => [j.id, j]));
export const jobOf = (id: string): JobDef | undefined => BY_ID.get(id);
/** What it is called where places are asked for by name: `front:<node>_job_<id>`, and `…_lair` for the end of a trail. */
export const jobPart = (id: string): string => `_job_${id}`;
export const lairPart = (id: string): string => `_job_${id}_lair`;

/** The things of a job, one by one. */
export function handsAt(j: FreeJob | BurnJob): readonly Frame[] { const h = HAUNTS.find((q) => q.id === j.haunt)!; return j.at.map(([r, a, turn = 0]) => inFrame(h, r, a, turn)); }
/** Out of there, the way one has come: whoever is let go runs that way. */
export function wayOutOf(haunt: string): Frame { const h = HAUNTS.find((q) => q.id === haunt)!; return inFrame(h, 0, h.r + 14); }

/** How far somebody walks, and where he is after so many metres; `aside`: to his right. */
export const walkLength = (j: WalkJob): number => Math.abs(j.to - j.from);
export function walkAt(j: WalkJob, m: number, aside = 0, out: { x: number; z: number; yaw: number } = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } {
  const [a, b] = j.road, back = j.to < j.from; pointOn(FRONT_PLAN, linkBetween(FRONT_PLAN, a, b)!.way, a, j.from + (back ? -m : m), out); if (back) out.yaw += Math.PI;
  out.x += cos(out.yaw) * aside; out.z -= sin(out.yaw) * aside; return out;
}

/** Where a trail goes: from its beginning to its end in a bow, each spot moved to the nearest ground that is dry, level and free. */
const trails = new Map<string, readonly Frame[]>(); let land: unknown = null;
const NUDGE_M = 44, STEP_M = 4;
const lies = (x: number, z: number, room: number): boolean => { for (const [dx, dz] of [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]] as const) if (waterAt(x + dx, z + dz) !== null) return false; return contSlope(x, z, 3) < 0.4 && contRoadDistance(x, z) > 4 && !isTaken(FRONT_PLAN, x, z, room); };
function nudged(x: number, z: number, room: number): { x: number; z: number } {
  for (let d = 0; d <= NUDGE_M; d += STEP_M) for (let i = 0; i < Math.max(1, d); i += 2) { const a = (i / Math.max(1, d)) * Math.PI * 2, q = { x: Math.round(x + sin(a) * d), z: Math.round(z + cos(a) * d) }; if (lies(q.x, q.z, room)) return q; }
  return { x: Math.round(x), z: Math.round(z) };
}
export function trailOf(j: TrailJob): readonly Frame[] {
  if (land !== contSites()) { land = contSites(); trails.clear(); }
  const had = trails.get(j.id); if (had) return had;
  const { from, to, marks } = j, dx = to.x - from.x, dz = to.z - from.z, l = hypot(dx, dz) || 1, pts = Array.from({ length: marks }, (_, i) => { const k = i / (marks - 1), bow = sin(k * Math.PI) * l * 0.16 * (i % 2 ? 1 : -0.6); return nudged(from.x + dx * k - (dz / l) * bow, from.z + dz * k + (dx / l) * bow, i === marks - 1 && j.lair ? 12 : 3); });
  const out = pts.map((p, i): Frame => { const n = pts[i + 1], q = pts[i - 1]; return { ...p, yaw: n ? atan2(n.x - p.x, n.z - p.z) : atan2(p.x - q!.x, p.z - q!.z) }; });
  trails.set(j.id, out); return out;
}
/** Whoever lives at the end of it, on the ground behind the last tracks. */
const LAIR_M = 14;
export function lairOf(j: TrailJob): { readonly at: Frame; readonly foes: readonly { readonly enemy: string; readonly x: number; readonly z: number }[] } | null {
  if (!j.lair) return null; const end = trailOf(j).at(-1)!, at = inFrame(end, 0, LAIR_M);
  return { at, foes: j.lair.foes.map(([enemy, right, ahead]) => ({ enemy, ...inFrame(at, right, -ahead) })) };
}

/** So many of a lot come for so many people: as it is written down for as many as it was drawn up for, one or two more or fewer for others. */
const LOT_MOST = 14;
export function lotFor(lot: readonly string[], made: number, people: number): readonly string[] {
  const n = Math.max(1, Math.min(LOT_MOST, Math.round(lot.length + ((Math.max(1, people) - made) * lot.length) / (made + 1)))); return Array.from({ length: n }, (_, i) => lot[i % lot.length]!);
}
