import { DUNGEONS, collisionForZone, gateColliderOf, fitLifts, isDungeon, onRide, playedOf, rideOf, rideOver, turningFloor, type Collider, type DungeonId, type LiftState, type MutableCollisionWorld, type WireDungeon, type ZoneDef } from '@frontier/shared';

/**
 * The same doors as on the server. The building never changes; which of its gates are shut comes with
 * every 'dungeon' message, before the positions of that tick.
 */
export interface DungeonCollision {
  readonly world: MutableCollisionWorld;
  /** True when a door has moved. */
  apply(state: WireDungeon): boolean;
}

export function createDungeonCollision(zone: ZoneDef, now: () => number = () => 0, self: () => number | null = () => null): DungeonCollision {
  if (!isDungeon(zone.id)) throw new Error(`${zone.id} is no dungeon`);
  const id: DungeonId = zone.id, def = DUNGEONS[id], world = collisionForZone(zone), shut = new Set<string>();
  const set = (want: ReadonlySet<string>): boolean => {
    const gone: Collider[] = [], fresh: Collider[] = [];
    // In the order they are written, as the server does it, so that both resolve a corner alike.
    for (const g of def.gates) {
      if (want.has(g.id) === shut.has(g.id)) continue;
      if (want.has(g.id)) { shut.add(g.id); fresh.push(gateColliderOf(id, g.id)); } else { shut.delete(g.id); gone.push(gateColliderOf(id, g.id)); }
    }
    if (gone.length + fresh.length === 0) return false;
    world.swap(gone, fresh);
    return true;
  };
  let turning: WireDungeon['turning'], riders: WireDungeon['riders'], lifts: LiftState = {};
  fitLifts(world, def, () => lifts, now);
  const played = playedOf(def), at = { x: 0, y: 0, z: 0, yaw: 0 };
  if (def.fixtures.some((f) => f.rides)) world.carried = () => { const w = riders?.[self() ?? -1], r = w && rideOf(played, w.fixture); return w && r && !rideOver(r, w, now()) ? onRide(r, w, now(), at) : null; };
  if (def.turns?.length) world.turns = turningFloor(def, () => turning, now);
  // As it stands before anybody has touched anything.
  set(new Set(def.gates.filter((g) => !g.open).map((g) => g.id)));
  return { world, apply: (state) => { ({ turning, riders } = state); lifts = state; return set(new Set(def.gates.filter((g) => !state.open.includes(g.id)).map((g) => g.id))); } };
}
