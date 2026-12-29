/** The first quarter of an hour beyond the portal, one hint at a time. Like logic/guideVale.ts, whose words it shares where they fit: whatever has been done, in whatever way, is behind us. */
export type FrontStepId = 'walk' | 'talk' | 'accept' | 'follow' | 'take' | 'ride' | 'horn' | 'fight' | 'loot' | 'room' | 'helped';
export const FRONT_GUIDE: readonly FrontStepId[] = ['walk', 'talk', 'accept', 'follow', 'take', 'ride', 'horn', 'fight', 'loot', 'room', 'helped'];

export interface FrontGuideView {
  /** Metres walked since arriving. */ walked: number;
  /** Quests in my log, and quests finished, ever. */ tales: number; told: number;
  talked: boolean; kills: number; looted: boolean; took: boolean; rode: boolean; blown: boolean;
  foeNear: boolean; lootNear: boolean;
  /** Something to take lies before me: what it is called. */ vein: string | null;
  /** A place of theirs is near, and somebody would come if I called. */ hornHeard: boolean;
  /** Somebody is at my throat, and I am no warrior: what of mine would make room, by its name; and whether I have ever used it. */
  room: string | null; madeRoom: boolean;
  /** What the place of theirs before me has of a hall ("They are armed by the Hammer House"), and whether I have ever been in one. */ helped: string | null; hallDone: boolean;
  /** Said for long enough: what is no work of the moment does not stand in the corner for ever. */ tired: ReadonlySet<FrontStepId>;
}

const over = (s: FrontStepId, v: FrontGuideView): boolean => {
  switch (s) {
    case 'walk': return v.walked > 5 || v.told > 0;
    case 'talk': return v.talked || v.tales > 0 || v.told > 0;
    case 'accept': return v.tales > 0 || v.told > 0;
    case 'follow': return v.told > 0;
    case 'take': return v.took;
    case 'ride': return v.rode;
    case 'horn': return v.blown;
    case 'fight': return v.kills > 0;
    case 'loot': return v.looted;
    case 'room': return v.madeRoom;
    case 'helped': return v.hallDone;
  }
};
/** Whoever has shown his hands is sent out for iron, and that is a long way on foot. The horn is for later: nobody blows it for a piece of oak. */
const RIDE_AFTER = 1, HORN_AFTER = 2;
/** The hint to show now, or null for none. `done` collects what is behind us; it never comes back. */
export function nextFrontStep(v: FrontGuideView, done: Set<FrontStepId>): FrontStepId | null {
  for (const s of FRONT_GUIDE) if (over(s, v)) done.add(s);
  const open = (s: FrontStepId, can: boolean): boolean => can && !done.has(s) && !v.tired.has(s);
  for (const s of ['walk', 'talk', 'accept', 'follow'] as const) if (!done.has(s)) return s;
  // In a fight there is time for one word, and it is this one.
  if (open('room', v.room !== null)) return 'room';
  if (open('loot', v.lootNear)) return 'loot';
  if (open('horn', v.hornHeard && v.told >= HORN_AFTER)) return 'horn';
  if (open('helped', v.helped !== null)) return 'helped';
  if (open('fight', v.foeNear)) return 'fight';
  if (open('take', v.vein !== null)) return 'take';
  if (open('ride', v.told >= RIDE_AFTER && !v.foeNear)) return 'ride';
  return null;
}

/** Text with keys in it: "{walk}" is replaced by key caps. `giver`: who stands under the first golden mark. */
export function frontHint(s: FrontStepId, giver: string, vein: string, ride: { title: string; text: string }, say: { room?: string | null; helped?: string | null } = {}): { title: string; text: string } {
  switch (s) {
    case 'walk': return { title: 'Look around', text: 'Walk with {walk} or the arrow keys. Turn with the right mouse button, or {turn}.' };
    case 'talk': return { title: 'Somebody needs you', text: `${giver} stands under a golden mark. Go there and press {interact}.` };
    case 'accept': return { title: 'Say yes', text: `Talk to ${giver} again and accept with {enter}. Everybody with a golden mark has something for you.` };
    case 'follow': return { title: 'Follow the arrow', text: 'The golden arrow, above and at the right, points where you are needed. {map} opens the map.' };
    case 'take': return { title: vein, text: 'Things are made of this. Stand before it and press {interact}. It goes to your stores and takes no room in your bag. {stores} shows them.' };
    case 'ride': return ride;
    case 'horn': return { title: 'You need not go alone', text: 'Blow the war horn with {horn}: soldiers of ours come, march with you and fight beside you.' };
    case 'fight': return { title: 'Fight', text: 'Red names are theirs. {targetNext} picks one, {slots} are your attacks. Step out of red ground.' };
    case 'room': return { title: 'Make room', text: say.room === 'Disengage' ? 'Disengage is on {room}: one leap back, out of his reach. Then shoot while he comes after you.' : `${say.room ?? 'Frost Nova'} is on {room}: it slows whoever stands at you. Then a few steps back, and go on while he wades.` };
    case 'helped': return { title: 'Somebody helps them', text: `${say.helped ?? 'They are fed by a hall'}. Whoever clears that hall takes it away from them for three hours. Alone, do that first. {map} shows where it is.` };
    case 'loot': return { title: 'Search the dead', text: 'A beam of light marks what is yours. Stand close and press {interact}.' };
  }
}
