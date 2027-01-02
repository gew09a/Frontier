import { pathToFileURL } from 'node:url';
import { CONTINENT, contSlope, depthAt, type ClassId } from '@frontier/shared';
import { DEEP, levelOf, powerOf, setDeep, type NodeId, type Pt } from '@frontier/shared/frontline';
import { requestState } from '../../packages/server/src/sim/ai/types.ts';
import { CROUCHED } from '../../packages/server/src/sim/ai/unseen.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { removeEntity } from '../../packages/server/src/sim/zone.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { coverHere } from '../../packages/server/src/world/frontline/deep/sneak.ts';
import { manOf } from '../../packages/server/src/world/frontline/line/traffic.ts';
import { warIn, type FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import { wallClock } from '../../packages/server/src/world/vale/night.ts';
import { createArena, type Arena } from './arena.ts';
import { dress } from './frontPower.ts';
import { spotsBehind } from './frontRunner.ts';

/**
 * Somebody goes past a small post of theirs behind the line: three men about a fire, who look where they look. Upright or crouched, by day or at night, through the
 * open or through what grows there, so many metres from the fire. How often he is noticed, and how near he was.
 *   WORLD=frontline npx tsx tests/bots/frontSneak.ts [times 12]        PAST=8,12,16,20 metres; EACH=1 every one; C=warrior; MORE=0 how much stronger they are than he
 */
/** Noon and midnight, by the clock on the wall. */
export const clockAt = (share: number): void => { const day = 48 * 60_000, at = Math.ceil(Date.now() / day) * day + share * day; wallClock.now = () => at; };
export interface Past { noticed: boolean; /** Metres to whoever was nearest, over the whole way, and when he was noticed. */ nearest: number; at: number; seen: number; cover: number; signs: number; seconds: number }
export interface How { low: boolean; night: boolean; past: number; /** The least, and the most there may grow on the way, 0 to 1. */ cover: readonly [number, number]; c?: ClassId; more?: number }
const far = (p: Pt, q: Pt): number => Math.hypot(p.x - q.x, p.z - q.z), HALF = 42;
/** A way past a spot, straight, so many metres from it, over ground one can go on. */
function wayPast(a: Arena, at: Pt, past: number, [least, most]: readonly [number, number]): { from: Pt; to: Pt; cover: number } | null {
  let best: { from: Pt; to: Pt; cover: number } | null = null;
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t), mid = { x: at.x + c * past, z: at.z - s * past }, p = (m: number): Pt => ({ x: mid.x + s * m, z: mid.z + c * m }), pts = Array.from({ length: 29 }, (_, i) => p(-HALF + i * 3));
    if (pts.some((q) => contSlope(q.x, q.z, 4) > 0.45 || depthAt(q.x, q.z) > 0.3)) continue;
    // Of the way only the part counts on which somebody could see him.
    const near = pts.filter((q) => far(q, at) < 26); let sum = 0; for (const q of near) { a.zone.tick++; coverHere(a.zone, q.x, q.z); a.zone.tick++; sum += coverHere(a.zone, q.x, q.z); } const cover = sum / near.length;
    if (cover >= least && cover <= most && (!best || Math.abs(cover - (least + most) / 2) < Math.abs(best.cover - (least + most) / 2))) best = { from: p(-HALF), to: p(HALF), cover };
  }
  return best;
}
export function goesPast(n: number, o: How): Past | null {
  const a = createArena(CONTINENT, n, { start: 'continent' }), { zone } = a; setDeep(true); clockAt(o.night ? 0 : 0.5); const f = warIn(zone)!;
  for (const at of spotsBehind(f, 6, n)) { const way = wayPast(a, at, o.past, o.cover); if (way) return walk(a, f, n, o, at, at.of, way); }
  return null;
}
function walk(a: Arena, f: FrontWar, n: number, o: How, at: Pt, of: NodeId, way: { from: Pt; to: Pt; cover: number }): Past {
  const { zone } = a, s = a.join(o.c ?? (['ranger', 'mage', 'warrior'] as const)[n % 3]!), guards = new Set<number>(); dress(s, { power: Math.max(100, Math.min(170, powerOf(levelOf(f.plan, of, 1, 'scout')) - (o.more ?? 0))), rank: 6 }, n);
  teleportPlayer(zone, s.p, way.from.x, way.from.z, Math.atan2(way.to.x - way.from.x, way.to.z - way.from.z)); const calm = (): void => { s.p.hp = s.p.stats.maxHp; for (const e of [...zone.enemies.values()]) if (far(e.move, at) < 170 && !guards.has(e.id)) removeEntity(zone, e.id); };
  a.run(4500, calm);
  const kinds = ['front:spear', 'front:slinger', 'front:axe'] as const, men: EnemyEntity[] = kinds.map((k, i) => { const t = i * 2.1 + n, e = manOf(f, of, k, 1, at.x + Math.cos(t) * 2.4, at.z + Math.sin(t) * 2.4, t + Math.PI / 2, { party: 'test/watch', camp: 77 }); e.roam = 1.5; guards.add(e.id); requestState(e, 'idle'); return e; });
  a.run(1500, calm); if (o.low) { s.do({ t: 'front', do: 'crouch', on: true }); a.run(200, calm); }
  const out: Past = { noticed: false, nearest: Infinity, at: 0, seen: 0, cover: way.cover, signs: 0, seconds: 0 }, t0 = a.now, signs = (): number => s.messages.filter((m) => m.t === 'sneak').length;
  a.run(60_000, () => {
    calm(); const near = Math.min(...men.map((e) => far(e.move, s.p.move))); out.nearest = Math.min(out.nearest, near); out.seen = Math.max(out.seen, CROUCHED.get(s.p)?.seen ?? 0);
    if (men.some((e) => e.threat.entries.size > 0)) { out.noticed = true; out.at = near; out.seconds = (a.now - t0) / 1000; return true; }
    return s.walkTo(way.to.x, way.to.z) < 1.5;
  });
  out.signs = signs(); return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  installRealLand(); const times = Number(process.argv[2] ?? 12), mean = (l: readonly number[]): string => (l.length ? (l.reduce((x, y) => x + y, 0) / l.length).toFixed(1) : '-'), more = Number(process.env.MORE ?? 0);
  const KINDS: readonly (readonly [string, Omit<How, 'past'>])[] = [['upright, day', { low: false, night: false, cover: [0, 1] }], ['crouched, day, open', { low: true, night: false, cover: [0, 0.25] }], ['crouched, day, cover', { low: true, night: false, cover: [0.4, 1] }], ['crouched, night, open', { low: true, night: true, cover: [0, 0.25] }], ['crouched, night, cover', { low: true, night: true, cover: [0.4, 1] }]];
  console.log(`sight crouched ${DEEP.sneak.crouched}, covered ${DEEP.sneak.covered}, night ${DEEP.sneak.night}`);
  for (const [name, how] of KINDS) for (const past of (process.env.PAST ?? '8,12,16').split(',').map(Number)) {
    const all: Past[] = []; for (let n = 1; n <= times * 3 && all.length < times; n++) { const r = goesPast(n, { ...how, past, more, ...(process.env.C ? { c: process.env.C as ClassId } : {}) }); if (r) { all.push(r); if (process.env.EACH) console.log('   ', JSON.stringify(r)); } }
    const seen = all.filter((r) => r.noticed); console.log(`${name.padEnd(24)} ${String(past).padStart(2)} m off: noticed ${seen.length} of ${all.length}, at ${mean(seen.map((r) => r.at))} m; cover ${mean(all.map((r) => r.cover * 100))} %; nearest ${mean(all.map((r) => r.nearest))} m`);
  }
  process.exit(0);
}
