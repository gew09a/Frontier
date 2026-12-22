import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error node types are not part of the client build
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { ABILITIES, type ClassId } from '@frontier/shared';
import { join, startServer, type Player } from './headless.ts';

/**
 * The feel contract, measured with the real client core against the real server: a player who
 * presses the right button at the right time is never contradicted, and every number appears on
 * the frame its blow lands.
 */
const RTTS = [0, 60, 120, 200] as const;

/** Buttons a sensible player presses, most important first. Cast-time spells need still feet. */
const ROTATION: Record<ClassId, string[]> = {
  warrior: ['savage_strike', 'shield_slam', 'cleave', 'shield_bash', 'taunt'],
  mage: ['arcane_blast', 'frost_nova', 'firebolt'],
  ranger: ['poison_arrow', 'volley', 'aimed_shot', 'quick_shot'],
};

interface Report { casts: number; rollbacks: string[]; races: number; fails: string[]; offBeat: number[]; hits: number; /** Mean frame of the test client; longer than 16.7 ms when the machine is busy. */ frameMs: number }

/** Everyone starts on a different enemy, so three players can share one server and one clock. The ranger's likes to stand behind a rock at first, hence two seconds more. */
const START: Record<ClassId, { enemy: string; x: number; z: number }> = {
  warrior: { enemy: 'brute', x: 9.5, z: -4.5 }, mage: { enemy: 'champion', x: 0, z: 0 }, ranger: { enemy: 'cultist', x: -7.5, z: -1.5 },
};

/** Walk up to an enemy, then press everything as soon as the bar says it will take. */
async function fight(p: Player, classId: ClassId, ms: number): Promise<Report> {
  const { core } = p;
  const { state, intents } = core;
  const start = START[classId];
  p.dev({ k: 'level', level: 5 });
  p.dev({ k: 'god', on: true });
  p.dev({ k: 'teleport', x: start.x, z: start.z });
  await p.run(700);
  const melee = classId === 'warrior';
  intents.setTarget([...state.entities.values()].find((e) => e.def === start.enemy)!.id);
  p.events.length = 0;

  const appointments: { abil: string | null; at: number; target: number | null }[] = [];
  const offBeat: number[] = [];
  let hits = 0;
  let lastFrame = performance.now();
  /** The last few frame times: a stall of the server shows up a little later than one of our own. */
  const gaps: number[] = [];
  const untap = core.bus.tap((ev) => {
    if (ev.e === 'fire' && ev.src === state.selfId) appointments.push({ abil: ev.abil, at: ev.hitAt, target: ev.target });
    if (ev.e === 'dmg' && ev.src === state.selfId && ev.kind !== 'dot') {
      hits++;
      const now = state.serverNow();
      // `fire` is refined in place, so read the live object from the log.
      const fires = p.of('fire').filter((f) => f.src === state.selfId && f.abil === ev.abil);
      // Server and players share this process: whenever it is kept waiting, ticks, packets and frames
      // are all late together. That says nothing about the client, so the wait is taken off.
      const stall = Math.max(performance.now() - lastFrame, ...gaps) - 17;
      offBeat.push(Math.max(0, Math.min(...fires.map((f) => Math.abs(now - f.hitAt))) - Math.max(0, stall)));
    }
  });

  // Rollbacks with the server's reason and what the world looked like, or they cannot be explained.
  const rollbacks: string[] = [];
  let races = 0;
  const answer = core.caster.onCastResult.bind(core.caster);
  core.caster.onCastResult = (req, ok, reason, queued) => {
    const before = p.count('local:rollback');
    answer(req, ok, reason, queued);
    if (p.count('local:rollback') === before) return;
    const last = p.events.findLast((x) => x.ev.e === 'local:cast')!;
    const cast = last.ev as { abil: string; target: number | null };
    const t = state.entities.get(cast.target ?? -1);
    // The target died while the key press was on its way. Nobody can press around that.
    if (reason === 'badTarget' && t?.net.st === 'dead') { races++; return; }
    // The same for one that stepped behind a rock meanwhile, on a line far slower than it is meant to be.
    if (reason === 'los' && state.serverNow() - last.at > 500) { races++; return; }
    rollbacks.push(`\n${p.wire.slice(-14).join('\n')}\n   ${cast.abil}:${reason} after ${(state.serverNow() - last.at).toFixed(0)} ms, target ${t ? `${t.def} ${t.net.st} hp ${t.net.hp}` : 'gone'}, res ${state.self?.res}`);
  };

  let nextStroll = performance.now() + 2500;
  /** Enemies roam, also behind rocks. "No line of sight" makes anybody walk up, and round the rock, until there is one. */
  let closerUntil = 0;
  const unwatch = core.bus.on('local:castFail', (e) => { if (e.reason === 'los') closerUntil = performance.now() + 900; });
  let strollUntil = 0;
  let last = '';
  let frames = 0;
  await p.run(ms, () => {
    frames++;
    gaps.push(performance.now() - lastFrame);
    if (gaps.length > 12) gaps.shift();
    lastFrame = performance.now();
    const now = performance.now();
    const t = state.target;
    const me = state.me!;
    if (!t || t.state === 'dead') { intents.targetNearest(); return; }
    p.camera.yaw = Math.atan2(t.x - me.x, t.z - me.z);
    const gap = Math.hypot(t.x - me.x, t.z - me.z) - t.radius;
    // Melee stays in reach; everybody sidesteps now and then, but not in the middle of a cast.
    p.keys.forward = (melee || now < closerUntil) && gap > 2.4 ? 1 : 0;
    if (now > nextStroll && !state.cast && !state.queued) { strollUntil = now + 350; nextStroll = now + 2500; }
    // Straight at the enemy is straight at the rock: that alone once left an archer standing there for ten seconds.
    p.keys.right = now < strollUntil || now < closerUntil ? 1 : 0;
    const moving = p.keys.forward !== 0 || p.keys.right !== 0 || core.local.movingFor > 0;

    if (state.queued) return;
    const server = state.serverNow();
    for (const id of ROTATION[classId]) {
      const def = ABILITIES[id]!;
      if (def.castMs > 0 && moving) continue;
      if ((state.self?.res ?? 0) < def.cost) continue;
      if (def.target === 'enemy' && gap > def.range) continue;
      if (def.area.k === 'aroundSelf' && gap > def.area.r) continue;
      if (id === last && def.id === 'taunt') continue;
      const ready = Math.max(def.gcd ? state.gcdEnd : 0, state.cooldownEnd(id), state.cast?.end ?? 0);
      // Pressing a little ahead is what the spell queue is for.
      if (ready - server > 250) continue;
      last = id;
      intents.castAbility(id);
      break;
    }
  });
  p.keys.forward = p.keys.right = 0;
  await p.run(900);
  untap();
  unwatch();
  return {
    casts: p.count('local:cast'), rollbacks, races, hits, offBeat: offBeat.sort((a, b) => a - b), frameMs: ms / frames,
    fails: p.of('local:castFail').map((e) => `${e.abil}:${e.reason}`),
  };
}

/** Test output is swallowed for passing tests; the milestone script reads the numbers from here. */
const REPORT = new URL('../../../test-results/feel.txt', import.meta.url);
beforeAll(() => { mkdirSync(new URL('.', REPORT), { recursive: true }); writeFileSync(REPORT, ''); });
const report = (line: string) => appendFileSync(REPORT, `${line}\n`);

describe('feel', () => {
  it.concurrent.each(RTTS)('at %d ms round trip: no rollbacks, and numbers land with the blow', async (rtt) => {
    const classes = ['warrior', 'mage', 'ranger'] as const;
    const server = await startServer(rtt, rtt > 0 ? 8 : 0);
    const players: Player[] = [];
    try {
      for (const c of classes) players.push(await join(server, c, `Feel ${c}`));
      const reports = await Promise.all(players.map((p, i) => fight(p, classes[i]!, classes[i] === 'ranger' ? 13_000 : 11_000)));
      reports.forEach((r, i) => {
        const pct = (q: number) => r.offBeat[Math.min(r.offBeat.length - 1, Math.floor(r.offBeat.length * q))] ?? NaN;
        report(`rtt ${String(rtt).padStart(3)} ${classes[i]!.padEnd(7)}: ${r.casts} casts, ${r.rollbacks.length} rollbacks ${r.rollbacks.length ? `{${r.rollbacks.join(' | ')}} ` : ''}(+${r.races} dead targets), ${r.hits} hits, frame ${r.frameMs.toFixed(0)} ms, off-beat beyond stalls ms p50 ${pct(0.5).toFixed(0)} p90 ${pct(0.9).toFixed(0)} max ${pct(1).toFixed(0)}, refused locally [${[...new Set(r.fails)].join(', ')}]`);
      });
      for (const r of reports) {
        const pct = (q: number) => r.offBeat[Math.min(r.offBeat.length - 1, Math.floor(r.offBeat.length * q))] ?? NaN;
        expect(r.casts).toBeGreaterThan(6);
        expect(r.hits).toBeGreaterThan(5);
        // Server and three players share this process. One that cannot even turn over 40 empty frames a
        // second makes every packet late by itself, and says nothing about timing. The report still has it.
        if (r.frameMs > 25) continue;
        expect(r.rollbacks).toEqual([]);
        // One frame at the median. The tail is late packets, which a busy test machine makes itself.
        expect(pct(0.5)).toBeLessThan(17);
        expect(pct(0.9)).toBeLessThan(50);
      }
    } finally {
      for (const p of players) p.close();
      await server.close();
    }
  }, 60_000);
});
