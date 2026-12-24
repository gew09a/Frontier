import { PEOPLE, trainerOf, type ClassId } from '@frontier/shared';

/** The first quarter of an hour in Briarvale, one hint at a time. Like logic/guide.ts: whatever has been done, in whatever way, is behind us. */
export type ValeStepId = 'walk' | 'talk' | 'accept' | 'follow' | 'fight' | 'loot' | 'handin' | 'trainer' | 'junk';
export const VALE_GUIDE: readonly ValeStepId[] = ['walk', 'talk', 'accept', 'follow', 'fight', 'loot', 'handin', 'trainer', 'junk'];

export interface ValeView {
  /** Metres walked since arriving. */
  walked: number;
  /** Somebody has spoken to me. */
  talked: boolean;
  /** Tales in my log, and how many of those are waiting to be handed in or killed for. */
  tales: number; ready: number; hunts: number;
  /** Tales finished, ever. */
  told: number;
  kills: number;
  foeNear: boolean; lootNear: boolean; looted: boolean;
  /** Lessons I could pay for right now, and whether I have ever paid for one. */
  lessons: number; learned: boolean;
  /** Odds and ends in the bag, and whether I have ever stood at a counter. */
  junk: number; traded: boolean;
}

const over = (s: ValeStepId, v: ValeView): boolean => {
  switch (s) {
    case 'walk': return v.walked > 5 || v.told > 0;
    case 'talk': return v.talked || v.tales > 0 || v.told > 0;
    case 'accept': return v.tales > 0 || v.told > 0;
    case 'follow': return v.told > 0;
    case 'fight': return v.kills > 0;
    case 'loot': return v.looted;
    // The first errands are handed in by talking. This is about coming back from work.
    case 'handin': return v.told > 0 && v.kills > 0 && v.ready === 0 && v.hunts === 0;
    case 'trainer': return v.learned;
    case 'junk': return v.traded;
  }
};
/** Enough of it to be worth the walk. */
const JUNK_ENOUGH = 5;

/** The hint to show now, or null for none. `done` collects what is behind us; it never comes back. */
export function nextValeStep(v: ValeView, done: Set<ValeStepId>): ValeStepId | null {
  for (const s of VALE_GUIDE) if (over(s, v)) done.add(s);
  const open = (s: ValeStepId, can: boolean) => can && !done.has(s);
  for (const s of ['walk', 'talk', 'accept', 'follow'] as const) if (!done.has(s)) return s;
  // From here on in the order things happen to come up, the fleeting ones first.
  if (open('loot', v.lootNear)) return 'loot';
  if (open('fight', v.hunts > 0 && v.foeNear)) return 'fight';
  if (open('handin', v.ready > 0 && v.kills > 0)) return 'handin';
  if (open('trainer', v.lessons > 0)) return 'trainer';
  if (open('junk', v.junk >= JUNK_ENOUGH)) return 'junk';
  return null;
}

/** Text with keys in it: "{walk}" is replaced by key caps. */
export const valeHint = (s: ValeStepId, c: ClassId): { title: string; text: string } => {
  switch (s) {
    case 'walk': return { title: 'Look around', text: 'Walk with {walk} or the arrow keys. Hold the right mouse button and move the mouse to turn.' };
    case 'talk': return { title: 'Somebody needs you', text: `${PEOPLE.alda.name} stands under a golden mark. Go to her and press {interact}.` };
    case 'accept': return { title: 'Say yes', text: 'Talk to her again and accept with {enter}. Everybody with a golden mark has something for you.' };
    case 'follow': return { title: 'Follow the arrow', text: 'The golden arrow, above and at the right, points where you are needed. {map} opens the map.' };
    case 'fight': return { title: 'Fight', text: 'A golden sign on a name means it counts. {targetNext} picks an enemy, {slots} are your attacks. Step out of red ground.' };
    case 'loot': return { title: 'Search the dead', text: 'A beam of light marks what is yours. Stand close and press {interact}.' };
    case 'handin': return { title: 'Collect what you are owed', text: 'The work is done. Follow the arrow back.' };
    case 'trainer': return { title: 'Learn something', text: `You can pay for a lesson. ${PEOPLE[trainerOf(c)].name} teaches your trade in Larkwell.` };
    case 'junk': return { title: 'Sell what you carry', text: 'Tusks and rags are worth coin. Talk to any merchant and ask to see their wares.' };
  }
};
