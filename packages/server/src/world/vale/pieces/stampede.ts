import { AREAS, BOAR_TRACK, ENEMIES, valeWork } from '@frontier/shared';
import { requestState } from '../../../sim/ai/types.ts';
import { applyAura } from '../../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import { addThreatTo } from '../../../sim/combat/threat.ts';
import { createEnemy, type EnemyEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { calls, castOf, next, type Piece, type Run } from '../pieces.ts';

/**
 * Sowhollow comes up the track. A dozen boars at full gallop, through the wheat and through the yard; one blow of
 * any kind turns a boar round. Behind them comes Agnes, who does not turn round for anybody.
 */
type P = { x: number; z: number };
const { x: X, z: Z } = AREAS.goldmeadow;
/** From the hollow along the track, between the house and the barn, and away up the road. */
const WAY: readonly P[] = BOAR_TRACK.map(([x, z]) => ({ x, z }));
/** Past this corner the yard is behind them. */
const THROUGH = 7;
const HERDS = 3, HERD = 4, EVERY_MS = 6000, HEAD_START_MS = 5500;
const GALLOP = 7.4, HOME = 9, SPREAD_M = 2.1, TRAMPLES_M = 1.5;
const MOST_MS = 150_000;
/** So many turned round, and the wheat is standing: more of them the more people there are to do it. */
const enough = (run: Run): number => Math.min(10, 1 + run.crew.size);

function send(zone: Zone, run: Run, id: 'boar' | 'old_sow', k: number, level: number): EnemyEntity {
  const from = WAY[0]!, aside = (k - (HERD - 1) / 2) * SPREAD_M, e = createEnemy(zone.nextId(), ENEMIES[id], level, from.x + aside * 0.7, from.z + aside * 0.7 + (k % 2) * 2.5, 2.2, 0, null, zone.collision);
  e.mild = true;
  e.march = { path: WAY, next: 1, aside, arrived: false, siege: null, patrol: false, run: GALLOP * (0.94 + zone.rng() * 0.12), gate: 0, yard: null, prowlAt: 0 };
  requestState(e, 'march');
  addEntity(zone, e);
  run.cast.add(e.id);
  run.part.set(e.id, 'runs');
  return e;
}

/** Agnes stands and looks round her for so long. Then she picks somebody. */
const LOOKS_MS = 7000, SEES_M = 75;
/** When nobody wants anything from her she goes home again, and the board with her: it stood there for a minute and a half, over somebody who was picking up seed. */
const BORED_MS = 22_000, LEAVES_MS = 7000;
const stands = new WeakMap<Run, number>();
/** Whoever has laid a hand on one of hers. Nobody else has anything to fear from her. */
const bold = new WeakMap<Run, Set<number>>();
/** Whoever is out on the track when she gets to the yard does not have to guess where she is: she comes. */
function picks(zone: Zone, run: Run, sow: EnemyEntity): void {
  const far = (p: P): number => Math.hypot(p.x - sow.move.x, p.z - sow.move.z);
  const who = [...(bold.get(run) ?? [])].map((id) => zone.players.get(id)).filter((p) => p && p.state !== 'dead' && far(p.move) < SEES_M).sort((a, b) => far(a!.move) - far(b!.move))[0];
  if (!who) return;
  // She is not tied to the yard. She would come to the next village.
  sow.home.x = who.move.x; sow.home.z = who.move.z;
  addThreatTo(zone, sow, who.id, 1);
  run.text = 'Agnes has made up her mind. It is you';
}

/** Back where it came from, squealing. */
function turn(zone: Zone, run: Run, e: EnemyEntity): void {
  const by = bold.get(run) ?? new Set<number>(); for (const id of e.threat.entries.keys()) by.add(id); bold.set(run, by);
  const done = e.march!.next, back = [{ x: e.move.x, z: e.move.z }, ...WAY.slice(0, Math.max(1, done)).reverse()];
  run.part.set(e.id, 'home');
  e.march = { ...e.march!, path: back, next: 1, arrived: false, run: HOME };
}
function calm(e: EnemyEntity): void {
  if (e.threat.entries.size === 0 && e.ai.state === 'march') return;
  e.threat.entries.clear(); e.target = null; e.casting = null; e.state = 'idle';
  if (e.ai.state !== 'march') requestState(e, 'march');
}

/** All of the track is part of it: some will want to meet them half-way. */
export const STAMPEDE: Piece = {
  id: 'piece:stampede', title: 'Out of Sowhollow', at: { x: X - 30, z: Z + 32 }, r: 88, stand: { x: X + 3, z: Z + 10 }, everyMs: 12 * 60_000,
  meant: (p) => p.tales.done.includes('tale:boars'),
  begin(zone, run) { run.text = 'The ground is shaking'; calls(zone, 'odo', 'No. That\'s not quiet. That\'s all of them.'); },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = castOf(zone, run);
    for (const e of all) {
      const what = run.part.get(e.id);
      e.awakeUntil = zone.now + 5000;
      if (e.state === 'dead') { if (what === 'runs') { run.part.set(e.id, 'home'); run.done++; } continue; }
      if (what === 'runs') {
        if (e.hp < e.stats.maxHp || e.threat.entries.size > 0) { turn(zone, run, e); run.done++; }
        else if (e.march!.next >= THROUGH) run.part.set(e.id, 'gone');
        else for (const id of run.crew) {
          const p = zone.players.get(id);
          if (p && p.state !== 'dead' && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < TRAMPLES_M && run.part.get(-id) !== String(e.id)) { run.part.set(-id, String(e.id)); applyAura(zone, p, 'brute_daze', snapshotAttacker(e), zone.now); }
        }
      }
      if (run.part.get(e.id) === 'home' || run.part.get(e.id) === 'gone') { if (e.march!.arrived) { run.cast.delete(e.id); removeEntity(zone, e.id); } else calm(e); }
    }
    const running = all.some((e) => e.state !== 'dead' && run.part.get(e.id) === 'runs');
    if (run.step === 0 && age > 2200) { calls(zone, 'marta', 'Get in front of them! Hit one and it turns!'); next(zone, run, 'Get to the track'); }
    // Herd after herd.
    else if (run.step >= 1 && run.step <= HERDS && age > (run.step === 1 ? HEAD_START_MS - 2200 : EVERY_MS)) {
      for (let k = 0; k < HERD; k++) send(zone, run, 'boar', k, 1);
      run.of = HERDS * HERD;
      next(zone, run, 'One blow turns a boar round');
    } else if (run.step === HERDS + 1 && age > 5000) { const sow = send(zone, run, 'old_sow', 1, 2); run.part.set(sow.id, 'agnes'); next(zone, run); }
    // Agnes stops in the yard, or wherever somebody stops her.
    else if (run.step === HERDS + 2) {
      const sow = all.find((e) => run.part.get(e.id) === 'agnes');
      if (!sow || sow.state === 'dead') return run.done >= enough(run) ? 'good' : 'bad';
      if (sow.march && (sow.march.next >= 5 || sow.threat.entries.size > 0)) { sow.march = null; sow.mild = false; sow.home.x = sow.move.x; sow.home.z = sow.move.z; if (sow.threat.entries.size === 0) requestState(sow, 'idle'); calls(zone, 'odo', 'That\'s Agnes! My father\'s sow! Mind her head!'); }
      run.aim = { x: sow.move.x, z: sow.move.z };
      if (!running && sow.threat.entries.size === 0) run.text = sow.march ? 'And behind them comes Agnes' : 'Agnes is in the yard';
      if (!sow.march) { const since = stands.get(run) ?? zone.now; stands.set(run, since); if (sow.threat.entries.size > 0) stands.set(run, zone.now); else if (zone.now - since > LOOKS_MS) picks(zone, run, sow); }
      if (!sow.march && sow.threat.entries.size === 0 && zone.now - (stands.get(run) ?? zone.now) > BORED_MS) {
        sow.mild = true; sow.march = { path: [{ x: sow.move.x, z: sow.move.z }, ...WAY.slice(0, 5).reverse()], next: 1, aside: 0, arrived: false, siege: null, patrol: false, run: HOME, gate: 0, yard: null, prowlAt: 0 };
        requestState(sow, 'march'); run.aim = null; next(zone, run, 'Agnes has seen enough. She is going home');
      }
    } else if (run.step === HERDS + 3) {
      // Somebody has gone after her all the same: then it is not over.
      const sow = all.find((e) => run.part.get(e.id) === 'agnes'), on = !!sow && sow.state !== 'dead' && sow.threat.entries.size > 0;
      if (!on && (age > LEAVES_MS || !sow || sow.state === 'dead')) return run.done >= enough(run) ? 'good' : 'bad';
    }
    return zone.now - run.began > MOST_MS ? 'bad' : null;
  },
  end: { good: 'The wheat is still standing.', bad: 'Half the wheat is flat. The other half is not.' },
  pay: (p, how) => ({ xp: Math.round(valeWork(Math.min(p.level, 4)) * (how === 'good' ? 0.8 : 0.5) / 5) * 5, coins: how === 'good' ? 40 : 20, goods: { stew: how === 'good' ? 3 : 1 } }),
};
