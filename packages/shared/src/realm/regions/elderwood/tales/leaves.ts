import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out into the parts of the wood that nobody had been sent to: Moss Gate, the Swallowed Tower, the Speaking Stones, and by the finds that lie between (finds/lore/elderwood.ts). Levels 16 to 18. */
export const LEAVES: Readonly<Record<string, TaleDraft>> = {
  both_sides: {
    level: 16, name: 'Which Side Is In', giver: 'bettany', after: ['by_your_leave'], minLevel: 14, weight: 1.6,
    text: 'I\'ve been as far as Moss Gate. Twice! I tell everybody. What I don\'t tell them is that I stood there for an hour, both times, because I couldn\'t think which side to ask from.\n\nIt\'s a gate with no wall to it. You ask, and you go through, and you\'re in. Only what if you were in already? Then you\'ve gone out, and you never said goodbye.\n\nAnd now there\'s men who strip the bark, and they don\'t ask at all. There\'s no wall, so they go round! Would you see to them? And have a look at it, from both sides. You\'ve more nerve than I have.',
    wait: 'Go to Rootholm, then left, and keep on. If it creaks before you touch it, that\'s only manners.',
    done: 'You did it from both? And it opened, both times?\n\nThen it isn\'t which side you\'re on. It\'s only that you asked. I\'ve stood here with a hedge for thirty years, and I\'d thought that the hedge was the important bit.\n\nI went three steps out past my own gate this morning, and I turned round, and I knocked. There\'s nobody there, of course, it\'s my gate. So I said, "Come in, Bettany." I was ever so pleased.',
    goals: [explore('moss_gate', 'Moss Gate, from both sides'), kill('bark_stripper', 6, 'Strippers shown the way out', 'moss_gate')], pay: { gear: ['feet', 'shoulders', 'neck'] },
  },
  kept_your_tree: {
    level: 17, name: 'We Have Kept Your Tree', giver: 'hew', after: ['by_your_leave'], minLevel: 14, weight: 1.5,
    text: 'Linden\'s not home. He\'s an Ash, he\'s been away eleven years, in the wet country. We wrote to him. "Come home, we have kept your tree." That\'s a year ago on Monday. We\'ve had it swept.\n\nThe ponies say that he got as far as the road. So there\'ll be a drover who\'s seen him. And I\'d ask the Door in the Oak, up past that. It lets you by or it doesn\'t, but it remembers who.\n\nI\'d go myself. But if I go I\'ll want to find him, and he\'d hear me wanting it. He was always like that. He comes when you\'re not looking.',
    wait: 'Don\'t call him. Just be somewhere, and hum.',
    done: 'He\'s in a what? He\'s in the wrong tree? For a year?\n\nAnd it\'s been nice about it. Yes. He wouldn\'t know what to say. He ate a whole cake once, at my mother\'s, that had salt in it.\n\nRight. We\'ll not let on. I\'ll walk the ponies up there on Sunday, and I\'ll say, "Oh, it\'s you, Linden. You don\'t know of anybody who\'d want an ash?" And if he\'d sooner stop where he is, well, it\'s his, then. Somebody ought to write and tell the tree.',
    goals: [find('drover_1', 'A drover, asked'), find('riddle_1', 'The Door in the Oak, answered'), find('hermit_1', 'A man in a tree')], pay: { gear: ['back', 'legs', 'wrists'] },
  },
  fifty_two: {
    level: 17, name: 'He May Stand', giver: 'serle', after: ['served'], minLevel: 15, weight: 1.6,
    text: 'I have lost a witness. Their own surveyor! He was sent here to count the forest, and he wrote a report on every acre, and one has reached me. "When I went back to the first to check my figure there were 42." He had counted 41.\n\nYou see what that is? It is an admission, by their own man, that the trees can walk.\n\nThere are more. He pinned them up as he went, west of here, and south, and one up in the north. Fetch me four. And find out where he is, he must swear to it. If he is dead, I shall want to know. If he is a tree, I shall want to know that a good deal more.',
    wait: 'Mind the hammer marks. If one of them looks at you, bow.',
    done: '"There are 52." And his boots, side by side.\n\nWell. That is not a death. There is no body, there is no blood, and there is one tree too many.\n\nI walked out there this evening. I went along them, all fifty-two, and I took off my hat to each. I said, "Are you prepared to give evidence?" And one, toward the back, took off his.\n\nI have put him down for Tuesday. He may stand.',
    goals: [find('page_1', 'The first acre'), find('page_3', 'The first acre, again'), find('page_4', 'The one about the hat'), find('page_8', 'What the assistant found')], pay: { gear: ['head', 'offhand', 'trinket'] },
  },
  sixty_five: {
    level: 18, name: 'You\'ve Missed One', giver: 'tansy', after: ['window_oil'], minLevel: 15, weight: 1.6,
    text: 'I do sixty-four windows. I can do them with my eyes shut. And Perrin came back from the tannery road, and he said, "You\'ve missed one."\n\nI haven\'t! But he says there\'s a tower, down southwest, and a tree\'s eaten it, up to the third floor. And there\'s a window right up inside the tree. And it\'s lit! He saw it.\n\nSo who\'s doing that one? It isn\'t me. And if it isn\'t anybody, then it\'s going to go out, and there\'ll be somebody standing there. I\'ve got a pint left over. Would you? There\'s empty people walk about there, he says, and they get in front of the door.',
    wait: 'Up to the line. If you can\'t see the line, stop when it looks pleased.',
    done: 'You put it in at the crack? And it went up?\n\nThen it\'s the tree. It ate the tower, and there was somebody\'s lamp in there, and it didn\'t know what to do with it. So it\'s been holding it up. All by itself, for a hundred years. And nobody\'d ever told it that you have to put oil in!\n\nSo that\'s sixty-five. I told Oda. She didn\'t say anything, and then she said I can have a bigger can.',
    goals: [explore('swallowed_tower', 'Oil for the sixty-fifth'), kill('emptied', 5, 'The Emptied moved from the door', 'swallowed_tower')], pay: { gear: ['chest', 'ring', 'waist'] },
  },
  from_away: {
    level: 18, name: 'Being From Away', giver: 'idony', after: ['notice'], minLevel: 15, weight: 1.6,
    text: 'Eighteen years. And they still say, "Ah, you\'d not know that, Idony, being from away." They\'re so nice about it! I could scream.\n\nI\'m from the coast. We lived right on it. You don\'t hear it, do you, when you\'re in it? It\'s only when it stops.\n\nThere are stones up in the northwest, they say you put your ear to one, and it\'s the sea. Well, it is the sea, it\'s just behind. Everybody says that, and then they laugh. I\'ve never been. I always say I haven\'t the time.\n\nWould you go and find out which one\'s the loudest? There are bats. I\'d want to know about the bats.',
    wait: 'You\'ve to shut your eyes. And don\'t laugh. I shan\'t tell anybody.',
    done: 'The third one, with the lichen on. And does it go in, and then out, and then there\'s a sort of a rattle, with the pebbles? That\'s it. That\'s under our kitchen.\n\nI\'m going on Sunday. I\'ve put a notice on the shop. "Shut. Gone to hear the sea."\n\nMab came by, and she read it. She said, "Take a cushion, the ground\'s wet up there. You\'d not know that, being from away." And then she went home and got me a cushion.',
    goals: [explore('sea_stones', 'The loudest of the stones'), kill('hollow_bats', 6, 'Bats, told about it', 'sea_stones')], pay: { gear: ['hands', 'back', 'neck'] },
  },
};
