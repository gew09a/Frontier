import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out into the parts of the wood that nobody had been sent to: Moss Gate, the Swallowed Tower, the Speaking Stones, and by the finds that lie between (finds/lore/elderwood.ts). Levels 16 to 18. */
export const LEAVES: Readonly<Record<string, TaleDraft>> = {
  both_sides: {
    level: 16, name: 'Which Side Is In', giver: 'bettany', ender: 'wenna', after: ['by_your_leave'], minLevel: 15, weight: 1.6,
    text: 'Moss Gate\'s got no wall to it. You ask, and you\'re in. Only what if you were in already?\n\nAnd there\'s men who strip the bark, and go round! See to six, try it from both sides, and tell my sister Wenna. She\'ll swear.',
    calls: 'Rootholm, then left, and keep on! If it creaks first, that\'s only manners!',
    wait: 'Go to Rootholm, then left, and keep on. If it creaks before you touch it, that\'s only manners.',
    done: 'It opened, both times? Then it isn\'t which side you\'re on. It\'s only that you asked.\n\nShe worked that out by herself, did she. She got the words. I got the splinters. It\'s bloody good bark on that gate, and you can tell her so.',
    goals: [explore('moss_gate', 'Moss Gate, from both sides'), kill('bark_stripper', 6, 'Strippers shown the way out', 'moss_gate')], pay: { gear: ['feet', 'shoulders', 'neck'] },
  },
  kept_your_tree: {
    level: 17, name: 'We Have Kept Your Tree', giver: 'hew', ender: 'mab', after: ['by_your_leave'], minLevel: 16, weight: 1.5,
    text: 'We wrote to Linden. "Come home, we have kept your tree." That\'s a year ago.\n\nHe got as far as the road. Ask the drover, and the Door in the Oak, up past that. Then tell Mab. Everybody does.',
    calls: 'Don\'t call him! Just be somewhere, and hum!',
    wait: 'Don\'t call him. Just be somewhere, and hum.',
    done: 'He\'s in the wrong tree? For a year? And it\'s been nice about it. Oh, he\'d never know what to say.\n\nI don\'t repeat what I hear, so nobody will let on. If he\'d sooner stop, it\'s his. Only somebody ought to write and tell the ash.',
    goals: [find('drover_1', 'A drover, asked'), find('riddle_1', 'The Door in the Oak, answered'), find('hermit_1', 'A man in a tree')], pay: { gear: ['back', 'legs', 'wrists'] },
  },
  fifty_two: {
    level: 17, name: 'He May Stand', giver: 'serle', after: ['served'], minLevel: 15, weight: 1.6,
    text: 'Their own surveyor counted the first acre. 41 trees. He went back to check, and there were 42.\n\nHe pinned up his pages, west, and south, and one in the north. Fetch me four, and find out where he is.',
    calls: 'Mind the hammer marks! If one of them looks at you, bow!',
    wait: 'Mind the hammer marks. If one of them looks at you, bow.',
    done: '"There are 52." And his boots, side by side.\n\nI walked out there and took off my hat to each. I said, "Are you prepared to give evidence?" And one, toward the back, took off his. I have put him down for Tuesday. He may stand.',
    goals: [find('page_1', 'The first acre'), find('page_3', 'The first acre, again'), find('page_4', 'The one about the hat'), find('page_8', 'What the assistant found')], pay: { gear: ['head', 'offhand', 'trinket'] },
  },
  sixty_five: {
    level: 18, name: 'You\'ve Missed One', giver: 'tansy', after: ['window_oil'], minLevel: 17, weight: 1.6,
    text: 'I do sixty-four windows. And Perrin says I\'ve missed one! There\'s a tower, down southwest, and a tree\'s eaten it, and there\'s a window inside. And it\'s lit!\n\nI\'ve got a pint left over. Would you?',
    calls: 'There\'s empty people walk about there! They get in front of the door!',
    wait: 'Up to the line. If you can\'t see the line, stop when it looks pleased.',
    done: 'Then it\'s the tree. There was somebody\'s lamp in there, and it\'s been holding it up, all by itself, for a hundred years. And nobody\'d told it that you have to put oil in!\n\nSo that\'s sixty-five. Gran Oda says I can have a bigger can.',
    goals: [explore('swallowed_tower', 'Oil for the sixty-fifth'), kill('emptied', 5, 'The Emptied moved from the door', 'swallowed_tower')], pay: { gear: ['chest', 'ring', 'waist'] },
  },
  from_away: {
    level: 18, name: 'Being From Away', giver: 'idony', after: ['notice'], minLevel: 15, weight: 1.6,
    text: 'Eighteen years. And they still say, "You\'d not know that, Idony, being from away."\n\nThere are stones up northwest where you can hear the sea. Would you find out which one\'s the loudest?',
    calls: 'There are bats! I\'d want to know about the bats!',
    wait: 'You\'ve to shut your eyes. And don\'t laugh. I shan\'t tell anybody.',
    done: 'In, and then out, and then a sort of a rattle, with the pebbles? That\'s it. That\'s under our kitchen.\n\nI\'m going on Sunday. Mab said, "Take a cushion. You\'d not know that, being from away." And she went home and got me a cushion.',
    goals: [explore('sea_stones', 'The loudest of the stones'), kill('hollow_bats', 6, 'Bats, told about it', 'sea_stones')], pay: { gear: ['hands', 'back', 'neck'] },
  },
};
