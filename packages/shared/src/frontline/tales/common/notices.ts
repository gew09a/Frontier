import type { Work } from '../work.ts';

/** What hangs on a war board: several hands, all of them in a hurry. `{place}` is where it is to be done, `{here}` where it hangs. */
export interface Notice { name: string; text: string; wait: string; done: string }
export const NOTICES: Readonly<Record<Work, readonly Notice[]>> = {
  thin: [
    { name: 'Eight Fewer', text: 'There are too many of them before {place}, and they\'re too well fed.\n\nWhoever makes it eight fewer gets what it says below. Bring nothing back. We believe you.', wait: 'Eight of them, wherever you meet them.', done: 'Paid. Somebody has written under it: NINE. I COUNTED.' },
    { name: 'Practice', text: 'Wanted: somebody who has already done it once, to do it eight more times before {place}.\n\nThose who have never done it may also apply. There is plenty to go round.', wait: 'Eight Vhar. They count from both ends of the axe.', done: 'Paid. The word "wanted" has been crossed out, and somebody has written "much liked".' },
    { name: 'To Whom It May Concern', text: 'It concerns the Vhar before {place}. There were eight of them behind the latrine this morning, laughing.\n\nIt doesn\'t have to be the same eight.', wait: 'Eight. If they\'re laughing, so much the better.', done: 'Paid. Nobody is laughing now. Somebody has complained that it\'s got very quiet behind the latrine.' },
  ],
  fire: [
    { name: 'Put That Light Out', text: 'There\'s a camp before {place} that one can see from here all night. People have complained about the light.\n\nBreak it. Any of them will do, they all shine.', wait: 'One of their camps before {place}, down to the last man.', done: 'Paid. It\'s dark now. Somebody has complained about the dark.' },
    { name: 'Early to Bed', text: 'Before {place} they sing until past midnight, and we know all the words by now, and none of the meaning.\n\nOne camp fewer would halve the choir.', wait: 'One camp before {place}. The tenors, if there\'s a choice.', done: 'Paid. People slept. Two of them now hum it at work, and are being spoken to.' },
  ],
  load: [
    { name: 'Hands Wanted', text: 'Wagons for {place}, in this yard, now.\n\nWe need anybody with two hands. Anybody with one hand should come as well, and say so beforehand.', wait: 'In the yard. Until the wagons are full, or you are.', done: 'Paid. Somebody has drawn a very small wagon here, and a very large crate.' },
    { name: 'It Will Not Load Itself', text: 'We\'ve tried leaving it beside the wagon and going away. It will not load itself.\n\nFive goes at it, please, for {place}. The heavy ones are at the bottom, so nobody has seen them yet.', wait: 'Five loads. Bend your knees.', done: 'Paid. Under it, in another hand: I HAVE SEEN THE HEAVY ONES.' },
  ],
  walk: [
    { name: 'Company for a Carter', text: 'A wagon goes from one of our places to the next every quarter of an hour or so. The carter would like somebody to talk to. Somebody with a weapon.\n\nWalk one of them home, whichever it is.', wait: 'Beside the wagon until it\'s there. He\'ll tell you about his brother.', done: 'Paid. The carter says you\'re a good listener. He says that to everybody who didn\'t run.' },
    { name: 'Lost: One Wagon', text: 'Lost, on the road: one wagon, two oxen, one carter. We\'d like not to have to write this again tomorrow.\n\nSee one of the others safely to where it\'s going.', wait: 'Any wagon of ours. All the way, not only the nice part.', done: 'Paid. The first line has been crossed out, and somebody has written: FOUND THE OXEN.' },
  ],
  raid: [
    { name: 'They Are on the Road', text: 'A party of theirs is on its way to {place}, on foot, in a good mood.\n\nIt would suit everybody if they didn\'t arrive.', wait: 'On the road to {place}. They don\'t hide. That\'s what\'s so rude about it.', done: 'Paid. We had put out chairs and everything.' },
  ],
  column: [
    { name: 'Soldiers for the Farmers', text: 'Soldiers are marching for {place}, to hold it. At the moment it\'s only held by whoever lives there.\n\nIf they never arrive, it stays that way.', wait: 'On a road of theirs, on the way to {place}. They march in step. You\'ll hear them.', done: 'Paid. In {place} somebody keeps coming out to look down the road.' },
    { name: 'They Have Asked for Help', text: '{place} has asked for help, and help is on its way, on foot, with drums.\n\nMeet it somewhere in between, and be unhelpful.', wait: 'Somewhere on their road to {place}. Follow the drums.', done: 'Paid. We\'ve got a drum now. Nobody has admitted to playing it.' },
  ],
  stuff: [
    { name: 'Wanted, in Any State', text: 'The stores of {here} are looking for {stuff}. {n} pieces. It doesn\'t have to be good. It has to be here.\n\nPlease don\'t bring any that has already been part of {here}.', wait: '{n} pieces of {stuff}. New to us, please.', done: 'Paid. It\'s been counted twice, and it was the same both times. They\'ve sent for somebody to look at it.' },
    { name: 'Out of It Again', text: 'We\'re out of {stuff} again. We know that we were out of it yesterday. That was another shortage.\n\n{n} pieces would get {here} through until the next one.', wait: '{n} pieces of {stuff}. Then we\'ll find out what we\'re out of next.', done: 'Paid. Below it somebody has begun the next notice, and left a gap for what it\'s about.' },
  ],
  thief: [
    { name: 'The Wrong Kind of Company', text: 'Somebody has been walking beside our wagons on the road to {place}, being helpful. Afterwards there was less on them.\n\nHe answers to {thief}. We\'d like him to stop answering.', wait: 'About halfway to {place}, a little way off the road. He\'ll wave.', done: 'Paid. Two sacks and a hat have come back. Nobody has lost a hat. We\'re asking round.' },
    { name: 'Do Not Buy It Back', text: 'If somebody on the road to {place} offers you a wheel, it\'s ours. He sold us the same one yesterday.\n\nHe goes by the name of {thief}. Settle it, and please don\'t bring us a receipt.', wait: 'Halfway to {place}. If he says it fell off a wagon, that\'s true.', done: 'Paid. The wheel\'s back on the wagon. It used to be the left one. It\'s the right one now.' },
  ],
  hunt: [
    { name: 'Something Took the Washing', text: 'Something comes out of the old camps round {place} at night and takes things. Washing, a hen, the end of a rope with a goat on it.\n\nWe\'d like six fewer of whatever it is.', wait: 'Round the old camps. Anything that isn\'t one of us, and some of those who say they are.', done: 'Paid. The washing has come back. It\'s cleaner than before, and nobody wants to put it on.' },
    { name: 'Not a Dog', text: 'It has been said that what sits outside {place} in the evening is a dog. It is not a dog. We\'ve asked everybody who owns a dog.\n\nSix fewer of them, please, whatever they are.', wait: 'If it comes when you call it, bring it back and we\'ll all say sorry.', done: 'Paid. The notice about the missing dog has been taken down as well. We didn\'t like to ask.' },
  ],
};
