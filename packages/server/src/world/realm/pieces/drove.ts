import { ENEMIES, planOf, taleCoins, taleXp, type EnemyId, type PersonId } from '@frontier/shared';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity, type NpcEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { calls, castOf, extra, extrasOf, next, stepTo, type Piece, type Run } from '../../vale/pieces.ts';

/**
 * Rosamund Noakes had four dogs, and still whistles. The flock comes down off the walks by itself, with wolves in the grass behind it,
 * and everybody who is there is a dog: sheep go away from people, they like to be together, and they know the gate when they
 * are near it. The Gaffer counts them in, in the old words, one after the other.
 */
type P = { x: number; z: number };
const ROSAMUND = 'hollowdown:rosamund' as PersonId, GAFFER = 'hollowdown:noakes' as PersonId, WOLF = 'hollowdown:down_wolf' as EnemyId;
const FLOCK = 20, ENOUGH = 13, MOST_MS = 260_000;
/** Metres before the lower gate of High Fold, straight out of it: the place grows, and the flock comes down that much further out. */
const OUT_M = 81;
let fold: { gate: P; pen: P; start: P } | null = null;
function gates(): { gate: P; pen: P; start: P } {
  if (fold) return fold;
  // The lower gate is the one towards the valley, south and east of the green.
  const h = planOf('hollowdown')!.places.get('hollowdown:high_fold')!.hub!, q = h.square, g = [...h.gates].sort((a, b) => b.x + b.z - a.x - a.z)[0]!, dx = g.x - q.x, dz = g.z - q.z, d = Math.hypot(dx, dz) || 1, on = (k: number): P => ({ x: q.x + (dx / d) * k, z: q.z + (dz / d) * k });
  return fold = { gate: { x: g.x, z: g.z }, pen: on(d * 0.3), start: on(d + OUT_M) };
}
/** As they have been counted here since before there were numbers. After twenty one puts a stone in one's pocket and starts again. */
const COUNT = ['Yan.', 'Tan.', 'Tethera.', 'Methera.', 'Pip.', 'Sethera.', 'Lethera.', 'Hovera.', 'Dovera.', 'Dik.', 'Yan-a-dik.', 'Tan-a-dik.', 'Tethera-dik.', 'Methera-dik.', 'Bumfit.', 'Yan-a-bumfit.', 'Tan-a-bumfit.', 'Tethera-bumfit.', 'Methera-bumfit.', 'Jiggit!'] as const;
const BACK = 0.3, HILL = 76, SHY = 8.5, AFRAID = 11, CLOSE = 1.5, SEES = 13, KNOWS = 17, FASTEST = 4.3;

const out = (zone: Zone, run: Run): NpcEntity[] => extrasOf(zone, run, 'out');
const middle = (l: readonly NpcEntity[]): P => ({ x: l.reduce((n, e) => n + e.move.x, 0) / l.length, z: l.reduce((n, e) => n + e.move.z, 0) / l.length });
/** When the last one came in. Nobody waits for ever for a sheep that has made up its mind. */
const cameIn = new WeakMap<Run, number>(), PATIENCE_MS = 35_000;
const speeds = new WeakMap<Run, Map<number, { x: number; z: number; restless: number }>>();

/** What moves a sheep: whoever comes too near, a wolf before anything else, the others, and home when it is close. */
function drift(zone: Zone, run: Run, e: NpcEntity, flock: readonly NpcEntity[], people: readonly P[], wolves: readonly EnemyEntity[]): void {
  const all = speeds.get(run)!, v = all.get(e.id)!, { gate } = gates();
  let x = 0, z = 0, n = 0, cx = 0, cz = 0, fear = 0;
  const gx = gate.x - e.move.x, gz = gate.z - e.move.z, gd = Math.hypot(gx, gz) || 0.1;
  // They have just come down from there: whoever comes from the gate makes them step aside, and only a little back.
  const from = (p: P, r: number, k: number): void => {
    const dx = e.move.x - p.x, dz = e.move.z - p.z, d = Math.hypot(dx, dz) || 0.1; if (d >= r) return;
    const f = (1 - d / r) * k, back = Math.max(0, -(dx * gx + dz * gz) / (d * gd)) * (1 - BACK);
    x += (dx / d + (gx / gd) * back) * f; z += (dz / d + (gz / gd) * back) * f; fear += f;
  };
  for (const p of people) from(p, SHY, 6.5);
  for (const w of wolves) from(w.move, AFRAID, 8);
  for (const o of flock) { if (o === e) continue; const dx = o.move.x - e.move.x, dz = o.move.z - e.move.z, d = Math.hypot(dx, dz) || 0.1; if (d < CLOSE) { x -= (dx / d) * 1.6; z -= (dz / d) * 1.6; } if (d < SEES) { n++; cx += o.move.x; cz += o.move.z; const u = all.get(o.id); if (u) { x += u.x * 0.09; z += u.z * 0.09; } } }
  if (n > 0) { const dx = cx / n - e.move.x, dz = cz / n - e.move.z, d = Math.hypot(dx, dz); if (d > 3) { x += (dx / d) * 0.9; z += (dz / d) * 0.9; } }
  // Near the gate they know where they are. Before that only when they are on the move anyway.
  if (gd < KNOWS) { x += (gx / gd) * 2.2; z += (gz / gd) * 2.2; }
  // Alone they run for whichever other one is nearest.
  if (n === 0 && flock.length > 1) { const o = flock.reduce<NpcEntity | null>((b, o) => (o !== e && (!b || Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) < Math.hypot(b.move.x - e.move.x, b.move.z - e.move.z)) ? o : b), null)!, dx = o.move.x - e.move.x, dz = o.move.z - e.move.z, d = Math.hypot(dx, dz) || 1; x += (dx / d) * 2.4; z += (dz / d) * 2.4; }
  // Nobody wants to be the last one out there.
  if (flock.length <= 3 && run.done >= ENOUGH) { x += (gx / gd) * 1.8; z += (gz / gd) * 1.8; }
  // And nobody wants to go up that hill again.
  if (gd > HILL) { const k = Math.min(4, (gd - HILL) * 0.35); x += (gx / gd) * k; z += (gz / gd) * k; }
  const want = Math.hypot(x, z), pace = want < 0.75 && fear < 0.2 ? 0 : Math.min(FASTEST, want);
  v.x += ((want > 0 ? (x / want) * pace : 0) - v.x) * 0.22; v.z += ((want > 0 ? (z / want) * pace : 0) - v.z) * 0.22;
  const go = Math.hypot(v.x, v.z);
  if (go < 0.3) { e.spd = 0; return; }
  stepTo(zone, e, { x: e.move.x + (v.x / go) * 3, z: e.move.z + (v.z / go) * 3 }, go);
}

/** From the far side of the flock, where nobody is standing. */
function wolves(zone: Zone, run: Run, flock: readonly NpcEntity[], n: number): void {
  const m = middle(flock), { gate } = gates(), l = [...run.crew].map((id) => zone.players.get(id)?.level ?? 8), lv = Math.max(7, Math.min(10, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)))), base = Math.atan2(m.x - gate.x, m.z - gate.z);
  for (let k = 0; k < n; k++) {
    const a = base + (k - (n - 1) / 2) * 0.5 + (zone.rng() - 0.5) * 0.3, x = m.x + Math.sin(a) * 40, z = m.z + Math.cos(a) * 40, e = createEnemy(zone.nextId(), ENEMIES[WOLF], lv, x, z, a + Math.PI, 0, null, zone.collision);
    addEntity(zone, e); run.cast.add(e.id); run.part.set(e.id, 'hunts');
  }
}
function hunt(zone: Zone, run: Run, e: EnemyEntity, flock: readonly NpcEntity[]): void {
  e.awakeUntil = zone.now + 5000;
  if (e.threat.entries.size > 0) return;
  const what = run.part.get(e.id);
  if (what === 'fed') { if (e.march?.arrived || !e.march) { run.cast.delete(e.id); removeEntity(zone, e.id); } return; }
  const near = flock.reduce<{ o: NpcEntity; d: number } | null>((b, o) => { const d = Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z); return !b || d < b.d ? { o, d } : b; }, null), going = (to: P, run: number): void => { e.march = { path: [{ x: e.move.x, z: e.move.z }, to], next: 1, aside: 0, arrived: false, siege: null, patrol: false, run, gate: 0, yard: null, prowlAt: 0 }; if (e.ai.state !== 'march') requestState(e, 'march'); };
  if (!near) { run.part.set(e.id, 'fed'); going({ x: e.move.x + 40, z: e.move.z + 40 }, 5); return; }
  if (near.d < 1.7) {
    // It takes the one, and is content with it.
    run.cast.delete(near.o.id); removeEntity(zone, near.o.id); run.part.set(e.id, 'fed'); run.part.set(-2, String(Number(run.part.get(-2) ?? 0) + 1));
    const m = gates().gate, dx = e.move.x - m.x, dz = e.move.z - m.z, d = Math.hypot(dx, dz) || 1; going({ x: e.move.x + (dx / d) * 45, z: e.move.z + (dz / d) * 45 }, 4.6);
  } else if (!e.march || zone.tick % 20 === e.id % 20 || e.march.arrived) going({ x: near.o.move.x, z: near.o.move.z }, 4.9);
}

export const DROVE: Piece = {
  id: 'piece:drove', title: 'Four Dogs Short', get at() { const { gate, start } = gates(); return { x: (gate.x + start.x) / 2, z: (gate.z + start.z) / 2 }; }, r: 84, get stand() { const { gate } = gates(); return { x: gate.x + 7, z: gate.z + 9 }; }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 7 && p.level <= 20,
  begin(zone, run) {
    run.text = 'Somebody is whistling'; run.of = FLOCK; const map = new Map<number, { x: number; z: number; restless: number }>(); speeds.set(run, map); const { start } = gates();
    for (let i = 0; i < FLOCK; i++) { const a = i * 2.4, d = 1.3 * Math.sqrt(i + 0.5), e = extra(zone, run, 'sheep', '', start.x + Math.sin(a) * d, start.z + Math.cos(a) * d, a, 'out'); map.set(e.id, { x: 0, z: 0, restless: i }); }
    calls(zone, ROSAMUND, 'There they are! On their own! Go round behind them, somebody. Go ROUND.');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, flock = out(zone, run), wild = castOf(zone, run).filter((e) => e.state !== 'dead'), people = [...run.crew].map((id) => zone.players.get(id)).filter((p) => p && p.state !== 'dead').map((p) => p!.move), { gate, pen } = gates();
    for (const e of flock) {
      drift(zone, run, e, flock, people, wild);
      if (Math.hypot(e.move.x - gate.x, e.move.z - gate.z) < 4.6) { run.part.set(e.id, 'in'); calls(zone, GAFFER, COUNT[Math.min(COUNT.length - 1, run.done)]!); run.done++; cameIn.set(run, zone.now); }
    }
    // Inside they go to the well, and look at everybody.
    for (const [k, e] of extrasOf(zone, run, 'in').entries()) { const a = k * 2.4, d = 1.5 + 0.9 * Math.sqrt(k); if (stepTo(zone, e, { x: pen.x + Math.sin(a) * d, z: pen.z + Math.cos(a) * d }, 2.4)) e.spd = 0; }
    for (const e of wild) hunt(zone, run, e, flock);
    const lost = Number(run.part.get(-2) ?? 0);
    if (run.step === 0 && age > 4500) { calls(zone, ROSAMUND, 'They go away from you! So stand where they shouldn\'t go!'); next(zone, run, 'Drive the flock in at the lower gate'); }
    else if (run.step === 1 && age > 16_000 && flock.length > 0) { wolves(zone, run, flock, Math.min(4, 1 + run.crew.size)); calls(zone, ROSAMUND, 'Wolves! In the long grass! Behind them!'); next(zone, run, 'Keep the wolves off them'); }
    else if (run.step === 2 && age > 45_000 && flock.length > 3) { wolves(zone, run, flock, Math.min(5, 1 + run.crew.size)); next(zone, run, 'There are more of them'); }
    else if (run.step >= 2 && wild.length === 0 && age > 6000) run.text = 'Drive the flock in at the lower gate';
    if (flock.length === 0 && run.step < 5) { next(zone, run, lost > 0 ? `${run.done} in, and ${lost} for the wolves` : 'Jiggit. All of them'); run.step = 5; calls(zone, GAFFER, run.done >= FLOCK ? 'Jiggit! That\'s a stone in the pocket. I\'ve not had a stone in the pocket since spring.' : 'That\'ll do. I\'ve had worse counts with better dogs.'); return null; }
    if (run.step < 5 && run.done >= ENOUGH && zone.now - (cameIn.get(run) ?? zone.now) > PATIENCE_MS) { next(zone, run, `${run.done} in, and the rest know the way`); run.step = 5; calls(zone, GAFFER, 'Shut the gate! Whoever\'s out is out. She\'ll be at the door by breakfast, pretending it was her idea.'); }
    if (run.step === 5) return age > 5000 ? (run.done >= ENOUGH ? 'good' : 'bad') : null;
    return zone.now - run.began > MOST_MS ? (run.done >= ENOUGH ? 'good' : 'bad') : null;
  },
  end: { good: 'Rosamund looks at you for a while, and then she whistles, and you find that you have turned round.', bad: 'They have gone back up. They will be down again when nobody is looking.' },
  pay: (p, how) => ({ xp: taleXp(Math.min(p.level, 11), how === 'good' ? 0.9 : 0.35), coins: how === 'good' ? taleCoins(Math.min(p.level, 11), 0.7) : 20, ...(how === 'good' ? { goods: { stew: 2 } } : {}) }),
};
