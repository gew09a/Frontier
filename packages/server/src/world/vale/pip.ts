import { TOWN, VALE_PEOPLE } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { personOf, says, stepTo } from './pieces.ts';

/**
 * Pip counts people. When somebody new sets out for the farm he runs along as far as the gate, which is as far as he
 * may go, and when they come back he is the first to say so. Nobody asks him to and nothing comes of it.
 */
const HOME = VALE_PEOPLE.pip, GATE = { x: TOWN.x - 41.5, z: TOWN.z + 1.8 };
const RUNS = 7.2, WALKS = 2.6, SEES_M = 46, BESIDE_M = 1.9, SPEAKS_MS = 4300, LINGERS_MS = 45_000, FAR_M = 95, BARS_M = 41;
const LINES = ['You\'re the new one! I counted you already. You\'re two hundred and fifteen.', 'The last one had a better hat.', 'If you see a brown hen, that\'s Duchess. She goes for the ankles.', 'I counted the cobbles too. The cobbles are winning.'] as const;
const AT_THE_GATE = ['I\'m not allowed past here. I\'m allowed up to the gate and one foot.', 'Come back, all right? People say they will.'] as const;
const BACK = ['You came BACK!', 'Two hundred and fifteen. It\'s still two hundred and fifteen!'] as const;

type Mode = 'home' | 'beside' | 'gate' | 'greets' | 'goes';
interface Pip { mode: Mode; at: number; who: string; said: number; speakAt: number; /** Who has been seen off, and whether they have been far away since. */ seenOff: Map<string, 'near' | 'far' | 'back'>; post: { e: NpcEntity; yaw: number } | null }
const pips = new WeakMap<Zone, Pip>();

const from = (p: PlayerEntity, x: number, z: number): number => Math.hypot(p.move.x - x, p.move.z - z);
/** New, taught, and on the way to the farm. */
const setsOut = (p: PlayerEntity): boolean => p.state !== 'dead' && p.level <= 4 && p.tales.done.some((t) => t.startsWith('tale:drill_')) && p.tales.active.some((t) => t.id === 'tale:farm') && Math.hypot(p.move.x - TOWN.x, p.move.z - TOWN.z) < BARS_M;

/** Zone system, with every other tick. */
export function runPip(zone: Zone): void {
  if (zone.tick % 2 !== 0) return;
  const e = personOf(zone, 'pip');
  if (!e) return;
  let s = pips.get(zone);
  if (!s) pips.set(zone, s = { mode: 'home', at: zone.now, who: '', said: 0, speakAt: 0, seenOff: new Map(), post: null });
  const go = (mode: Mode, who = s!.who): void => { Object.assign(s!, { mode, who, at: zone.now, said: 0, speakAt: zone.now + 300 }); };
  const speak = (lines: readonly string[]): boolean => { if (s!.said >= lines.length || zone.now < s!.speakAt) return s!.said >= lines.length && zone.now >= s!.speakAt; says(zone, e, lines[s!.said++]!); s!.speakAt = zone.now + SPEAKS_MS; return false; };
  /** Off his spot: whoever tells people what to do there leaves him be. */
  const leave = (): void => { const posts = zone.vale?.day.posts, i = posts?.findIndex((o) => o.e === e) ?? -1; if (posts && i >= 0) s!.post = posts.splice(i, 1)[0]!; e.doing = null; };
  for (const p of zone.players.values()) if (s.seenOff.get(p.name) === 'near' && from(p, TOWN.x, TOWN.z) > FAR_M) s.seenOff.set(p.name, 'far');
  const p = [...zone.players.values()].find((o) => o.name === s!.who), look = (at: { x: number; z: number }): void => { e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };

  switch (s.mode) {
    case 'home': {
      if (zone.tick % 10 !== 0) return;
      for (const o of zone.players.values()) {
        const known = s.seenOff.get(o.name);
        if (known === undefined && setsOut(o) && from(o, e.move.x, e.move.z) < SEES_M && from(o, e.move.x, e.move.z) > 3) { leave(); go('beside', o.name); return; }
        if (known === 'far' && o.state !== 'dead' && from(o, TOWN.x, TOWN.z) < BARS_M + 6) { leave(); s.seenOff.set(o.name, 'back'); go('greets', o.name); return; }
      }
      return;
    }
    case 'beside': case 'greets': {
      if (!p || p.state === 'dead' || from(p, e.move.x, e.move.z) > 60) { go('goes'); return; }
      const d = from(p, e.move.x, e.move.z);
      if (s.mode === 'beside' && Math.hypot(p.move.x - TOWN.x, p.move.z - TOWN.z) > BARS_M) { s.seenOff.set(p.name, 'near'); go('gate'); return; }
      // Half a step ahead of them, on the side he is on already, or he would run through them.
      const side = Math.sign((e.move.x - p.move.x) * Math.cos(p.move.yaw) - (e.move.z - p.move.z) * Math.sin(p.move.yaw)) || 1, to = { x: p.move.x + Math.cos(p.move.yaw) * side * BESIDE_M + Math.sin(p.move.yaw) * 0.9, z: p.move.z - Math.sin(p.move.yaw) * side * BESIDE_M + Math.cos(p.move.yaw) * 0.9 }, off = Math.hypot(to.x - e.move.x, to.z - e.move.z);
      if (off > 0.7) stepTo(zone, e, to, off > 2.2 ? RUNS : Math.max(WALKS, Math.min(RUNS, p.spd))); else { e.spd = 0; look(p.move); }
      if (d > 7) return;
      if (s.mode === 'beside') { speak(LINES); if (zone.now - s.at > LINGERS_MS) go('goes'); } else if (speak(BACK)) go('goes');
      return;
    }
    case 'gate': {
      const there = stepTo(zone, e, GATE, RUNS);
      if (!there) return;
      if (p) look(p.move);
      if (speak(AT_THE_GATE) && zone.now - s.at > 16_000) go('goes');
      return;
    }
    default: {
      if (!stepTo(zone, e, HOME, WALKS)) return;
      e.move.yaw = HOME.yaw;
      if (s.post) { zone.vale?.day.posts.push(s.post); s.post = null; }
      s.mode = 'home';
    }
  }
}
