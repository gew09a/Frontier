import { collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Wrecks by appointment: what the Black Pennant is paid for, and since when it does only half of it. Levels 18 to 21. */
export const THURSDAY: Readonly<Record<string, TaleDraft>> = {
  soup: {
    level: 18, name: 'A Column for Soup', giver: 'quince', after: ['calendar'],
    text: 'I can\'t leave the soup alone. They\'ve a kettle on that beach you could wash a horse in.\n\nWould you look under five of the tarpaulins? If it\'s cutlasses, I shall be so relieved.',
    calls: 'Lift the corner, look, put it back! I was very well brought up!',
    wait: 'Lift the corner, look, put it back. I was very well brought up.',
    done: 'Blankets. Socks. And this was on a slate. "Halcyon, fourteen off, all dry, one cat."\n\nThey take them off! They row out in the dark and fetch everybody, and only then do they let her go on the rocks. Why is there dust on the blankets?',
    goals: [use('dry_blanket', 5, 'Tarpaulins lifted', 'wreckers_beach')], pay: { gear: ['chest', 'back'] },
  },
  lusk: {
    level: 18, name: 'Never a Minute Late', giver: 'quince', after: ['soup'], hard: true, weight: 1.6,
    text: 'For a year they\'ve only written down the cargo.\n\nThere\'s a mate called Lusk, on the beach, who goes about with a watch. I expect he knows where fourteen men and a cat have got to.',
    calls: 'He can\'t bear to be kept waiting! I\'d go at ten past!',
    wait: 'He\'ll be looking at his watch. It isn\'t rudeness. Well, it is.',
    done: 'It says ten past, his watch. Oh, dear. I didn\'t mean it as a joke.\n\nHe\'d a contract. "The crews to be taken off first, dry." And somebody has put a line through "first". And later on, in a different ink, through "dry".',
    goals: [kill('mr_lusk', 1, 'Mr Lusk kept waiting', 'wreckers_beach')], pay: { gear: ['weapon', 'head'], rarity: 'rare' },
  },
  tar: {
    level: 18, name: 'It Had a Dog on Monday', giver: 'keelson',
    text: 'This house leaks. The Pennant boil tar over by the Crack, and they don\'t sell.\n\nFive barrels. And put down what got loose. It\'s going about on its own. It had a dog on Monday.',
    calls: 'If the ground\'s shiny, that isn\'t ground! And don\'t burn it! I did!',
    wait: 'If the ground\'s shiny, that isn\'t ground.',
    done: 'Oh, that\'s the real thing. That\'s my dad coming in at the door.\n\nThe dog\'s back, by the way. Black all over, and he sat down on the wife\'s chair. He\'ll be on it till we burn the chair. She says that it\'s an improvement.',
    goals: [use('tar_barrel', 5, 'Barrels rolled off', 'deep_mouth'), kill('tarling', 6, 'Spilt tar scraped up', 'deep_mouth')], pay: { gear: ['legs', 'waist'] },
  },
  // The way to Wreckers' Deep for whoever has just come to Skerrow: nothing has to be done first.
  hammering: {
    level: 18, name: 'Mallets, Forty of Them', giver: 'keelson', ender: 'jonty', minLevel: 17,
    text: 'I know hammers. That\'s caulking mallets, forty pair, and it comes up through my floor. A year of it, and never a Sunday off.\n\nWalk over to the Crack and listen at the cliff. Jonty Slack, in the tent there, knows more.',
    calls: 'Put your ear on the rock! Not the wet bit! I did the wet bit!',
    wait: 'Follow the smell of tar as far as the Crack. Then put your ear on the rock.',
    done: 'Keelson can hear the hammering from Wrackstead? Oh, no. I\'d hoped it was only me.\n\nIt\'s the crews off the wrecks. There\'s a harbour inside the cliff, and they\'re made to break up ships in it. I know the way in. I wish I didn\'t.',
    goals: [explore('deep_mouth', 'An ear put to the cliff')], pay: { gear: ['hands', 'feet'] },
  },
  did_not_fit: {
    level: 19, name: 'Work Below', giver: 'jonty',
    text: 'I\'m not proud of it, I held the lantern. The crews are chained, inside the cliff, breaking up ships.\n\nThe bosuns have the keys, up by the Crack. Get four.',
    calls: 'If anybody asks who told you, it was somebody taller!',
    wait: 'They wear them on the belt. You can hear them coming. They think it\'s impressive.',
    done: 'Right. I\'ll go in round the back, at dinner time, and undo whoever I can reach.\n\nI never wanted to hurt anybody. I thought, if I said that out loud, I\'d hear what was wrong with it. And I did. So that\'s annoying.',
    goals: [collect('pennant_bosun', 4, 'Bosuns\' keys', 'deep_mouth', 0.65)], pay: { gear: ['wrists', 'shoulders'] },
  },
  singing: {
    level: 19, name: 'She Goes On Singing', giver: 'jonty', after: ['did_not_fit'], hard: true, weight: 2,
    text: 'I got eleven out. The rest are behind a figurehead. She sings. It\'s quite nice, and then you\'ve walked to the rail.\n\nI had wax in my ears. That wasn\'t cleverness, I always have.',
    calls: 'In at the Crack, and down! When it sounds like your mother, shout!',
    wait: 'In at the Crack, and down. When it starts to sound like your mother, shout.',
    done: 'Thirty-four! They came up out of that hole, and you could see that they didn\'t know what to do about the sky.\n\nI gave them the tent. I gave them the hat as well. It\'s all I ever got out of piracy, that and the cough.',
    goals: [kill('figurehead', 1, 'The Figurehead stopped singing', 'deep_mouth', { inside: 'wreckers_deep' })], pay: { gear: ['chest', 'legs', 'ring'], rarity: 'rare' },
  },
  thrice: {
    level: 20, name: 'That\'s Not a Saying', giver: 'jonty', after: ['singing'], hard: true, weight: 2.4,
    text: 'Captain Thrice used to fetch the crews off. One night it was too rough, so she left them, and the money was the same.\n\nShe\'s down in the cliff. Take friends, if you\'ve any. The crews will hand you up cork jackets.',
    calls: 'She doesn\'t stay down the first time! That\'s not a saying!',
    wait: 'Have her on dry boards for the last one. The sea always hands her back.',
    done: '"Did they all get off." She\'d ask that every night, going round with the lamp. I always thought she meant us.\n\nSo I suppose I\'m not a pirate. What do you have to do to be just a person with a boat? Is there a form?',
    goals: [kill('captain_thrice', 1, 'Captain Thrice gone down', 'deep_mouth', { inside: 'wreckers_deep' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 21 },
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
