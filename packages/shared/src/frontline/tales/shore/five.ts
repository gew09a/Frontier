import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontMaterial } from '../../gear/materials.ts';
import type { NodeId } from '../../types.ts';
import type { PersonRow } from '../people.ts';
import { OURS, place, type Pen } from '../write.ts';
import type { NodeWords } from '../words.ts';
import { COUNTRY, DEAF, DRUMS, PITS, STEPS, TEETH } from './nodes.ts';

/** The five places that came to be known later, with whoever lives there afterwards: Salt Teeth, The Tan Pits, Drumfield, Stepfield, Deafwater. Their lords stand in ../../foes.ts. */
export const FIVE_PEOPLE: readonly PersonRow[] = [
  // ── Salt Teeth ──
  { id: 'shore:cass', name: 'Cass Merriday', title: 'Scout', look: 'folk_huntress', node: TEETH, at: 'banner', scout: true,
    lines: ['The town is badly guarded on this side.'] },
  { id: 'shore:jory', name: 'Jory Wick', title: 'Steward', look: 'folk_innkeeper', node: TEETH, at: 'board', leads: true,
    lines: ['The first boats went out this morning.'] },
  { id: 'shore:abel', name: 'Abel Crane', title: 'Miner', look: 'folk_miner', node: TEETH, at: 'workshop',
    lines: ['Watch your step on the wet rocks.'] },
  // ── The Tan Pits ──
  { id: 'shore:ferrin', name: 'Ferrin Dole', title: 'Scout', look: 'folk_trapper', node: PITS, at: 'banner', scout: true,
    lines: ['You get used to the smell after a while.'] },
  { id: 'shore:hesper', name: 'Hesper Coyle', title: 'Steward', look: 'folk_farmwife', node: PITS, at: 'board', leads: true,
    lines: ['Bring me hides and I can make leather.'] },
  { id: 'shore:bart', name: 'Bart', title: '', look: 'folk_child', node: PITS, at: 'yard',
    lines: ['I\'m not allowed near the pits.'] },
  // ── Drumfield ──
  { id: 'shore:rill', name: 'Rill Hathaway', title: 'Scout', look: 'folk_huntress', node: DRUMS, at: 'banner', scout: true,
    lines: ['Keep your voice down. There are Vhar everywhere.'] },
  { id: 'shore:oxley', name: 'Bram Oxley', title: 'Sergeant', look: 'folk_sergeant', node: DRUMS, at: 'board', leads: true,
    lines: ['Keep your weapon ready.'] },
  { id: 'shore:wren', name: 'Sister Wren', title: 'Healer', look: 'folk_priestess', node: DRUMS, at: 'shrine',
    lines: ['Are you hurt? Let me take a look.'] },
  // ── Stepfield ──
  { id: 'shore:tilda', name: 'Tilda Rusk', title: 'Scout', look: 'folk_warden', node: STEPS, at: 'banner', scout: true,
    lines: ['The Vhar come for the harvest every week.'] },
  { id: 'shore:lorne', name: 'Lorne Hatch', title: 'Farmer', look: 'folk_farmer', node: STEPS, at: 'board', leads: true,
    lines: ['This is the best soil I\'ve ever worked.'] },
  { id: 'shore:wenna', name: 'Wenna Tate', title: 'Mason', look: 'folk_grocer', node: STEPS, at: 'workshop',
    lines: ['We\'re repairing the walls along the fields.'] },
  // ── Deafwater ──
  { id: 'shore:noll', name: 'Noll Speke', title: 'Scout', look: 'folk_monk', node: DEAF, at: 'banner', scout: true,
    lines: ['You have to speak up. The river is loud.'] },
  { id: 'shore:quill', name: 'Martha Quill', title: 'Steward', look: 'folk_reeve', node: DEAF, at: 'board', leads: true,
    lines: ['The river is loud, but you get used to it.'] },
  { id: 'shore:perkin', name: 'Old Perkin', title: 'Carter', look: 'folk_carter', node: DEAF, at: 'workshop',
    lines: ['The wagons leave as soon as the road is clear.'] },
];

export const FIVE_WORDS: Readonly<Partial<Record<NodeId, NodeWords>>> = {
  [TEETH]: {
    go: {
      name: 'Scout Saltmouth',
      text: 'Saltmouth is the port at the mouth of the river, south of here. The Vhar bring in supplies there by ship.\n\nCass Merriday is watching the town. Find her.',
      wait: 'Follow the south road along the coast. Cass is just before Saltmouth.',
      done: 'The town is badly guarded on this side. They never expected an attack from land.',
    },
    picket: {
      name: 'Checkpoint on the South Road',
      text: 'The Vhar have a checkpoint on the road to Saltmouth. They ring a bell whenever they see one of our patrols.\n\nClear it out. They stand in small groups, so take one group at a time.',
      wait: 'The checkpoint is beside the south road.',
      done: 'Good. They won\'t warn anybody now.',
    },
    camps: {
      name: 'Camps at Saltmouth',
      text: 'There are {n} Vhar camps around Saltmouth.\n\nBring a group of {size} and destroy them, so nobody can attack us from behind when we go into the town.',
      wait: 'The {n} camps are around the town.',
      done: 'The camps are gone. Now we can get into Saltmouth.',
    },
    captain: {
      name: 'Take Saltmouth',
      text: '{captain} commands the garrison at Saltmouth. She has held this port for many years.\n\nKill her, plant our banner and hold it.',
      wait: 'Kill {captain}, then stay close to the banner.',
      done: 'We have a port. The Vhar can\'t bring in supplies by sea anymore.',
    },
    wagon: {
      name: 'Settlers for Saltmouth',
      text: 'We are sending fishermen and salt workers to Saltmouth. They need protection on the road.\n\nHelp load the wagons, then escort them along the coast.',
      wait: 'The wagons are in the yard. Stay with them on the south road.',
      done: 'I\'m Jory Wick, and I\'m in charge here now. We\'ll send fresh fish to the camp by tomorrow.',
    },
    build: {
      name: 'Wood for Saltmouth',
      text: 'Saltmouth is open to the land and the sea, and we don\'t have enough people to guard both.\n\nBring me eight pieces of wood for a palisade.',
      wait: 'There is driftwood on the beach and forest farther inland.',
      done: 'Thank you. That covers the side facing the road.',
    },
    after: {
      name: 'Danger on the Coast',
      text: 'Wild animals and undead have moved into the old Vhar camps. We can\'t dry our fish outside anymore.\n\nKill eight of them.',
      wait: 'The old camps are around the town.',
      done: 'We can use the beach again. Thank you.',
    },
  },
  [PITS]: {
    go: {
      name: 'Scout Southwood Camp',
      text: 'The Vhar have a large work camp in the southern forest. They tan hides there and cut timber for their army.\n\nFerrin Dole is watching the camp. Find him.',
      wait: 'Follow the road south into the forest. Ferrin is just before the camp.',
      done: 'You can smell the tanning pits from here. I\'ll show you where the guards are.',
    },
    camps: {
      name: 'Guards at Southwood Camp',
      text: 'The Vhar have {n} camps of soldiers around Southwood Camp.\n\nBring a group of {size} and destroy them, so we can get to the workers.',
      wait: 'The {n} camps are in the forest around Southwood Camp.',
      done: 'The soldiers are gone. Only {captain} is left.',
    },
    captain: {
      name: 'Take Southwood Camp',
      text: '{captain} runs Southwood Camp and works his prisoners to death.\n\nKill him, plant our banner and hold it.',
      wait: '{captain} is in the middle of the camp, near the pits.',
      done: 'He won\'t hurt anybody again. The camp is ours.',
    },
    wagon: {
      name: 'Tanners for Southwood',
      text: 'Our tanners want to use the pits at Southwood Camp. We need the leather for armor.\n\nHelp load the wagons, then escort them into the forest.',
      wait: 'The wagons are in the yard. Stay with them on the road.',
      done: 'I\'m Hesper Coyle, the head tanner. The pits are in good condition, so we can start right away.',
    },
    build: {
      name: 'Wood for Southwood Camp',
      text: 'There is nothing between us and the forest at night, and one of the children fell into a pit.\n\nBring me eight pieces of wood for a palisade and railings.',
      wait: 'There are plenty of trees around the camp.',
      done: 'Thank you. We\'ll put up the railings first.',
    },
    after: {
      name: 'Clear the Southwood',
      text: 'Wolves and bandits have moved into the old Vhar camps and steal our hides at night.\n\nKill eight of them.',
      wait: 'The old camps are in the forest around us.',
      done: 'No hides were stolen last night. Thank you.',
    },
  },
  [DRUMS]: {
    go: {
      name: 'Scout the War Camp',
      text: 'The main Vhar army in this region is gathering at their war camp in the east. We need to know how strong it is.\n\nRill Hathaway is watching it. Find her.',
      wait: 'Follow the road east. Rill is hiding just before the war camp.',
      done: 'If this army marches west, we can\'t stop it. We have to attack first.',
    },
    camps: {
      name: 'Outside the War Camp',
      text: 'There are {n} smaller camps around the Vhar War Camp. They guard the roads that lead to it.\n\nBring a group of {size} and destroy them.',
      wait: 'The {n} camps are around the war camp.',
      done: 'Now the war camp is on its own.',
    },
    captain: {
      name: 'Take the War Camp',
      text: '{captain} is going to lead this army against us. We have to kill him before he is ready.\n\nFight through the camp, kill {captain} and hold what you take.',
      wait: 'Fight through the camp to the big tent. {captain} will call for more soldiers.',
      done: 'Their army has no leader and no camp. This is our biggest victory so far.',
    },
    wagon: {
      name: 'Soldiers for the War Camp',
      text: 'We want to use the Vhar War Camp ourselves. The wagons with tents and supplies are being loaded now.\n\nHelp load them, then escort them there.',
      wait: 'The wagons are in the yard. Stay with them on the road.',
      done: 'This is a good place for an army. I\'m Bram Oxley, and I\'m in command here.',
    },
    build: {
      name: 'Wood for the War Camp',
      text: 'The Vhar burned most of their stakes when they left. We have to close the gaps before they return.\n\nBring me eight pieces of wood.',
      wait: 'Any kind of wood will do.',
      done: 'Good. We\'ll close the biggest gap first.',
    },
    after: {
      name: 'Undead at the War Camp',
      text: 'Many soldiers died here, and some of them have risen from their graves. Wolves have come for the rest.\n\nKill eight of them.',
      wait: 'Look in the old camps around us.',
      done: 'It\'s quiet at night now. Thank you.',
    },
  },
  [STEPS]: {
    go: {
      name: 'Scout Southford',
      text: 'Southford is a farming village at a river crossing in the far south. The Vhar take most of its harvest.\n\nTilda Rusk is watching the village. Find her.',
      wait: 'Follow the road south. Tilda is just before Southford.',
      done: 'The people here are farmers, but the Vhar have soldiers all around the village.',
    },
    camps: {
      name: 'Camps at Southford',
      text: 'The Vhar have {n} camps around Southford.\n\nBring a group of {size} and destroy them. Try not to damage the fields, people here need the harvest.',
      wait: 'The {n} camps are around the village.',
      done: 'The soldiers are gone, and most of the harvest is safe.',
    },
    captain: {
      name: 'Take Southford',
      text: '{captain} has ruled Southford for a long time and decides who gets to eat.\n\nKill her, plant our banner and hold it.',
      wait: 'Clear the yards first, then kill {captain}.',
      done: 'The harvest belongs to the people of Southford again.',
    },
    wagon: {
      name: 'Settlers for Southford',
      text: 'We are sending farmers to Southford with tools and seed.\n\nHelp load the wagons, then escort them there.',
      wait: 'The wagons are in the yard. It\'s a long way, so stay close to them.',
      done: 'I\'m Lorne Hatch. This is good soil, and we\'ll send you a part of the harvest.',
    },
    build: {
      name: 'Wood for Southford',
      text: 'The river floods the lower fields, and there is no wall on that side of the village.\n\nBring me eight pieces of wood for a palisade and a dam.',
      wait: 'There are trees along the river.',
      done: 'That will hold until we can build something better.',
    },
    after: {
      name: 'Raids on the Fields',
      text: 'Something from the old Vhar camps comes into our fields at night and eats the crops.\n\nKill eight of whatever you find there.',
      wait: 'The old camps are around the village.',
      done: 'The crops are safe. Thank you.',
    },
  },
  [DEAF]: {
    go: {
      name: 'Scout Riverwatch',
      text: 'The Vhar control the upper river from Riverwatch, a fort in the northeast.\n\nNoll Speke is watching it. Find him and get his report.',
      wait: 'Follow the road up the river valley. Noll is just before the fort.',
      done: 'The river is so loud here that they can\'t hear us. That will help when we attack.',
    },
    camps: {
      name: 'Camps at Riverwatch',
      text: 'There are {n} Vhar camps around Riverwatch.\n\nBring a group of {size} and destroy them before we attack the fort.',
      wait: 'The {n} camps are around the fort.',
      done: 'The camps are gone, and I don\'t think the fort has noticed yet.',
    },
    captain: {
      name: 'Take Riverwatch',
      text: '{captain} commands Riverwatch. He is a fast fighter with two axes.\n\nKill him, plant our banner and hold it.',
      wait: 'Clear the yards first, then kill {captain}.',
      done: 'The fort is ours. Nothing moves on the river without us knowing about it.',
    },
    wagon: {
      name: 'Settlers for Riverwatch',
      text: 'Riverwatch needs a garrison and supplies before the Vhar come back.\n\nHelp load the wagons, then escort them up the valley.',
      wait: 'The wagons are in the yard. Stay with them on the road.',
      done: 'Thank you for the escort. I\'m Martha Quill, and I\'m in charge of the fort now.',
    },
    build: {
      name: 'Wood for Riverwatch',
      text: 'We can\'t hear anybody coming because of the river. We need a palisade on the land side.\n\nBring me eight pieces of wood.',
      wait: 'There are trees on both sides of the valley.',
      done: 'Thank you. We\'ll build it right away.',
    },
    after: {
      name: 'Near Riverwatch',
      text: 'Wild animals and undead have settled in the old Vhar camps. One of them got into our kitchen last night.\n\nKill eight of them.',
      wait: 'The old camps are around the fort.',
      done: 'We had a quiet night. Thank you.',
    },
  },
};

const wild = (...ids: string[]): readonly EnemyId[] => ids.map((id) => `front:wild_${id}` as EnemyId), stuff = (family: 'metal' | 'timber' | 'fibre' | 'hide', step: number, at: NodeId): string => frontMaterial(family, step, COUNTRY[at]).id;
/** What those who live there want: what lives round about, and what stood there before anybody. */
export const fiveLife = ({ quest }: Pen): readonly TaleDef[] => [
  quest(TEETH, 'licked', {
    name: 'Goats at the Salt Works', giver: 'shore:jory', open: OURS, keep: OURS, deeds: 60, goods: { [stuff('hide', 0, TEETH)]: 6 },
    text: 'We dry salt on the beach, but wild goats come every night and lick it up.\n\nKill six of them so the rest stay away.',
    wait: 'The goats are on the coast around Saltmouth.',
    done: 'Thank you. We had two full sacks this morning.',
    goals: [{ t: 'kill', enemies: wild('lick_goat'), count: 6, label: 'Coast Goats', area: place(TEETH) }],
  }),
  quest(TEETH, 'needle', {
    name: 'High Water', giver: 'shore:abel', open: OURS, keep: OURS, deeds: 40, goods: { stew: 3 },
    text: 'I want to know how high the sea gets here before we build houses near the beach. There are old marks on the wall of the lighthouse.\n\nGo there and look for the highest one.',
    wait: 'The lighthouse is on the shore near Saltmouth.',
    done: 'That\'s higher than I thought. We\'ll build farther up the hill.',
    goals: [{ t: 'explore', area: place(TEETH, '_mark'), r: 14, label: 'Look for the highest mark' }],
  }),
  quest(PITS, 'line_thieves', {
    name: 'Hounds Stealing Hides', giver: 'shore:hesper', open: OURS, keep: OURS, deeds: 90, goods: { [stuff('hide', 1, PITS)]: 5 },
    text: 'Wild hounds come out of the marsh and steal the hides we hang up to dry.\n\nKill five of them.',
    wait: 'The hounds live in the marsh around the camp.',
    done: 'Good. I got most of the hides back.',
    goals: [{ t: 'kill', enemies: wild('sump_hound'), count: 5, label: 'Marsh Hounds', area: place(PITS) }],
  }),
  quest(PITS, 'number_forty_one', {
    name: 'The Hollow Oak', giver: 'shore:bart', open: OURS, keep: OURS, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'There is a huge hollow oak outside the camp. I think I heard something in there, but I\'m not allowed to go near it.\n\nCan you look inside?',
    wait: 'The hollow oak is just outside the camp.',
    done: 'It was just a badger? I was sure it was a monster.',
    goals: [{ t: 'explore', area: place(PITS, '_mark'), r: 14, label: 'Look inside the hollow oak' }],
  }),
  quest(DRUMS, 'taps_back', {
    name: 'The Ruined Tower', giver: 'shore:wren', open: OURS, keep: OURS, deeds: 90, goods: { potion: 4 },
    text: 'There is an old round tower near the camp, but only its walls are left. At night I hear knocking from there.\n\nGo there and find out what it is.',
    wait: 'The ruined tower is near the war camp.',
    done: 'There is an old tomb below it? I\'ll say a prayer there and close it.',
    goals: [{ t: 'explore', area: place(DRUMS, '_mark'), r: 14, label: 'Search the ruined tower' }],
  }),
  quest(DRUMS, 'underneath', {
    name: 'Worms Under the Camp', giver: 'shore:oxley', open: OURS, keep: OURS, deeds: 130, goods: { [stuff('metal', 2, DRUMS)]: 4 },
    text: 'Giant worms are digging tunnels below our tents. Two tents have already collapsed.\n\nKill three of them.',
    wait: 'Look for fresh earth around the camp. The worms come up there.',
    done: 'The ground is quiet now. Thank you.',
    goals: [{ t: 'kill', enemies: wild('furrow'), count: 3, label: 'Burrowing Worms', area: place(DRUMS) }],
  }),
  quest(STEPS, 'snouts', {
    name: 'Animals in the Orchard', giver: 'shore:lorne', open: OURS, keep: OURS, deeds: 110, goods: { stew: 6 },
    text: 'Wild boars and stags come into our fields and orchards every night. We will lose the harvest.\n\nKill five of them.',
    wait: 'They are in the fields around Southford.',
    done: 'Thank you. There is enough left for the winter.',
    goals: [{ t: 'kill', enemies: wild('orchard_hog', 'stubble_stag'), count: 5, label: 'Boars and stags', area: place(STEPS) }],
  }),
  quest(STEPS, 'read_tree', {
    name: 'The Old Elm', giver: 'shore:wenna', open: OURS, keep: OURS, deeds: 80, goods: { potion: 3 },
    text: 'There is an old elm near the village with writing carved into its bark. I\'d like to know what it says.\n\nGo there and read it for me.',
    wait: 'The old elm is near Southford.',
    done: 'Those are the names of the families who built the village. We should leave it as it is.',
    goals: [{ t: 'explore', area: place(STEPS, '_mark'), r: 14, label: 'Read the carvings on the old elm' }],
  }),
  quest(DEAF, 'into_the_horn', {
    name: 'The Broken Tower', giver: 'shore:perkin', open: OURS, keep: OURS, deeds: 70, goods: { potion: 3 },
    text: 'There is a broken watchtower near the fort. From the top one should be able to see the whole valley. I want to know if we can use it.\n\nGo there and take a look.',
    wait: 'The broken tower is near Riverwatch.',
    done: 'You could see across the whole valley? Then we\'ll put a guard there.',
    goals: [{ t: 'explore', area: place(DEAF, '_mark'), r: 14, label: 'Look out from the broken tower' }],
  }),
  quest(DEAF, 'not_our_washing', {
    name: 'Bats at the Fort', giver: 'shore:quill', open: OURS, keep: OURS, deeds: 100, goods: { [stuff('fibre', 1, DEAF)]: 6 },
    text: 'Large bats come out of the caves at night and attack our guards.\n\nKill five of them.',
    wait: 'The bats are in the area around Riverwatch.',
    done: 'The guards will be glad to hear it. Thank you.',
    goals: [{ t: 'kill', enemies: wild('shawl'), count: 5, label: 'Cave Bats', area: place(DEAF) }],
  }),
];
