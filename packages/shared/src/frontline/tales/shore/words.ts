import type { NodeId } from '../../types.ts';
import type { NodeWords } from '../words.ts';
import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, SEAT, STAIR, WINDGATE } from './nodes.ts';

/** What the people of the Far Shore say about its nodes on their way to being ours. */
export const WORDS: Readonly<Partial<Record<NodeId, NodeWords>>> = {
  [STAIR]: {
    go: {
      name: 'Scout Northwatch',
      text: 'The Vhar watch the whole coast from Northwatch, a fort on the cliffs to the north. We can\'t move until we take it.\n\nTamsin\'s brother Rook is up there. Find him and get his report.',
      wait: 'Follow the road north. Rook is hiding in the grass below the fort.',
      done: 'Stay low. They have guards on every side, but I\'ve found a way in.',
    },
    camps: {
      name: 'Camps at Northwatch',
      text: 'There are {n} camps in front of Northwatch, and they will all come running if we attack the fort first.\n\nBring a group of {size} and destroy the camps. Blow your war horn if you need more soldiers.',
      late: 'The {n} camps in front of the fort are already destroyed. I watched it from here.\n\nNow we can get into the fort and find {captain}.',
      wait: 'The {n} camps are in front of the fort. Attack one group at a time.',
      done: 'That\'s all of the camps. Now we can get into the fort.',
    },
    captain: {
      name: 'Take Northwatch',
      text: '{captain} commands the fort. Clear the yards behind the camps and you will find him at the back.\n\nKill him, plant our banner and hold it. The Vhar will try to take it back.',
      late: '{captain} is already dead. All that is left is our banner.\n\nPlant it at Northwatch and hold it until the Vhar give up.',
      over: '{captain} is dead and our banner is standing. The fort is ours.\n\nTake your share of the reward.',
      wait: 'Clear the yards first, then kill {captain} and plant the banner.',
      done: 'Northwatch is ours. From up here we can see every move the Vhar make.',
    },
    wagon: {
      name: 'Settlers for Northwatch',
      text: 'We need people at Northwatch before the Vhar come back. Two wagons are waiting at the portal.\n\nHelp load them, then escort them up the north road.',
      wait: 'The wagons are in the yard at Portal Camp. Stay close to them on the road.',
      done: 'We made it. I\'m Marn Askew, and I\'ll be running this place. Thank you for bringing us here.',
    },
    build: {
      name: 'Wood for Northwatch',
      text: 'The Vhar left the walls of Northwatch in bad shape, and we have nothing to repair them with.\n\nBring me eight pieces of wood for a palisade.',
      wait: 'You can cut wood in the forest near Portal Camp.',
      done: 'Good, we can start building today.',
    },
  },
  [MEADOW]: {
    go: {
      name: 'Scout Greenfield',
      text: 'Greenfield is a farming village to the east. The Vhar took it over, and its fields feed their army.\n\nWil is watching the village for us. Find him and ask what he has seen.',
      wait: 'Follow the east road. Wil is beside it, just before Greenfield.',
      done: 'I\'ve been watching them since yesterday. There are more soldiers here than we expected.',
    },
    camps: {
      name: 'Soldiers at Greenfield',
      text: 'The Vhar have {n} camps around Greenfield. They hide in the tall grass and attack anybody who comes near.\n\nBring a group of {size} and destroy the camps.',
      wait: 'There are {n} camps around the village. Watch the tall grass.',
      done: 'The camps are gone. The Vhar in the village are on their own now.',
    },
    captain: {
      name: 'Take Greenfield',
      text: 'The Vhar in Greenfield follow {captain}. She has driven most of the farmers out of the village.\n\nKill her, plant our banner and hold it when the Vhar attack.',
      wait: 'Kill {captain}, then stay close to the banner.',
      done: 'It\'s over. The farmers can come home, and we\'ll have grain for the winter.',
    },
    wagon: {
      name: 'Settlers for Greenfield',
      text: 'We want to send people to Greenfield so the fields don\'t go to waste. The wagons are being loaded now.\n\nHelp load them, then escort them along the east road.',
      wait: 'The wagons are in the yard. Stay with them until they reach Greenfield.',
      done: 'So this is Greenfield. I\'m Nessa Coyle. I\'ll be in charge here, and I also tan hides.',
    },
    build: {
      name: 'Wood for Greenfield',
      text: 'Greenfield has never had a wall. If the Vhar attack tonight, we can\'t stop them.\n\nBring me eight pieces of wood for a palisade.',
      wait: 'There is little wood around the fields. Look for trees along the edge of the forest.',
      done: 'Thank you. We\'ll put up the first section before dark.',
    },
    after: {
      name: 'Wild Animals at Greenfield',
      text: 'Now that the Vhar are gone, wild animals and bandits have moved into their old camps. The farmers are afraid to go out to the fields.\n\nKill eight of them.',
      wait: 'The old camps are around the village.',
      done: 'The farmers are back at work. Thank you.',
    },
  },
  [BELLOWS]: {
    go: {
      name: 'Scout Northwood Mill',
      text: 'The Vhar make weapons and siege engines at Northwood Mill, deep in the northern forest.\n\nAsh Merrin has been watching them. Find her and learn how the mill is guarded.',
      wait: 'Follow the road into the forest. Ash is just before the mill.',
      done: 'They never stop working. If we want to end this, we have to take the whole mill.',
    },
    camps: {
      name: 'Camps at Northwood Mill',
      text: 'The Vhar guard Northwood Mill with {n} camps.\n\nBring a group of {size} and destroy all of them. The work won\'t stop until the guards are gone.',
      wait: 'All {n} camps are around the mill.',
      done: 'That was the last of the guards. Only {captain} and the workers are left.',
    },
    captain: {
      name: 'Take Northwood Mill',
      text: '{captain} runs Northwood Mill and drives his workers day and night. He fights with a heavy hammer.\n\nKill him, plant our banner and hold it.',
      wait: 'Move out of the way when {captain} raises his hammer.',
      done: 'The mill is ours. Now it can work for us.',
    },
    wagon: {
      name: 'Smiths for Northwood Mill',
      text: 'Our smiths can use the forges at Northwood Mill, but they need their tools there.\n\nHelp load the wagons, then escort them to the mill.',
      wait: 'The wagons are in the yard. They are heavy, so they move slowly.',
      done: 'These are good forges. I\'m Gudrun Pell. I\'ll have them running by tomorrow.',
    },
    build: {
      name: 'Wood for the Mill',
      text: 'The Vhar burned the palisade at Northwood Mill when they left. We need to put up a new one.\n\nBring me eight pieces of wood.',
      wait: 'There are plenty of trees in the forest around the mill.',
      done: 'That will do. My people will start on the palisade right away.',
    },
    after: {
      name: 'Clear the Forest Camps',
      text: 'Something has moved into the old Vhar camps around the mill. Two of my workers were attacked this week.\n\nKill eight of whatever you find there.',
      wait: 'The old camps are in the forest around the mill.',
      done: 'My workers feel a lot safer now. Thank you.',
    },
  },
  [BOUGH]: {
    go: {
      name: 'Scout Stonehill Quarry',
      text: 'The Vhar cut stone for their fortresses at Stonehill Quarry, south of the river.\n\nPerrin Loe is watching the quarry. Go there and hear his report.',
      wait: 'Follow the road to the quarry. Perrin is waiting beside it.',
      done: 'Every day they send a load of stone east. They must be building something big.',
    },
    camps: {
      name: 'Camps at Stonehill Quarry',
      text: 'There are {n} Vhar camps around Stonehill Quarry. The soldiers guard the stone and the road.\n\nBring a group of {size} and destroy the camps.',
      wait: 'All {n} camps are close to the quarry.',
      done: 'The guards are gone. Now we can go into the quarry.',
    },
    captain: {
      name: 'Take Stonehill Quarry',
      text: '{captain} is in charge of the quarry. He knows some magic, so don\'t let him finish his spells.\n\nKill him, plant our banner and hold it.',
      wait: 'Interrupt {captain} when he starts casting.',
      done: 'Now we have all the stone we need for our own walls.',
    },
    wagon: {
      name: 'Workers for the Quarry',
      text: 'We have stonecutters and carpenters who can work at Stonehill Quarry, but the road is dangerous.\n\nHelp load the wagons, then escort them there.',
      wait: 'The wagons are in the yard. Stay with them on the road.',
      done: 'That\'s a good quarry. I\'m Wat Hollin. We\'ll start cutting as soon as the tents are up.',
    },
    build: {
      name: 'Wood for the Quarry',
      text: 'We have plenty of stone at the quarry but nothing to build scaffolds and a palisade with.\n\nBring me eight pieces of wood.',
      wait: 'Any kind of wood will do.',
      done: 'Thank you. We can start building now.',
    },
    after: {
      name: 'Danger at the Quarry',
      text: 'Wolves, bandits and undead have settled in the old Vhar camps. My workers won\'t go near that side of the quarry.\n\nKill eight of them.',
      wait: 'The old camps are around the quarry.',
      done: 'Good. We can work on both sides of the quarry again.',
    },
  },
  [BRIDGE]: {
    go: {
      name: 'Scout Longbridge',
      text: 'Longbridge has the only bridge over the lower river. The Vhar hold it, and we can\'t get our wagons across.\n\nFinn Ottery is hiding down by the river. Find him.',
      wait: 'Follow the road to the river. Finn is on our side of the bridge.',
      done: 'They check everybody who crosses the bridge. We won\'t get over it without a fight.',
    },
    camps: {
      name: 'Camps at Longbridge',
      text: 'The Vhar have {n} camps around Longbridge. We have to defeat them before we can take the bridge.\n\nBring a group of {size} and destroy all of them.',
      wait: 'All {n} camps are near the village.',
      done: 'That\'s all of them. Now we go for the bridge.',
    },
    captain: {
      name: 'Take Longbridge',
      text: '{captain} holds the bridge and makes everybody pay to cross. The villagers hate him.\n\nKill him, plant our banner and hold it.',
      wait: '{captain} is in the village. The Vhar will send more soldiers for the bridge, so stay near the banner.',
      done: 'The bridge is ours. Our army can cross the river now.',
    },
    wagon: {
      name: 'Settlers for Longbridge',
      text: 'The land around Longbridge is good for farming. We are sending people there with seed for the spring.\n\nHelp load the wagons, then escort them to the bridge.',
      wait: 'The wagons are in the yard. Stay with them until they reach Longbridge.',
      done: 'We\'ll plant as soon as we can. I\'m Osric Tull, and I\'ll look after the bridge.',
    },
    build: {
      name: 'Wood for Longbridge',
      text: 'The Vhar only built a gate at one end of the bridge. We need to protect both sides.\n\nBring me eight pieces of wood.',
      wait: 'There are trees along the river.',
      done: 'That\'s enough for the other gate. Thank you.',
    },
    after: {
      name: 'Raids on the Hen Houses',
      text: 'Something comes out of the old Vhar camps at night and takes our hens.\n\nGo there and kill eight of whatever you find.',
      wait: 'The old camps are just outside Longbridge.',
      done: 'We didn\'t lose a single hen last night. Thank you.',
    },
  },
  [WINDGATE]: {
    go: {
      name: 'Scout Highridge Mine',
      text: 'The Vhar get most of their iron from Highridge Mine in the eastern hills. It is well guarded.\n\nBess Barrow went up there yesterday. Find her and hear what she knows.',
      wait: 'Follow the road up into the hills. Bess is just before the mine.',
      done: 'It\'s cold and windy up here, but I have a good view. I can show you all of their camps.',
    },
    camps: {
      name: 'Camps at Highridge Mine',
      text: 'There are {n} Vhar camps around Highridge Mine.\n\nBring a group of {size} and destroy them. We can\'t get to the mine while the guards are there.',
      wait: 'All {n} camps are near the mine.',
      done: 'The camps are gone, and the road to the mine is open.',
    },
    captain: {
      name: 'Take Highridge Mine',
      text: '{captain} commands the guards at the mine. She is the best slinger they have, so get close to her quickly.\n\nKill her, plant our banner and hold it.',
      wait: 'Don\'t stay at a distance from {captain}.',
      done: 'We have the mine. The Vhar will soon run short of iron.',
    },
    wagon: {
      name: 'Miners for Highridge',
      text: 'Our miners are ready to leave for Highridge Mine. They have a lot of tools and need protection.\n\nHelp load the wagons, then escort them into the hills.',
      wait: 'The wagons are in the yard. Stay with them on the road.',
      done: 'That was a long climb. I\'m Alder Garth. We\'ll have the mine working again soon.',
    },
    build: {
      name: 'Wood for Highridge Mine',
      text: 'The wind tore down our first fence. We need heavy wood for a proper palisade.\n\nBring me eight pieces.',
      wait: 'You can find trees lower down in the hills.',
      done: 'This is strong enough. The next storm won\'t knock it over.',
    },
    after: {
      name: 'Clear the Mine Camps',
      text: 'The old Vhar camps around the mine are full of wolves and undead. We can\'t send our miners out like this.\n\nKill eight of them.',
      wait: 'The old camps are around the mine.',
      done: 'The miners will be glad to hear it. Thank you.',
    },
  },
  [LANTERN]: {
    go: {
      name: 'Scout Eastbrook',
      text: 'Eastbrook is the last village before the enemy fortress in the east. Vhar sorcerers have been seen there.\n\nYorick Inkpen is watching it. Find him and read his notes.',
      wait: 'Follow the road to Eastbrook. Yorick is waiting just before the village.',
      done: 'I\'m glad you\'re here. There is a strange fire burning in the village every night.',
    },
    camps: {
      name: 'Camps at Eastbrook',
      text: 'There are {n} Vhar camps around Eastbrook.\n\nBring a group of {size} and destroy them before we go into the village.',
      wait: 'All {n} camps are outside the village.',
      done: 'Nobody is left out there. Now we have to deal with the sorcerer.',
    },
    captain: {
      name: 'Take Eastbrook',
      text: '{captain} rules the village. He is a sorcerer and burns anybody who disobeys him.\n\nKill him, plant our banner and hold it.',
      wait: 'Step out of the fire when {captain} casts his spells.',
      done: 'He\'s dead. The people of Eastbrook have nothing to fear from him anymore.',
    },
    wagon: {
      name: 'Settlers for Eastbrook',
      text: 'The people of Eastbrook need food and blankets, and we need the village as a base in the east.\n\nHelp load the wagons, then escort them there.',
      wait: 'The wagons are in the yard. It\'s safer to travel by day.',
      done: 'What a pretty village. I\'m Lotte Hythe. Thank you for bringing us here safely.',
    },
    build: {
      name: 'Wood for Eastbrook',
      text: 'Eastbrook is closer to the enemy fortress than any other village. We need a wall around it soon.\n\nBring me eight pieces of wood.',
      wait: 'There are trees along the brook.',
      done: 'Thank you. I\'ll sleep better once this is up.',
    },
    after: {
      name: 'Lights in the Old Camps',
      text: 'At night we see lights in the old Vhar camps, but no soldiers have been there for days.\n\nFind out what it is and kill eight of them.',
      wait: 'The old camps are around the village.',
      done: 'So it was only wild animals and undead. That\'s bad enough. Thank you.',
    },
  },
  [SEAT]: {
    go: {
      name: 'Scout Eastgate',
      text: 'Eastgate is the Vhar fortress that guards the way out of this region. Their warlord commands the whole coast from there.\n\nDessa Yarrow is watching the walls. Find her.',
      wait: 'Follow the road east until you see the fortress. Dessa is beside the road.',
      done: 'There it is. The walls are old and strong, and I\'ve never seen so many soldiers in one place.',
    },
    camps: {
      name: 'Camps at Eastgate',
      text: 'There are {n} camps outside the walls of Eastgate. We can\'t reach the gate while they are there.\n\nBring a group of {size} and destroy all of them.',
      late: 'The {n} camps outside Eastgate are already destroyed.\n\nThe Vhar are closing the gate and building barricades in the streets. {captain} is still in there.',
      wait: 'All {n} camps are in front of the walls.',
      done: 'The camps are gone. The Vhar are closing the gate and building barricades in the streets.',
    },
    captain: {
      name: 'Storm Eastgate',
      text: '{captain} rules this region from Eastgate. If he falls, the Saltmouth Coast is free.\n\nBreak the ward on the gate, fight through the three streets and kill him and his two officers.',
      over: '{captain} and his officers are dead, and Eastgate is ours. There is nothing left for you to do here.\n\nTake your share of the reward.',
      wait: 'Break the ward on the gate first. We keep every street you take.',
      done: '{captain} is dead and Eastgate is ours. The Vhar have fled over the mountains.',
    },
    build: {
      name: 'Wood for Eastgate',
      text: 'The fighting left holes in the gates of Eastgate. If the Vhar return over the mountains, we have to be ready.\n\nBring me eight pieces of wood for repairs.',
      wait: 'Any kind of wood will do.',
      done: 'That\'s enough to repair the gates. Thank you.',
    },
    after: {
      name: 'Outside the Walls',
      text: 'Wolves, bandits and undead have moved into the old camps outside the walls. Nobody dares to use the road.\n\nKill eight of them.',
      wait: 'The old camps are in front of the walls.',
      done: 'The road is safe again. Thank you.',
    },
  },
};
