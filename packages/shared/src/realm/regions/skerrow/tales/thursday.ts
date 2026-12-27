import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Wrecks by appointment: what the Black Pennant is paid for, and since when it does only half of it. Levels 18 to 21. */
export const THURSDAY: Readonly<Record<string, TaleDraft>> = {
  soup: {
    level: 18, name: 'A Column for Soup', giver: 'lyle', after: ['over_the_water'], minLevel: 17,
    text: 'They\'ve a kettle on that beach one could wash a horse in. It isn\'t in the contract.\n\nWould you look under four of the tarpaulins? If it\'s cutlasses I shall be so relieved. I have a form for cutlasses.',
    calls: 'Lift the corner, look, put it back! I was very well brought up!',
    wait: 'Lift the corner, look, put it back. I was very well brought up.',
    done: 'Blankets. Socks. And a slate. "Halcyon, fourteen off, all dry, one cat."\n\nSo they do row out in the dark, and fetch everybody, and there\'s soup. I knew it. I\'ve always said so.\n\nThere\'s dust on these blankets.',
    goals: [use('dry_blanket', 4, 'Tarpaulins lifted', 'wreckers_beach')], pay: { gear: ['chest', 'back'] },
  },
  lusk: {
    level: 19, name: 'Never a Minute Late', giver: 'lyle', after: ['soup'], minLevel: 17, hard: true, weight: 1.6,
    text: 'For a year their slates have only had the cargo on.\n\nThere\'s a mate on that beach called Lusk, who goes about with a watch. He has the contract. The original. I should like to look at one line of it, and I don\'t think that he\'ll want to lend it.',
    calls: 'He can\'t bear to be kept waiting! I\'d go at ten past!',
    wait: 'He\'ll be looking at his watch. It isn\'t rudeness. Well, it is.',
    done: 'It says ten past, his watch. Oh, dear. I didn\'t mean it as a joke.\n\n"The crews to be taken off first, dry." And somebody has put a line through "first". And later on, in a different ink, through "dry".\n\nI signed underneath that.',
    goals: [kill('mr_lusk', 1, 'Mr Lusk kept waiting', 'wreckers_beach')], pay: { gear: ['weapon', 'head'], rarity: 'rare' },
  },
  tar: {
    level: 20, name: 'It Had a Dog on Monday', giver: 'keelson', after: ['date_on_it'], minLevel: 18,
    text: 'This house leaks. The Pennant boil tar over by the Crack, and they don\'t sell.\n\nFive barrels. And put down what got loose. It\'s going about on its own. It had a dog on Monday.',
    calls: 'If the ground\'s shiny, that isn\'t ground! And don\'t burn it! I did!',
    wait: 'If the ground\'s shiny, that isn\'t ground.',
    done: 'Oh, that\'s the real thing. That\'s my dad coming in at the door.\n\nThe dog\'s back, by the way. Black all over, and he sat down on the wife\'s chair. He\'ll be on it till we burn the chair. She says that it\'s an improvement.',
    goals: [use('tar_barrel', 5, 'Barrels rolled off', 'deep_mouth'), kill('tarling', 6, 'Spilt tar scraped up', 'deep_mouth')], pay: { gear: ['legs', 'waist'] },
  },
  did_not_fit: {
    level: 20, name: 'Work Below', giver: 'jonty', after: ['date_on_it'], minLevel: 19,
    text: 'I\'m not proud of it, I held the lantern. The crews are chained, inside the cliff, breaking up ships.\n\nThe bosuns have the keys, up by the Crack. Get three.',
    calls: 'If anybody asks who told you, it was somebody taller!',
    wait: 'They wear them on the belt. You can hear them coming. They think it\'s impressive.',
    done: 'Right. I\'ll go in round the back, at dinner time, and undo whoever I can reach.\n\nI never wanted to hurt anybody. I thought, if I said that out loud, I\'d hear what was wrong with it. And I did. So that\'s annoying.',
    goals: [collect('pennant_bosun', 3, 'Bosuns\' keys', 'deep_mouth', 0.8)], pay: { gear: ['wrists', 'shoulders'] },
  },
  singing: {
    level: 20, name: 'She Goes On Singing', giver: 'jonty', after: ['did_not_fit'], hard: true, group: 3, weight: 2,
    text: 'I got eleven out. The rest are behind a figurehead. She sings. It\'s quite nice, and then you\'ve walked to the rail.\n\nI had wax in my ears. That wasn\'t cleverness, I always have.',
    calls: 'In at the Crack, and down! When it sounds like your mother, shout!',
    wait: 'In at the Crack, and down. When it starts to sound like your mother, shout.',
    done: 'Thirty-four! They came up out of that hole, and you could see that they didn\'t know what to do about the sky.\n\nI gave them the tent. I gave them the hat as well. It\'s all I ever got out of piracy, that and the cough.',
    goals: [kill('figurehead', 1, 'The Figurehead stopped singing', 'deep_mouth', { inside: 'wreckers_deep' })], pay: { gear: ['chest', 'legs', 'ring'], rarity: 'rare' },
  },
  thrice: {
    level: 20, name: 'That\'s Not a Saying', giver: 'jonty', after: ['singing', 'lusk'], hard: true, group: 3, weight: 2.2,
    text: 'Captain Thrice used to fetch the crews off. One night it was too rough, so she left them, and the money was the same.\n\nTake friends. She\'s down in the cliff.',
    calls: 'She doesn\'t stay down the first time! That\'s not a saying!',
    wait: 'Have her on dry boards for the last one. The sea always hands her back.',
    done: '"Did they all get off." She\'d ask that every night, going round with the lamp. I always thought she meant us.\n\nSo I suppose I\'m not a pirate. What do you have to do to be just a person with a boat? Is there a form?',
    goals: [kill('captain_thrice', 1, 'Captain Thrice gone down', 'deep_mouth', { inside: 'wreckers_deep' })], pay: { gear: ['weapon', 'trinket', 'shoulders'], rarity: 'rare' },
  },
  come_out_even: {
    level: 21, name: 'Come Out Even', giver: 'thole', after: ['thrice', 'accounts'],
    text: 'If it\'s to stop, dear, it has to stop with nobody owed. The Pennant\'s been paid for men who weren\'t brought off.\n\nThey\'ve got it on them, at the Crack. Six purses.',
    calls: 'Black, with a little anchor on the corner! I\'m rather pleased with the anchor!',
    wait: 'Black, with a drawstring. There\'s a little anchor on the corner. I\'m rather pleased with the anchor.',
    done: 'That\'s the widows. That\'s the owners\' penny, to go back. And three weeks\' candles.\n\nLook. There\'s nothing at the bottom. Nineteen years, and I\'ve never had nothing at the bottom. I\'d better go and see Mr Quince. Do you know if they let one knit?',
    goals: [collect(['pennant_hand', 'pennant_gunner', 'pennant_bosun'], 6, 'The Box\'s purses', 'deep_mouth', 0.55)], pay: { gear: ['neck', 'hands'] },
  },
};
