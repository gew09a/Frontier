import type { TaleDef, TaleGoal } from '../../../realm/tale.ts';
import type { NodeId } from '../../types.ts';
import { ALWAYS, OURS, UNTIL_OURS, war, type Pen } from '../write.ts';
import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, SEAT, STAIR, THRESHOLD, WINDGATE } from './nodes.ts';

/**
 * What leads on after the first evening: the captain's map, which is a white sheet. No numbers any more, and nobody has to: whoever goes his own way meets it
 * again further on, because each piece asks only how the war stands. Where there is a choice, any of them will do, and the captain has something to say about it.
 */
const MIDDLE = [BELLOWS, BOUGH, BRIDGE] as const, GATES = [WINDGATE, LANTERN] as const;
const either = (or: string, mark: string, node: NodeId, label: string): TaleGoal => ({ ...war('ours', node, label), or, mark });

export const thread = ({ quest }: Pen): readonly TaleDef[] => [
  quest(STAIR, 'named', {
    name: 'Report to the Captain', giver: 'shore:marn', ender: 'front:captain', after: ['wagon_1'], open: OURS, leads: true, deeds: 30,
    text: 'Now that Northwatch is ours, the captain needs to know. He is planning the next attack.\n\nGo to Portal Camp and report to Captain Merrow.',
    wait: 'Captain Merrow is at Portal Camp, near the banner.',
    done: 'Northwatch is ours? That is the first good news since we came here. Now we can plan the next step.',
    goals: [{ t: 'talk', label: 'Report to Captain Merrow' }],
  }),
  quest(MEADOW, 'three_smokes', {
    name: 'Choose the Next Target', giver: 'shore:wil', ender: 'front:captain', after: ['counted'], open: OURS, theirs: MIDDLE, leads: true, group: 10, deeds: 150, goods: { potion: 4, stew: 4 },
    text: 'We are strong enough to attack one of the larger places now. We need iron from Northwood Mill, stone from Stonehill Quarry and grain from Longbridge.\n\nChoose one of them and take it.',
    wait: 'Take Northwood Mill, Stonehill Quarry or Longbridge. A scout is waiting near each of them.',
    done: 'Well done. That gives us what we need to go on. The other two are still in Vhar hands.',
    ends: {
      iron: { done: 'With Northwood Mill we can make our own weapons and armor. The other two places are still in Vhar hands.' },
      timber: { done: 'With Stonehill Quarry we can build real walls. The other two places are still in Vhar hands.' },
      bread: { done: 'With Longbridge we can feed everybody through the winter. The other two places are still in Vhar hands.' },
    },
    goals: [either('smoke', 'iron', BELLOWS, 'Take Northwood Mill'), either('smoke', 'timber', BOUGH, 'Take Stonehill Quarry'), either('smoke', 'bread', BRIDGE, 'Take Longbridge')],
  }),
  quest(THRESHOLD, 'two_gates', {
    name: 'The Way East', giver: 'front:captain', after: ['counted', 'three_smokes'], open: ALWAYS, ours: MIDDLE, least: 2, theirs: GATES, leads: true, group: 5, deeds: 200, goods: { potion: 5, stew: 5 },
    text: 'The enemy fortress lies to the east. We need a base close to it before we can attack.\n\nTake either Highridge Mine in the hills or the village of Eastbrook.',
    wait: 'Take Highridge Mine or Eastbrook. One of them is enough.',
    done: 'Now we have a base in the east. The next target is the fortress at Eastgate.',
    ends: {
      wind: { done: 'With Highridge Mine we have iron and a good view of the fortress. The next target is Eastgate.' },
      light: { done: 'Eastbrook is a good place for our army to gather. The next target is Eastgate.' },
    },
    goals: [either('gate', 'wind', WINDGATE, 'Take Highridge Mine'), either('gate', 'light', LANTERN, 'Take Eastbrook')],
  }),
  quest(SEAT, 'one_chair', {
    name: 'The Fall of Eastgate', giver: 'front:captain', after: ['counted', 'two_gates'], open: UNTIL_OURS, ours: GATES, least: 2, leads: true, group: 20, deeds: 300, goods: { potion: 6, stew: 6 },
    text: 'Eastgate is the last Vhar stronghold on the Saltmouth Coast. Their warlord commands everything from there.\n\nGather a raid of twenty, storm the fortress and kill him.',
    wait: 'Destroy the camps outside, break through the gate, take the three streets and kill the warlord.',
    done: 'The warlord is dead and the coast is ours. I never thought we would get this far.\n\nOrla Ashdown at Eastgate has something to show you. Go and talk to her.',
    goals: [war('ours', SEAT, 'Take Eastgate')],
  }),
];
