import { hypot } from '../exact.ts';
import { contSlope, regionAt } from '../continent/index.ts';
import { findsNear } from '../finds/defs.ts';
import { FIND_KINDS } from '../finds/kinds.ts';
import { holdOn } from '../war/defs.ts';
import { beyondBox, sizeOf } from './boxes.ts';
import { afootIn } from './foot.ts';
import { dry, type Spot } from './ground.ts';
import { reachIn } from './outline.ts';
import { planOf, type RealmSpawn, type RegionPlan } from './plan.ts';
import { QUIET_M, TOWN_QUIET_M, fromTowns, furtherBack, standOff, standOffTown, toRoad } from './quiet.ts';

/**
 * Camps and patrols an author has put beside a road or before somebody's garden, moved away from there (quiet.ts): a camp as a whole to the nearest spot from which it
 * notices nobody on the road, a patrol to one side of it. Where there is no such spot they let people pass. Done whenever
 * a plan is unpacked, so whoever writes a country need not think of it, and nothing has to be baked again.
 */
const FAR_M = 66, CAMPS_M = 17, PEOPLE_M = 21, FLAT = 0.6;

/** Where in this country somebody may be put afterwards: not beside people, before towns or on the Host's ground; and neither into a wall nor beside a find that has company of its own. */
export function footing(plan: Pick<RegionPlan, 'safe' | 'people' | 'wakes' | 'structures'>): { quiet(x: number, z: number): boolean; free(x: number, z: number): boolean } {
  const G = 32, walls = new Map<string, RegionPlan['structures'][number][]>();
  for (const s of plan.structures) { const k = `${Math.floor(s.x / G)},${Math.floor(s.z / G)}`, l = walls.get(k); if (l) l.push(s); else walls.set(k, [s]); }
  const inWall = (x: number, z: number): boolean => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of walls.get(`${Math.floor(x / G) + i},${Math.floor(z / G) + k}`) ?? []) if (Math.abs(s.x - x) < 20 && Math.abs(s.z - z) < 20 && beyondBox({ x: s.x, z: s.z, yaw: s.yaw, ...sizeOf(s.kind, s.s) }, x, z) < 0.7) return true; return false; };
  const people = [...plan.people.values(), ...plan.wakes];
  const quiet = (x: number, z: number): boolean => !plan.safe.some((s) => hypot(s.x - x, s.z - z) < s.r + (s.town ? 16 : 13)) && fromTowns(plan.safe, x, z) >= TOWN_QUIET_M && !people.some((q) => hypot(q.x - x, q.z - z) < PEOPLE_M) && !holdOn(x, z, 24);
  const free = (x: number, z: number): boolean => !inWall(x, z) && findsNear(x, z, 26).every((f) => { const k = FIND_KINDS[f.kind], d = hypot(f.x - x, f.z - z); return d >= (k.calm || k.guards || f.kind === 'beast' ? 25 : 9); });
  return { quiet, free };
}

export function standBack(plan: Pick<RegionPlan, 'region' | 'spawns' | 'safe' | 'people' | 'wakes' | 'lanes' | 'places' | 'structures'>): readonly RealmSpawn[] {
  const { lanes, region } = plan, groups = new Map<number, RealmSpawn[]>(), out = [...plan.spawns], index = new Map(out.map((s, i) => [s, i]));
  for (const s of plan.spawns) { const l = groups.get(s.camp); if (l) l.push(s); else groups.set(s.camp, [s]); }
  const middle = (l: readonly Spot[]): Spot => ({ x: l.reduce((a, s) => a + s.x, 0) / l.length, z: l.reduce((a, s) => a + s.z, 0) / l.length }), at = new Map([...groups].map(([k, l]) => [k, middle(l)]));
  const { quiet, free } = footing(plan), reached = afootIn(region);
  for (const [camp, list] of groups) {
    const angry = list.filter((s) => !s.mild); if (angry.length === 0) continue;
    const who = angry.map((s) => s.enemy), level = Math.max(...angry.map((s) => s.level));
    if (list[0]!.route) { const route = aside(list[0]!.route, standOff(who, level, 0, 4), plan, quiet, reached); for (const s of list) out[index.get(s)!] = route ? { ...s, route, x: route[0]!.x + (s.x - list[0]!.x), z: route[0]!.z + (s.z - list[0]!.z) } : { ...s, mild: true }; continue; }
    const c = at.get(camp)!, wide = Math.max(...list.map((s) => hypot(s.x - c.x, s.z - c.z))), roam = Math.max(...angry.map((s) => s.roam)), home = toRoad(lanes, c.x, c.z);
    let need = standOff(who, level, roam, wide), off = standOffTown(who, level, roam, wide); const gone = fromTowns(plan.safe, c.x, c.z); if (home >= need && gone >= off) continue;
    const area = list[0]!.area ? plan.places.get(list[0]!.area) : null, deep = area ? Math.max(1.05, reachIn(area.outline, c.x, c.z)) : 0;
    const others = [...at].filter(([k, o]) => k !== camp && hypot(o.x - c.x, o.z - c.z) < FAR_M + CAMPS_M).map(([, o]) => ({ x: o.x, z: o.z, r: Math.min(CAMPS_M, hypot(o.x - c.x, o.z - c.z) - 1) }));
    const good = (x: number, z: number): boolean => toRoad(lanes, x, z) >= need && fromTowns(plan.safe, x, z) >= off && dry(x, z) && regionAt(x, z) === region && contSlope(x, z, 3) <= FLAT && reached(x, z) && (!area || reachIn(area.outline, x, z) <= deep) && !others.some((o) => hypot(o.x - x, o.z - z) < o.r) && quiet(x, z)
      && free(x, z) && list.every((s) => dry(x + s.x - c.x, z + s.z - c.z));
    let to = furtherBack(c, FAR_M, good), still = false;
    // Then without going for walks.
    if (!to && roam > 1.5) { need = standOff(who, level, 1.5, wide); off = standOffTown(who, level, 1.5, wide); to = home >= need && gone >= off ? c : furtherBack(c, FAR_M, good); still = true; }
    if (to) at.set(camp, to);
    for (const s of list) out[index.get(s)!] = to ? { ...s, x: s.x + to.x - c.x, z: s.z + to.z - c.z, ...(still ? { roam: Math.min(s.roam, 1.5) } : {}) } : { ...s, mild: true };
  }
  return out;
}

/** The same way beside the road, on the side where more of it can be walked. Null: there is not enough of it. */
const LEAST_M = 90, LEAP_M = 60;
function aside(route: readonly Spot[], need: number, plan: Pick<RegionPlan, 'lanes' | 'region'>, quiet: (x: number, z: number) => boolean, reached: (x: number, z: number) => boolean): Spot[] | null {
  const walk = (x: number, z: number): boolean => dry(x, z) && contSlope(x, z, 3) <= 0.75 && reached(x, z) && quiet(x, z), free = (x: number, z: number): boolean => toRoad(plan.lanes, x, z) >= need && walk(x, z);
  let best: Spot[] = [], most = 0;
  for (const side of [1, -1]) {
    let run: Spot[] = [], len = 0;
    const done = (): void => { if (len > most) { most = len; best = run; } run = []; len = 0; };
    route.forEach((p, i) => {
      const a = route[Math.max(0, i - 1)]!, b = route[Math.min(route.length - 1, i + 1)]!, l = hypot(b.x - a.x, b.z - a.z) || 1, nx = ((b.z - a.z) / l) * side, nz = (-(b.x - a.x) / l) * side; let q: Spot | null = null;
      for (let d = 0; d <= FAR_M && !q; d += 3) if (free(p.x + nx * d, p.z + nz * d)) q = { x: p.x + nx * d, z: p.z + nz * d };
      const was = run.at(-1);
      if (!q) return;
      if (was) { const d = hypot(q.x - was.x, q.z - was.z), n = Math.max(1, Math.ceil(d / 5)); let ok = d < LEAP_M; for (let k = 1; k < n && ok; k++) { const x = was.x + ((q.x - was.x) * k) / n, z = was.z + ((q.z - was.z) * k) / n; ok = walk(x, z) && toRoad(plan.lanes, x, z) >= need - 5; } if (!ok) done(); else { if (d < 5) return; len += d; } }
      run.push(q);
    });
    done();
  }
  return most >= LEAST_M ? best : null;
}

/** Whether this lies on or beside a road or a cart track of the continent, where people travel in peace. */
export function isQuiet(x: number, z: number, most = QUIET_M + 8): boolean { const region = regionAt(x, z), plan = region && planOf(region); return toRoad(plan?.lanes ?? NONE, x, z, most) < most; }
const NONE: readonly (readonly Spot[])[] = [];
