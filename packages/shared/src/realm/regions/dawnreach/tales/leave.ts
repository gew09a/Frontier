import { ask, collect, escort, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Those who came back. Levels 18 to 23, from Long Quern to the Keep. */
export const LEAVE: Readonly<Record<string, TaleDraft>> = {
  requisition: {
    level: 18, name: 'With Thanks, the Army', giver: 'constance',
    text: 'FORTY SACKS. Sorry. Forty sacks. They came with a cart, in step, and a man read it out to me: the army has need of my flour. I\'ve a nephew in the army, I helped them load it.\n\nThen they came back for the horse. The army doesn\'t need a horse with one eye. And they\'re not on the north road with it, they\'re up in the hop gardens, frying things.\n\nBring me six sacks to be going on with. If they show you a piece of paper, they can keep the paper.',
    wait: 'Up the road and in among the poles, on the right. You\'ll smell pancakes.',
    done: 'One, two, there\'s a hole in that one, three. Right. That\'s bread till Thursday week.\n\nFried it, did they? In what? In lard? They\'ve been eating better than us, then. I don\'t know if I\'m crosser about the flour or the lard.',
    goals: [use('flour_sack', 6, 'Sacks brought back', 'hop_gardens'), kill(['forager', 'forager_bow'], 6, 'Foragers sent off', 'hop_gardens')], pay: { gear: ['chest', 'hands'] },
  },
  receipts: {
    level: 19, name: 'Signed For', giver: 'constance', after: ['requisition'],
    text: 'Now here\'s the thing. A robber doesn\'t leave a receipt. I\'ve got eleven. "One pig, with thanks." "Forty sacks, fine, one do. coarse." It\'s all dated, it\'s all numbered, and it\'s signed.\n\nI can\'t read the signature. I want five more, off five different men, and then I\'ll put them in a row and see if they say the same thing.\n\nI\'m going to send somebody a bill. I\'ve just got to find out who.',
    wait: 'Inside the hat, mostly. They\'re very careful of them.',
    done: '"For the Commanding Officer, Ninth of Foot. A. Strake, Col."\n\nColonel Strake? Colonel Strake\'s dead. He fell at the Long Dyke with the flag in his hand. He\'s a statue! I gave tuppence towards the horse!\n\nThen I\'m not sending it to the Pay Office. Where do you send a bill to a statue?',
    goals: [collect(['forager', 'forager_bow'], 5, 'Receipts', 'hop_gardens', 0.5)], pay: { gear: ['waist', 'legs'] },
  },
  larder: {
    level: 20, name: 'Rations for Four Thousand', giver: 'constance', after: ['receipts'], hard: true, weight: 1.6,
    text: 'His name\'s Larder. Jack Larder. He was quartermaster, and he\'s still drawing rations for the whole regiment. Four thousand one hundred and twelve breakfasts. There\'s perhaps four hundred of them up at that Keep to eat it.\n\nI asked him what happens to the rest. He said it\'s laid out. On plates. He said he couldn\'t very well strike a man off for not coming to breakfast.\n\nHe wept, and he took my other horse. I want him stopped. He\'s got a great hook, and barrels, and I don\'t care to say what\'s in the barrels but it burns.',
    wait: 'He\'s camped in the hops, where the smoke\'s thickest. He\'ll offer you something. Don\'t sit.',
    done: 'He had my horse in the shade. With a hat on. He\'d cut ear holes.\n\nI\'ve been through his books. They\'re beautiful. Every loaf\'s there, and next to each name he\'s put what they\'d like. "No crusts." "Swells up, eggs." "Likes the burnt bit."\n\nI\'ll start Number Two tonight. I don\'t want to talk about him any more, thank you.',
    goals: [kill('larder', 1, 'Jack Larder stopped', 'hop_gardens')], pay: { gear: ['weapon', 'chest'], rarity: 'rare' },
  },
  whistle: {
    level: 19, name: 'Four Notes and a Wrong One', giver: 'annis', ender: 'will', weight: 0.7,
    text: 'My husband\'s with the Ninth and he\'s very well, thank you, I had a letter this morning.\n\nHe whistles when he\'s working. Always the same tune, and always wrong in the same place. It drove me up the wall. I\'d shout it at him, the right note, through the window.\n\nI was down by the river on Sunday, looking for the goose. And somebody in the willows was whistling. I stood there. I didn\'t shout. I don\'t know why I didn\'t shout. Will you go and see who it is? Don\'t say it was me who asked.',
    wait: 'Over the bridge and up the far bank. Go quietly. If it stops when you tread on something, stand still, he\'ll start again. He can\'t help it.',
    done: 'Annis sent you. No, you\'re not to say, I know. She\'d have put it like that. Is she angry?\n\nI\'m Will. I\'m the one who\'s with the Ninth. Sit down, there\'s tea, there\'s one cup but it goes round. Is it right that I write to her? The lads at the ferry said I write to her every week.',
    goals: [see('Find whoever is whistling')],
  },
  better_letters: {
    level: 20, name: 'A Better Hand', giver: 'will', after: ['whistle'], weight: 0.9,
    text: 'I was going to go home. I got as far as the fence, and she was at the table, reading one. And she was laughing. I never made her laugh like that. I\'d have remembered.\n\nSo I came back here. I thought, whoever he is, he\'s better at it than I am.\n\nCould I see them? Just to know what I\'ve said. If I\'m to go in at that door I\'d want to know what I\'ve promised her. Ask her for a few. Say it\'s for the court. She likes a thing to be official.',
    wait: 'The kettle\'s on. I\'m all right. I\'ve been practising what I\'d say, and it\'s mostly "hello".',
    done: '"I think of your hands, how cold they are in the mornings, and that I never once offered to do the grate."\n\nI never did, either. How did he know that? I\'d have liked to have said that. I\'d have liked to have thought of it.\n\nI\'m a slow reader. Would you mind if I kept them till tomorrow? I want to learn the bit about the grate.',
    goals: [[ask('annis', 'Ask Annis for some letters', 'For the court. Is it. All right. Here\'s nine.\n\nI\'ve put them in order. I\'ve put the grate one on top, I don\'t know if you\'ll want that one, but I should think the court would. Tell the court the grate\'s still there.')], [see('Take them to Will')]], pay: { gear: ['head', 'back'] },
  },
  home: {
    level: 21, name: 'Hello', giver: 'will', ender: 'annis', after: ['better_letters'], weight: 1.4,
    text: 'I\'ve shaved. Is it straight? There wasn\'t a mirror, Cass held up a spoon.\n\nIt\'s not far. I could see her smoke if it weren\'t for the bank. It\'s only that the Provost\'s got men out, and what they do with us is they take us back, and there\'s a rope, and it\'s all done by the book. I\'m not frightened of her. I am, but it\'s a different one.\n\nWould you walk in front? If I start whistling, tell me.',
    wait: 'I\'ve got it by heart now. The grate one. I\'m not going to say it straight off, I\'ll work up to it.',
    done: 'He came in and stood there. He said "hello". Then he said he thought of my hands, how cold they were in the mornings, and he went the colour of a brick and forgot the rest.\n\nHe got down and did the grate. He did it badly.\n\nHe\'s not a patch on the letters. I want that understood. He\'s here, though. You can put your cold feet on him.',
    goals: [escort('will', 'long_quern', [['provost_man'], ['provost_man', 'provost_man'], ['provost_man', 'forager_bow']], 21, 'Will Rooke seen home', 'That\'s the fence. That\'s as far as I got last time. She\'s left the lamp in the window. It\'s the middle of the day.')], pay: { gear: ['feet', 'legs'] },
  },
  badges: {
    level: 21, name: 'Discharged', giver: 'verity', after: ['whistle'],
    text: 'You\'ll have met our provosts. Decent boys. They hang one of us about every fortnight, and they\'re sick behind a tree afterwards.\n\nThey can\'t leave, you see. A man who\'s enlisted is enlisted until his badge is taken off him by an officer or an equal. It\'s in the book, page nine, and they believe in the book. It\'s all they have left that hasn\'t been killed.\n\nI\'m an officer. I\'ve lent you my knife. When one of them can\'t fight any more, cut the badge off, and tell him he\'s done his time. You\'ll be surprised how fast they run.',
    wait: 'Left breast, brass, a nine. Be brisk about it. They\'ll want to argue the paragraph.',
    done: 'Six. Thank you. Two came through here, without boots, asking which way was Oxcombe.\n\nI did page nine myself, you know. As a subaltern, for a dare. I wrote in a paragraph nobody had voted on, and sent it to the printer, and it\'s been law ever since. The Colonel read it out to us once, very solemnly. I had to bite my glove.',
    goals: [useOn('Lieutenant\'s Knife', 'Cutting off the badge', 'weak', ['ninth_foot', 'ninth_bow'], 6, 'Soldiers discharged', 'keep_fields')], pay: { gear: ['hands', 'wrists'] },
  },
  standing_orders: {
    level: 22, name: 'Attack at First Light', giver: 'verity', after: ['badges'],
    text: 'He was a good colonel. I want to say that while I still do. He knew every man\'s name and he had a cold the whole campaign.\n\nHe puts up orders every morning. My people can\'t get near enough to read them. If I knew what he thinks he\'s doing, I might know how to talk to him. Bring me five days\' worth. And have a look at the gate while you\'re there. I should like to know if they\'ve still got the plank out.',
    wait: 'On boards, by the paths. He was always a great one for telling people things clearly.',
    done: '"The Ninth will advance at first light upon the Long Dyke, and hold until relieved."\n\nAll five the same. That\'s the order for the last day. He puts it up, and at first light they form up in the yard, and I suppose they wait for him to say "march". And he can\'t. He stands there until breakfast.\n\nThen everybody goes back to bed, and it\'s yesterday.',
    goals: [use('order_board', 5, 'Orders of the day', 'keep_fields'), explore('keep_fields', 'The gate of the Keep', { r: 36 })], pay: { gear: ['shoulders', 'ring'] },
  },
  marl: {
    level: 22, name: 'Provost Marl', giver: 'verity', after: ['badges'], hard: true, weight: 1.6,
    text: 'Somebody must do it, he said to me. It was the night we hanged the drummer. He was quite grey. He said, if I stop, then the last eleven were for nothing.\n\nSo he can\'t stop. I understand him perfectly, that\'s what\'s so horrid. I was next to him in the line for three years.\n\nMarl. He\'s by his gallows, on the open ground this side of the Keep. He\'ll net you, then he\'ll run you through, he was always very quick. Don\'t be sporting. He\'d think less of you.',
    wait: 'He keeps it oiled. The trapdoor. He can\'t bear it if it squeaks.',
    done: 'He\'d written them all down. Eleven, and what each one said. And the page after, there\'s his own name, and the date left open.\n\nI\'d have done it for him, if he\'d asked. No, I wouldn\'t. I\'d have made a joke, and he\'d have gone away again.',
    goals: [kill('marl', 1, 'Provost Marl slain', 'keep_fields')], pay: { gear: ['weapon', 'head', 'waist'], rarity: 'rare' },
  },
  on_the_plinth: {
    level: 21, name: 'The Man on the Horse', giver: 'bray', after: ['receipts'], weight: 0.8,
    text: 'Oh good, you look like you\'ve been somewhere! It\'s three years Friday since the Long Dyke, and I\'m doing a special. Colonel Strake, how he fell! I\'ve got "with the flag in his hand". I\'ve got "at the head of his men". I\'d love something nobody\'s heard. What he said! They always say something.\n\nThere\'s a lieutenant who was actually there, people say. She\'s down river in the willows, on some sort of leave. Would you ask her for a line? Only a short one. It\'s got to be shouted.',
    wait: 'Something like "Onward!" would do. I don\'t want to put words in her mouth, but if she said "Onward!" that\'d be perfect.',
    done: '"Open the gate." That\'s what he said?\n\nBut that\'s not at the Dyke. There\'s no gate at the. Oh. He came here. He came here, and he said it to us.\n\nI was on that night. I called the eleven o\'clock. I remember there was knocking, and somebody told me it was the wind, and I called out that it was windy.',
    goals: [ask('verity', 'Ask Lieutenant Verity', 'What he said? By all means. Four hundred of us, in the snow, under the north wall. He took his hat off to do it. He said, "Open the gate."\n\nThey had the statue up already, you see. We could see its hat over the parapet. Do tell her it\'s a good likeness.'), see('Take it to Jonquil Bray')], pay: { gear: ['trinket', 'neck'] },
  },
  drum_and_anvil: {
    level: 23, name: 'First Light', giver: 'verity', after: ['standing_orders', 'marl'], hard: true, group: 3, weight: 1.8,
    text: 'There\'s a way in by the farrier\'s yard. He shoes men now. He says it saves on boots.\n\nHe and the Drum-Major hold the lower court between them. Pask keeps the time. Everybody in there breathes to it, you\'ll find yourself doing it. As long as that drum goes, nobody in the Keep can think about anything but the next beat. I couldn\'t. I got out during a rainstorm, when the skin was wet.\n\nTake two friends who can\'t dance. Stop the drum, and stop Crake, and then wait and see who comes to the windows.',
    wait: 'If you find you\'re walking in step, trip each other.',
    done: 'They came out. Not all, but they came out, about sixty, and stood blinking. One of them asked what month it was.\n\nI\'ve put the kettle on. There are a hundred and one of us now, and we\'ve still only the one cup.',
    goals: [kill('pask', 1, 'Drum-Major Pask silenced', 'keep_fields', { inside: 'deserters_keep' }), kill('crake', 1, 'Obed Crake stopped', 'keep_fields', { inside: 'deserters_keep' })], pay: { gear: ['chest', 'legs', 'offhand'], rarity: 'rare' },
  },
  colonel: {
    level: 24, name: 'Relieved', giver: 'verity', ender: 'crabbe', after: ['drum_and_anvil', 'on_the_plinth'], hard: true, group: 3, weight: 2.2,
    text: 'He\'ll be in the long gallery. He\'ll have the roll in his hand. He reads out a name, and if nobody answers he sends for them, and somebody comes, and I\'d rather not describe who.\n\nHe\'ll ask you if the city has sent word. He asks everyone. I\'ve thought a good deal about what to answer. I don\'t believe it makes any difference, but I\'d be glad if it was something kind.\n\nWhen it\'s done, take his sword to Justice Crabbe. He was going to hand it over that night, properly, and explain. He\'d written it all out.',
    wait: 'He\'ll have a cold. He\'ll apologise for it.',
    done: 'Put it on the bench, please.\n\n"To the Council of Dawnhold. The line is broken. I have the honour to bring you four hundred of your sons. I ask for bread and a fire, and after that for whatever punishment you think right."\n\nI was on the Council then. I don\'t recall this. I have been sitting here trying to, and there\'s a place where it ought to be, and it\'s quite smooth.\n\nTell your lieutenant Tuesday week, at ten.',
    goals: [kill('strake', 1, 'Colonel Strake relieved', 'keep_fields', { inside: 'deserters_keep' })], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
};
