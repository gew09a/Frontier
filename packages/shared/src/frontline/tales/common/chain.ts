import type { Step, WordPool, Words } from '../words.ts';

/** What a scout says when somebody else has already done the first thing he wanted. */
export const LATE: Readonly<Partial<Record<Step, string>>> = {
  camps: 'The {n} camps around {place} are already destroyed. Somebody got here before you.\n\nThat leaves {captain}, who is still inside.',
  captain: '{captain} is already dead. All that is left is the banner.\n\nPlant it at {place} and hold it until the Vhar give up.',
};
/** And when there is nothing left of it to do. */
export const OVER: Readonly<Partial<Record<Step, string>>> = {
  captain: '{captain} is dead and our banner is standing at {place}. The fight here is already won.\n\nTake your share of the reward.',
};
/** For how many a place is, after whatever is said of it. */
export const SIZED: readonly string[] = ['You will need a group of about {size} for this.', 'Bring a group of {size}.'];
/** Where nothing is dug across the road: next to the portal. */
export const PICKET_IN_THE_OPEN: Words = {
  name: 'Vhar Checkpoint',
  text: 'The Vhar have a checkpoint on the road to {place}. They stop every patrol we send that way.\n\nClear it out. They stand in groups of two or three, so take one group at a time.',
  wait: 'The checkpoint is beside the road to {place}.',
  done: 'Good. Our patrols can use the road again.',
};
/** Where the front moves (outposts/): their ring lies between us and the place, and where it lies is another matter every day. */
export const RING_WORDS: readonly Words[] = [
  {
    name: 'Break Their Ring',
    text: 'The Vhar have surrounded us. Their outposts stand within sight of each other, all the way around, and some of them block the way to {place}.\n\nPick one and clear it. Then stand at the fire until our banner is up, and hold the spot until our soldiers arrive.',
    wait: 'Look for the smoke of their campfires. Clear an outpost near {place}.',
    done: 'Good. That is one hole in their ring, and our soldiers are using it already.',
  }, {
    name: 'An Outpost near {place}',
    text: 'We can\'t get to {place} while the Vhar hold the ground in front of it. A few soldiers sit at every fire, and patrols walk between them.\n\nClear one of the outposts. The others nearby will send help, so be quick.',
    wait: 'The outposts are marked on your map. Clear one near {place}.',
    done: 'Well done. They will try to close the gap, so let\'s keep pushing.',
  }, {
    name: 'Push the Front',
    text: 'Our lines end well before {place}. Every outpost we take moves them forward.\n\nTake one from the Vhar. A small group is enough for a campfire. Bring more people for a camp with a barricade.',
    wait: 'Clear a Vhar outpost near {place}.',
    done: 'Our people are already setting up camp there.',
  },
];
export const RING_GO = 'The scout is beside the road to {place}, on our side of the Vhar outposts.';
/** From theirs to ours, in the words of whoever happens to lie before it. Nothing here may be true of one place only. */
export const EVERYWHERE: WordPool = {
  go: [
    {
      name: 'Scout {place}',
      text: 'The Vhar still hold {place}. One of our scouts is watching it from the road.\n\nFind the scout and get a report on the defenses.',
      wait: 'The scout is hiding beside the road, just before {place}.',
      done: 'I\'m glad they sent somebody. Keep your head down and I\'ll show you what we\'re up against.',
    }, {
      name: 'The Road to {place}',
      text: 'We want to take {place} next, but we don\'t know enough about it yet.\n\nFollow the road there and speak with our scout.',
      wait: 'Look for the scout beside the road before you reach {place}.',
      done: 'You made it. I have been watching them since yesterday, and I know where they are weak.',
    }, {
      name: 'No Word from {place}',
      text: 'Our scout near {place} should have reported by now. Something may have gone wrong.\n\nGo there and find out what the Vhar are doing.',
      wait: 'The scout was last seen beside the road to {place}.',
      done: 'I\'m all right. There were too many patrols on the road for me to get back.',
    },
  ],
  picket: [
    {
      name: 'Behind the Line',
      text: 'The Vhar have a checkpoint behind their line, on a road to {place}. Their supplies pass through it.\n\nGo around the line or slip through the gate when it opens, then clear the checkpoint.',
      wait: 'The checkpoint is on a road behind the Vhar line. A small group has a better chance of getting in.',
      done: 'Well done. Their supplies will have to take the long way around now.',
    }, {
      name: 'Cut Their Supplies',
      text: 'Every wagon the Vhar send to {place} stops at a checkpoint on the road. Without it, the defenders will run short of supplies.\n\nGet behind their line and clear the checkpoint.',
      wait: 'Look for a few tents beside the road, behind the Vhar line.',
      done: 'That will hurt them. The next wagon won\'t find anybody there to protect it.',
    }, {
      name: 'Raid the Checkpoint',
      text: 'There is a Vhar checkpoint on one of the roads around {place}. It is behind their line, and only a few soldiers guard it.\n\nSneak past the line and clear it out.',
      wait: 'Stay away from the towers and take the soldiers one group at a time.',
      done: 'Good work. With that checkpoint gone, their patrols are weaker.',
    },
  ],
  line: [
    {
      name: 'Break the Line',
      text: 'A Vhar line blocks the road to {place}. We can\'t bring our wagons through until it is broken.\n\nBring a group of five, attack the gate and defeat the guards who come out.',
      wait: 'Attack where the road meets the line. Kill the guards at the gate first.',
      done: 'The line is open. The Vhar will rebuild it, so let\'s use the time we have.',
    }, {
      name: 'Storm the Gate',
      text: 'The Vhar have closed the road to {place} with a wall, towers and a gate. There is no other way through for our army.\n\nTake a group of five and storm the gate.',
      wait: 'The gate is on the road to {place}. If the watch fire is lit, more Vhar are coming.',
      done: 'We have a way through. I\'ll tell our wagons to get moving before the Vhar close it again.',
    },
  ],
  goods: [
    {
      name: 'Supply the Siege Camp',
      text: 'We need a siege camp at {place} before we can attack. Our soldiers can\'t build it without materials.\n\nBring iron, wood, hides or meat to the camp.',
      wait: 'The siege camp is on our side of {place}, beside the road.',
      done: 'That helps a lot. Once the camp stands, you can recover there instead of walking all the way back.',
    }, {
      name: 'Build the Siege Camp',
      text: 'We are building a siege camp outside {place}. The supply wagons are too slow and the builders are waiting for materials.\n\nBring them iron, wood, hides or meat.',
      wait: 'Hand the materials in at the stores of the siege camp near {place}.',
      done: 'The builders can go on now. We\'ll need the camp when the attack begins.',
    },
  ],
  camps: [
    {
      name: 'Destroy the Camps',
      text: 'There are {n} Vhar camps around {place}. As long as they stand, we can\'t get near it.\n\nBring a group of {size} and destroy all of them.',
      wait: 'The camps are around {place}. Take them one at a time.',
      done: 'All of the camps are gone. Now we can go after {captain}.',
    }, {
      name: 'Clear the Way',
      text: 'The Vhar guard {place} with {n} camps. If we attack now, they will come at us from behind.\n\nGather a group of {size} and clear the camps first.',
      wait: 'There are {n} camps around {place}. Kill everybody in them.',
      done: 'Well fought. There is nobody left out there to help {captain}.',
    },
  ],
  captain: [
    {
      name: 'Take {place}',
      text: 'The Vhar at {place} follow {captain}. Kill their leader and they will lose the place.\n\nThen plant our banner and hold it while they try to take it back.',
      wait: 'Kill {captain}, then plant the banner and stay close to it.',
      done: '{place} is ours. I\'ll send for the wagons so we can start building.',
    }, {
      name: 'The Fight for {place}',
      text: 'The camps are gone and {captain} has nowhere to run. This is our chance to take {place}.\n\nKill {captain}, plant our banner and defend it.',
      wait: 'The Vhar will attack the banner in waves. Don\'t chase them too far.',
      done: 'We did it. The Vhar have lost {place}, and our settlers can move in.',
    },
  ],
  wagon: [
    {
      name: 'Escort the Wagons',
      text: 'We hold {place}, but nobody can live there yet. The wagons with our settlers are being loaded now.\n\nHelp load them, then protect them on the road to {place}.',
      wait: 'Help at the wagon yard first, then stay with the wagons until they arrive.',
      done: 'Everybody made it here safely. We\'ll start putting up the tents.',
    }, {
      name: 'Settlers for {place}',
      text: 'Our banner stands at {place}. Now we need people and supplies there before the Vhar come back.\n\nLoad the wagons and escort them on the road.',
      wait: 'The wagons are in the yard. The Vhar will try to ambush them on the way.',
      done: 'Thank you for bringing us here. There is a lot of work to do.',
    },
  ],
  build: [
    {
      name: 'Wood for the Palisade',
      text: 'All we have at {place} is tents, and the Vhar will attack again. We need a palisade.\n\nBring me eight pieces of wood so we can start building.',
      wait: 'You can cut wood in the forests nearby.',
      done: 'This is enough for the first section. My people will start on it right away.',
    }, {
      name: 'Protect {place}',
      text: 'There is nothing between us and the next Vhar attack. The builders are ready, but they have run out of wood.\n\nBring me eight pieces of wood for the palisade.',
      wait: 'Any kind of wood will do.',
      done: 'Good, that is what we needed. We\'ll sleep better behind a wall.',
    },
  ],
  after: [
    {
      name: 'Clear the Old Camps',
      text: 'The Vhar are gone, but wild animals, bandits and undead have moved into their old camps around {place}.\n\nKill eight of them so the settlers can go outside safely.',
      wait: 'Look in the old Vhar camps around {place}.',
      done: 'Thank you. The settlers can use the fields again.',
    }, {
      name: 'Unwanted Neighbors',
      text: 'Something in the abandoned camps near {place} has been attacking our livestock at night.\n\nGo there and kill eight of whatever you find.',
      wait: 'The abandoned camps are just outside {place}.',
      done: 'It was quiet last night. The farmers asked me to thank you.',
    },
  ],
};
/** Whoever lies before a place, and whoever runs it afterwards, as long as nobody has written down who that is. */
export const LOOKOUTS: readonly { title: string; look: string; lines: readonly string[] }[] = [
  { title: 'Scout', look: 'folk_trapper', lines: ['Keep your voice down. There are Vhar close by.'] },
  { title: 'Scout', look: 'folk_huntress', lines: ['They change the guard at dusk.'] },
  { title: 'Scout', look: 'folk_warden', lines: ['I report everything they do to the captain.'] },
];
export const STEWARDS: readonly { title: string; look: string; lines: readonly string[] }[] = [
  { title: 'Steward', look: 'folk_reeve', lines: ['We need more people here if we\'re going to hold this place.'] },
  { title: 'Steward', look: 'folk_corporal', lines: ['Let me know if you need anything while you\'re here.'] },
];
