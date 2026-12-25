import { ENEMIES, TALES, isPast, taleCoins, taleXp, type EnemyId, type PersonId } from '@frontier/shared';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity, type NpcEntity } from '../../../sim/entities.ts';
import { addEntity, type Zone } from '../../../sim/zone.ts';
import { calls, castOf, extra, extrasOf, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { gateFrom, roadFrom, type P } from './road.ts';

/**
 * The Host is one short in the row, and he is coming up the road to Wethercross on one boot. It is the law that whoever
 * hears "Stop him!" has to run after him. It does not say how fast, or what happens to be standing in the way.
 */
const PENN = 'hollowdown:penn' as PersonId, LETTIE = 'hollowdown:lettie' as PersonId, LEVY = 'host:levy' as EnemyId, HOUND = 'host:hound' as EnemyId;
/** Metres from the square, towards High Fold: where he is nobody's business any more, and before that where two more wait for him, and where he comes round the bend. */
let gate: number | null = null;
const GATE = (): number => (gate ??= gateFrom('wethercross', 'high_fold')), BEND = (): number => GATE() + 74, FROM = (): number => GATE() + 146;
const at = (s: number): P => roadFrom('wethercross', 'high_fold', s);
const RUNS = 4.7, LIMPS = 2.2, WIND_M = 26, BREATH_MS = 2600, CHASE = 5.3, SEIZES_M = 1.5, KEEPS_MS = 15_000, MOST_MS = 200_000, START_BEHIND = 17;
interface Man { s: number; breathUntil: number; ran: number; heldMs: number }
const men = new WeakMap<Run, Man>();
const level = (zone: Zone, run: Run): number => { const l = [...run.crew].map((id) => zone.players.get(id)?.level ?? 9); return Math.max(7, Math.min(12, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)) - 1)); };
const more = (run: Run): number => Math.max(0, Math.min(4, Math.floor(run.crew.size / 2)));

function send(zone: Zone, run: Run, id: EnemyId, s: number, k: number): EnemyEntity {
  const p = at(s), aside = (k % 2 ? 1 : -1) * (0.9 + Math.floor(k / 2) * 0.8), e = createEnemy(zone.nextId(), ENEMIES[id], level(zone, run), p.x + aside, p.z + aside, 0, 0, null, zone.collision);
  // They see one man. Whoever does not touch them is a hedge.
  e.mild = true;
  addEntity(zone, e); run.cast.add(e.id); run.part.set(e.id, 'chases');
  return e;
}
/** After him, by the shortest way, until somebody gives them something else to think about. */
function chase(zone: Zone, run: Run, e: EnemyEntity, man: NpcEntity): void {
  e.awakeUntil = zone.now + 5000;
  if (e.threat.entries.size > 0) { if (run.part.get(e.id) === 'chases') { run.part.set(e.id, 'fights'); e.mild = false; e.march = null; } return; }
  if (run.part.get(e.id) === 'fights') { run.part.set(e.id, 'chases'); e.mild = true; }
  // Where they are now is where they belong: nobody calls them back to the bend.
  e.home.x = e.move.x; e.home.z = e.move.z;
  if (Math.hypot(man.move.x - e.move.x, man.move.z - e.move.z) < SEIZES_M) { e.march = null; return; }
  // Whoever marches is content two metres short of where he is going. So: a few steps past him.
  const dx = man.move.x - e.move.x, dz = man.move.z - e.move.z, d = Math.hypot(dx, dz) || 1;
  if (!e.march || e.march.arrived || zone.tick % 8 === 0) { e.march = { path: [{ x: e.move.x, z: e.move.z }, { x: man.move.x + (dx / d) * 4, z: man.move.z + (dz / d) * 4 }], next: 1, aside: 0, arrived: false, siege: null, patrol: false, run: CHASE, gate: 0, yard: null, prowlAt: 0 }; if (e.ai.state !== 'march') requestState(e, 'march'); }
}

export const HUE: Piece = {
  id: 'piece:hue', title: 'One Short', get at() { return at(BEND()); }, r: 92, get stand() { return at(GATE() + 52); }, everyMs: 12 * 60_000,
  // On the way back from High Fold, the first time one has been there, and ever after.
  meant: (p) => p.level >= 8 && p.level <= 22 && (isPast(TALES['tale:hollowdown:headcount']!, p.level, (a) => p.tales.done.includes(a)) || p.tales.done.includes('tale:hollowdown:to_the_fold') || p.tales.done.includes('tale:hollowdown:headcount')),
  begin(zone, run) {
    const p = at(FROM()), n = at(FROM() - 4); men.set(run, { s: FROM(), breathUntil: 0, ran: 0, heldMs: 0 });
    const man = extra(zone, run, 'folk_miner', 'A Man With One Boot', p.x, p.z, Math.atan2(n.x - p.x, n.z - p.z), 'runs');
    run.text = 'Somebody is running this way';
    send(zone, run, LEVY, FROM() + START_BEHIND, 0); send(zone, run, HOUND, FROM() + START_BEHIND + 3, 1);
    says(zone, man, 'DON\'T STOP! I\'M NOT STOPPING!');
  },
  tick(zone, run) {
    const m = men.get(run), man = extrasOf(zone, run)[0], foes = castOf(zone, run).filter((e) => e.state !== 'dead');
    if (!m || !man) return 'bad';
    run.aim = { x: man.move.x, z: man.move.z };
    for (const e of foes) chase(zone, run, e, man);
    const age = zone.now - run.stepAt, held = foes.filter((e) => run.part.get(e.id) === 'chases' && Math.hypot(e.move.x - man.move.x, e.move.z - man.move.z) < SEIZES_M + 0.4);
    if (run.step === 0 && age > 2600) { const e = foes[0]; if (e) says(zone, e, 'Stop him! In the name of the count! We\'re one SHORT!'); next(zone, run, 'Get between them and him'); run.of = 10; }
    if (run.step === 1 && m.s < BEND() + 34) {
      for (let k = 0; k < 2 + more(run); k++) send(zone, run, k % 3 === 2 ? HOUND : LEVY, BEND() - 26 - k * 2, k);
      calls(zone, PENN, 'There\'s more of them at the bend!'); next(zone, run, 'There are more of them at the bend');
    }
    if (run.step === 3) { man.spd = 0; return age > 4200 ? 'good' : null; }
    if (held.length > 0) {
      man.spd = 0; man.move.yaw = Math.atan2(held[0]!.move.x - man.move.x, held[0]!.move.z - man.move.z);
      if (m.heldMs === 0) says(zone, man, 'I\'ve only the ONE boot! What do you want with ONE BOOT?');
      m.heldMs += 100; run.text = 'They have him. Knock their hands away';
      if (m.heldMs > KEEPS_MS) { says(zone, held[0]!, 'That makes nineteen.'); return 'bad'; }
      return null;
    }
    if (m.heldMs > 0) { m.heldMs = Math.max(0, m.heldMs - 50); if (run.text.startsWith('They have')) run.text = 'He is off again'; }
    // As far as his breath goes, and then a little way like somebody with one boot.
    const tired = zone.now < m.breathUntil, pace = tired ? LIMPS : RUNS, to = at(m.s - 3);
    if (!tired && m.ran > WIND_M) { m.breathUntil = zone.now + BREATH_MS; m.ran = 0; }
    stepTo(zone, man, to, pace); if (Math.hypot(to.x - man.move.x, to.z - man.move.z) < 2.4) { m.s = Math.max(GATE(), m.s - 1); if (!tired) m.ran += 1; }
    run.done = Math.max(0, Math.min(10, Math.round((10 * (FROM() - m.s)) / (FROM() - GATE()))));
    if (m.s <= GATE()) { run.done = 10; next(zone, run, 'He is through'); run.step = 3; calls(zone, PENN, 'One man, out of breath. I\'ve seen nobody. Write that down, Lettie.'); calls(zone, LETTIE, 'N-O-B-O-D-Y!'); for (const e of foes) if (e.threat.entries.size === 0) { e.mild = true; e.march = null; } return null; }
    return zone.now - run.began > MOST_MS ? 'bad' : null;
  },
  end: { good: 'He is in somebody\'s hay loft, asleep. Nobody can say whose.', bad: 'They have their number again. One boot is still lying in the road.' },
  pay: (p, how) => ({ xp: taleXp(Math.min(p.level, 12), how === 'good' ? 0.85 : 0.3), coins: how === 'good' ? taleCoins(Math.min(p.level, 12), 0.6) : 0, ...(how === 'good' ? { goods: { stew: 1, potion: 1 } } : {}) }),
};
