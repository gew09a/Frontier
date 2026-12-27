import { HORSES, PEOPLE, RIDE, STEEDS, trainerOf, type ClassId } from '@frontier/shared';

/** The first quarter of an hour in Briarvale, one hint at a time. Like logic/guide.ts: whatever has been done, in whatever way, is behind us. */
export type ValeStepId = 'walk' | 'talk' | 'accept' | 'follow' | 'fight' | 'loot' | 'handin' | 'trainer' | 'junk' | 'take';
export const VALE_GUIDE: readonly ValeStepId[] = ['walk', 'talk', 'accept', 'follow', 'fight', 'loot', 'handin', 'trainer', 'junk', 'take'];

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
  /** Something to take lies there in front of me, and whether I have ever taken any. */
  vein: string | null; took: boolean;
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
    case 'take': return v.took;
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
  if (open('take', v.vein !== null && v.told > 0)) return 'take';
  if (open('junk', v.junk >= JUNK_ENOUGH)) return 'junk';
  return null;
}

/** Text with keys in it: "{walk}" is replaced by key caps. */
export const valeHint = (s: ValeStepId, c: ClassId, vein = 'Red Bloom'): { title: string; text: string } => {
  switch (s) {
    case 'walk': return { title: 'Look around', text: 'Walk with {walk} or the arrow keys. To turn, hold the right mouse button and move the mouse, or press {turn}.' };
    case 'talk': return { title: 'Somebody needs you', text: `${PEOPLE.alda.name} stands under a golden mark. Go to her and press {interact}.` };
    case 'accept': return { title: 'Say yes', text: 'Talk to her again and accept with {enter}. Everybody with a golden mark has something for you.' };
    case 'follow': return { title: 'Follow the arrow', text: 'The golden arrow, above and at the right, points where you are needed. {map} opens the map.' };
    case 'fight': return { title: 'Fight', text: 'A golden sign on a name means it counts. {targetNext} picks an enemy, {slots} are your attacks. Step out of red ground.' };
    case 'loot': return { title: 'Search the dead', text: 'A beam of light marks what is yours. Stand close and press {interact}.' };
    case 'handin': return { title: 'Collect what you are owed', text: 'The work is done. Follow the arrow back.' };
    case 'trainer': return { title: 'Learn something', text: `You can pay for a lesson. ${PEOPLE[trainerOf(c)].name} teaches your trade in Larkwell.` };
    case 'take': return { title: vein, text: 'Things are made of this. Stand before it and press {interact}. It goes to your stores and takes no room in your bag. {stores} shows them.' };
    case 'junk': return { title: 'Sell what you carry', text: 'Tusks and rags are worth coin. Talk to any merchant and ask to see their wares.' };
  }
};

/** Much later, and wherever one is by then: that somebody here sells horses, and how one gets on. Nothing else in the game says the key. */
export type HorseStepId = 'sells' | 'ride';
export interface HorseView { level: number; owns: boolean; /** Whoever sells them is within a stone's throw. */ sellerNear: boolean; /** Has sat on one before, whichever character it was. */ rode: boolean }
export const nextHorseStep = (v: HorseView): HorseStepId | null => (!HORSES || v.rode || v.level < RIDE.level ? null : v.owns ? 'ride' : v.sellerNear ? 'sells' : null);
export const horseHint = (s: HorseStepId, seller = ''): { title: string; text: string } => (s === 'sells'
  ? { title: 'There are horses', text: `${seller} sells them, from ${STEEDS[0]!.price / 100} silver: {interact}, and ask to see the wares. On one you are ${Math.round((RIDE.pace - 1) * 100)}% faster than on foot.` }
  : { title: 'You have a horse', text: `Press {ride} and stand still for a moment. The same key gets you off again. So do ${RIDE.hits} blows.` });
