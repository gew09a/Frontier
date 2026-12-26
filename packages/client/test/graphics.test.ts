import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EntityFull } from '@frontier/shared';
import { looksWeak } from '../src/game/graphicsChoice.ts';
import { tooSoon } from '../src/game/Game.ts';
import { createLocalPlayer } from '../src/game/LocalPlayer.ts';
import { createEventBus } from '../src/game/EventBus.ts';
import { poseEvery } from '../src/game/poseRate.ts';
import { GameState } from '../src/game/State.ts';
import type { Input } from '../src/input/Input.ts';
import { Prediction } from '../src/net/Prediction.ts';
import type { OrbitCamera } from '../src/render/camera.ts';
import { atOnce, CHOICES, FOG_FROM, FOG_TO, GRAPHICS, graphicsNow, KEEPS, OPENED, PLAIN, rules, setGraphics, sightFrom, SIGHT_MOST } from '../src/render/graphics.ts';
import { FINESSE } from '../src/render/env/continent/detail.ts';
import { createSelection } from '../src/render/env/continent/select.ts';
import { ORIGIN, columnOf, levelOf, NODES, nodeId, rowOf, sizeOf } from '../src/render/env/continent/grid.ts';
import { createRescue, isSpent, STRUGGLES_FPS } from '../src/render/rescue.ts';
import { world } from './helpers.ts';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });

beforeEach(() => { setGraphics('auto'); });

describe('how much of the picture a machine is asked for', () => {
  it('is everything unless somebody has chosen: Auto limits nothing', () => {
    expect([OPENED, graphicsNow(), PLAIN]).toEqual(['auto', 'auto', false]);
    expect(GRAPHICS.auto).toEqual({ sharp: Infinity, smooth: true, shadows: true, finish: true, detail: 3, blades: 1, sight: Infinity, air: true, fps: 0, poses: 1, hudMs: 0 });
    for (const high of [0, 40, 900]) expect(sightFrom(GRAPHICS.auto, high)).toBe(Infinity);
    // The four steps adaptive.ts chooses from are the ones there were.
    expect(FINESSE.map((f) => [f.cards, f.groves, f.reach, f.trees[1]])).toEqual([[430, 1700, 64, 1], [590, 2300, 74, 1], [760, 3000, 88, 1], [1800, 4400, 192, 2]]);
  });
  it('gets less from step to step, never more', () => {
    const { auto, low, potato } = GRAPHICS;
    for (const [more, less] of [[auto, low], [low, potato]] as const) {
      expect(less.sharp).toBeLessThan(more.sharp); expect(less.detail).toBeLessThanOrEqual(more.detail); expect(less.blades).toBeLessThan(more.blades); expect(less.sight).toBeLessThanOrEqual(more.sight); expect(less.poses).toBeLessThan(more.poses);
      for (const k of ['smooth', 'shadows', 'finish', 'air'] as const) if (!more[k]) expect(less[k], k).toBe(false);
    }
    expect([potato.shadows, potato.finish, potato.air, potato.smooth, potato.blades, potato.fps]).toEqual([false, false, false, false, 0, 30]);
    expect(CHOICES.map((c) => c.id)).toEqual(['auto', 'low', 'potato']);
  });
  it('changes at once between Auto and Low, and takes a new page to and from Potato', () => {
    expect([atOnce('auto', 'low'), atOnce('low', 'auto'), atOnce('auto', 'potato'), atOnce('potato', 'low'), atOnce('potato', 'potato')]).toEqual([true, true, false, false, true]);
    expect(setGraphics('low')).toBe(true); expect(rules()).toBe(GRAPHICS.low);
    expect(setGraphics('potato')).toBe(false); expect(graphicsNow()).toBe('low');
  });
  it('lets fog close before the last thing there is ends, and lets one see further from above', () => {
    expect(FOG_FROM).toBeLessThan(FOG_TO); expect(FOG_TO).toBeLessThan(1);
    const s = (h: number): number => sightFrom(GRAPHICS.potato, h);
    expect(s(3)).toBe(150); expect(s(60)).toBeGreaterThan(280); expect(s(5000)).toBe(SIGHT_MOST);
    // Nobody may be able to shoot at what one cannot see: every fight is over well inside the clear part.
    expect(150 * FOG_FROM).toBeGreaterThan(60);
  });
});

describe('what no step ever takes away', () => {
  it('warnings, bolts, plates, bars and numbers never ask which step it is', () => {
    expect(KEEPS).toEqual(['warnings', 'enemies', 'projectiles', 'castBars', 'numbers', 'whatBlocks', 'roads', 'water']);
    const asks = files(SRC).filter((f) => /render\/graphics\.ts|\.\/graphics\.ts/.test(readFileSync(f, 'utf8'))).map((f) => f.slice(SRC.length + 1).replaceAll('\\', '/'));
    expect(asks.length).toBeGreaterThan(10);
    for (const f of asks) expect(f, f).not.toMatch(/^render\/vfx\/|^game\/combat\/|^net\/|^input\/|^ui\/parts\/(nameplates|castBar|enemyCast|combatText|hotbar|bossFrame|announce)|^render\/targeting/);
  });
  it('whoever fights within reach is posed as often as for everybody', () => {
    const src = readFileSync(join(SRC, 'game/Actors.ts'), 'utf8');
    expect(src).toContain("e.state === 'combat' && far2 < REACH_M * REACH_M ? 1 : rules().poses");
    // The nearer distances are the usual ones, only closer in.
    for (const d of [3, 10, 21, 30, 60, 100]) for (const quiet of [true, false]) { expect(poseEvery(d * d, quiet, 1 / 30, 1)).toBe(poseEvery(d * d, quiet, 1 / 30)); expect(poseEvery((d * 0.4) ** 2, quiet, 1 / 30, 0.4)).toBe(poseEvery(d * d, quiet, 1 / 30)); }
  });
});

describe('thirty pictures a second', () => {
  const drawn = (hz: number, fps: number): number => { let last = -1e9, n = 0; for (let i = 0; i < hz * 10; i++) { const now = 1000 + (i * 1000) / hz + (i % 3) * 0.4; if (!tooSoon(now, last, fps)) { last = now; n++; } } return n / 10; };
  it('are held on any screen, and nobody is held who does not want it', () => {
    expect(drawn(60, 30)).toBeCloseTo(30, 0); expect(drawn(120, 30)).toBeCloseTo(30, 0);
    for (const hz of [48, 50, 72, 75, 90, 144, 165, 240]) { expect(drawn(hz, 30), `${hz}`).toBeGreaterThan(23); expect(drawn(hz, 30), `${hz}`).toBeLessThan(35); }
    // A machine that is slower than that loses none of the pictures it manages.
    expect(drawn(25, 30)).toBeCloseTo(25, 0); expect(drawn(12, 30)).toBeCloseTo(12, 0);
    expect(drawn(60, 0)).toBeCloseTo(60, 0);
  });
  it('take nobody a step less far than sixty do', () => {
    const run = (hz: number): { x: number; z: number; steps: number } => {
      let now = 0; const state = new GameState({ serverNow: () => now, ping: () => 0, gcdStart: () => 0, gcdEnd: () => 0, cooldownEnd: () => 0, cast: () => null, queued: () => null }), prediction = new Prediction(world, 0, 13, Math.PI);
      state.setZone('sandbox'); state.selfId = 1; state.enter({ id: 1, k: 'player', d: 'ranger', n: 'ranger', lvl: 1, x: 0, z: 13, h: 0, yaw: Math.PI, hp: 10, mhp: 10, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 } as EntityFull, 0, 0);
      const me = createLocalPlayer({ prediction, input: { get forward() { return now > 200 && now < 1700 ? 1 : 0; }, get right() { return now > 900 && now < 1300 ? 1 : 0; }, mouselook: false, freeLook: false, turn: 0, consumeTaps() {} } as unknown as Input, camera: { yaw: Math.PI } as OrbitCamera, state, bus: createEventBus(), flush: () => { prediction.takeBatch(); } });
      me.place(Math.PI); me.update(0, 0);
      for (let i = 0; i < hz * 2.5; i++) { now += 1000 / hz; me.update(1 / hz, now); }
      return { x: me.pose.x, z: me.pose.z, steps: prediction.seq };
    };
    const [a, b] = [run(60), run(30)];
    // At most the one step that a key was heard sooner or later.
    expect(Math.abs(a.steps - b.steps)).toBeLessThanOrEqual(1); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.45);
  });
});

describe('land beyond the fog', () => {
  it('is neither drawn nor asked for, and there is no hole before it', () => {
    const most = SIGHT_MOST + 60, s = createSelection(() => 64, most); s.update(100, 10, -300);
    for (let round = 0; round < 40 && s.wantedCount; round++) { for (let i = 0; i < s.wantedCount; i++) { expect(s.distance(s.wanted[i]!)).toBeLessThanOrEqual(most); s.built(s.wanted[i]!, 0, 20); } s.update(100, 10, -300); }
    expect(s.wantedCount).toBe(0); expect(s.count).toBeLessThan(110);
    const has = new Set(Array.from(s.drawn.subarray(0, s.count)));
    const covered = (x: number, z: number): boolean => { for (const id of has) { const l = levelOf(id), k = sizeOf(l), x0 = ORIGIN + columnOf(id, l) * k, z0 = ORIGIN + rowOf(id, l) * k; if (x >= x0 && x < x0 + k && z >= z0 && z < z0 + k) return true; } return false; };
    for (let a = 0; a < 32; a++) for (const d of [5, 60, 130, 200, 300, 400, SIGHT_MOST]) expect(covered(100 + Math.sin(a / 5.09) * d, -300 + Math.cos(a / 5.09) * d), `${a} ${d}`).toBe(true);
  });
  it('is all there for whoever sees as far as he likes', () => {
    const a = createSelection(() => 88), b = createSelection(() => 88, Infinity); for (const s of [a, b]) { for (let i = 0; i < NODES; i++) s.built(i, 0, 40); s.update(700, 60, 900); }
    expect(Array.from(b.drawn.subarray(0, b.count))).toEqual(Array.from(a.drawn.subarray(0, a.count))); expect(a.count).toBeGreaterThan(50); expect(nodeId(7, 0, 0)).toBe(NODES - 1);
  });
});

describe('the offer', () => {
  const play = (r: ReturnType<typeof createRescue>, fps: number, seconds: number, spent = true): number => { for (let i = 0; i < fps * seconds; i++) if (r.frame(1000 / fps, spent)) return i / fps; return -1; };
  it('comes when everything is given up and it stays far too slow, after about three quarters of a minute, and once', () => {
    const r = createRescue(), at = play(r, 10, 300); expect(at).toBeGreaterThan(35); expect(at).toBeLessThan(60); expect(play(r, 10, 600)).toBe(-1);
  });
  it('does not come while there is something left to give up, on a machine that keeps up, after a slow minute of loading, or twice in a life', () => {
    expect(play(createRescue(), 10, 300, false)).toBe(-1); expect(play(createRescue(), STRUGGLES_FPS + 4, 600)).toBe(-1); expect(play(createRescue(true), 5, 600)).toBe(-1);
    const r = createRescue(); for (let k = 0; k < 20; k++) { expect(play(r, 10, 25)).toBe(-1); expect(play(r, 50, 20)).toBe(-1); }
    const away = createRescue(); for (let i = 0; i < 500; i++) expect(away.frame(4000, true)).toBe(false);
  });
  it('knows when nothing is left: shadows go last, and Potato has nothing to be offered', () => {
    expect([isSpent('auto', 'auto', false), isSpent('auto', 'auto', true), isSpent('low', 'auto', false), isSpent('potato', 'auto', false), isSpent('auto', 'high', false)]).toEqual([true, false, true, false, false]);
  });
  it('greets a school machine with other words', () => {
    const agent = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
    expect([looksWeak({ userAgent: agent }), looksWeak({ userAgent: 'Windows', deviceMemory: 4, hardwareConcurrency: 2 }), looksWeak({ userAgent: 'Windows', deviceMemory: 8, hardwareConcurrency: 16 }), looksWeak({ userAgent: 'Firefox' })]).toEqual([true, true, false, false]);
  });
});
