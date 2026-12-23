import { hold } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * What the Host does in the Sallowfen, and to whom. The Kiln burns peat. In the fen nobody is buried, one is laid in the
 * peat to keep. So where do the carts go? Levels 14 to 18, ending at Mudwall.
 */
export const BURNING: Readonly<Record<string, TaleDraft>> = {
  double: {
    level: 14, name: 'He Paid Double', giver: 'dorcas', after: ['faces'], minLevel: 12, weight: 1.2,
    text: 'There\'s a buyer who takes all I can cut. Grey coat, white hand on it. He pays double and he never turns one over. Everybody turns them over. You want to see if it\'s black through.\n\nI thought, well, he\'s a fool, and it\'s good money.\n\nAnd then I lay awake. Because I turn them over, I always have, and there\'s a reason for that in this place, and I\'ve never told him what it is. He\'s got a camp up on the duckboards, north-east. The carts stand there overnight. Go and stop them, and I\'ll come up after you. I want to look.',
    wait: 'Don\'t you turn any over. You\'d not know what you were looking at. Well, you would.',
    done: 'Three. In the first cart. One of them had plaits.\n\nI didn\'t know. I\'m going to say that to you once, and then I\'m not going to say it any more, because it\'s no use to anybody.\n\nIt goes north, all of it. The carter told me. There\'s a fire up there that they never let out, and they\'ve got through all the trees. I\'ve brought them back down. I\'d got them in my lap.',
    goals: [hold('duckboard_camp', 'The carts at Duckboard Camp stopped')], pay: { gear: ['chest', 'hands', 'legs'] },
  },
  left_out: {
    level: 14, name: 'What He Left Out', giver: 'hal', after: ['plank'], minLevel: 12, weight: 1.5, hard: true,
    text: 'Keep your voice down. Shut that.\n\nThey\'ve got a fort on stilts, out to the north-west. They came to ask my father how it\'s done, and he told them. A plank a year, he said, and oak for the feet, and he was ever so helpful. My mother wouldn\'t speak to him.\n\nHe died at Easter. And on the last day he had me bend down, and he said, "I left one thing out." And he laughed till he coughed.\n\nHe never said what. I\'d like to see it. I\'d like to know what he left out.',
    wait: 'Look at the feet. Don\'t say anything to anybody. Just look at the feet.',
    done: 'It\'s the salt. That\'s all. Where it\'s salt you\'ve got to go down twice as deep, or the worm\'s in it by the second winter. It\'s the first thing he ever taught me.\n\nIt was leaning, was it? How much? No, show me with your hand.\n\nOh, he\'d have been so ashamed of that. If he hadn\'t been so pleased.',
    goals: [hold('stilt_fort', 'The Stilt Fort taken')], pay: { gear: ['weapon', 'offhand', 'feet'], rarity: 'rare' },
  },
  one_to_ten: {
    level: 15, name: 'One to Ten', giver: 'nib', after: ['arrivals'], minLevel: 13, weight: 1.5, hard: true,
    text: 'Do you remember, you were number eleven? And you asked if there was a prize. You did. Everybody does.\n\nNobody\'s ever asked about one to ten.\n\nThey came over before breakfast, in a row, with a man in front and a man behind, and I went "one, two, three", like I do. And they went off along the west dyke, to that Fort Leech. And at supper I count them back, and it was one. It was only you.\n\nI\'ve got a book with ten in it that never came home. I\'m fourteen. I\'m only supposed to mind the plank.',
    wait: 'There was one with a goose under his arm. That\'s number six. You\'ll know him by the goose.',
    done: 'They came back over in the wrong order. I had to shout. I said, "One," and this old man says, "I think you\'ll find that I\'m a return."\n\nI hadn\'t got a column for that! I\'ve ruled one. It says "Home".\n\nThere still isn\'t a prize. But I gave everybody a bun. Number six gave half of his to the goose.',
    goals: [hold('fort_leech', 'Fort Leech taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  penny_each: {
    level: 15, name: 'Looking, Per Head', giver: 'josiah', after: ['forty_blankets'], minLevel: 13, weight: 1.2,
    text: 'They\'ve barred the causeway. It\'s a charge for looking.\n\nA penny if you\'re looking for one. Tuppence for two. They write the names down, and if you don\'t find them you\'ve still looked.\n\nI had a woman on Thursday with five. She\'d threepence. She stood there at the bar, and I was holding the horse, and I could see her working out which.\n\nI\'m no talker.',
    wait: 'North, where the road\'s narrow. I\'ll have the horse ready. I\'m not doing anything else.',
    done: 'She went through this morning. All five. She didn\'t have to say them in any order.\n\nI found one of their lists, under the table. They\'d kept it very neat. I\'ve given it to Ines, for the other column.\n\nThat\'s the most I\'ve said since March.',
    goals: [hold('causeway_bar', 'The Causeway Bar lifted')], pay: { gear: ['wrists', 'waist', 'back'] },
  },
  dry_ground: {
    level: 15, name: 'The Only Dry Ground in the Parish', giver: 'ambrose', after: ['pegs'], minLevel: 13, weight: 1.2,
    text: 'My dear friend. I shall not deceive you. In three years with the Company I have surveyed eleven hundred acres, and one of them is dry.\n\nIt is a knoll, in the east. It has a thistle on it. I have never spoken of it to the directors. I go there on my birthday, and I stand on it, and then I come home and write to them about barley.\n\nThere are soldiers on it now. They have lit a beacon on my thistle. I grew up in a cellar. I don\'t ask for much. I should like it back, and I should like you not to laugh.',
    wait: 'It\'s just high enough to see over the reeds. I had thought that I might build a bench.',
    done: 'It is quite dry. I took my shoes off.\n\nThere is some ash, but a thistle is a determined sort of plant. I sat there for an hour. A person came by with a cow, and she said, "Lovely and dry up there," and I said, "Yes. Isn\'t it." And I moved over.\n\nThe cow sat down as well. I shall have to tell the directors something.',
    goals: [hold('dry_knoll_beacon', 'The beacon on the Dry Knoll put out')], pay: { gear: ['feet', 'neck', 'ring'] },
  },
  kindling: {
    level: 16, name: 'Eleven Posts', giver: 'ansel', after: ['likeness', 'double'], minLevel: 14, weight: 1.4,
    text: 'I carve the face so that you know who\'s keeping where.\n\nYesterday I had eleven come back to me, on a cart, chopped for kindling. They\'d had them up to get at what\'s under. It\'s good peat, under a grave. Nobody\'s walked on it for forty years. It burns long.\n\nThat\'s Josie Kettle. I did those ears. She\'d very fine ears.\n\nBlackspade Cuttings, they call the place, south of here. I don\'t know what one says to people like that. I\'d only like it if they stopped.',
    wait: 'If you find any more of them, lay them face up. They don\'t care to be face down. You wouldn\'t.',
    done: 'The whole fen came. They carried them back in on doors.\n\nWith some of them nobody could be sure. So we\'ve put those all together, and I\'ve stood the posts round in a ring, looking in, and they can sort it out between them. They\'ll know.\n\nI\'ve done Josie a new one. I got her ears right the first time.',
    goals: [hold('blackspade_cuttings', 'Blackspade Cuttings shut down')], pay: { gear: ['shoulders', 'legs', 'offhand'] },
  },
  my_spades: {
    level: 16, name: 'With My Spades', giver: 'dorcas', after: ['double'], minLevel: 14, weight: 1.4,
    text: 'I\'d forty cutters. I\'ve got twelve. I thought that they\'d gone home.\n\nThey\'re in the Long Trench, out west. They\'ve got them on a line, in the wet, from dark till dark, and there\'s a man who walks along the top with a whip and never looks down. And they\'re cutting straight for the Posts. They\'ll be there by the end of the month.\n\nAnd they\'ve got my spades. I know it\'s not the thing to mind about. But I had them made. They\'ve each got a name burnt in the handle, and it\'s the name of whoever cuts with it.',
    wait: 'They\'ll be too tired to run. You\'ll have to make it so that there\'s no need to.',
    done: 'Twenty-eight. They walked back in, and each one had got his own spade. I never asked them to bring those.\n\nI said, "Take a week," and nobody went. They sat about here in the dry. And then Meg Trough got up, and took hers, and went and began to fill it in. From the Posts end.\n\nIt\'ll take till spring. Nobody\'s asked what I\'m paying.',
    goals: [hold('long_trench', 'The Long Trench stopped')], pay: { gear: ['chest', 'waist', 'hands'] },
  },
  pumping: {
    level: 16, name: 'They Are Pumping the Sea', giver: 'harriet', after: ['cockles'], minLevel: 14, weight: 1.4,
    text: 'Come here, you\'ve got a face like a wet week, I\'ll cheer you up. Do you know what those idiots are doing at the Sump?\n\nThey want it dry, so they can cut. So they\'ve got sixty people on a pump. Day and night! And it goes down a ditch, and round the back, and in again at the bottom! I\'ve stood there and watched a duck go round.\n\nI\'d tell them, only they\'d say "thank you" and pump faster. And there\'s sixty people up there, you great lump. What are you standing here for?',
    wait: 'You can\'t miss it. It\'s the only place in the fen that\'s wetter than when they started.',
    done: 'Sit down, the lot of them, all over my floor! I\'ve never seen such hands. I\'ve had to spoon it into some of them.\n\nThere was a girl who couldn\'t stop. She was sat there with a mug, going up and down, up and down. So I sat in front of her, and I did it as well, and we went slower, and slower.\n\nWhat are you looking at? I\'ve got soup in my eye.',
    goals: [hold('sump', 'The pumps at the Sump stopped')], pay: { gear: ['head', 'feet', 'back'] },
  },
  not_the_moon: {
    level: 17, name: 'It Isn\'t the Moon', giver: 'pim', after: ['third_bell'], minLevel: 15, weight: 1.2,
    text: 'He said a whole sentence! Osk did, he said, "That\'s not the moon." And then he got his coat.\n\nIt\'s this light the soldiers have got, down south by the shore, it\'s ever so bright, and the thing about eels is they go by the moon. When it\'s big they go down to the sea, that\'s when they get married. And they think that\'s it! So they come up out of the water, right up the bank, hundreds and hundreds, to get to it. And then it\'s morning.\n\nHe\'s been going down there every night with a bucket. He thinks I\'m asleep. I\'ve got a bucket too.',
    wait: 'If you see any on the grass, they don\'t mind being picked up, only wet your hands first. He says that\'s manners.',
    done: 'It\'s off! It was dark as anything, and we sat there, and it was ages, and then the real one came up.\n\nAnd you could see them go. The whole water was sort of combed.\n\nAnd Osk said, "There." That\'s all, but he said it to me. And he\'s let me have the good bucket.',
    goals: [hold('eel_light', 'The Eel Light put out')], pay: { gear: ['wrists', 'ring', 'neck'] },
  },
  dear_brother: {
    level: 17, name: 'Four Hundred, Facing the Sea', giver: 'matthias', after: ['bottles'], minLevel: 15, weight: 1.3,
    text: '"My dear brother. We have company on the beach. Four hundred of them, in rows, facing the water. They do it at every low tide. They walk out until it is up to their belts, and somebody blows a whistle, and they walk back.\n\nI believe that they are practising. I believe it is for you. There is nothing out that way but Skerrow.\n\nA person has just come along the sand. They have a sword, and wet feet, and I think that they would like to be asked."\n\nWould you? I\'ll leave a space.',
    wait: '"They have not come back yet. I have left a space."',
    done: '"My dear brother. You will not be having visitors. The whistle has stopped. There are a great many boots on the beach, in pairs, as far as I can see, and no one in them.\n\nSome of them came by here in their socks. I gave them directions. One asked me if the sea was always that cold. He said that he was from the Downs, and he had only ever wanted to look at it.\n\nI am quite well. I enclose the whistle."',
    goals: [hold('low_tide_lines', 'The Low Tide Lines broken up')], pay: { gear: ['chest', 'shoulders', 'back'] },
  },
  dropped_it: {
    level: 18, name: 'The One Who Dropped It', giver: 'mercy', after: ['short_reed', 'kindling', 'my_spades'], minLevel: 16, weight: 2.2, hard: true, group: 3,
    text: 'This side, my duck. That\'s it. I\'ve told you I can feel the short one. I never told you that there was one who could as well.\n\nShe put her hand in, and she stopped, and she looked at me. She\'d felt it. And she took it out empty, and she ran. Sixty years ago. I drew again, and it was somebody else. I never said why.\n\nThey call her the Reedmaster now. Every channel in this fen, every boat. How would soldiers know that, unless one of us had shown them? She\'s in Mudwall. I did that. I should have called out after her that it was all right.',
    wait: 'Take people with you. She knows the water, and she\'ll use it. And if she looks at your hands, don\'t close them.',
    done: 'Did she ask after me?\n\n"Tell her it was the left one." Yes. It was. It was in my left hand.\n\nSixty years I\'ve told myself that she couldn\'t have known. And she\'s sat up there in the dry, in all that mud, and thought about my left hand. Well. That\'s two of us, then.\n\nThey\'ll lay her to keep. I\'ve asked Ansel. I told him to do her at seventeen.',
    goals: [hold('mudwall', 'Mudwall taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 19 },
  },
};
