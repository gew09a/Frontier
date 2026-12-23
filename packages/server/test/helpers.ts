import { SANDBOX, type EnemySpawn, type ZoneDef } from '@frontier/shared';
import { startServer, type RunningServer, type StartOptions } from '../src/server.ts';

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Big, flat, empty: distances measure speed and visibility, nothing else. */
export function flatZone(half = 300, spawns: EnemySpawn[] = []): ZoneDef {
  return {
    ...SANDBOX, closePacks: undefined, name: 'Flat', bounds: { minX: -half, maxX: half, minZ: -half, maxZ: half }, colliders: [], spawns,
    spawn: { x: 0, z: 0, yaw: 0 }, height: () => 0,
  };
}

export async function bootServer(opts: StartOptions = {}): Promise<RunningServer & { url: string; http: string }> {
  const server = await startServer({ ephemeral: true, production: false, seed: 42, log: () => {}, ...opts });
  return Object.assign(server, { url: `ws://127.0.0.1:${server.port}/ws`, http: `http://127.0.0.1:${server.port}` });
}
