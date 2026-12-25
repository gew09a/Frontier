import { BOOKS, CELL_M, CONTINENT, TICK_MS, contRoads, planOf, realmCell, regionAt, type RegionId } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { runLife } from '../src/sim/regions.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';

/**
 * People who travel along the roads of the continent, in the real simulation, always two levels below the nearest one who would
 * attack, and whoever goes for them. `scripts/sense/walk.ts` prints it, `openRoads.test.ts` wants nobody.
 */
export interface Assault { who: string; what: 'patrol' | 'war party' | 'garrison' | 'camp' | 'other'; x: number; z: number; level: number; px: number; pz: number }
export interface Travels { metres: number; seen: number; looks: number; assaults: Assault[] }
interface Stretch { pts: readonly { x: number; z: number }[]; cum: number[]; from: number; to: number; region: RegionId | null }
const PACE = 7, WAKES_MS = 4000, SEEN_M = 60;

const at = (r: Stretch, s: number): { x: number; z: number } => { let i = 1; while (i < r.pts.length - 1 && r.cum[i]! < s) i++; const a = r.pts[i - 1]!, b = r.pts[i]!, k = Math.max(0, Math.min(1, (s - r.cum[i - 1]!) / (r.cum[i]! - r.cum[i - 1]! || 1))); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
const levelAt = (x: number, z: number): number => { let best = 3, d = Infinity; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of realmCell(Math.floor(x / CELL_M) + i, Math.floor(z / CELL_M) + k).spawns) { const q = Math.hypot(s.x - x, s.z - z); if (!s.mild && q < d) { d = q; best = s.level; } } return Math.max(1, best - 2); };

/** Every road and cart track in pieces of about so many metres, each with the country it lies in. */
export function stretches(long: number): Stretch[] {
  const out: Stretch[] = [];
  for (const pts of [...contRoads().map((r) => r.points), ...BOOKS.flatMap((b) => planOf(b.id)!.lanes)]) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
    const l = cum.at(-1)!, n = Math.max(1, Math.round(l / long));
    for (let i = 0; i < n; i++) { const r: Stretch = { pts, cum, from: (l * i) / n, to: (l * (i + 1)) / n, region: null }, m = at(r, (r.from + r.to) / 2); out.push({ ...r, region: regionAt(m.x, m.z) }); }
  }
  return out;
}

/** One traveller to each stretch, several at the same time, however slow the machine is. */
export function travel(ways: readonly Stretch[], together = 9, pace = PACE): Travels {
  const all: Travels = { metres: 0, seen: 0, looks: 0, assaults: [] };
  for (let i = 0; i < ways.length; i += together) { const t = party(ways.slice(i, i + together), pace); all.metres += t.metres; all.seen += t.seen; all.looks += t.looks; all.assaults.push(...t.assaults); }
  return all;
}
function party(ways: readonly Stretch[], pace: number): Travels {
  const world = createWorld([CONTINENT], 3, 0, { start: 'continent' }), zone = [...world.zones.values()][0]!, out: Travels = { metres: 0, seen: 0, looks: 0, assaults: [] }; let now = 0;
  const people = ways.map((way, i) => { const p = spawnPlayer(zone, `Una${i}`, 'warrior'); p.god = true; return { p, way, been: new Set<number>() }; });
  const put = (p: PlayerEntity, q: { x: number; z: number }): void => { p.move.x = q.x; p.move.z = q.z; p.move.y = zone.collision.height(q.x, q.z); zone.grid.update(p); };
  // The server brings a few squares to life per tick; nobody here is to walk through a country that is still asleep.
  const tick = (): void => { do runLife(zone); while (zone.life!.queue.length > 0); tickWorld(world, now += TICK_MS); };
  const what = (e: EnemyEntity): Assault['what'] => (e.march ? (e.march.patrol ? 'patrol' : 'war party') : e.slot && 'hold' in e.slot.spawn ? 'garrison' : e.slot ? 'camp' : 'other');
  const near = (q: { x: number; z: number }): EnemyEntity[] => zone.grid.query(q.x, q.z, SEEN_M, []).filter((o): o is EnemyEntity => o.kind === 'enemy');
  // The country has to wake up first, and everybody to find his feet.
  for (const t of people) { const q = at(t.way, t.way.from); t.p.level = levelAt(q.x, q.z); put(t.p, q); }
  for (let t = 0; t < WAKES_MS; t += TICK_MS) { for (const o of people) put(o.p, at(o.way, o.way.from)); tick(); }
  for (const t of people) for (const e of near(t.p.move)) e.threat.entries.delete(t.p.id);
  for (let gone = 0, n = 0; people.some((t) => t.way.from + gone < t.way.to); gone += (pace * TICK_MS) / 1000, n++) {
    for (const t of people) if (t.way.from + gone < t.way.to) put(t.p, at(t.way, t.way.from + gone));
    tick();
    if (n % 5) continue;
    for (const t of people) {
      if (t.way.from + gone >= t.way.to) continue;
      const q = t.p.move, all = near(q);
      if (n % 100 === 0) { t.p.level = levelAt(q.x, q.z); out.looks++; out.seen += all.filter((e) => e.state !== 'dead').length; }
      for (const e of all) if (e.threat.entries.has(t.p.id) && !t.been.has(e.id)) { t.been.add(e.id); out.assaults.push({ who: e.def.id, what: what(e), x: Math.round(e.move.x), z: Math.round(e.move.z), level: t.p.level, px: Math.round(q.x), pz: Math.round(q.z) }); }
    }
  }
  out.metres = ways.reduce((s, w) => s + w.to - w.from, 0);
  return out;
}
