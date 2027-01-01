import { ENEMIES, addThreat, type EnemyId, type ProvingFoe } from '@frontier/shared';
import { BOSS_SPOT, bossOf, foeBlows, foeLevel, foeStats, growsTo, modeOf, sizeFor, wavesOf, type FoeChoice, type ModeId } from '@frontier/shared/proving';
import { requestState, stopMoving } from '../../../sim/ai/types.ts';
import { removeAuras } from '../../../sim/combat/auras.ts';
import { stopCasting } from '../../../sim/combat/stopCasting.ts';
import { cancelTelegraphs } from '../../../sim/combat/telegraphs.ts';
import { addThreatTo, isEngaged } from '../../../sim/combat/threat.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { createDirector, type Director } from './director.ts';

/**
 * Whatever stands on the other side of the field: a boss and those he calls, or groups of enemies for one person, wave after wave. They are ordinary
 * enemies with ordinary heads; here it is said when they come, that they do not give up while somebody stands, and that they leave in peace whoever has lost.
 */
export interface Field {
  /** Who has to fall before the round is won. They stand there in peace until `begin`. */
  place(mode: ModeId, choice: FoeChoice): void;
  begin(): void;
  /** Once in every tick of a fight, before it is asked who still stands. */
  tick(standing: readonly PlayerEntity[]): void;
  /** It is over: nobody does anything any more. */
  rest(): void;
  /** And nobody is there. */
  clear(): void;
  readonly wave: { readonly n: number; readonly of: number } | null;
  /** Everybody who has been here in this fight, those who came later too. */
  readonly names: readonly ProvingFoe[];
}
interface Match { join(id: number): void; down(id: number): void }

/** If nobody goes to them they come, ms. */
const WAITS = { boss: 10_000, foes: 8_000 } as const;
/** Between two waves. */
const BREATH_MS = 3500, /** Whoever has done with one gets so much of his health back: otherwise the first scratch of all would decide the tenth. */ REST = 0.4;
/** Nobody gets out of here anyway, so nobody is ever too far from home. */
const LEASH_M = 1000;
/** One who is called stands for a good deal of work, and hits less hard than one who walks about alone: nobody is after him with the whole group. */
const HELPER = { health: 2.2, blows: 0.6 } as const, CALLED_M = 15;

export function createField(zone: Zone, match: Match): Field {
  let boss: EnemyEntity | null = null, director: Director | null = null, mode: ModeId = 'boss_5', choice: FoeChoice | null = null;
  let waves: readonly (readonly EnemyId[])[] = [], n = 0, pullAt = Infinity, up: EnemyEntity[] = [], helpers: EnemyEntity[] = [];
  const seen = new Map<number, string>();

  const put = (id: EnemyId, level: number, x: number, z: number, yaw: number, health = 1, blows = 1): EnemyEntity => {
    const def = { ...ENEMIES[id], leashRadius: LEASH_M, assistRadius: 0 }, e = createEnemy(zone.nextId(), def, level, x, z, yaw, 0, null, zone.collision), s = foeStats(def, level);
    e.stats = { ...s, maxHp: Math.round(s.maxHp * health), power: s.power * blows }; e.hp = e.stats.maxHp;
    e.friend = e.mild = true;
    addEntity(zone, e); seen.set(e.id, e.name);
    return e;
  };
  /** Side by side, and whoever shoots behind the others. */
  const line = (ids: readonly EnemyId[], c: FoeChoice): EnemyEntity[] => ids.map((id, i) => put(id, foeLevel(c.power), BOSS_SPOT.x + (i - (ids.length - 1) / 2) * 2.6, BOSS_SPOT.z + (ENEMIES[id].preferredRange > 6 ? -4 : 0), BOSS_SPOT.yaw, 1, foeBlows(c)));
  const wake = (e: EnemyEntity): void => { e.friend = e.mild = false; };
  const nearest = (e: EnemyEntity, all: readonly PlayerEntity[]): PlayerEntity | undefined => { let best: PlayerEntity | undefined, m = Infinity; for (const p of all) { const d = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z); if (d < m) { m = d; best = p; } } return best; };
  const pull = (e: EnemyEntity, standing: readonly PlayerEntity[]): void => { const p = nearest(e, standing); if (p) addThreatTo(zone, e, p.id, 1); };
  const alive = (e: EnemyEntity): boolean => e.state !== 'dead' && zone.enemies.has(e.id);

  /** They come from the rim, from all sides, and go for whoever is next to them. */
  const call = (count: number): void => {
    const who = bossOf(choice!.boss).helpers, level = foeLevel(choice!.power), from = zone.rng() * Math.PI * 2;
    for (let i = 0; i < count && boss; i++) {
      const a = from + (i * Math.PI * 2) / count, { minX, maxX, minZ, maxZ } = zone.def.bounds, in_ = (v: number, least: number, most: number): number => Math.max(least + 14, Math.min(most - 14, v));
      const e = put(who[i % who.length]!, level, in_(boss.move.x + Math.sin(a) * CALLED_M, minX, maxX), in_(boss.move.z + Math.cos(a) * CALLED_M, minZ, maxZ), a + Math.PI, HELPER.health, HELPER.blows);
      wake(e); helpers.push(e);
    }
  };

  const clear = (): void => { for (const id of [...zone.enemies.keys()]) removeEntity(zone, id); up = []; helpers = []; boss = null; director = null; waves = []; n = 0; pullAt = Infinity; seen.clear(); };
  return {
    get wave() { return waves.length > 1 ? { n: n + 1, of: waves.length } : null; },
    get names() { return [...seen].map(([id, name]) => ({ id, name })); },
    place(to, c) {
      clear(); mode = to; choice = c;
      const level = foeLevel(c.power);
      if (modeOf(to).against === 'boss') {
        const b = bossOf(c.boss), size = sizeFor(b, modeOf(to).people);
        boss = put(b.foe, level, BOSS_SPOT.x, BOSS_SPOT.z, BOSS_SPOT.yaw, size.health, size.blows * growsTo(b, c.power)); up = [boss];
      } else { waves = wavesOf(c); up = line(waves[0]!, c); }
      for (const e of up) match.join(e.id);
    },
    begin() { for (const e of up) wake(e); pullAt = zone.now + (boss ? WAITS.boss : WAITS.foes); },
    tick(standing) {
      const { now } = zone;
      helpers = helpers.filter(alive);
      // Whatever somebody of theirs has called belongs to the fight, but nobody has to wait for it.
      for (const e of zone.enemies.values()) if (!seen.has(e.id)) seen.set(e.id, e.name);
      const fallen = up.filter((e) => !alive(e));
      if (fallen.length === up.length && n + 1 < waves.length) { n++; up = line(waves[n]!, choice!); for (const e of up) match.join(e.id); pullAt = now + BREATH_MS; for (const e of up) e.mild = true; for (const p of standing) p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * REST); }
      else up = up.filter(alive);
      for (const e of fallen) match.down(e.id);
      const pulled = now >= pullAt || up.some(isEngaged);
      if (!pulled) return;
      pullAt = -Infinity;
      for (const e of zone.enemies.values()) {
        if (e.state === 'dead') continue;
        wake(e);
        if (!isEngaged(e)) pull(e, standing);
        // Whoever stands is somebody to go for, also when the last one they were angry with has fallen; and nobody gives up.
        for (const p of standing) if (!e.threat.entries.has(p.id)) addThreat(e.threat, p.id, 0.1);
        e.ai.usefulAt = e.ai.provokedAt = now;
      }
      if (boss && alive(boss)) (director ??= createDirector(zone, boss, bossOf(choice!.boss), mode, call)).tick(standing, helpers.length);
    },
    rest() {
      pullAt = Infinity;
      for (const e of zone.enemies.values()) {
        if (e.state === 'dead') continue;
        stopCasting(zone, e, 'cancelled'); cancelTelegraphs(zone, e.id, true); removeAuras(zone, e, (a) => !a.def.innate);
        e.friend = e.mild = true; e.target = null; e.threat.entries.clear(); e.threat.target = null;
        stopMoving(e.ai); e.home = { x: e.move.x, z: e.move.z }; e.state = 'idle'; requestState(e, 'idle');
      }
    },
    clear,
  };
}
