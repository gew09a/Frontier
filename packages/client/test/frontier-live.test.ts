import { describe, expect, it } from 'vitest';
import { NODES, nodeLayout, roadExits, type NodeTier } from '@frontier/shared';
import { join, startServer, type Player } from './headless.ts';

/** The living world as a player's client sees it: the real client core against the real server. */
const RTTS = [0, 120] as const;

const intoTown = async (p: Player): Promise<void> => {
  p.dev({ k: 'scene', id: 'player_town' });
  await p.until('the frontier', () => p.core.state.zone === 'frontier' && p.core.state.world !== null && p.core.state.me !== null);
  await p.run(600);
};
const setTier = async (p: Player, tier: NodeTier): Promise<void> => {
  p.dev({ k: 'setNode', node: 'dawnhold', tier });
  await p.until(`tier ${tier}`, () => p.core.state.world!.nodes.get('dawnhold')!.tier === tier);
};

describe.each(RTTS)('the frontier at %i ms round trip', (rtt) => {
  it('shows the map, the townsfolk and where I am', async () => {
    const server = await startServer(rtt);
    try {
      const p = await join(server, 'warrior');
      expect(p.core.state.world).toBeNull();
      await intoTown(p);
      const { state } = p.core;
      expect(state.world!.nodes.size).toBe(9);
      expect(state.currentNode).toBe('dawnhold');
      const elder = [...state.entities.values()].find((e) => e.def === 'elder' && Math.hypot(e.x - NODES.dawnhold.x, e.z - NODES.dawnhold.z) < 20);
      expect(elder?.meta.use).toBe('talk');
      p.close();
    } finally { await server.close(); }
  });

  it('never disagrees with the server about a town that grows around a running player', async () => {
    const server = await startServer(rtt);
    try {
      const p = await join(server, 'warrior');
      await intoTown(p);
      const { state, prediction, intents } = p.core;
      const { x, z } = NODES.dawnhold;
      /** Drawn position, frame by frame: what matters is what the player sees. */
      let last: { x: number; z: number; t: number } | null = null, jump = 0;
      const log: string[] = [];
      const watch = () => {
        const me = state.me!;
        const t = performance.now();
        // At a sprint; what is left over is motion nobody asked for.
        const extra = last ? Math.hypot(me.x - last.x, me.z - last.z) - ((t - last.t) / 1000) * 7 : 0;
        if (extra > 0.3) log.push(`${extra.toFixed(2)}@${(t - last!.t).toFixed(0)}ms err ${prediction.errorStats().last.toFixed(2)} vis ${prediction.visualError.toFixed(2)}`);
        jump = Math.max(jump, extra);
        last = { x: me.x, z: me.z, t };
      };
      // In at one gate, once round the square and out at the next, bumping into whatever is there.
      const gate = roadExits.dawnhold[0]!;
      for (const tier of [2, 3, 1, 4, 2] as const) {
        intents.dev({ k: 'teleport', x: x + Math.sin(gate) * 24, z: z + Math.cos(gate) * 24 });
        await p.run(500 + rtt);
        last = null; jump = 0;
        prediction.resetStats();
        p.camera.yaw = gate + Math.PI + 0.2; p.keys.forward = 1;
        await p.run(900, watch);
        await setTier(p, tier);
        // The walls went up in the same frame the message came in; from here on both sides see them.
        await p.run(300 + rtt, watch);
        prediction.resetStats();
        for (let i = 0; i < 6; i++) { p.camera.yaw += 1.1; await p.run(350, watch); }
        p.keys.forward = 0;
        const e = prediction.errorStats();
        expect(e.max, `prediction error in a tier ${tier} town`).toBeLessThan(0.02);
        expect(jump, `motion beyond a sprint on screen, tier ${tier}: ${log.join('; ')}`).toBeLessThan(0.5);
      }
      p.close();
    } finally { await server.close(); }
  }, 60_000);

  it('slides out from under a house that goes up right where I stand', async () => {
    const server = await startServer(rtt);
    try {
      const p = await join(server, 'warrior');
      await intoTown(p);
      const { state, prediction } = p.core;
      await setTier(p, 1);
      const old = nodeLayout('dawnhold', { owner: 'player', tier: 1, stronghold: 0, ruined: false });
      const spots = nodeLayout('dawnhold', { owner: 'player', tier: 3, stronghold: 0, ruined: false })
        .filter((s) => s.kind === 'townhouse' && old.every((o) => Math.hypot(o.x - s.x, o.z - s.z) > 7)).slice(0, 3);
      expect(spots.length).toBeGreaterThan(0);
      for (const spot of spots) {
        await setTier(p, 1);
        p.dev({ k: 'teleport', x: spot.x + 0.6, z: spot.z + 0.4 });
        await p.run(500 + rtt);
        const from = { x: state.me!.x, z: state.me!.z };
        let last: { x: number; z: number; t: number } | null = null, speed = 0;
        const watch = () => {
          const t = performance.now(), me = state.me!;
          if (last && t - last.t > 5) speed = Math.max(speed, Math.hypot(me.x - last.x, me.z - last.z) / ((t - last.t) / 1000));
          last = { x: me.x, z: me.z, t };
        };
        p.dev({ k: 'setNode', node: 'dawnhold', tier: 3 });
        await p.until('the town', () => state.world!.nodes.get('dawnhold')!.tier === 3, 5000, watch);
        await p.run(900 + rtt, watch);
        const moved = Math.hypot(state.me!.x - from.x, state.me!.z - from.z);
        expect(moved, 'moved out of the house').toBeGreaterThan(1.5);
        // A shove, not a teleport: five metres in one frame would be 300 m/s.
        expect(speed, `top speed over ${moved.toFixed(1)} m`).toBeLessThan(moved * 9);
        expect(Math.hypot(state.me!.x - p.core.session.confirmed.x, state.me!.z - p.core.session.confirmed.z)).toBeLessThan(0.1);
        expect(prediction.visualError).toBeLessThan(0.1);
      }
      p.close();
    } finally { await server.close(); }
  }, 60_000);
});
