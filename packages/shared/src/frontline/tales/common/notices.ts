import type { Work } from '../work.ts';

/** What hangs on a war board: several hands, all of them in a hurry. `{place}` is where it is to be done, `{here}` where it hangs. */
export interface Notice { name: string; text: string; wait: string; done: string }
export const NOTICES: Readonly<Record<Work, readonly Notice[]>> = {
  thin: [
    { name: 'Eight Fewer', text: 'There are too many of them before {place}, and they\'re too well fed.\n\nWhoever makes it eight fewer gets what it says below. Bring nothing back. We believe you.', wait: 'Eight of them, wherever you meet them.', done: 'Paid. Somebody has written under it: NINE. I COUNTED.' },
    { name: 'Practice', text: 'Wanted: somebody who has already done it once, to do it eight more times before {place}.\n\nThose who have never done it may also apply. There is plenty to go round.', wait: 'Eight Vhar. They count from both ends of the axe.', done: 'Paid. The word "wanted" has been crossed out, and somebody has written "much liked".' },
    { name: 'To Whom It May Concern', text: 'It concerns the Vhar before {place}. There were eight of them behind the latrine this morning, laughing.\n\nIt doesn\'t have to be the same eight.', wait: 'Eight. If they\'re laughing, so much the better.', done: 'Paid. Nobody is laughing now. Somebody has complained that it\'s got very quiet behind the latrine.' },
  ],
  picket: [
    { name: 'One to Three, Quietly', text: 'There\'s a picket of theirs on a road to {place}. It\'s behind their line. Whoever goes there is alone with it.\n\nThat\'s how we want it. No crowds. One to three, soft shoes.', wait: 'Round the end of their line, or through the gate behind one of their carts.', done: 'Paid. Under it somebody has drawn a shoe, and has crossed it out again.' },
    { name: 'Whoever Can Sit Still', text: 'Wanted: somebody who can lie in the grass until a gate goes up, and can run afterwards.\n\nThere\'s a picket on a road to {place}. It would be nice if there weren\'t. For one, two or three.', wait: 'Squad by squad. They change the watch at dusk.', done: 'Paid. The word "sit" has been underlined twice.' },
  ],
  breach: [
    { name: 'Five, for the Gate', text: 'Their line before {place} is shut again. Five people wanted who aren\'t doing anything this evening.\n\nBring something for the towers. Bring something to drink.', wait: 'The gate where our road goes through. Those before it, then those behind it.', done: 'Paid. Somebody has written: THREE OF US WERE ENOUGH. Somebody else has written: NO THEY WEREN\'T.' },
    { name: 'Open It Again', text: 'We had a hole in their line before {place}. They\'ve mended it. They mend it every time, one could nearly be touched.\n\nFive of us, once more.', wait: 'It opens where the gate is. If their fire burns, more of them come from next door.', done: 'Paid. "Once more" has been crossed out, and somebody has written "every time".' },
  ],
  bring: [
    { name: 'For the Camp before {place}', text: 'Our siege camp before {place} needs everything. Iron, wood, hides, meat. If you\'ve got something and don\'t know what it is, they need that as well.\n\nNobody has to fight for this one.', wait: 'Down our road, just before {place}, where the smoke is ours.', done: 'Paid. Somebody has added: MY SPOON WAS IN THAT SACK.' },
    { name: 'Alone Will Do', text: 'You don\'t need four friends to carry a sack. Our camp before {place} is living on nothing, and it\'s beginning to look like it.\n\nTake something there.', wait: 'Into its stores. They\'ll tell you what counts for how much.', done: 'Paid. There\'s a grease spot on the note now. It smells of supper.' },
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
  feeds: [
    { name: 'Somebody Is Feeding Them', text: 'They\'re getting fat at {whom}. It all goes through {hall}, near {place}.\n\nSee to it that nobody weighs anything for a while. It counts for more when different people go. Bring friends.', wait: 'In at the door, and on until there\'s nobody left who can count.', done: 'Paid. From over there one hears nothing any more at dinner time.' },
    { name: 'On an Empty Stomach', text: 'A hungry Vhar is a bad-tempered Vhar. There would be fewer of them, though, and we have thought about it for a long time.\n\n{hall}, near {place}. Bring friends. Eat before you go.', wait: 'Every sack for {whom} goes through there. Down to the last floor, please.', done: 'Paid. Somebody has asked whether you brought anything back. For a friend.' },
  ],
  arms: [
    { name: 'New Axes Over There', text: 'The axes at {whom} are new. Ours are not. They come out of {hall}, near {place}.\n\nPut the fire out. They\'ll light it again, so we\'ll be asking for this more than once.', wait: 'In at the door and down to the fire. Mind the sparks, they\'re somebody\'s living.', done: 'Paid. This morning one of them threw half an axe at us. We have kept it.' },
    { name: 'Too Hot in There', text: 'Everybody at {whom} suddenly has mail. We asked where from, and one of them told us, at some length, before we had finished.\n\n{hall}, near {place}. Bring friends and a dry shirt.', wait: 'As long as there is smoke over it there is somebody in it.', done: 'Paid. No smoke today. It\'s a pity about the view, everybody says so.' },
  ],
  mends: [
    { name: 'They Will Not Stay Down', text: 'We have hit the same man before {whom} three times this week. He waved the last time.\n\nSomebody mends them. It\'s done in {hall}, near {place}. Put the light out.', wait: 'Up to the light, and past whoever minds it.', done: 'Paid. He was hit again this morning, and that was all.' },
    { name: 'Light at Night', text: 'As long as there\'s a light in {hall}, near {place}, those who fall at {whom} get up again.\n\nWe don\'t want to know how. We want it dark. Bring friends.', wait: 'If it\'s light, they\'re at it.', done: 'Paid. It was so dark last night that two of us shook hands with each other by mistake.' },
  ],
  quiet: [
    { name: 'Nobody Lives There', text: 'Nobody lives in {hall}, near {place}. We broke it ourselves.\n\nSo we\'d like to know who works there at night. Please go and ask, all the way to the end. Not alone.', wait: 'If they say they were there first, that\'s true. It doesn\'t help.', done: 'Paid. It\'s been quiet for a night. Somebody says it\'s too quiet. He is always saying that.' },
    { name: 'Lights in {hall}', text: 'There have been lights in {hall} again. Nobody of ours has a key, and there is no lock.\n\nWhoever goes in may keep what he finds. Whoever doesn\'t come out may keep it as well.', wait: 'Near {place}. Go with somebody you would run back for.', done: 'Paid. The lights are out. The children are disappointed, they had given them names.' },
  ],
  hunt: [
    { name: 'Something Took the Washing', text: 'Something comes out of the old camps round {place} at night and takes things. Washing, a hen, the end of a rope with a goat on it.\n\nWe\'d like six fewer of whatever it is.', wait: 'Round the old camps. Anything that isn\'t one of us, and some of those who say they are.', done: 'Paid. The washing has come back. It\'s cleaner than before, and nobody wants to put it on.' },
    { name: 'Not a Dog', text: 'It has been said that what sits outside {place} in the evening is a dog. It is not a dog. We\'ve asked everybody who owns a dog.\n\nSix fewer of them, please, whatever they are.', wait: 'If it comes when you call it, bring it back and we\'ll all say sorry.', done: 'Paid. The notice about the missing dog has been taken down as well. We didn\'t like to ask.' },
  ],
  rift: [
    { name: 'Drums on the Wrong Side', text: 'There are drums near {here}, and {here} is ours. Their singers have raised a gate. We call it {what}.\n\nThree drums hold it open. Whoever breaks one has the next squad on his hands. Left alone, it grows.', wait: 'Three drums. Not alone. Let go when you are out of breath: nobody comes out then, and what is broken off stays off for a while.', done: 'Paid. It is so quiet that one hears the goats again. Somebody misses the beat. He has been spoken to.' },
    { name: 'They Have Found a Short Way', text: 'We watch the road all night, and they come out behind the cookhouse. Well, near {here}.\n\nPull {what} down before there are huts round it. After that they come at our banner from behind.', wait: 'Burst the drums. The gate comes down by itself then, and it is heavy.', done: 'Paid. We are burning it tonight. It takes some getting used to, the smell.' },
  ],
  den: [
    { name: 'Count Your Goats', text: 'We have counted them. We have counted them again, with the gate shut.\n\nWhat has them lives in {what}, near {here}, and it has brought its family. The old one has to go. The rest follow it.', wait: 'The big one. It is no use being polite to the small ones first.', done: 'Paid, in goats we now get to keep.' },
    { name: 'Something Has Come Home', text: 'It lived in {what}, near {here}, before there was a {here}. It has come back, and it eats out of our stores at night.\n\nWe are sorry about it. Take somebody along.', wait: 'One hears it breathe from the road. Then one is near enough.', done: 'Paid. The stores are shut at night all the same.' },
  ],
  ruin: [
    { name: 'They Are Knocking', text: 'Under the stones near {here} somebody knocks at night. It is not one of ours. We have asked all of ours.\n\nWe call it {what}. Go and see to it that they lie still, before they find the stairs.', wait: 'As many as knock. Listen first, it is easier to count them.', done: 'Paid. It was quiet last night. Nobody slept for listening.' },
    { name: 'Let Them Lie', text: 'Somebody has woken the dead in {what}, near {here}. If they get up, they take our watch, one a night, and he is never the one who snores.\n\nPut them back.', wait: 'If somebody is awake among them who ought to know better, him as well.', done: 'Paid. One of them left a shoe. We have buried it separately.' },
  ],
};
