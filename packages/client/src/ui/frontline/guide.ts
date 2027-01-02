/** The first quarter of an hour beyond the portal, one hint at a time. Like logic/guideVale.ts, whose words it shares where they fit: whatever has been done, in whatever way, is behind us. */
export type FrontStepId = 'walk' | 'talk' | 'accept' | 'follow' | 'take' | 'ride' | 'horn' | 'fight' | 'loot' | 'room' | 'helped' | 'low' | 'sell';
export const FRONT_GUIDE: readonly FrontStepId[] = ['walk', 'talk', 'accept', 'follow', 'take', 'ride', 'horn', 'fight', 'loot', 'room', 'helped', 'low', 'sell'];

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
  /** On foot behind their line, in no fight; and whether I have ever gone crouched. */ behind: boolean; low: boolean;
  /** Something to sell in the bag, or hardly any room left in it; and whether I have ever stood at a counter. */ toSell: boolean; traded: boolean;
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
    case 'low': return v.low;
    case 'sell': return v.traded;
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
  // Out there nobody hears the horn, and everything else can wait until one is home.
  if (open('low', v.behind)) return 'low';
  if (open('horn', v.hornHeard && v.told >= HORN_AFTER)) return 'horn';
  if (open('helped', v.helped !== null)) return 'helped';
  if (open('fight', v.foeNear)) return 'fight';
  if (open('take', v.vein !== null)) return 'take';
  if (open('sell', v.toSell && !v.foeNear && !v.behind)) return 'sell';
  if (open('ride', v.told >= RIDE_AFTER && !v.foeNear)) return 'ride';
  return null;
}

/** Text with keys in it: "{walk}" is replaced by key caps. `giver`: who stands under the first golden mark. */
export function frontHint(s: FrontStepId, giver: string, vein: string, ride: { title: string; text: string }, say: { room?: string | null; helped?: string | null } = {}): { title: string; text: string } {
  switch (s) {
    case 'walk': return { title: 'Moving', text: 'Move with {walk} or the arrow keys. Turn with the right mouse button or {turn}.' };
    case 'talk': return { title: 'Your first quest', text: `${giver} has a quest for you. Go to the golden marker and press {interact}.` };
    case 'accept': return { title: 'Accept the quest', text: `Talk to ${giver} and accept the quest with {enter}. Everybody with a golden marker has a quest for you.` };
    case 'follow': return { title: 'Follow the arrow', text: 'The golden arrow shows where to go next. {map} opens the map.' };
    case 'take': return { title: vein, text: 'This is a crafting material. Stand in front of it and press {interact}. It goes to your stores and takes no space in your bag. {stores} opens the stores.' };
    case 'ride': return ride;
    case 'horn': return { title: 'Call for help', text: 'Blow the war horn with {horn} to call soldiers. They will fight beside you for a while.' };
    case 'fight': return { title: 'Combat', text: 'Enemies have red names. {targetNext} selects the next enemy, {slots} are your attacks. Move out of red areas on the ground.' };
    case 'room': return { title: 'Keep your distance', text: say.room === 'Disengage' ? 'Press {room} to use Disengage. You jump back and can shoot while the enemy comes closer.' : `Press {room} to use ${say.room ?? 'Frost Nova'}. It slows enemies next to you, so you can step back and keep casting.` };
    case 'helped': return { title: 'Enemy supplies', text: `${say.helped ?? 'The Vhar here are supplied by a hall'}. Clear it to weaken them for three hours. {map} shows where it is.` };
    case 'low': return { title: 'Keep low', text: 'Press {descend} to crouch. You are slower, but enemies notice you later, especially in tall grass and woods.' };
    case 'sell': return { title: 'Selling', text: 'Sell what you don\'t need to any vendor. Look for the coin bag over their head and press {interact}.' };
    case 'loot': return { title: 'Looting', text: 'A beam of light marks loot for you. Stand next to it and press {interact}.' };
  }
}
