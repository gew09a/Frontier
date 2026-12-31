import { pathToFileURL } from 'node:url';
import { CLASS_IDS, CONTINENT } from '@frontier/shared';
import { DEEP, menAt, nodeOf, setDeep, type AnswerKind } from '@frontier/shared/frontline';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { raise } from '../../packages/server/src/world/frontline/deep/alarm.ts';
import { postsNear } from '../../packages/server/src/world/frontline/deep/front.ts';
import { huntAt } from '../../packages/server/src/world/frontline/deep/hunts.ts';
import { deepIn } from '../../packages/server/src/world/frontline/deep/state.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { createArena } from './arena.ts';
import { spotsBehind } from './frontRunner.ts';

/**
 * An alarm behind their line with so many of us seen: who comes, from where, when they are there, who is missing at home meanwhile, and whether they are back in the end.
 *   WORLD=frontline npx tsx tests/bots/frontAnswer.ts [spots 4] [people 1,5,10,20]      STAY=1 one of us, whom nothing can hurt, stands there and waits
 */
export interface Came { kind: AnswerKind | null; men: number; from: string[]; thereS: number; weaker: number; backS: number; left: number; fought: number }
export function answered(n: number, people: number, stays: boolean, minutes = 30): Came {
  const a = createArena(CONTINENT, n, { start: 'continent' }), { zone } = a; setDeep(true); const f = warIn(zone)!, d = deepIn(zone), at = spotsBehind(f, 1, n)[0]!, s = a.join(CLASS_IDS[n % 3]!); if (stays) teleportPlayer(zone, s.p, at.x, at.z, 0); s.p.god = true; a.run(1500);
  const to = postsNear(f, at.x, at.z, 5000)[0]!, whole = f.war.nodes, was = Object.fromEntries(Object.keys(whole).map((id) => [id, menAt(f.war, id as never)])), t0 = a.now;
  raise(f, d, { n: ++d.count, to, way: [], order: null, id: null, at: 0, movedAt: a.now, who: { enemy: 'front:spear', of: to.place, tier: 0, hp: 1 }, saw: new Set([s.p.id]), where: at, since: a.now, tries: 0, search: null }, people);
  const h = d.hunts.filter((q) => q.alarm === d.count - d.hunts.length || true), out: Came = { kind: h[0]?.kind ?? null, men: h.reduce((m, q) => m + q.set, 0), from: h.map((q) => `${nodeOf(f.plan, q.of).name} ${q.set} (${Math.round(q.long)} m)`), thereS: NaN, weaker: Math.max(0, ...h.map((q) => Math.round(100 * (1 - menAt(f.war, q.of) / was[q.of]!)))), backS: NaN, left: 0, fought: 0 };
  a.run(minutes * 60_000, () => {
    if (Number.isNaN(out.thereS) && d.hunts.some((q) => q.phase === 'search' || Math.hypot(huntAt(q).x - at.x, huntAt(q).z - at.z) < DEEP.answer.about)) out.thereS = (a.now - t0) / 1000;
    if (stays) { for (const e of zone.enemies.values()) if (e.threat.entries.has(s.p.id)) out.fought = Math.max(out.fought, [...zone.enemies.values()].filter((q) => q.threat.entries.size > 0 && q.state !== 'dead').length); if (a.now - t0 > 6 * 60_000) return true; }
    if (!d.hunts.length) { out.backS = (a.now - t0) / 1000; return true; } return false;
  });
  out.left = d.hunts.length; for (const q of zone.faults) console.log('fault', q.what, String((q.err as Error)?.stack).slice(0, 300)); return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  installRealLand(); const n = Number(process.argv[2] ?? 4), many = (process.argv[3] ?? '1,5,10,20').split(',').map(Number);
  for (const p of many) for (let i = 1; i <= n; i++) { const r = answered(i, p, process.env.STAY === '1'); console.log(`${String(p).padStart(2)} seen: ${r.kind ?? 'nobody comes'} of ${r.men}, ${r.from.join(' + ')}; there after ${r.thereS.toFixed(0)} s, that place ${r.weaker} % weaker, ${r.left ? `${r.left} still out` : `all home after ${(r.backS / 60).toFixed(1)} min`}${process.env.STAY ? `, at once on him ${r.fought}` : ''}`); }
  process.exit(0);
}
