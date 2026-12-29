import { CONTINENT, fullSet, mulberry32, type ClassId } from '@frontier/shared';
import { FRONT_PLAN, WILD_KINDS, WILD_POWER, everDid, isWild, kindsDid, powerAfter, powerOf, strengthFor, strengthOf, timesDid } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import { dressForTheWar } from '../../packages/server/src/world/frontline/gear/kit.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { wallClock } from '../../packages/server/src/world/vale/night.ts';
import { saveSelf } from './alone.ts';
import { createArena } from './arena.ts';
import { NEWCOMER } from './front.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { GOOD, INTERRUPT, answers, dodge, gap, mine, ready } from './rotations.ts';

/**
 * Somebody on his first evening goes out of the portal camp and hunts: crude things, four abilities, nobody with him. Whatever lives there and comes
 * nearest is next; he gets his breath back, and gets up again when he has fallen. Says how many beasts an hour that is, which is what the first
 * lessons are reckoned with (TAKES in shared/src/frontline/gear/did.ts), and how many of them would have been one of a swarm, that does not count.
 *   WORLD=frontline npx tsx tests/bots/frontHunt.ts [minutes 30] [classes warrior,mage,ranger] [seeds 1]      GOOD=1 somebody who can play; OUT=250 metres from the portal he keeps to
 *   KINDS=1 he goes for what he has not killed yet, wears more as the hours go by (shared/src/frontline/gear/reckon.ts) and goes as far out as that takes him: when he has had so many kinds
 */
const [minutes = '30', classes = 'warrior,mage,ranger', seeds = '1'] = process.argv.slice(2), KINDS = process.env.KINDS !== undefined, skill = process.env.GOOD ? GOOD : NEWCOMER, P = FRONT_PLAN.portal, SEAT = FRONT_PLAN.lands[0]!.nodes.find((n) => n.ring === 4)!;
installRealLand(); wallClock.now = () => 24 * 60_000;
const between = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
for (const c of classes.split(',') as ClassId[]) for (let seed = 1; seed <= Number(seeds); seed++) {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, s = a.join(c), { p } = s, from = a.now, range = c === 'warrior' ? 2.4 : 22;
  dressForTheWar(p); p.hp = p.stats.maxHp;
  let prey: EnemyEntity | null = null, since = 0, way: readonly { x: number; z: number }[] = [], step = 0, wayTo = { x: 0, z: 0 }, wayAt = -1e9, deaths = 0, deadAt = 0, fighting = 0, resting = 0, walking = 0, stood = { x: 0, z: 0, at: 0 }, tired = false, round = seed * 1.7;
  let OUT = Number(process.env.OUT ?? 260), worn = 100; const marks: string[] = [];
  /** What he wears after so long, and how far out the country is as strong as that. */
  const better = (): void => {
    const t = (a.now - from) / 3_600_000, power = Math.floor(powerAfter(t) / 5) * 5; if (power <= worn) return;
    worn = power; const k = strengthFor(power), lo = Math.floor(k), rng = mulberry32(seed * 100 + power), x = fullSet(c, lo, 'uncommon', mulberry32(seed), (q) => `${q}${seed}`, { role: 'damage' }), y = k > lo ? fullSet(c, lo + 1, 'uncommon', mulberry32(seed), (q) => `${q}${seed}`, { role: 'damage' }) : x;
    p.inv = { ...p.inv, gear: Object.fromEntries(Object.keys(x).map((q) => [q, rng() < k - lo ? y[q as keyof typeof y] : x[q as keyof typeof x]])) as never }; recalcStats(p);
    OUT = Math.max(260, ((power - 4 - WILD_POWER.first[0]) / (WILD_POWER.first[1] - WILD_POWER.first[0])) * between(P, SEAT)); shunned.clear();
  };
  const shunned = new Set<number>(), fell = new Map<string, number>();
  /** How far, and what he has had already is worth a longer walk around. */
  const dear = (e: EnemyEntity): number => between(e.move, p.move) + (KINDS && everDid(p.front!.did, 'beast', e.def.id) ? 1000 : 0);
  const go = (to: { x: number; z: number }): void => {
    if (between(wayTo, to) > 8 || a.now - wayAt > 5000) { const d = between(p.move, to), near = d > 40 ? { x: p.move.x + ((to.x - p.move.x) * 32) / d, z: p.move.z + ((to.z - p.move.z) * 32) / d } : to; way = searchWay(zone.collision, p.move, near).advance(3000) ?? []; step = 1; wayTo = { ...to }; wayAt = a.now; }
    while (step < way.length - 1 && between(p.move, way[step]!) < 1.2) step++;
    const q = way[step] ?? to; s.walkTo(q.x, q.z); s.input.yaw = Math.atan2(q.x - p.move.x, q.z - p.move.z);
    if (a.now - stood.at > 1500) { if (between(stood, p.move) < 0.5) { s.input.jump = true; wayAt = -1e9; if (prey) shunned.add(prey.id); prey = null; } stood = { x: p.move.x, z: p.move.z, at: a.now }; }
  };
  const seen = new Map<number, { way: string; level: number }>(), WAY = new Map(WILD_KINDS.map((k) => [k.enemy as string, k.way]));
  let had = 0;
  a.run(Number(minutes) * 60_000, () => {
    if (KINDS) { better(); const k = kindsDid(p.front!.did, 'beast'); if (k > had) { had = k; if (k % 5 === 0) marks.push(`${k} after ${((a.now - from) / 3_600_000).toFixed(1)} h`); } }
    for (const e of zone.enemies.values()) if (!seen.has(e.id)) seen.set(e.id, { way: WAY.get(e.def.id) ?? e.def.id, level: e.level });
    if (p.state === 'dead') { if (!deadAt) { deadAt = a.now; deaths++; prey = null; } else if (a.now - deadAt > 8000) { s.do({ t: 'respawn' } as never); deadAt = 0; } s.halt(); return false; }
    deadAt = 0;
    const on = [...zone.enemies.values()].filter((e) => e.state === 'combat' && e.hp > 0 && e.threat.target === p.id), near = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0 && e.state !== 'evade' && isWild(e.def.id) && !shunned.has(e.id) && between(e.move, P) < OUT + 90);
    const e = on.sort((x, y) => gap(s, x) - gap(s, y))[0] ?? null;
    if (!e && (tired ||= p.hp < p.stats.maxHp * 0.55 || p.self.res < p.self.mres * (c === 'mage' ? 0.35 : 0))) { if (p.hp > p.stats.maxHp * 0.9 && (c !== 'mage' || p.self.res > p.self.mres * 0.8)) tired = false; else { s.halt(); resting++; return false; } }
    if (!e && (!prey || prey.state === 'dead' || prey.hp <= 0 || a.now - since > 25_000)) { if (prey && prey.hp > 0 && prey.state !== 'dead') shunned.add(prey.id); prey = near.sort((x, y) => dear(x) - dear(y))[0] ?? null; if (KINDS && prey && everDid(p.front!.did, 'beast', prey.def.id)) prey = null; since = a.now; }
    const foe = e ?? prey;
    if (!foe) { round += KINDS ? 0.00025 : 0.0004; walking++; { const wide = KINDS ? OUT * (0.55 + 0.45 * Math.sin(round * 5)) : OUT, way = KINDS ? Math.atan2(SEAT.x - P.x, SEAT.z - P.z) + Math.sin(round) * 1.2 : round; go({ x: P.x + Math.sin(way) * wide, z: P.z + Math.cos(way) * wide }); } return false; }
    if (gap(s, foe) > range + (e ? 0 : 6)) { walking++; go(foe.move); return false; }
    fighting++; s.face(foe.id);
    if (dodge(a, s, skill)) return false;
    const k = foe.casting, stop = INTERRUPT[c]; if (k?.def.interruptible && a.now - k.start >= answers(skill, k.start) && mine(s, stop) && ready(a, s, stop)) { if (p.casting) s.do({ t: 'stopCast' }); s.cast(stop, foe.id); return false; }
    if (saveSelf(a, s, foe, on)) return false;
    if (gap(s, foe) > range && !p.casting) s.walkTo(foe.move.x, foe.move.z); else s.halt();
    playGreedy(a, s, foe, on.filter((o) => between(o.move, foe.move) < 5).length, EVERYDAY);
    return false;
  });
  let strong = 0; for (const ev of a.events('death')) if (ev.by === p.id) { const o = seen.get(ev.id); fell.set('all', (fell.get('all') ?? 0) + 1); if (o) { fell.set(o.way, (fell.get(o.way) ?? 0) + 1); if (o.level >= p.level) strong++; } }
  const h = (a.now - from) / 3_600_000, ticks = (h * 3_600_000) / 50, part = (n: number): string => `${Math.round((n / ticks) * 100)} %`, d = p.front!.did, n = timesDid(d, 'beast'), all = fell.get('all') ?? 0;
  console.log(`${c.padEnd(8)} seed ${seed}, power ${powerOf(strengthOf(p.inv.gear))}: ${n} beasts that count in ${(h * 60).toFixed(0)} min, ${Math.round(n / h)} an hour (${all} fell by his hand), ${deaths} deaths, ${kindsDid(d, 'beast')} kinds, ${kindsDid(d, 'old')} old ones, ${timesDid(d, 'vhar')} Vhar (by his own hand ${timesDid(d, 'hound')} dogs, ${timesDid(d, 'singer')} singers, ${timesDid(d, 'mailed')} in mail), ${timesDid(d, 'fought')} min in a fight with them; fighting ${part(fighting)}, walking ${part(walking)}, getting his breath back ${part(resting)}\n         an hour by way of living: ${[...fell].filter(([k]) => k !== 'all').sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${Math.round(v / h)}`).join(', ')}; as strong as he or stronger ${Math.round(strong / h)}${marks.length ? `\n         kinds: ${marks.join(', ')}` : ''}`);
}
process.exit(0);
