import { NODE_IDS, nodeAt, tierCap } from '@frontier/shared';
import type { LoopStats } from '../sim/loop.ts';
import type { World } from '../sim/world.ts';
import { advanceDays, setClock, settle } from '../world/living.ts';
import { declareSiege, endSiege, setSiege } from '../world/siege.ts';
import { siegeById } from '../world/siegeState.ts';
import { siegeOverview } from '../world/siegeWire.ts';
import type { WorldControl } from './api.ts';

const HOUR_MS = 3_600_000;

export interface ControlOptions {
  world: World;
  /** Real ms per game day as configured. */
  dayMs: number;
  health(): { ok: boolean; db: boolean | null; unsaved: number; tickMs: LoopStats; interval: LoopStats; uptime: number };
}

/** The administrator's hands: the same functions the dev commands and, later, the dungeon master use. */
export function createWorldControl({ world, dayMs, health }: ControlOptions): WorldControl | null {
  const w = world.living;
  if (!w) return null;
  const clock = (): object => ({ day: w.day, daysPerHour: HOUR_MS / w.dayMs, configuredDaysPerHour: HOUR_MS / dayMs, dayMs: w.dayMs, clockMs: w.clockMs });
  /** What was built in the world has to follow at once, so that the answer already describes the result. */
  const settled = <T>(result: T): T => { settle(w); return result; };

  return {
    clock,
    overview() {
      const players = [...world.zones.values()].flatMap((zone) => [...zone.players.values()]);
      return {
        clock: clock(),
        nodes: NODE_IDS.map((id) => { const { cap, by } = tierCap(w.states, id); return { ...w.states[id], cap, capBy: by }; }),
        ...siegeOverview(w),
        players: {
          online: players.length,
          list: players.map((p) => ({ name: p.name, classId: p.classId, level: p.level, zone: p.zoneId, node: p.zoneId === 'frontier' ? nodeAt(p.move.x, p.move.z) : null })),
        },
        health: health(),
      };
    },
    siege: (id) => siegeById(w, id)?.record ?? null,
    declare: (node, intensity) => settled(declareSiege(w, node, intensity, 'admin')),
    set: (id, change) => settled(setSiege(w, id, change)),
    end: (id, outcome) => settled(endSiege(w, id, outcome)),
    setScale(perHour) { setClock(w, perHour === null ? null : HOUR_MS / perHour); return { ok: true }; },
    advanceDays(days) { advanceDays(w, days); return { ok: true }; },
  };
}
