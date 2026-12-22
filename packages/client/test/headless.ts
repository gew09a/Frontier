import { SANDBOX, type ClassId, type DevCommand } from '@frontier/shared';
import type { ClientEvent, ClientEventOf } from '../src/contracts.ts';
import { createCore, type GameCore } from '../src/game/core.ts';

/** Only what tests need; typed here because the client must not compile against server code. */
export interface TestServer { port: number; close(): Promise<void> }
interface ServerOptions { ephemeral: boolean; port: number; simLatencyMs: number; simJitterMs: number; seed: number; devCommands: boolean; log: (line: string) => void }

export async function startServer(simLatencyMs: number, simJitterMs = 0): Promise<TestServer> {
  const url = new URL('../../server/src/server.ts', import.meta.url).href;
  const mod = await import(/* @vite-ignore */ url) as { startServer(o: ServerOptions): Promise<TestServer> };
  return mod.startServer({ ephemeral: true, port: 0, simLatencyMs, simJitterMs, seed: 7, devCommands: true, log: () => {} });
}

const nap = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface Player {
  core: GameCore;
  /** Keys held down. */
  keys: { forward: number; right: number; mouselook: boolean };
  camera: { yaw: number };
  events: { at: number; ev: ClientEvent }[];
  count(e: ClientEvent['e']): number;
  of<E extends ClientEvent['e']>(e: E): ClientEventOf<E>[];
  /** Casting traffic with timestamps, to explain a failure. */
  wire: string[];
  /** Let the game run; `each` is called once per frame. */
  run(ms: number, each?: () => void): Promise<void>;
  until(what: string, cond: () => boolean, timeoutMs?: number, each?: () => void): Promise<void>;
  dev(cmd: DevCommand): void;
  close(): void;
}

/** The real client without a screen, against a real socket. `frameMs` sets the frame rate; default 60 fps. */
export async function join(server: TestServer, classId: ClassId, name = 'Tester', frameMs = 15): Promise<Player> {
  const keys = { forward: 0, right: 0, mouselook: false };
  const camera = { yaw: Math.PI };
  const events: Player['events'] = [];
  let refused = '';
  const core = createCore({
    url: `ws://127.0.0.1:${server.port}/ws`, zone: SANDBOX, camera,
    input: { get forward() { return keys.forward; }, get right() { return keys.right; }, get mouselook() { return keys.mouselook; }, turn: 0, freeLook: false, consumeTaps() {} },
    onWorld(_w, yaw) { camera.yaw = yaw; }, onRemove() {}, onStatus() {}, onRefused(m) { refused = m; }, onRetime() {},
  });
  const wire: string[] = [];
  const note = (line: string) => { wire.push(`${core.state.serverNow().toFixed(0)} ${line}`); };
  const { send } = core.session;
  core.session.send = (m) => { if (m.t === 'cast' || m.t === 'stopCast') note(`-> ${JSON.stringify(m)}`); send(m); };
  const answer = core.caster.onCastResult.bind(core.caster);
  core.caster.onCastResult = (req, ok, reason, queued) => { note(`<- result ${req} ${ok ? (queued ? 'queued' : 'ok') : reason}`); answer(req, ok, reason, queued); };
  core.bus.tap((ev) => { if (ev.e === 'local:cast' || ev.e === 'local:castEnd' || ev.e === 'local:rollback' || ev.e === 'local:castFail') note(`   ${JSON.stringify(ev)}`); });
  core.bus.tap((ev) => { events.push({ at: core.state.serverNow(), ev }); });
  core.session.join({ name, classId, scene: null });

  const frame = (each?: () => void) => { core.frame(performance.now()); each?.(); };
  const player: Player = {
    core, keys, camera, events, wire,
    count: (e) => events.filter((x) => x.ev.e === e).length,
    of: <E extends ClientEvent['e']>(e: E) => events.filter((x) => x.ev.e === e).map((x) => x.ev as ClientEventOf<E>),
    async run(ms, each) {
      const end = performance.now() + ms;
      while (performance.now() < end) { frame(each); await nap(frameMs); }
    },
    async until(what, cond, timeoutMs = 5000, each) {
      const end = performance.now() + timeoutMs;
      while (!cond()) {
        if (refused) throw new Error(`refused: ${refused}`);
        if (performance.now() > end) throw new Error(`timed out waiting for ${what}`);
        frame(each);
        await nap(frameMs);
      }
    },
    dev(cmd) { core.intents.dev(cmd); },
    close() { core.session.leave(); },
  };
  await player.until('the world', () => core.state.me !== null && core.state.entities.size > 1);
  // Clock and trip estimates settle within the first burst of pings.
  await player.run(900);
  return player;
}
