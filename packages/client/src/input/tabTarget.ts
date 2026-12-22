import { angleDelta } from './steering.ts';

export interface TabCandidate { id: number; x: number; z: number; /** It is fighting me. */ engagedWithMe: boolean; /** World boss: as big as a house, and rarely what is killing me. */ boss?: boolean; /** Body radius, for things too big to be a point. */ radius?: number }
export interface TabView { x: number; z: number; cameraYaw: number }

const MAX_RANGE = 40;
/** Half of the cone in front of the camera that counts as "in front". */
const HALF_CONE = (62 * Math.PI) / 180;
/** Something chewing on you may be tabbed to from any angle, but only up close. */
const BEHIND_RANGE = 8;
/** A pause this long means a new decision, not another step through the same pack. */
const RESET_MS = 6000;

/** Lower is better: near and centred first, attackers clearly favoured. */
export function tabScore(v: TabView, c: TabCandidate): number | null {
  const dx = c.x - v.x, dz = c.z - v.z;
  const d = Math.max(0, Math.hypot(dx, dz) - (c.boss ? c.radius ?? 0 : 0));
  if (d > MAX_RANGE) return null;
  const off = d < 0.5 ? 0 : Math.abs(angleDelta(v.cameraYaw, Math.atan2(dx, dz)));
  if (off > HALF_CONE) {
    if (!c.engagedWithMe || d > BEHIND_RANGE) return null;
    return 100 + d;
  }
  const centred = off / HALF_CONE;
  // Whoever is already fighting me comes first: after a kill, the next key press must land on them.
  return (d + 3) * (1 + 1.4 * centred * centred) * (c.engagedWithMe && !c.boss ? 0.5 : 1);
}

/** While smaller enemies are at my throat, the boss comes after everything else in view. */
const BOSS_WAITS = 1000;
function scores(v: TabView, list: readonly TabCandidate[]): (c: TabCandidate) => number | null {
  const pressed = list.some((c) => !c.boss && c.engagedWithMe && tabScore(v, c) !== null);
  return (c) => { const s = tabScore(v, c); return s !== null && c.boss && pressed ? s + BOSS_WAITS : s; };
}

/** The one to fight when nothing is selected: same taste as Tab, without its memory. */
export function bestTarget(view: TabView, list: readonly TabCandidate[]): number | null {
  let best: number | null = null, bestScore = Infinity;
  const score = scores(view, list);
  for (const c of list) {
    const s = score(c);
    if (s !== null && s < bestScore) { best = c.id; bestScore = s; }
  }
  return best;
}

export interface TabCycle {
  next(view: TabView, candidates: readonly TabCandidate[], current: number | null, now: number): number | null;
  previous(view: TabView, candidates: readonly TabCandidate[], current: number | null, now: number): number | null;
  /** The player picked a target another way: start over from there. */
  reset(): void;
}

/** Walks through everything in view once before repeating, and can walk back. */
export function createTabCycle(): TabCycle {
  let visited: number[] = [];
  let lastAt = -Infinity;

  const rank = (view: TabView, list: readonly TabCandidate[]): number[] => {
    const score = scores(view, list);
    return list.map((c) => ({ id: c.id, s: score(c) }))
      .filter((c): c is { id: number; s: number } => c.s !== null)
      .sort((a, b) => a.s - b.s)
      .map((c) => c.id);
  };

  const begin = (current: number | null, now: number) => {
    if (now - lastAt > RESET_MS) visited = [];
    lastAt = now;
    if (current !== null && visited[visited.length - 1] !== current) visited.push(current);
  };

  return {
    next(view, list, current, now) {
      begin(current, now);
      const ranked = rank(view, list);
      if (ranked.length === 0) return null;
      let pick = ranked.find((id) => !visited.includes(id));
      if (pick === undefined) {
        visited = current !== null ? [current] : [];
        pick = ranked.find((id) => id !== current) ?? ranked[0]!;
      }
      if (pick !== current) visited.push(pick);
      return pick;
    },
    previous(view, list, current, now) {
      begin(current, now);
      const ranked = rank(view, list);
      if (ranked.length === 0) return null;
      while (visited.length > 1) {
        visited.pop();
        const id = visited[visited.length - 1]!;
        if (id !== current && list.some((c) => c.id === id)) return id;
      }
      const pick = [...ranked].reverse().find((id) => id !== current) ?? ranked[0]!;
      visited = [pick];
      return pick;
    },
    reset() { visited = []; },
  };
}
