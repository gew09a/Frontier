import { FRONT_PLAN, isLaid, layout, nodeOf, seenOf, type NodeId } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { isOurs } from '../../ui/frontline/words.ts';
import { dayShare, nightAt } from '@frontier/shared';
import { wallNow } from '../../wallClock.ts';
import type { SoundName } from '../bank.ts';
import { CARRIES } from './far.ts';
import type { Stage } from './index.ts';

/**
 * Hands: a yard where wagons are loaded, a plot where something goes up. A few blows, a saw, a plank, and a rest, as people work who will
 * still be at it tomorrow. Of all the places where somebody works only the nearest is heard.
 */
const LOOK_S = 0.5, REST = [2.2, 7.5] as const, ORDER = ['board', 'shrine', 'palisade', 'barracks', 'workshop'] as const;
type Job = 'load' | 'build';
/** What a bout of work is made of: name, how many of them, seconds between two, metres about. */
const BOUTS: Readonly<Record<Job, readonly (readonly [SoundName, number, number, number, number])[]>> = {
  load: [['crate', 1, 0, 0.8, 5], ['plank', 2, 0.9, 0.9, 5], ['mallet', 3, 0.44, 0.8, 4], ['talk', 1, 0, 0.8, 4], ['crate', 2, 1.3, 0.6, 6]],
  build: [['mallet', 5, 0.47, 1, 3], ['saw', 1, 0, 1, 4], ['mallet', 3, 0.42, 0.9, 4], ['plank', 1, 0, 0.9, 4], ['saw', 2, 2.0, 0.9, 4], ['mallet', 4, 0.5, 1, 3]],
};

/** Everywhere somebody works just now. */
export function workIn(f: FrontView): { x: number; z: number; job: Job }[] {
  const out: { x: number; z: number; job: Job }[] = [];
  for (const [id, n] of f.nodes) {
    const d = nodeOf(FRONT_PLAN, id as NodeId);
    if (n.yard !== undefined) out.push({ x: d.yard.x, z: d.yard.z, job: 'load' });
    if (!isOurs(n) || n.fight) continue;
    const kind = ORDER.find((k) => (n.plots[k] ?? 0) < 1), p = kind && (n.plots[kind] ?? 0) > 0 ? d.plots.find((q) => q.kind === kind) : undefined;
    if (p) out.push({ x: p.x, z: p.z, job: 'build' });
    // Round the portal something goes up whatever the war is like (shared layouts/refuge.ts).
    if (d.ring === 0 && isLaid(d)) { const { state, more } = seenOf(n); for (const q of layout(d, state, more).extras) if (q.key.startsWith('home.') && q.key.endsWith('.0') || q.key === 'saw.a') out.push({ x: q.x, z: q.z, job: 'build' }); }
  }
  return out;
}

export function createHands(s: Stage): { update(f: FrontView): void } {
  let look = 0, next = 0;
  return {
    update(f) {
      if (s.now < look) return;
      look = s.now + LOOK_S;
      if (s.now < next) return;
      const me = s.ctx.state.me!; let best: { x: number; z: number; job: Job } | null = null, d: number = CARRIES.hands.gone;
      for (const w of workIn(f)) { const q = Math.hypot(w.x - me.x, w.z - me.z); if (q < d) { d = q; best = w; } }
      if (!best) return;
      // A wagon has to be gone by morning; a wall can wait for daylight, most nights.
      const night = nightAt(dayShare(wallNow())) > 0.5, { x, z, job } = best, bouts = BOUTS[job], [name, most, gap, gain, about] = bouts[Math.floor(s.random() * bouts.length)]!, n = most > 1 ? Math.max(1, Math.round(most * (0.6 + 0.6 * s.random()))) : 1;
      const px = x + (s.random() - 0.5) * 2 * about, pz = z + (s.random() - 0.5) * 2 * about;
      for (let i = 0; i < n; i++) s.later(i * gap * (0.94 + 0.12 * s.random()), () => { s.say(name, CARRIES.hands, px, pz, { gain: gain * (s.fight ? 0.5 : 1) }); });
      next = s.now + n * gap + (REST[0] + (REST[1] - REST[0]) * s.random()) * (night && job === 'build' ? 3.5 : 1);
    },
  };
}
