import { pathToFileURL } from 'node:url';
import { CONTINENT, contSlope, depthAt, mulberry32, type ClassId } from '@frontier/shared';
import { groundOf, idsOf, isTaken, levelOf, nodeOf, powerOf, roundsOf, setDeep, wayLengthOf, type NodeId, type Pt } from '@frontier/shared/frontline';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { requestState } from '../../packages/server/src/sim/ai/types.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { removeEntity } from '../../packages/server/src/sim/zone.ts';
import { atPlace, behind } from '../../packages/server/src/world/frontline/deep/front.ts';
import { deepIn } from '../../packages/server/src/world/frontline/deep/state.ts';
import { manOf } from '../../packages/server/src/world/frontline/line/traffic.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { warIn, type FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { firstFor } from './alone.ts';
import { PLAYERS } from './frontDeep.ts';
import { dress, strike } from './frontPower.ts';
import { gap, mine, ready } from './rotations.ts';

/**
 * Some of us behind their line are seen by a handful of theirs, one of these runs for help, and somebody of ours goes after him (`chase`), or all fight first and
 * look for him then (`fight`), or nobody cares (`stand`): how often the runner gets through, after how long, and how far that was.
 *   WORLD=frontline npx tsx tests/bots/frontRunner.ts [meetings 12] [what: chase,fight,stand]
 *   US=1,3,5 how many of us; THEM=3 of them in the squad; POWER=0 what we have more or less than they; WHO='very good'; C=warrior who it is that is alone
 */
export type Way = 'chase' | 'fight' | 'stand';
export interface Met { ran: boolean; got: 'through' | 'caught' | 'dead' | null; seconds: number; metres: number; far: number; place: string; died: number }
const CREW = { 1: ['ranger'], 2: ['warrior', 'ranger'], 3: ['warrior', 'mage', 'ranger'], 5: ['warrior', 'mage', 'ranger', 'mage', 'ranger'] } as const satisfies Record<number, readonly ClassId[]>;
const far = (p: Pt, q: Pt): number => Math.hypot(p.x - q.x, p.z - q.z);
/** Open ground behind the line, out of sight of whoever is about there anyway. */
export function spotsBehind(f: FrontWar, n: number, seed = 1): { x: number; z: number; of: NodeId }[] {
  const rng = mulberry32(seed * 977 + 5), out: { x: number; z: number; of: NodeId }[] = [], ids = idsOf(f.plan).filter((id) => nodeOf(f.plan, id).ring > 1), rounds = ids.flatMap((id) => roundsOf(f.plan, id)).filter((r) => r.kind === 'watch' || r.kind === 'gang');
  for (let k = 0; out.length < n && k < n * 400; k++) {
    const id = ids[Math.floor(rng() * ids.length)]!, d = nodeOf(f.plan, id), t = rng() * 6.28, m = d.r + 90 + rng() * 380, x = Math.round(d.x + Math.sin(t) * m), z = Math.round(d.z + Math.cos(t) * m);
    if (groundOf(f.plan, x, z) !== id || !behind(f, x, z) || atPlace(f, x, z) || isTaken(f.plan, x, z, 20) || contSlope(x, z, 4) > 0.3 || depthAt(x, z) > 0.1 || rounds.some((r) => far(r.path[0]!, { x, z }) < 110)) continue;
    out.push({ x, z, of: id });
  }
  return out;
}
/** So long it takes somebody to see what is going on, and to set out. */
const NOTICES_MS = 1500;
export function meeting(n: number, o: { way: Way; us: number; them: number; more: number; who: string; longest?: number }): Met {
  const a = createArena(CONTINENT, n, { start: 'continent' }), { zone } = a; setDeep(true);
  const f = warIn(zone)!, d = deepIn(zone), at = spotsBehind(f, 1, n)[0]!, power = powerOf(levelOf(f.plan, at.of, 1, 'scout')), skill = PLAYERS[o.who]!, crew = o.us === 1 && process.env.C ? [process.env.C as ClassId] : CREW[o.us as 1];
  const team = crew.map((c, i): SimPlayer => { const s = a.join(c); dress(s, { power: Math.max(100, Math.min(170, power + o.more)), rank: 6 }, n + i, i === 0 && o.us > 2 ? 'bulwark' : undefined); teleportPlayer(zone, s.p, at.x + 24 + i * 2, at.z + 8 + (i % 2) * 3, 0); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  const calm = (): void => { for (const s of team) s.p.hp = s.p.stats.maxHp; for (const e of [...zone.enemies.values()]) if (far(e.move, at) < 160 && !guards.has(e.id)) removeEntity(zone, e.id); }, guards = new Set<number>();
  a.run(3500, calm);
  const kinds = ['front:spear', 'front:slinger', 'front:axe', 'front:singer', 'front:spear'] as const; for (let i = 0; i < o.them; i++) { const e = manOf(f, at.of, kinds[i % kinds.length]!, 1, at.x + Math.cos(i * 2.1) * 2.2, at.z + Math.sin(i * 2.1) * 2.2, 0, { party: 'test/watch', camp: 77 }); e.roam = 0; guards.add(e.id); requestState(e, 'idle'); }
  const t0 = a.now; const out: Met = { ran: false, got: null, seconds: 0, metres: 0, far: 0, place: nodeOf(f.plan, at.of).name, died: 0 }; let ranAt = 0, runner: EnemyEntity | undefined, from: Pt = at;
  const up = (): SimPlayer[] => team.filter((s) => s.p.state !== 'dead'), foes = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && team.some((s) => e.threat.entries.has(s.p.id)));
  const after = (s: SimPlayer, e: EnemyEntity): void => {
    // What stops legs, by class; else at him until he turns round.
    s.face(e.id); const g = gap(s, e), melee = s.p.classId === 'warrior'; if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
    for (const id of melee ? ['rush', 'shield_bash', 'hook_and_haul'] : s.p.classId === 'mage' ? ['cold_needles', 'frost_nova', 'lull'] : ['pinning_shot', 'rattling_shot']) if (g < (id === 'frost_nova' ? 6 : melee && id !== 'rush' ? 3 : 22) && mine(s, id) && ready(a, s, id) && !s.p.queued && !s.p.casting) { s.cast(id, e.id); break; }
    if (g > 1.6) s.walkTo(e.move.x, e.move.z); else s.halt();
  };
  a.run((o.longest ?? 240) * 1000, () => {
    const run = d.runs[0], e = run?.id != null ? zone.enemies.get(run.id) : undefined, alive = up(), knows = out.ran && a.now - ranAt > NOTICES_MS;
    if (run && !out.ran) { out.ran = true; ranAt = a.now; from = run.way[0]!; out.far = wayLengthOf(run.way); } if (e) { runner = e; out.metres = Math.max(out.metres, far(e.move, from)); }
    if (out.ran && !run) { out.seconds = (a.now - ranAt) / 1000; out.got = d.alarms.length ? 'through' : runner?.state === 'dead' ? 'dead' : 'caught'; return true; }
    if (!alive.length) return !d.runs.length;
    const all = foes().filter((q) => !e || q !== e), chaser = o.way === 'chase' && e && knows ? [...alive].sort((x, y) => (x.p.classId === 'ranger' ? 0 : 1) - (y.p.classId === 'ranger' ? 0 : 1) || gap(x, e) - gap(y, e))[0] : undefined;
    for (const s of alive) {
      if (s === chaser && e) { after(s, e); continue; }
      const next = [...all].sort((x, y) => firstFor(x, s) - firstFor(y, s))[0];
      if (next && o.way !== 'stand') { strike(a, s, next, all, skill, o.us > 1); continue; }
      if (e && knows && o.way === 'fight') { after(s, e); continue; }
      const seen = [...guards].map((id) => zone.enemies.get(id)).find((q) => q && q.state !== 'dead'); if (!out.ran && !all.length && seen) s.walkTo(seen.move.x, seen.move.z); else s.halt();
    }
    return !out.ran && a.now - t0 > 12_000;
  });
  out.died = team.length - up().length; for (const q of zone.faults) console.log('fault', q.what, String((q.err as Error)?.stack).slice(0, 300)); return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  installRealLand(); const n = Number(process.argv[2] ?? 12), ways = (process.argv[3] ?? 'chase,fight,stand').split(',') as Way[], more = Number(process.env.POWER ?? 0), who = process.env.WHO ?? 'practised', mean = (l: readonly number[]): string => (l.length ? (l.reduce((x, y) => x + y, 0) / l.length).toFixed(0) : '-');
  for (const them of (process.env.THEM ?? '3').split(',').map(Number)) for (const us of (process.env.US ?? '1,3').split(',').map(Number)) for (const way of ways) {
    const all: Met[] = []; for (let i = 1; i <= n * 4 && all.filter((m) => m.ran).length < n; i++) all.push(meeting(i, { way, us, them, more, who }));
    const ran = all.filter((m) => m.ran), of = (g: Met['got']): Met[] => ran.filter((m) => m.got === g);
    console.log(`${us} of us, ${them} of them, ${way.padEnd(5)}: a runner in ${ran.length} of ${all.length}, his way ${mean(ran.map((m) => m.far))} m; through ${of('through').length} after ${mean(of('through').map((m) => m.seconds))} s; caught ${of('caught').length} after ${mean(of('caught').map((m) => m.seconds))} s and ${mean(of('caught').map((m) => m.metres))} m; killed running ${of('dead').length}; still at it ${of(null).length}; of us fell ${mean(all.map((m) => m.died * 100 / us))} %`);
    if (process.env.EACH) for (const m of all) console.log('   ', JSON.stringify(m));
  }
  process.exit(0);
}
