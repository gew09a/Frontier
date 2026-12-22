import { NODE_IDS, nodeAt, type WireModifier } from '@frontier/shared';
import type { LoopStats } from '../sim/loop.ts';
import type { World } from '../sim/world.ts';
import { advanceDays, setClock, settle, wireNode } from '../world/living.ts';
import { declareSiege, endSiege, setSiege } from '../world/siege.ts';
import { siegeById } from '../world/siegeState.ts';
import { wireSiege } from '../world/siegeWire.ts';
import type { WorldControl } from './api.ts';

const HOUR_MS = 3_600_000;

export interface ControlOptions {
  world: World;
  /** Real ms per game day as configured. */
  dayMs: number;
  health(): { db: boolean | null; tickMs: LoopStats };
}
/** The world keeps more kinds than clients have a picture for. */
const SHOWN: ReadonlySet<string> = new Set<WireModifier['kind']>(['counter_offensive', 'affix', 'loot']);

/** The administrator's hands: the same functions the dev commands use. */
export function createWorldControl({ world, dayMs, health }: ControlOptions): WorldControl | null {
  const w = world.living;
  if (!w) return null;
  const clock = (): object => ({ day: w.day, daysPerHour: HOUR_MS / w.dayMs, configuredDaysPerHour: HOUR_MS / dayMs, dayMs: w.dayMs, clockMs: w.clockMs });
  /** What was built in the world has to follow at once, so that the answer already describes the result. */
  const settled = <T>(result: T): T => { settle(w); return result; };

  return {
    clock,
    overview() {
      const players = [...world.zones.values()].flatMap((zone) => [...zone.players.values()]), { db, tickMs } = health();
      return {
        serverTime: new Date().toISOString(), day: w.day, daysPerRealHour: HOUR_MS / w.dayMs,
        online: players.map((p) => ({ id: p.id, name: p.name, classId: p.classId, level: p.level, node: p.zoneId === 'frontier' ? nodeAt(p.move.x, p.move.z) : null })),
        tick: { mean: tickMs.mean, p95: tickMs.p95 }, nodes: NODE_IDS.map((id) => wireNode(w, id)), sieges: w.war.sieges.map((s) => wireSiege(w, s)),
        modifiers: w.war.modifiers.filter((m) => SHOWN.has(m.kind)).map((m) => ({ id: m.id, node: m.node, kind: m.kind as WireModifier['kind'], label: m.payload.label, untilDay: m.untilDay })),
        db: db === true,
      };
    },
    siege: (id) => siegeById(w, id)?.record ?? null,
    declare: (node, intensity) => settled(declareSiege(w, node, intensity, 'admin')),
    set: (id, change) => settled(setSiege(w, id, change)),
    end: (id, outcome) => settled(endSiege(w, id, outcome)),
    setScale(perHour) { setClock(w, perHour === null ? null : HOUR_MS / perHour); return { ok: true }; },
    advanceDays(days) { advanceDays(w, days); return { ok: true }; },
    saveNext() { w.saveSoon = true; },
  };
}
