import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef, TaleGoal } from '../../../realm/tale.ts';
import { frontHides, frontMaterial } from '../../gear/materials.ts';
import { HAUNTS } from '../../haunts/list.ts';
import { jobOf, jobPart, lairPart } from '../../jobs/lay.ts';
import type { NodeId } from '../../types.ts';
import { FRONT_ON } from '../../outposts/switch.ts';
import { FEW, TRIO } from '../size.ts';
import { ALWAYS, OURS, place, type Pen } from '../write.ts';
import { BELLOWS, BOUGH, BRIDGE, COUNTRY, LANTERN, MEADOW, STAIR, TEETH, THRESHOLD } from './nodes.ts';

/**
 * Quests that are neither killing nor gathering: people let out of cages, things burnt, somebody walked home, a spot held, tracks followed (../../jobs says where and how).
 * Nobody has to do any of them, nothing hangs on them, and nobody's place changes hands. Each comes in the chain of whoever asks for it.
 */
/** One goal of a job; where it is comes from the job. */
export function job(id: string, label: string, count = 1, more: { stage?: number } = {}): TaleGoal {
  const j = jobOf(id); if (!j) throw new Error(`there is no job "${id}"`); const h = j.kind === 'free' || j.kind === 'burn' ? HAUNTS.find((q) => q.id === j.haunt) : undefined;
  return { t: 'war', act: 'job', job: id, node: j.node, count, label, area: h ? place(h.node, `_${h.id}`) : place(j.node, jobPart(id)), ...more };
}
const kill = (enemy: string, node: NodeId, at: string, label: string): TaleGoal => ({ t: 'kill', enemies: [`front:${enemy}` as EnemyId], count: 1, label, area: place(node, lairPart(at)), stage: 1 });
const stuff = (family: 'metal' | 'timber' | 'fibre', step: number, at: NodeId): string => frontMaterial(family, step, COUNTRY[at]!).id, hide = (at: NodeId): string => frontHides(COUNTRY[at]!)[0]![1];

export const jobs = ({ quest }: Pen): readonly TaleDef[] => [
  // ── Within the first hour ──
  quest(THRESHOLD, 'mill_hands', {
    aside: true, name: 'Prisoners at the Sawmill', giver: 'shore:agnes', after: ['felling'], open: ALWAYS, deeds: 60, goods: { potion: 2, stew: 2 },
    text: 'The Vhar are holding people from the villages at the sawmill. They work them all day and lock them in cages at night.\n\nOpen the cages and let four of them out.',
    wait: 'The cages are spread around the sawmill, outside the east gate. Kill the guards near a cage before you open it.',
    done: 'They made it here. Sister Oda is looking after them now.',
    goals: [job('mill_hands', 'Villagers freed', 4)],
  }),
  quest(THRESHOLD, 'ladders', {
    aside: true, name: 'Burn the Siege Ladders', giver: 'shore:hamo', after: ['felling'], open: ALWAYS, deeds: 60, goods: { potion: 2, [stuff('timber', 0, THRESHOLD)]: 4 },
    text: 'The Vhar at the sawmill are building ladders to climb our wall. Some of them are already finished.\n\nTake this torch and burn five stacks.',
    wait: 'The ladders are stacked all over the sawmill. You need a few seconds to set one on fire.',
    done: 'We saw the smoke from here. That buys us some time.',
    goals: [job('ladders', 'Siege ladders burned', 5)],
  }),
  quest(THRESHOLD, 'horse', {
    aside: true, name: 'Tracks of the Bear', giver: 'shore:kit', after: ['followers'], open: ALWAYS, deeds: 80, goods: { potion: 2, [hide(THRESHOLD)]: 5 }, gear: { slot: 'feet', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'A bear took one of our horses last night. The animals have been coming down from the hills since the portal opened, and this one will be back.\n\nFollow its tracks from the camp and kill it.',
    wait: 'The tracks start beside the south road, just outside the camp.',
    done: 'The other horses are safe then. I made these boots from the last bear.',
    goals: [job('horse', 'Follow the tracks', 4), kill('hill_bear', THRESHOLD, 'horse', 'Hill Bear')],
  }),
  quest(THRESHOLD, 'refugees', {
    aside: true, name: 'Refugees on the North Road', giver: 'shore:hollis', after: ['blankets'], open: ALWAYS, group: FEW, deeds: 80, goods: { potion: 3, stew: 3 },
    text: 'A family has fled from the Vhar and is hiding by the north road. They don\'t dare to walk the last part alone.\n\nFind Marta Hale and bring her family to the camp.',
    wait: 'Follow the road toward Northwatch. If they are attacked, stay close and protect Marta.',
    done: 'I\'ve written down their names. They can stay as long as they want.',
    goals: [job('refugees', 'Bring the refugees to Portal Camp')],
  }),
  // ── Round the portal ──
  quest(THRESHOLD, 'scouts', {
    aside: true, name: 'The Missing Scouts', giver: 'front:scout', after: ['kennels'], open: ALWAYS, deeds: 70, goods: { potion: 3 },
    text: 'My missing scouts are alive. The Vhar keep them in cages at the kennels, right beside the hounds.\n\nGet three of them out.',
    wait: 'The cages are at the edge of the kennels, southeast of our line.',
    done: 'All of them are back. I owe you a lot for this.',
    goals: [job('scouts', 'Scouts freed', 3)],
  }),
  quest(THRESHOLD, 'miners', {
    aside: true, name: 'Free the Miners', giver: 'front:smith', after: ['scratchings'], open: ALWAYS, deeds: 70, goods: { potion: 2, [stuff('metal', 0, THRESHOLD)]: 6 },
    text: 'Not everyone at the iron diggings is a Vhar. They bring in miners from the villages and tie them to posts when they rest.\n\nCut five of them loose.',
    wait: 'The prisoners are tied to posts around the diggings, in the valley south of our line.',
    done: 'Two of them asked for work at my forge. I can use the help.',
    goals: [job('miners', 'Miners freed', 5)],
  }),
  quest(THRESHOLD, 'blessing', {
    aside: true, name: 'Bless the Burial Ground', giver: 'front:healer', after: ['sexton'], open: ALWAYS, group: FEW, deeds: 90, goods: { potion: 4 },
    text: 'I have blessed a lamp for the old burial ground. If it burns there for a while, the dead should stay in their graves.\n\nThey will try to put it out. Light it and protect it.',
    wait: 'The lamp stands at the entrance of the burial ground, west of our line.',
    done: 'Then the prayer worked. We will keep the lamp filled.',
    goals: [job('blessing', 'Light the blessed lamp and defend it')],
  }),
  quest(THRESHOLD, 'flax_hands', {
    aside: true, name: 'The Flax Workers', giver: 'shore:lettice', after: ['combs'], open: ALWAYS, deeds: 80, goods: { potion: 2, [stuff('fibre', 0, THRESHOLD)]: 8 },
    text: 'The Vhar make the villagers harvest the flax. Whoever is too slow gets tied to a post and left there.\n\nFree five of them.',
    wait: 'They are tied to posts between the rows in the flax fields.',
    done: 'Their families have worked those fields for the Empire for eighty years. They want to stay and help us.',
    goals: [job('flax_hands', 'Villagers freed', 5)],
  }),
  quest(THRESHOLD, 'cattle', {
    aside: true, name: 'Bring the Cattle Home', giver: 'shore:hanna', after: ['droves'], open: ALWAYS, group: FEW, deeds: 90, goods: { stew: 5, potion: 2 },
    text: 'A farmer named Edda Brook hid three of her cows from the Vhar. She wants to bring them here, and we need the milk.\n\nMeet her on the south road and protect her on the way.',
    wait: 'Edda is waiting beside the south road. Stay close to her.',
    done: 'Three healthy cows. We\'ll have fresh milk for the wounded.',
    goals: [job('cattle', 'Bring Edda and her cattle to Portal Camp')],
  }),
  quest(THRESHOLD, 'drover_tents', {
    aside: true, name: 'Burn the Drovers\' Tents', giver: 'shore:kit', after: ['droves'], open: ALWAYS, deeds: 80, goods: { potion: 2, [hide(THRESHOLD)]: 6 },
    text: 'We killed a lot of drovers, but new ones keep moving into the same camp.\n\nBurn four of their tents, so they have nowhere to stay.',
    wait: 'The drovers\' camp is on the pastures south of here, east of the coast road.',
    done: 'Good. It will be a while before they bring new tents.',
    goals: [job('drover_tents', 'Tents burned', 4)],
  }),
  quest(THRESHOLD, 'nest', {
    aside: true, name: 'The Ghoul Nest', giver: 'shore:dorcas', after: ['picked'], open: ALWAYS, group: FRONT_ON ? TRIO : FEW, deeds: 110, goods: { potion: 4 }, gear: { slot: 'wrists', ilvl: 14, rarity: 'uncommon' }, hard: true,
    text: 'We wanted to bury the dead on the battlefield, but some of the bodies are gone. Something drags them away.\n\nFollow the tracks and destroy whatever is at the end.',
    wait: 'The tracks start at the edge of the old battlefield.',
    done: 'A nest full of ghouls. We buried what was left, and I washed these for you.',
    goals: [job('nest', 'Follow the tracks', 4), kill('ghoul_queen', THRESHOLD, 'nest', 'Ghoul Matron')],
  }),
  // ── Northwatch ──
  quest(STAIR, 'stockade', {
    aside: true, name: 'The Prison Camp', giver: 'shore:rook', after: ['horn'], open: ALWAYS, group: FRONT_ON ? TRIO : FEW, deeds: 100, goods: { potion: 4, stew: 3 },
    text: 'The Vhar have a prison camp on the road between Northwatch and Greenfield. They lock up everyone who doesn\'t deliver enough grain or stone.\n\nFree six of the prisoners.',
    wait: 'The prison camp is beside the road from Northwatch to Greenfield. The guards stand in pairs, so be careful.',
    done: 'I saw them run past me into the hills. They know the way home.',
    goals: [job('stockade', 'Prisoners freed', 6)],
  }),
  quest(STAIR, 'beacon', {
    aside: true, name: 'Light the Beacon', giver: 'shore:ida', after: ['spare'], open: OURS, keep: OURS, group: FEW, deeds: 120, goods: { potion: 4, [stuff('metal', 0, STAIR)]: 8 },
    text: 'There is an old signal beacon on the hill above the fort. If we light it, every village on the coast will know that Northwatch is free.\n\nThe Vhar will try to put it out. Keep it burning.',
    wait: 'The beacon is on the hill near the fort. Bring somebody with you if you can.',
    done: 'People have already come from the villages to ask if it\'s true.',
    goals: [job('beacon', 'Light the beacon and defend it')],
  }),
  // ── Greenfield ──
  quest(MEADOW, 'grain', {
    aside: true, name: 'Burn the Grain Depot', giver: 'shore:wil', after: ['picket_2'], open: ALWAYS, deeds: 90, goods: { potion: 3, stew: 4 },
    text: 'For eighty years the villages here have handed over half of their harvest. The Vhar keep it in a depot by the road to Northwood Mill, and it feeds their army.\n\nWe can\'t carry it away. Burn five of the stores.',
    wait: 'The depot is beside the road from Greenfield to Northwood Mill.',
    done: 'It hurts to burn grain, but their soldiers won\'t get it.',
    goals: [job('grain', 'Grain stores burned', 5)],
  }),
  quest(MEADOW, 'well', {
    aside: true, name: 'Guard the Well', giver: 'shore:amery', after: ['knots'], open: OURS, keep: OURS, group: FEW, deeds: 100, goods: { potion: 4 },
    text: 'The Vhar are poisoning the wells on the farmland, so that nobody can live here. The well by the road to Longbridge is the last clean one.\n\nStay at the well and drive them off.',
    wait: 'The well is just outside Greenfield, beside the road to Longbridge.',
    done: 'The water is clean. The farmers can go on using it.',
    goals: [job('well', 'Defend the well')],
  }),
  // ── Saltmouth ──
  quest(TEETH, 'boats', {
    aside: true, name: 'Burn the Boats', giver: 'shore:cass', after: ['fishermen'], open: ALWAYS, deeds: 90, goods: { potion: 3, stew: 3 },
    text: 'Vhar ships anchor off the coast, and small boats bring their supplies to a beach west of Saltmouth.\n\nBurn four of the boats, and the supplies stay on the ships.',
    wait: 'The boats lie on the beach west of Saltmouth.',
    done: 'I can see the smoke from here. They have to row a lot farther now.',
    goals: [job('boats', 'Boats burned', 4)],
  }),
  quest(TEETH, 'fishermen', {
    aside: true, name: 'Free the Fishermen', giver: 'shore:cass', after: ['picket_9'], open: ALWAYS, deeds: 90, goods: { potion: 3, stew: 3 },
    text: 'The Vhar have taken the fishermen of Saltmouth to unload their boats. At night they are locked in cages on the beach.\n\nGet four of them out.',
    wait: 'The cages are at the boat landing west of Saltmouth.',
    done: 'They are hiding in the dunes until Saltmouth is free. Thank you.',
    goals: [job('fishermen', 'Fishermen freed', 4)],
  }),
  quest(TEETH, 'cargo', {
    aside: true, name: 'The Hidden Cargo', giver: 'shore:jory', after: ['licked'], open: OURS, keep: OURS, deeds: 90, goods: { potion: 2 }, gear: { slot: 'ring', ilvl: 14, rarity: 'uncommon' },
    text: 'The Vhar harbor master fled before we took the town, and the harbor money is gone too. A heavy cart was seen on the coast road that night.\n\nFollow its tracks and find the money.',
    wait: 'The tracks leave the coast road north of Saltmouth.',
    done: 'All of it is here. The town can pay for new boats, and this ring is for you.',
    goals: [job('cargo', 'Follow the wheel tracks', 5)],
  }),
  // ── Northwood Mill ──
  quest(BELLOWS, 'ore_wagon', {
    aside: true, name: 'The Ore Wagon', giver: 'shore:gudrun', after: ['ore'], open: OURS, keep: OURS, group: 5, deeds: 160, goods: { potion: 5, [stuff('metal', 1, BELLOWS)]: 10 }, gear: { slot: 'hands', ilvl: 15, rarity: 'rare' },
    text: 'A wagon full of iron ore is stuck on the road south of the mill. The Vhar know about it, and the driver won\'t move without an escort.\n\nTake a group and bring the wagon in.',
    wait: 'Hodge Larkin is waiting with the wagon on the road to Longbridge.',
    done: 'This is good ore. I made these gloves from the first load.',
    goals: [job('ore', 'Bring the ore wagon to Northwood Mill')],
  }),
  // ── Stonehill Quarry ──
  quest(BOUGH, 'siege_yard', {
    aside: true, name: 'The Siege Yard', giver: 'shore:perrin', after: ['picket_4'], open: ALWAYS, group: 5, deeds: 160, goods: { potion: 5, stew: 4 }, gear: { slot: 'shoulders', ilvl: 15, rarity: 'rare' },
    text: 'The Vhar build their siege engines in a yard west of the quarry. Carpenters from the villages are forced to do the work.\n\nTake a group, burn five engines and free four of the carpenters.',
    wait: 'The siege yard is beside the road between Stonehill Quarry and Southwood Camp. Soldiers guard it in groups of three.',
    done: 'Those engines were meant for our walls. Well done, all of you.',
    goals: [job('engines', 'Siege engines burned', 5), job('carpenters', 'Carpenters freed', 4)],
  }),
  quest(BOUGH, 'wolf', {
    aside: true, name: 'The Gray Pack', giver: 'shore:sela', after: ['quiet_ones'], open: OURS, keep: OURS, group: FEW, deeds: 110, goods: { potion: 3, [hide(BOUGH)]: 8 }, hard: true,
    text: 'A wolf pack has come down from the mountains. They never came this close before the portal opened, and now they kill our sheep every night.\n\nFollow their tracks and kill the leader.',
    wait: 'The tracks cross the road to Eastbrook, not far from the quarry.',
    done: 'Without the leader the pack will go back to the mountains. Keep the hides.',
    goals: [job('wolf', 'Follow the tracks', 4), kill('gray_leader', BOUGH, 'wolf', 'Gray Pack Leader')],
  }),
  // ── Longbridge ──
  quest(BRIDGE, 'bridge', {
    aside: true, name: 'Hold the West Bridge', giver: 'shore:osric', after: ['other_toll'], open: OURS, keep: OURS, group: 5, deeds: 170, goods: { potion: 6 }, gear: { slot: 'neck', ilvl: 15, rarity: 'rare' },
    text: 'The Vhar want the west bridge back. If they get it, nothing reaches us from the coast anymore.\n\nTake a group to the bridge, raise our banner there and hold it until they give up.',
    wait: 'The bridge is on the road from Longbridge to Saltmouth.',
    done: 'The bridge is still ours. The wagons can go on tomorrow.',
    goals: [job('bridge', 'Raise the banner and hold the bridge')],
  }),
  quest(BRIDGE, 'flour', {
    aside: true, name: 'The Miller\'s Wagon', giver: 'shore:maud', after: ['seed'], open: OURS, keep: OURS, group: FEW, deeds: 110, goods: { stew: 6, potion: 3 },
    text: 'My brother Corin is bringing flour from Greenfield. He is waiting on the north road, because the Vhar attack every wagon that comes through.\n\nPlease go and meet him, and bring him home.',
    wait: 'Corin is on the road to Greenfield, north of the village.',
    done: 'Thank you. We can bake bread for everyone this week.',
    goals: [job('flour', 'Bring the flour wagon to Longbridge')],
  }),
  // ── Eastbrook ──
  quest(LANTERN, 'wounded', {
    aside: true, name: 'The Wounded Soldier', giver: 'shore:marigold', after: ['dug_up'], open: OURS, keep: OURS, group: FEW, deeds: 120, goods: { potion: 5 },
    text: 'One of our soldiers lies badly wounded by the road to the quarry. If we move him now, he will die.\n\nTake these bandages, treat his wounds and stay with him until he is strong enough.',
    wait: 'He is beside the road from Eastbrook to Stonehill Quarry. The smell of blood brings wolves.',
    done: 'He is awake and he is asking for food. You saved his life.',
    goals: [job('wounded', 'Tend the soldier and protect him')],
  }),
];
