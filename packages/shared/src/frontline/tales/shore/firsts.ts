import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontMaterial } from '../../gear/materials.ts';
import { FEW } from '../size.ts';
import { ALWAYS, OURS, own, place, war, type Pen } from '../write.ts';
import { BELLOWS, CACHE, COUNTRY, MEADOW, STAIR, WARGATE, THRESHOLD } from './nodes.ts';

/** One for each thing one can do here besides fighting, or would walk past: whoever has done it once knows that it is there. */
const stuff = (family: 'metal' | 'timber' | 'fibre' | 'hide', step: number, at: string): string => frontMaterial(family, step, COUNTRY[at as keyof typeof COUNTRY]).id;
const RED_CROWN = 'front:old_red_crown' as EnemyId;

export const firsts = ({ quest }: Pen): readonly TaleDef[] => [
  // ── Before Gull Stair ──
  quest(STAIR, 'horn', {
    name: 'Blow the War Horn', giver: 'shore:rook', after: ['picket_1'], open: ALWAYS, aside: true, deeds: 40, goods: { potion: 2 },
    text: 'You can call our soldiers to your side with the war horn. Use it before you attack a camp.\n\nTry it now, close to one of our banners.',
    wait: 'The horn only works near one of our banners.',
    done: 'They came quickly. They will fight beside you for a while, then return to their posts.',
    goals: [own('horn', STAIR, 'Call soldiers with the war horn')],
  }),
  // ── What the camp grows by ──
  quest(THRESHOLD, 'crates', {
    name: 'Supplies for the Camp', giver: 'front:quartermaster', after: ['mill_hands'], open: ALWAYS, aside: true, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'We need materials to build a wall and a workshop here.\n\nBring iron, wood, hides or meat to the stores. Everything you hand in goes into the next building.',
    wait: 'The stores are next to the wagons. Hand in several pieces at a time.',
    done: 'Thank you. The builders can go on with their work.',
    goals: [war('give', THRESHOLD, 'Bring materials to the stores at Portal Camp')],
  }),
  // ── Gull Stair, as it grows ──
  quest(STAIR, 'hammer', {
    name: 'Help the Builders', giver: 'shore:ida', open: OURS, keep: OURS, deeds: 60, goods: { [stuff('timber', 0, STAIR)]: 6 },
    text: 'We are building a fort here, but there are not enough builders.\n\nGo to the building site and help them for a while.',
    wait: 'If nobody is working, they need more materials. Bring some to the stores.',
    done: 'Good work. We\'ll be done sooner with your help.',
    goals: [war('build', STAIR, 'Help the builders at Northwatch', 3)],
  }),
  quest(STAIR, 'spare', {
    name: 'Gear for the Soldiers', giver: 'shore:ida', after: ['hammer'], open: OURS, keep: OURS, stands: 'barracks', deeds: 60, goods: { potion: 3 },
    text: 'My soldiers fight in old armor and it costs lives.\n\nIf you have gear you don\'t need anymore, bring it to the barracks. One of them will wear it.',
    wait: 'The basic gear from Portal Camp is no use to them. Bring something better.',
    done: 'That will keep somebody alive. Thank you.',
    goals: [war('spare', STAIR, 'Hand in spare gear at the barracks')],
  }),
  quest(STAIR, 'roof', {
    name: 'The New Workshop', giver: 'shore:dob', after: ['grave'], open: OURS, keep: OURS, stands: 'workshop', deeds: 70, goods: { [stuff('metal', 0, STAIR)]: 8 },
    text: 'Our workshop is finished. You can craft better gear there than at a bench.\n\nGo inside and make something.',
    wait: 'The workshop is at Northwatch. You need materials to craft.',
    done: 'That is the first piece made here. I hope there will be many more.',
    goals: [war('made', STAIR, 'Craft an item in the workshop at Northwatch', 1, { plot: 'workshop' })],
  }),
  // ── Red Meadow ──
  quest(MEADOW, 'scales', {
    name: 'Clear the Granary', giver: 'shore:nessa', after: ['better_hide'], open: OURS, keep: OURS, aside: true, deeds: 160, hard: true, goods: { potion: 4, [stuff('hide', 0, MEADOW)]: 8 },
    text: 'The Vhar store the food for their army in a granary near Greenfield. If we clear it, they will have to feed fewer soldiers.\n\nGo inside and defeat everybody. Take friends with you if you can.',
    wait: 'The entrance is near Greenfield. Fight your way to the end.',
    done: 'Well done. The Vhar at the front will go hungry for a while.',
    goals: [war('hall', MEADOW, 'Clear the Granary', 1, { hall: 'tally' })],
  }),
  quest(MEADOW, 'red_crown', {
    name: 'The Great Red Stag', giver: 'shore:orrin', after: ['pockets'], open: OURS, aside: true, deeds: 120, hard: true, goods: { stew: 4, [stuff('fibre', 0, MEADOW)]: 8 },
    text: 'There is a huge red stag on the plains around Greenfield. It has already killed two of our hunters.\n\nBring some friends and kill it.',
    wait: 'The stag moves around. If you can\'t find it, somebody else killed it. Come back in an hour.',
    done: 'That is a big animal. You can keep what you found on it.',
    goals: [{ t: 'kill', enemies: [RED_CROWN], count: 1, label: 'Great Red Stag', area: place(MEADOW) }],
  }),
  // ── The Bellows ──
  quest(BELLOWS, 'shines', {
    name: 'The Ancient Cache', giver: 'shore:tib', after: ['waved'], open: OURS, deeds: 90, goods: { stew: 2, potion: 2 },
    text: 'I saw something shining high up in the rocks. Corporal Vetch says it\'s nothing, but I think it\'s treasure.\n\nCan you climb up and look? You can jump from stone to stone.',
    wait: 'If you fall, start again from the bottom.',
    done: 'It really was treasure! I knew it.',
    goals: [own('cache', BELLOWS, 'Open the ancient cache', 1, { wild: CACHE })],
  }),
  // ── The portal again, for whoever comes back to it ──
  quest(THRESHOLD, 'smaller_one', {
    name: 'Close the War Gate', giver: 'shore:hollis', after: ['counted', 'refugees'], open: ALWAYS, group: FEW, deeds: 100, goods: { potion: 4 },
    text: 'The Vhar have opened a war gate close to our camp. Three war drums keep it open, and more soldiers come through every hour.\n\nTake two friends and destroy the drums.',
    wait: 'The war gate is near Portal Camp. More Vhar come out whenever a drum breaks.',
    done: 'Good. There will be more of these gates, but now we know how to close them.',
    goals: [war('trouble', THRESHOLD, 'Close the war gate near Portal Camp', 1, { wild: WARGATE })],
  }),
  quest(THRESHOLD, 'keepsake', {
    name: 'Marked Gear', giver: 'front:smith', after: ['counted', 'miners'], open: ALWAYS, aside: true, deeds: 150, hard: true, goods: { [stuff('metal', 0, THRESHOLD)]: 10, potion: 3 },
    text: 'I can add a special mark to crafted gear, but I need rare materials for it.\n\nGet one from a Vhar captain or an old beast, then add a mark to one of your items at a bench.',
    wait: 'The marks page in the crafting window (K) shows what each mark needs.',
    done: 'That worked. A mark makes your gear better at one thing, but it always has a drawback.',
    goals: [own('rare', THRESHOLD, 'Get a rare material from a captain or an old beast'), own('mark', THRESHOLD, 'Add a mark to an item at a bench', 1, { stage: 1 })],
  }),
];
