import type { WireQuest } from '@frontier/shared';

/**
 * The first ten minutes, one hint at a time. Each step is shown while it is the next thing to do and
 * disappears the moment it has been done, in whatever way: nobody has to follow the guide.
 */
export type StepId = 'walk' | 'elder' | 'find' | 'fight' | 'loot' | 'return' | 'map';
export const GUIDE: readonly StepId[] = ['walk', 'elder', 'find', 'fight', 'loot', 'return', 'map'];

export interface GuideView {
  /** Metres walked since arriving. */
  walked: number;
  log: readonly WireQuest[];
  /** Quests handed in since arriving. */
  handedIn: number;
  kills: number;
  /** Somebody to fight is close enough to choose. */
  foeNear: boolean;
  /** Something on the ground is mine to take. */
  lootNear: boolean;
  looted: boolean;
  sawMap: boolean;
}

const over = (s: StepId, v: GuideView): boolean => {
  switch (s) {
    case 'walk': return v.walked > 5;
    case 'elder': return v.log.length > 0 || v.handedIn > 0;
    case 'find': return v.foeNear || v.kills > 0;
    case 'fight': return v.kills > 0;
    case 'loot': return v.looted;
    case 'return': return v.handedIn > 0;
    case 'map': return v.sawMap;
  }
};

/** The hint to show now, or null for none. `done` collects what is behind us; it never comes back. */
export function nextStep(v: GuideView, done: Set<StepId>): StepId | null {
  for (const s of GUIDE) if (over(s, v)) done.add(s);
  // Loot lies there for a short while and nothing else tells a new player about it.
  if (v.lootNear && !done.has('loot')) return 'loot';
  for (const s of GUIDE) {
    if (done.has(s) || s === 'loot') continue;
    // Only worth saying when it can be done.
    if (s === 'return' && !v.log.some((q) => q.status === 'ready')) return null;
    if ((s === 'find' || s === 'fight') && !v.log.some((q) => q.def.objective.t === 'kill' && q.status === 'active')) continue;
    return s;
  }
  return null;
}

/** Text with keys in it: "{walk}" is replaced by key caps. */
export const HINTS: Readonly<Record<StepId, { title: string; text: string }>> = {
  walk: { title: 'Look around', text: 'Walk with {walk} or the arrow keys. To turn, hold the right mouse button and move the mouse, or press {turn}.' },
  elder: { title: 'Ask what needs doing', text: 'The elder with the golden mark has work for you. Walk up and press {interact}.' },
  find: { title: 'Find the raiders', text: 'The golden arrow leads you to one on its own. Leave the village by the road.' },
  fight: { title: 'Fight', text: '{targetNext} picks an enemy, {slots} are your attacks. Step out of red shapes on the ground, and leave whole groups for later.' },
  loot: { title: 'Take your loot', text: 'A fallen enemy with a beam of light has something for you. Stand close and press {interact}.' },
  return: { title: 'Collect your reward', text: 'Your quest is done. Follow the arrow back to the elder.' },
  map: { title: 'The war for the Frontier', text: 'Your deeds made the village grow. {map} shows the whole war and where you are needed next.' },
};
