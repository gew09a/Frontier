import { haveOf, isMet, type Ask, type DidLog } from './did.ts';

/**
 * Talent points. There is one for every thing one does over here that one tells of afterwards, the first time one has done it: any fifteen of these,
 * and it does not matter which. So nobody has to win a land for them, and nobody has to do what he does not like. How long that takes: reckon.ts.
 * Nothing is saved but what has been done (did.ts); whoever changes this list has changed it for everybody, back to the first day.
 */
export const MOST_POINTS = 15;
export interface FirstDef { readonly id: string; readonly name: string; /** What one has to do, as one would say it to a friend. */ readonly text: string; /** And what there is to say about it afterwards. */ readonly said: string; readonly ask: Ask; readonly part: FirstPart }
export type FirstPart = 'out' | 'against' | 'hands';
export const FIRST_PARTS: Readonly<Record<FirstPart, string>> = { out: 'Out there', against: 'Against them', hands: 'With your own hands' };
const first = (part: FirstPart, id: string, name: string, what: Ask['what'], n: number, text: string, said: string, kinds?: true): FirstDef => ({ part, id, name, text, said, ask: { what, n, ...(kinds ? { kinds } : {}) } });

export const FIRSTS: readonly FirstDef[] = [
  // ── Out there ──
  first('out', 'own_camp', 'Four Pegs and a Fire', 'own_camp', 3, 'Make a camp of your own, away from everybody. Three times.', 'It is not much. But nobody told you where to put it.'),
  first('out', 'night_out', 'Till It Got Light', 'night_out', 1, 'Stay out from dusk till dawn, away from every banner of ours.', 'It got light. You had begun to have doubts about that.'),
  first('out', 'countries', 'Further than One Can See', 'country', 6, 'Set foot in six of the countries over here.', 'Six of them, and in none of them were you asked in.', true),
  first('out', 'old', 'Somebody Came Home', 'old', 1, 'Bring down one of the old beasts nobody has come home from.', 'You will never get the smell out. You do not want to.'),
  first('out', 'old_three', 'One for Each Wall', 'old', 3, 'Bring down three different old beasts.', 'Three of them. People have started asking you about the weather.', true),
  first('out', 'great', 'It Had a Shadow', 'great', 1, 'Be there when one of the great ones falls. Nobody does that alone.', 'It took a while to finish falling.'),
  first('out', 'cave', 'A Hole, and Its End', 'cave', 1, 'Go to the very end of a cave.', 'There was an end to it. One is never quite sure.'),
  first('out', 'caves', 'Mind Your Head', 'cave', 3, 'Go to the end of three different caves.', 'Three. You duck in doorways now, even in tents.', true),
  first('out', 'hall', 'In at the Front', 'hall', 1, 'Clear one of their halls to its end, alone or with others.', 'In at the front, out at the back, and nobody left to shut the door.'),
  first('out', 'halls', 'Every House on the Street', 'hall', 3, 'Clear three different halls.', 'Three. By now they ought to be locking them.', true),
  first('out', 'cache', 'Five Stones and a Box', 'cache', 1, 'Climb up to an ancient cache, and open it.', 'Whoever put it up there had better knees than you.'),
  first('out', 'beasts', 'One of Nearly Everything', 'beast', 40, 'Kill forty different kinds of what lives over here.', 'Forty. There is a book in it, if anybody can be found who wants to write it down.', true),
  // ── Against them ──
  first('against', 'picket', 'Nobody Has Reported', 'picket', 1, 'Take one of their pickets.', 'Tonight somebody is waiting for a report. He will be waiting for some time.'),
  first('against', 'pickets', 'All along the Road', 'picket', 6, 'Take six different pickets.', 'Six. They have run out of people who will volunteer for it.', true),
  first('against', 'camp', 'Somebody Else\'s Supper', 'camp', 1, 'Be there when a camp of theirs before one of their places falls.', 'There was something in the pot. It was not bad.'),
  first('against', 'captain', 'He Had a Name', 'captain', 1, 'Have a hand in the end of somebody who commands a place of theirs.', 'He told you what he was called. You have forgotten it. You will remember the axe.'),
  first('against', 'ward', 'Louder than It', 'ward', 1, 'Speak down a ward that hangs in a gate.', 'You still do not know what the words mean. Nor did the gate, in the end.'),
  first('against', 'banner', 'It Stayed Up', 'banner', 1, 'Stand by a banner of ours until they have stopped coming for it.', 'It is only cloth. You looked round at it eleven times.'),
  first('against', 'defended', 'They Wanted It Back', 'defended', 1, 'Hold a place of ours against those who come to have it back.', 'They wanted it back. One understands them. They cannot have it.'),
  first('against', 'warlord', 'An Empty Chair', 'warlord', 1, 'Be there when somebody falls who commands a whole land.', 'Nobody has sat down in it since. Not even you.'),
  first('against', 'gates', 'Shut the Door', 'gate', 2, 'Shut two of the gates they raise behind our lines.', 'Two. It is the singing one has to stop. The rest falls over by itself.'),
  first('against', 'wide_gate', 'It Had Been Open for a While', 'wide_gate', 1, 'Shut a gate of theirs that nobody has seen to, and that stands wide open.', 'Somebody should have been here earlier. That is always so. You were here.'),
  first('against', 'raid', 'It Was Our Wagon', 'raid', 2, 'Stop two bands of raiders on the road.', 'You gave it all back. Nearly all of it.'),
  first('against', 'thousand', 'A Thousand', 'vhar', 1000, 'Kill a thousand of theirs.', 'You stopped counting at three hundred. Somebody else went on.'),
  // ── With your own hands ──
  first('hands', 'masterpiece', 'Not Crooked', 'masterpiece', 1, 'Make something so well that you could not do it better.', 'You turned it round, and round again. It is not crooked anywhere.'),
  first('hands', 'marked', 'It Does One Thing Better', 'marked', 1, 'Put a mark on something at a bench.', 'It does one thing better than any other in the country. You keep trying it.'),
  first('hands', 'wagons', 'Beside It, Not Ahead', 'wagon', 2, 'Walk two wagons home to where they were going.', 'You smell of ox. Nobody up there minds, they all do.'),
  first('hands', 'loaded', 'Two Hands', 'load', 200, 'Load two hundred crates onto our wagons, one after the other.', 'Two hundred. Your back has asked to be mentioned.'),
  first('hands', 'built', 'It Is Straight, More or Less', 'build', 200, 'Lend a hand two hundred times with whatever we are building.', 'It is standing. You have told several people which bit of it is yours.'),
  first('hands', 'gave', 'Written Down in Ink', 'gave', 10, 'Bring goods for the stores of a place ten times.', 'They have given you a line of your own in the list. In ink.'),
  first('hands', 'spare', 'Somebody Is Wearing It', 'spare', 4, 'Hand in four pieces of gear for our soldiers.', 'Four people are standing a little longer. One of them has your old boots on.'),
  first('hands', 'helped', 'Up You Get', 'helped', 8, 'Get eight of our soldiers back on their feet.', 'Eight of them. One said thank you. The others could not talk yet.'),
  first('hands', 'mastered', 'Nothing Left to Hide', 'mastered', 1, 'Fight with one kind of weapon until it has nothing more to hide from you.', 'You no longer look where it goes. It goes there.'),
];
export const firstOf = (id: string): FirstDef | undefined => FIRSTS.find((f) => f.id === id);
export const isDone = (f: FirstDef, d: DidLog | undefined): boolean => isMet(d, f.ask);
export const firstsDone = (d: DidLog | undefined): readonly FirstDef[] => FIRSTS.filter((f) => isDone(f, d));
/** Points for talents: one for each first, until there is nothing more to be had for them. */
export const pointsOf = (d: DidLog | undefined): number => Math.min(MOST_POINTS, firstsDone(d).length);
export const farOn = (f: FirstDef, d: DidLog | undefined): { have: number; need: number } => ({ have: haveOf(d, f.ask), need: f.ask.n });
