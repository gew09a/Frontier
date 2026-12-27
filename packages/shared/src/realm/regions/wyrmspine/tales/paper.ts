import { ask, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A letter that seems to have come to the wrong house, a brother and a sister who are not speaking, the Eldest, and a supper. Levels 46 to 50. */
export const PAPER: Readonly<Record<string, TaleDraft>> = {
  scorch: {
    level: 46, name: 'A Paper on the Door', giver: 'marjory', ender: 'reader', after: ['seams'], weight: 0.5,
    text: 'There\'s been a letter. It\'s on the gate. I don\'t mean that it\'s pinned to it, I mean burnt in, an inch deep, in the loveliest handwriting I ever saw, and the watch say they never heard a thing.\n\nIt isn\'t in any language that a person would use. I\'ve had the children copy it. There\'s somebody at Ribgate who reads that sort of thing for money, the Reader, one of the upright ones. He\'s always been very civil to me, and I\'ve never known what to say to him.\n\nIt\'ll be a bill. It\'s always a bill. I don\'t know how one comes to be sent a bill by a dragon.',
    wait: 'Don\'t fold it. He minds, if it\'s folded. He won\'t say so, he\'ll just look at the crease.',
    done: 'Sixpence. Thank you. One will need the lamp.\n\n"To the family. My condolences. It has been seventy-one years, and I have not liked to press. But I should be glad to have it back by the new moon, as I find that I need it myself. Yours, with every respect, Candle."\n\nThat is the politest one that one has ever read. One would advise leaving the country.\n\nNo, but it\'s not for you, of course. It says "the family". It has been sent to the wrong house.',
    goals: [see('Have it read at Ribgate')],
  },
  wrong_house: {
    level: 46, name: 'The Wrong House', giver: 'reader', ender: 'ploughshare', after: ['scorch'], weight: 0.5,
    text: 'There is a family. Herself had three children living. The eldest keeps the Red Terraces. He is nine hundred, and he is called Ploughshare, that being the first thing he took. They are always called after that.\n\nHe ought to have had this letter. One would take it oneself, but one is not received. That is to say, one is. How should one put it? One opens the door. One doesn\'t come in by it.\n\nHe speaks slowly. Kindly don\'t finish his sentences for him. A man did that once, and he was so ashamed that he didn\'t speak for a year.',
    wait: 'Stand where he can see your hands. It isn\'t fear. He\'s fond of hands.',
    done: 'Good. Morning.\n\nIs it. Morning?\n\nThat. Is Candle. I know. That writing.\n\nIt is. For the family. And they. Have put it. On your door.\n\nHm.\n\nSit. Down. Not. On the beans.',
    goals: [see('Take it to Ploughshare')],
  },
  furrows: {
    level: 46, name: 'Stones in the Furrow', giver: 'ploughshare', after: ['wrong_house'],
    text: 'I have. A field. My mother. Liked a field.\n\nEvery spring. Stones. Come up. I can plough. I cannot. Pick. My hands. Are for. Large things.\n\nEight stones. And the rams. They eat. The beans. I could. Stop them. But then. There is only. A smell. Of ram.\n\nThen. I will tell you. About the letter. I have to. Think. How it starts.',
    wait: 'Take. Your time. I am.',
    done: 'Look. At that. That. Is a furrow.\n\nSo. When one of us. Dies. The family. Comes. And eats. All of it. That is. Goodbye. There must be. Nothing. Left over. Or they are. Not gone. They lie there. And it is. Cold.\n\nWe came. We stood. Up on the ridge. We three. And there you were. With saws. And soup.\n\nWe thought. Those are. Very small. Cousins.',
    goals: [use('furrow_stone', 8, 'Stones rolled out', 'red_terraces'), kill('terrace_ram', 6, 'Rams turned out of the beans', 'red_terraces')], pay: { gear: ['waist', 'feet'] },
  },
  he_says: {
    level: 47, name: 'He Says', giver: 'ploughshare', ender: 'spindle', after: ['furrows'], weight: 0.6,
    text: 'I have. A sister. Spindle. She lives. Along the jaw. We do not. Speak.\n\nIt is. About the heart. The eldest. Has the heart. That. Is the rule. She said. The eldest. Never. Visited.\n\nTell her. He says. There\'s a letter. And. He says. The beans. Are good. This year.\n\nDon\'t. Tell her. I asked. How she is.',
    wait: 'West. She will be. Rude. That is. How you\'ll know. It\'s her.',
    done: 'He says. Does he? Seventy-one years, and he says beans.\n\nStand still, you\'re fidgeting. You\'re from the town. You\'ve eaten there. You have walked in here past two hundred of Candle\'s people, with a message from a vegetable, and you haven\'t the faintest idea what you are in the middle of, have you?\n\nHe asked how I was. Oh, don\'t trouble. He always breathes in before he doesn\'t say it, and you\'ve just done it for him.',
    goals: [see('Find Spindle along the jaw')],
  },
  teeth: {
    level: 48, name: 'You\'ve Missed One', giver: 'spindle', after: ['he_says'],
    text: 'That is my mother\'s jaw. I do her teeth on the first of the month. One doesn\'t leave off, simply because there\'s nobody in there to complain.\n\nMy wrists aren\'t what they were. There\'s sand, there\'s a brush. Six of the back ones, and do them as though somebody were going to look. And you may clear those stone creatures off the gum. They lean on her. I cannot abide leaning.',
    wait: 'Round and round, not up and down. Were you raised in a barn? I\'m asking. I\'ve never seen the inside of one.',
    done: 'You\'ve missed one.\n\nThere. That is what she used to say to me. Every month, for four hundred years.\n\nI was with her. He was ploughing, and the other one had just popped out. She wasn\'t in pain, she was hungry. I said, what would you like, I\'ll fetch it, I\'ll get you an ox. And she told me, and I laughed. I thought that she was wandering.\n\nIt was such a small thing. I ought to have gone.',
    goals: [use('tooth', 6, 'Teeth brushed', 'long_jaw'), kill('hoodoo', 2, 'Leaners cleared off', 'long_jaw')], pay: { gear: ['back', 'hands'] },
  },
  she_says: {
    level: 48, name: 'She Says', giver: 'spindle', ender: 'ploughshare', after: ['teeth'], weight: 0.6,
    text: 'You may take him an answer. She says, the letter is his affair, he\'s the eldest, he\'s never tired of telling us. She says, Mother can\'t lie down until Candle\'s been paid. And has he noticed that she is beginning to get up? She moved the left shoulder on Tuesday. I felt it through the floor.\n\nShe says, there can\'t be a goodbye with a heart missing, and she\'d like to know what he has done with it. And she hopes that his beans get the blight.\n\nYou needn\'t say that last bit. Say it if he smiles.',
    wait: 'Word for word. You may do the voice.',
    done: 'She said. That?\n\nThen she. Is well.\n\nBut. I haven\'t. Got it. The heart. I thought. She had. I have been. Cross. For seventy-one. Years. About her. Having it.\n\nWho else. Was there.\n\nOh.\n\nHe said. He was only. Popping. Out.',
    goals: [see('Take her answer to Ploughshare')],
  },
  weathercock: {
    level: 46, name: 'Kindly Settle Up', giver: 'solly', hard: true, weight: 1.6,
    text: 'You look like somebody who could serve a paper. That\'s all it is, it\'s only a paper!\n\nWeathercock. A hundred and forty years old and vain as a cat. He took the vane off the chapel when he was a nipper, and he\'s worn it on his head ever since. He owes me for nine barrels, he owes the chapel, he owes a widow in Stormcrown for a balcony. And he says, "I would, Solly, but I\'ve never had a bill." So it\'s got to be put in his hand.\n\nHe\'s down at the Molt, admiring himself. You\'ll have to argue with him till he sits down. Then you read him the lot, and he\'s got to say "I\'ve heard".',
    wait: 'Don\'t kill him. He owes me nine barrels!',
    done: 'He heard it? He said so? What did he look like?\n\nAshamed! Weathercock. I\'d have given him the nine barrels to see that. No, I wouldn\'t.\n\nAnd what\'s this? That\'s the vane. That\'s off the chapel, and there\'s a note on it. "I was very young, and it was shiny."\n\nYou\'d better take that up to Father Osgood. No, hang on. Leave it with me for an hour. I want to see what it looks like on.',
    goals: [useOn('Solly\'s Bill', 'Reading him the lot', 'weak', 'weathercock', 1, 'Weathercock served', 'the_molt')], pay: { gear: ['head', 'offhand', 'back'], rarity: 'rare' },
  },
  promises: {
    level: 49, name: 'One Light', giver: 'reader', after: ['she_says'],
    text: 'One has had a second paper to read. It\'s shorter. "By the new moon. I am so sorry."\n\nIt would help to know what it is that Herself had of her. Candle\'s people keep a place in the north, they call it the Waiting Room. Everybody who has ever borrowed has left a stone there, with a thumb in it, and what they had. Would you read six of them for one? They are pale, and they\'ll ask you to take a seat. Don\'t take it. You\'d be there for some time.\n\nOne apologises for them. They are only doing what one does oneself.',
    wait: 'If they say "it won\'t be long", it will.',
    done: '"One light." "One light." "One light, for the winter."\n\nAll of them? So that\'s what they came for, those great creatures. They came in out of the cold, and said, I wonder if I could trouble you for a light.\n\nThat\'s Herself\'s, there. How small she wrote. "One light. And thank you for the butter."\n\nOne knows the whole of the law on this, and it nowhere says that it has to come back. It only seems that nobody ever liked to ask. One believes that one will sit down, after all.',
    goals: [use('promise_stone', 6, 'Promises read', 'waiting_room')], pay: { gear: ['ring', 'trinket'] },
  },
  third_notice: {
    level: 49, name: 'There Is No Fourth', giver: 'marjory', after: ['promises'], hard: true, weight: 1.7,
    text: 'There\'s a bailiff come to collect. Third-Notice, they call him, he\'s stood out past the Rest with a list. He\'s been through three villages already. He never touched a thing that wasn\'t burning. He took their fires. Out of the grates, ever so politely, in a bucket. There\'s frost on the insides of the windows up there, and children in bed with the dog.\n\nI know that he\'s only been sent. But I want that bucket.\n\nIf he says "if you would wait here", then don\'t be there. And when he draws his ring, get in close, he can\'t bear to be crowded.',
    wait: 'He\'ll have a list. We\'re at the bottom, I expect. We\'re generally at the bottom.',
    done: 'Sixty-one. And he\'d put a label on every one of them. "Kitchen. Kitchen. Nursery, blue."\n\nI\'ve sent the watch round with it. They\'re to knock at each door and say, which is yours? And do you know, everybody could tell. They took one look, and said, oh, that\'s ours, that\'s the one that spits.\n\nShe\'s cold, isn\'t she? That\'s what this is. You don\'t go taking people\'s kitchen fires if you\'ve got one of your own.',
    goals: [kill('third_notice', 1, 'The bucket taken off him', 'waiting_room')], pay: { gear: ['chest', 'weapon', 'neck'], rarity: 'rare' },
  },
  family: {
    level: 49, name: 'The Name on the Envelope', giver: 'reader', ender: 'marjory', after: ['promises', 'furrows'],
    text: 'One has made a mistake. Two hundred years in the trade, and one has made a mistake in the address.\n\n"Whoever has eaten of the dead is the family." That\'s the whole of the law. One has it on the wall at home, over the bed. One had simply never thought of it as meaning anything. The word is heirs. That will be sixpence. No. No, keep it.\n\nWould you ask the brother and the sister whether they\'d be prepared to say so? And then tell Mistress Kell. One would do it oneself. But she\'s always been so civil, and one wouldn\'t know where to look.',
    wait: 'It was never the wrong house. One has walked past that gate every week.',
    done: 'Say that again.\n\nI\'m Third Rib. I\'ve been Third Rib all my life. I thought that it was a share. I thought it was like having a bit of a cow.\n\nSo it did come to the right house. That\'s us. And her along the jaw there, with the tongue in her head. What is she? Is she my aunt?\n\nOh, good heavens. They\'ve been sat out on those hills for seventy-one years, looking at our windows. And we never once had them in.',
    goals: [
      ask('ploughshare', 'Ask Ploughshare', 'Small. Cousins. I said. So. I thought. You knew.'),
      ask('spindle', 'Ask Spindle', 'But of course they are. Look at them. They\'ve got her appetite. Do you suppose that anybody who wasn\'t family would have stuck at it for seventy-one years?'),
    ], pay: { gear: ['legs', 'shoulders'] },
  },
  candle: {
    level: 50, name: 'The Family May Stand Up', giver: 'marjory', ender: 'peg', after: ['family', 'third_notice', 'farthing', 'coal'], hard: true, group: 4, weight: 2.4,
    text: 'It\'s tonight. I\'ve written back, it took me four goes. "Dear Candle, we\'re so sorry to have kept you. We are the family. Could we talk about it?"\n\nAnd she\'s answered. She says, that is very proper. The family may stand up for itself, that\'s the custom, and she\'ll be at the Table at eight. That\'s that long valley under the ridge. She\'ll try not to hurt anybody more than she must, and would we keep the children in.\n\nI\'m sixty-eight, I can\'t. But you had two bowls, Winnie told me. Take whoever\'s eaten here. Only don\'t sit down.',
    wait: 'When she draws it all in to her, get close. I know. But that\'s where it\'s warm.',
    done: 'He stole it! Nothing Yet. He took it out of the pan, in his mouth, and he ran, and I ran after him, all that way, and she\'s ever so old, she\'d gone quite white. And he put it down in front of her.\n\nAnd she lit. And she said, so that\'s returned. And I said, but it\'s still here, look. It never gets any smaller. I tell everybody that.\n\nShe looked at it for ages. She said, "Three thousand years." And then she laughed till the teeth rang.\n\nSo he\'s called Coal now.',
    goals: [kill('candle', 1, 'Stood up to Candle', 'the_table')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 52 },
  },
  supper: {
    level: 50, name: 'The Bottom of the Pot', giver: 'winnie', after: ['candle'], weight: 1.2,
    text: 'It\'s paid. So now we can do it properly. That\'s every seam, that\'s the Corporal\'s barrels, that\'s the whole of two winters, and it\'s going in tonight. Marjory got up on the fountain and told them. Herself can\'t lie down till we\'ve done. And nobody said, what about the winter? Well, the Kidneys did.\n\nThey\'re all coming. I\'ve got a dragon in the yard, shelling peas!\n\nLay me eight places down the middle of the street, and leave a gap the width of a barn in between. And go and fetch those two. Tell them that it\'s on the table.',
    wait: 'Tell them to come as they are. He\'ll ask.',
    done: 'They sat together! He passed her the salt, she said he\'d got old, and that was seventy-one years gone down with the dumplings.\n\nAnd then there was one spoonful, and nobody\'d take it. And somebody said, what was she called? We none of us knew. And her daughter looked into the bowl, and she said, "Loaf. She took one off a window sill, when she was small. She always said that it was the best thing she ever had."\n\nI\'ve turned the pot over. There\'s a maker\'s name on the bottom.',
    goals: [use('place_setting', 8, 'Places laid', 'drakewatch'), ask('ploughshare', 'Fetch Ploughshare', 'Supper. With. Everyone? Is she. Coming? Do I. Look. I have only. Got. This skin.'), ask('spindle', 'Fetch Spindle', 'Is he going to be there? And what is he wearing? No, none of us do, that isn\'t what I\'m asking. Give me a moment. I\'ve got something in my eye. It\'s a mountain.')], pay: { gear: ['neck', 'ring', 'back'] },
  },
  ours: {
    level: 50, name: 'A Mistake in the Book', giver: 'peg', ender: 'marjory', after: ['supper'], weight: 0.8,
    text: 'We do an extra loaf now. Dad shapes it, and I put it out on the window sill, and then we go in the back and we make a lot of noise with the tins, so that whoever it is has got time.\n\nIt\'s always gone. I know that it isn\'t her. I think it\'s Coal. But yesterday there was a scale there, and it was brown, and it was as big as the door.\n\nThis one\'s for up by the Jaw. You\'ve got to put it down where she\'d have seen it. And then you\'re to go and see Marjory Kell, she\'s got the book out. She says that there\'s a mistake in it.',
    wait: 'Not in the eye. By the nose. It\'s the smell that counts.',
    done: 'Sit down. No, that one. That one\'s yours.\n\nI\'ve been right through it. Kidneys, Shoulders, half a Toe. And then there\'s a line here from the day you came. "Nobody\'s." I wrote that. I\'ve got quite a nice hand, and I wrote that.\n\nI\'ve crossed it out. I\'ve never crossed anything out before, I\'ve made a blot. Go on, read it, what does it say now?\n\n"Ours."\n\nIt isn\'t a share. There\'s nothing left to share. It only means that you\'ve got to come for midwinter.',
    goals: [explore('long_jaw', 'Where she would have seen it', { r: 34 })], pay: { gear: ['feet', 'head', 'hands'] },
  },
  // ── Inside: only once there is a Wyrmgrave one can go into. Nothing waits for it ──
  finish_your_plate: {
    level: 50, name: 'Finish Your Plate', giver: 'spindle', after: ['supper'], hard: true, group: 5, weight: 2.2,
    text: 'Well, that\'s Mother seen to. It has put me in the mood for tidying.\n\nUnder the ridge there is a table. We\'ve all been to it, one walks past quickly. At the bottom end there are the ones who weren\'t finished. Somebody had quarrelled. Somebody was squeamish. Somebody said, I couldn\'t possibly manage another thing. That was at Great-Uncle\'s. There were nineteen of us, and we left half.\n\nHe\'s up. I heard him last night, he\'s going round and round it, looking for a chair. I\'d go. But he would want to talk about it. Take five, take spoons, and somebody will have to have a mouthful at the end. It\'s only manners.',
    wait: 'He was a dentist, in his way. Mind your mouth.',
    done: 'Gone? All gone? Did somebody?\n\nWhat was he like?\n\nNo, I meant the taste. No. No, don\'t tell me. A little dry? He would be.\n\nI\'ve washed the table down. It\'s the first time that I have seen the grain in it. There are names right along the edge, underneath, where you\'d put your thumbs. Bucket. Sunday Hat. Mine\'s there. I must have been about so high. I\'d got the S the wrong way round, and somebody had put it right for me, very lightly, so that I shouldn\'t notice.',
    goals: [kill('seconds', 1, 'The plate finished', 'the_table', { inside: 'wyrmgrave' })], pay: { gear: ['weapon', 'legs', 'shoulders'], rarity: 'epic', ilvl: 53 },
  },
};
