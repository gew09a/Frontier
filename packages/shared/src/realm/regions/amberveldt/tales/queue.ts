import { collect, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Drywell and the Ollen, who wait. Levels 25 to 28. */
export const QUEUE: Readonly<Record<string, TaleDraft>> = {
  whos_last: {
    level: 25, name: 'Who\'s Last', giver: 'dorrit', ender: 'halda', weight: 0.5,
    text: 'Going south-east, are you? Drywell. There\'s one well, for eleven hundred cattle and the people that go with them. They queue. I don\'t mean they stand in a line. I mean it\'s what they do.\n\nTake them this harness, it\'s been mended. And listen: when you get there, somebody will say "who\'s last?" You say "I am." Don\'t say hello. Don\'t say you\'re only dropping something off. I had a driver who said that. They were very nice about it. He was there for two days.',
    wait: '"Who\'s last." "I am." Practise it. It\'s harder than it looks.',
    done: 'First, who\'s last?\n\nSecond, good. You\'ve been told. Third, you\'re after the woman with the blue bucket, she\'s after two brothers, and they\'re after a goat. It shouldn\'t be past Wednesday.\n\nFourth, is that the harness? Ah. That\'s been in the queue for mending since the winter before last. You see? One only has to wait.',
    goals: [see('Take the harness to Drywell')], pay: { goods: { sour_curd: 3, potion: 1 } },
  },
  place_stones: {
    level: 25, name: 'Hold My Place', giver: 'halda', after: ['whos_last'],
    text: 'First, look out of the gate. You see a line of stones. That\'s the queue.\n\nSecond, nobody can stand for eleven days. There are cows to see to. So you put down your stone, and you go home, and the stone waits. Every hour they\'re all moved up by one, by whoever\'s nearest. That\'s been going on since before the wall. Nobody\'s in charge of it.\n\nThird, somebody has kicked them about. There are people out there tonight who don\'t know where they are. I don\'t mean that they\'re lost. Put six back in the line. Read the thumbprint, it goes to the front.',
    wait: 'First, thumb to the front. Second, say whose it is if you can. It\'s only polite.',
    done: 'First, thank you.\n\nSecond, that one you put between the Harrens and the old man with the ear trumpet. That\'s my youngest. She\'s four. She put it down herself. She\'ll be at the front when she\'s about nine, and she\'s already decided what to say.',
    goals: [use('queue_stone', 6, 'Stones set back in line', 'long_wait')], pay: { gear: ['waist', 'wrists'] },
  },
  pushers: {
    level: 25, name: 'Excuse Me', giver: 'halda', after: ['place_stones'],
    text: 'First, I\'ve to say a word, and I\'d ask you not to repeat it in front of children. Pushers.\n\nSecond, there\'ve always been one or two. You\'d turn your back on them, and they\'d be so ashamed they\'d go and live in the north. These aren\'t ashamed. They have picked up people\'s stones and put them in their pockets, and they sell them. You can buy a place. There was a man from Haysend who was at the well in an hour. He said it was very convenient.\n\nThird, I\'d like six of the stones back. I shan\'t ask what state the pockets are in.',
    wait: 'First, they\'ll say "excuse me". Second, that isn\'t an apology. That\'s how it starts.',
    done: 'First, let me see. Harren. Harren. Old Bastian. This one\'s worn quite smooth.\n\nSecond. That\'s my grandfather\'s. He was fourteenth, when he died. We left it in the line, and it came to the front in the spring, and we all stood round and let it have a drink.\n\nThird, no. I\'ve lost my place. Excuse me.',
    goals: [collect(['pusher', 'pusher_sling'], 6, 'Stolen place stones', 'long_wait', 0.55)], pay: { gear: ['shoulders', 'chest'] },
  },
  last_of_nine: {
    level: 26, name: 'After You', giver: 'marno', ender: 'halda', after: ['place_stones'], weight: 1.3,
    text: 'No, after you. Oh, you\'ve come to see me? That\'s different.\n\nI was third from the front once. I\'d my bucket out. And there was a woman behind me with a baby, so I said, go on. And behind her there was a lad with a cough. It\'s quite easy, you know. You just step to one side. That was forty years ago on the ninth, and I\'ve been stepping to one side ever since. I live on dew and kindness.\n\nI\'d like to see it before I go ahead. The well. I\'d not drink. Would you walk with me? Only there\'s those rough boys, and they walk straight through me.',
    wait: 'If anybody wants to come past, let them. I\'ll be right behind you. I\'m good at that.',
    done: 'First, I saw it. The whole line stood back. Nobody said anything. Two miles of them, and they each took one step to the side, one after the other, all the way down, like a wind going through.\n\nSecond, he got to the front, and he looked in. He said, "It\'s deeper than I remember." And he had his cup in his hand.\n\nThird. There was a dog there. You can guess the rest. He said, "After you."',
    goals: [escort('marno', 'drywell', [['pusher', 'pusher'], ['pusher', 'pusher_sling'], ['pusher', 'pusher', 'pusher_sling']], 26, 'Marno walked to the front', 'There it is. I\'d got it bigger, in my head, and with more of a rim. No, it\'s lovely. Thank you. I can manage from here, they\'ve left a gap.')], pay: { gear: ['neck', 'ring'] },
  },
  shove: {
    level: 26, name: 'First, He Says', giver: 'halda', after: ['pushers'], hard: true, weight: 1.6,
    text: 'First, his name is Barl, and he\'s my brother. I\'m First of Three. He\'s Second.\n\nSecond, he always said that he was only ten minutes after me and it was a matter of who had the bigger head. He\'d ask our mother at dinner. Every night. "Was it close?" And she\'d say, "You were second, love, eat your curd."\n\nThird, he calls himself First, now. He\'s got forty men who call him that. He\'s coming up the line with his shoulder down, and whoever\'s in the way gets walked over. Don\'t stand in front of him. Nobody ever has, that\'s the trouble with him. But don\'t stand in front of him.',
    wait: 'First, step aside when he puts his head down. Second, come back.',
    done: 'First. No. Let me do this in order.\n\nHe\'s gone ahead. That\'s what we say. When somebody dies, they\'ve gone ahead.\n\nHe\'s got in before me. Oh, he\'d be so pleased. He\'ll be stood there with his arms folded, waiting for me, the great lump, and he\'ll never, ever let me hear the end of it.',
    goals: [kill('shove', 1, 'Barl Shove stopped', 'long_wait')], pay: { gear: ['weapon', 'chest'], rarity: 'rare' },
  },
  licks: {
    level: 26, name: 'Critics', giver: 'ebb',
    text: 'Oh, somebody! Sit, sit, have the good stool, I\'ve two, I\'ve never needed two. Do you know about salt? I\'ll tell you about salt!\n\nCattle lick it. There\'s rocks out south they\'ve licked for a thousand years, and it\'s come out in shapes. There\'s one just like a bishop. I sell bits. Well, I\'ve got bits. But the scorpions have come up out of the Sunscar and they sit all over it, and nobody\'ll fetch me any, and if nobody fetches it nobody comes in for it, and then it\'s just me again.\n\nFour blocks. And you\'ll stay and have tea when you\'re back? You needn\'t. Will you though?',
    wait: 'South! Mind the tails! I\'ll put the kettle on now, and then again when you\'re nearer.',
    done: 'Look at that one! It\'s a lady with a goose! No, it\'s the other way up, it\'s a harbour!\n\nYou stayed for both cups. People don\'t. I had four brothers on one side of us and seven sisters on the other, growing up, and I used to stand in the yard and listen to them all argue about who was next for the bath. And I\'d go in and have mine, with all the hot water, and I\'d just lie there.',
    goals: [use('salt_block', 4, 'Blocks of salt', 'salt_licks'), kill('lick_scorpion', 6, 'Salt scorpions slain', 'salt_licks')], pay: { gear: ['feet', 'legs'] },
  },
  saltcellar: {
    level: 27, name: 'Old Saltcellar', giver: 'juss', after: ['licks'], hard: true, weight: 1.6,
    text: 'I\'ve got a room that\'s been booked for twelve years. Party of six. My uncle took them down to the Licks for a look round, and they left their hats.\n\nHe came back by himself. He said that one of the rocks had got up. He said it was so smooth, they\'d all been leaning on it.\n\nThe cattle won\'t go now. They stand there at the edge, in order, with their tongues out. You can\'t run a cow without salt, it goes thin and it starts looking at you. So if you\'d deal with the rock. It\'s the one the cows don\'t lick.',
    wait: 'White. Shiny. If it\'s got a shadow with too many legs, that\'s the one.',
    done: 'And it\'s dead? You leant on it, to be sure?\n\nI\'ll let the room, then. It\'s a funny thing, I\'ve dusted those hats every Friday. I used to say, "Won\'t be long now, gentlemen."\n\nIt\'s the good one, by the way. The room. You can have it. You\'ve been waiting long enough, somebody has.',
    goals: [kill('saltcellar', 1, 'Old Saltcellar slain', 'salt_licks')], pay: { gear: ['offhand', 'legs', 'trinket'], rarity: 'rare' },
  },
  sunward: {
    level: 28, name: 'It\'s Not the Same Salt', giver: 'ebb', after: ['licks'], weight: 0.7,
    text: 'There\'s a whole town of it! South, over the edge of the grass, in the Sunscar! I had it from a man who stopped here once, he stopped for eleven minutes. He said they\'ve salt there in slabs like doors, and nobody licks it, they look at it.\n\nI could write, but what if they wrote back? I\'d have to wait for it! I\'d have a letter that was coming!\n\nWould you go down, to their first town? Don\'t buy anything. Only have a look at whether they\'re the sort of people one could send a parcel to. And take water. He was very thirsty, that man. He held his hand over the cup the whole time.',
    wait: 'South road, till the grass gives up. Take water. Take more than that.',
    done: 'And they asked you what you owed? For what? For being there?\n\nI don\'t know if I\'d like that. Though you\'d always have something to talk about, wouldn\'t you.\n\nI\'ve sent the parcel. It\'s got a jar of curd in it, and a drawing of the lady with the goose. I said, no hurry. I said, whenever suits. I\'ve never been so happy. I go out to the gate every morning to see if it\'s come.',
    goals: [{ t: 'explore', area: 'salt_licks', at: { by: 'sunscar_town' }, r: 80, label: 'The first town of the Sunscar' }], pay: { gear: ['back', 'hands'] },
  },
};
