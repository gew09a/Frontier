import { FRONT_ON } from '../outposts/switch.ts';
import { haveOf, isMet, type Ask, type DidLog } from './did.ts';

/**
 * Talent points. There is one for every thing one does over here that one tells of afterwards, the first time one has done it: any fifteen of these,
 * and it does not matter which. So nobody has to win a land for them, and nobody has to do what he does not like. How long that takes: reckon.ts.
 * Nothing is saved but what has been done (did.ts); whoever changes this list has changed it for everybody, back to the first day.
 */
export const MOST_POINTS = 15;
export interface FirstDef { readonly id: string; readonly name: string; /** What one has to do, as one would say it to a friend. */ readonly text: string; /** And what there is to say about it afterwards. */ readonly said: string; readonly ask: Ask; readonly part: FirstPart }
export type FirstPart = 'out' | 'against' | 'hands';
export const FIRST_PARTS: Readonly<Record<FirstPart, string>> = { out: 'Exploration', against: 'Combat', hands: 'Work' };
const first = (part: FirstPart, id: string, name: string, what: Ask['what'], n: number, text: string, said: string, kinds?: true): FirstDef => ({ part, id, name, text, said, ask: { what, n, ...(kinds ? { kinds } : {}) } });

export const FIRSTS: readonly FirstDef[] = [
  // ── Out there ──
  first('out', 'own_camp', 'Under the Stars', 'own_camp', 3, 'Set up your own camp three times.', 'You can rest, cook and craft at your own camp.'),
  first('out', 'night_out', 'A Night Outside', 'night_out', 1, 'Stay outside from dusk till dawn, away from our banners.', 'You made it through the night.'),
  first('out', 'countries', 'Explorer', 'country', 6, 'Visit six different regions.', 'You have seen a good part of this country.', true),
  first('out', 'old', 'Beast Hunter', 'old', 1, 'Help kill one of the old beasts.', 'Old beasts carry rare materials for marks.'),
  first('out', 'old_three', 'Big Game', 'old', 3, 'Help kill three different old beasts.', 'You know how to deal with old beasts now.', true),
  first('out', 'great', 'World Boss', 'great', 1, 'Help kill one of the world bosses.', 'It took a whole group to bring it down.'),
  first('out', 'cave', 'Cave Explorer', 'cave', 1, 'Reach the end of a cave.', 'There are more caves to explore.'),
  first('out', 'caves', 'Deep Underground', 'cave', 3, 'Reach the end of three different caves.', 'You have seen more caves than most.', true),
  first('out', 'hall', 'Behind the Walls', 'hall', 1, 'Clear one of the Vhar halls, alone or with others.', 'The Vhar at the front will feel the loss.'),
  first('out', 'halls', 'Nothing Left Standing', 'hall', 3, 'Clear three different halls.', 'You have cleared every kind of Vhar hall.', true),
  first('out', 'cache', 'Treasure Hunter', 'cache', 1, 'Climb up to an ancient cache and open it.', 'The cache fills up again after a week.'),
  first('out', 'beasts', 'Big Hunter', 'beast', 40, 'Kill 40 different kinds of creatures.', 'You know most of the creatures in this country.', true),
  // ── Against them ──
  first('against', 'picket', 'Road Clear', 'picket', 1, FRONT_ON ? 'Clear a Vhar outpost.' : 'Clear a Vhar checkpoint.', FRONT_ON ? 'One hole more in their lines.' : 'One road less for the Vhar to use.'),
  first('against', 'pickets', 'Roads Clear', 'picket', 6, FRONT_ON ? 'Clear six different Vhar outposts.' : 'Clear six different Vhar checkpoints.', 'The Vhar have a hard time moving supplies now.', true),
  first('against', 'camp', 'Camp Destroyed', 'camp', 1, 'Help destroy a Vhar camp.', 'That is one camp less around our target.'),
  first('against', 'captain', 'Captain Down', 'captain', 1, 'Help kill a Vhar captain.', 'Captains carry rare materials for marks.'),
  first('against', 'ward', 'Ward Breaker', 'ward', 1, 'Break the ward on a fortress gate.', 'The way into the fortress is open.'),
  first('against', 'banner', 'Hold the Banner', 'banner', 1, 'Defend one of our banners until it is secure.', 'The place is ours now.'),
  first('against', 'defended', 'Defender', 'defended', 1, 'Defend one of our settlements against an attack.', 'The settlement is safe for now.'),
  first('against', 'warlord', 'Warlord Down', 'warlord', 1, 'Help kill a Vhar warlord.', 'A whole region has been freed.'),
  first('against', 'gates', 'Gate Closed', 'gate', 2, 'Close two war gates.', 'No more soldiers will come through them.'),
  first('against', 'wide_gate', 'Closing the Road', 'wide_gate', 1, 'Close a war gate that is fully open.', 'That was the most dangerous kind of war gate.'),
  first('against', 'raid', 'Wagon Guard', 'raid', 2, 'Defeat two groups of raiders on the road.', 'The drivers are grateful for your help.'),
  first('against', 'thousand', 'A Thousand Vhar', 'vhar', 1000, 'Kill 1,000 Vhar.', 'The Vhar know your name by now.'),
  // ── With your own hands ──
  first('hands', 'masterpiece', 'Masterpiece', 'masterpiece', 1, 'Craft an item of the highest quality.', 'It does not get any better than this.'),
  first('hands', 'marked', 'Marked', 'marked', 1, 'Add a mark to an item at a bench.', 'You can replace the mark at any bench.'),
  first('hands', 'wagons', 'Safe Arrival', 'wagon', 2, 'Escort two wagons to their destination.', 'The supplies arrived safely.'),
  first('hands', 'loaded', 'Hard Worker', 'load', 200, 'Load 200 crates onto our wagons.', 'The wagons leave sooner with your help.'),
  first('hands', 'built', 'Builder', 'build', 200, 'Help our builders 200 times.', 'You have helped to build our settlements.'),
  first('hands', 'gave', 'Supplier', 'gave', 10, 'Hand in materials at our stores ten times.', 'The stores are fuller thanks to you.'),
  first('hands', 'spare', 'Armorer', 'spare', 4, 'Hand in four pieces of gear for our soldiers.', 'Our soldiers last longer with better gear.'),
  first('hands', 'helped', 'Back on Your Feet', 'helped', 8, 'Revive eight of our soldiers.', 'They are back in the fight.'),
  first('hands', 'mastered', 'Weapon Master', 'mastered', 1, 'Fight with one kind of weapon until you have mastered it.', 'You have learned the special bonus of this weapon.'),
];
export const firstOf = (id: string): FirstDef | undefined => FIRSTS.find((f) => f.id === id);
export const isDone = (f: FirstDef, d: DidLog | undefined): boolean => isMet(d, f.ask);
export const firstsDone = (d: DidLog | undefined): readonly FirstDef[] => FIRSTS.filter((f) => isDone(f, d));
/** Points for talents: one for each first, until there is nothing more to be had for them. */
export const pointsOf = (d: DidLog | undefined): number => Math.min(MOST_POINTS, firstsDone(d).length);
export const farOn = (f: FirstDef, d: DidLog | undefined): { have: number; need: number } => ({ have: haveOf(d, f.ask), need: f.ask.n });
