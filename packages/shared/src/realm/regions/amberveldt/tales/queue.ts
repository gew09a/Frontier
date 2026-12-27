import { collect, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Drywell and the Ollen, who wait. Levels 25 to 28. */
export const QUEUE: Readonly<Record<string, TaleDraft>> = {
  whos_last: {
    level: 25, name: 'Who\'s Last', giver: 'dorrit', ender: 'halda', weight: 0.5, after: ['muddy_sticks'],
    text: 'Going to Drywell? There\'s one well there, for eleven hundred cattle, and they queue. Take them this harness, it\'s been mended.\n\nSomebody will say "Who\'s last?" You say "I am." A driver of mine said hello. He was there two days.',
    calls: '"I am!" Practise it! It\'s harder than it looks!',
    wait: '"Who\'s last." "I am." Practise it. It\'s harder than it looks.',
    done: 'First, is that the harness? Ah. That\'s been in the queue for mending since the winter before last. You see? One only has to wait.\n\nSecond, you\'re after the woman with the blue bucket, and she\'s after a goat.',
    goals: [see('Take the harness to Drywell')], pay: { goods: { sour_curd: 3, potion: 1 } },
  },
  place_stones: {
    page: 5, level: 26, name: 'Hold My Place', giver: 'halda', ender: 'sefa', after: ['carry_one'],
    text: 'First, that token. A square. That\'s a stone, seen from above. Second, ours have been kicked about. Put six back in line, thumbprint to the front.\n\nThird, ask Sefa, at the Slow Camp. She\'s pulled her wagon past everybody who\'s had a turn.',
    calls: 'Thumb to the front! Say whose it is, if you can! It\'s only polite!',
    wait: 'First, thumb to the front. Second, say whose it is if you can. It\'s only polite.',
    done: 'One and pull. Halda sent you? Then it\'ll be in order, whatever it is.\n\nA square? That\'s a box, love. A person gets in, and a yard of ground with them. I\'ve two hundred and six of those. Two hundred and two. Hold that.',
    goals: [use('queue_stone', 6, 'Stones set back in line', 'long_wait')], pay: { gear: ['waist', 'wrists'] },
  },
  pushers: {
    level: 26, name: 'Excuse Me', giver: 'halda', after: ['carry_one'],
    text: 'First, I\'ve to say a word, and I\'d ask you not to repeat it before children. Pushers. Second, they pick up people\'s stones, and sell them. You can buy a place!\n\nThird, I\'d like six of the stones back.',
    calls: 'They\'ll say "excuse me"! That isn\'t an apology! That\'s how it starts!',
    wait: 'First, they\'ll say "excuse me". Second, that isn\'t an apology. That\'s how it starts.',
    done: 'First, let me see. Harren. Harren. Old Bastian. This one\'s worn quite smooth.\n\nSecond. That\'s my grandfather\'s. He was fourteenth when he died. It came to the front in the spring, and we let it have a drink. Third, no. I\'ve lost my place. Excuse me.',
    goals: [collect(['pusher', 'pusher_sling'], 6, 'Stolen place stones', 'long_wait', 0.55)], pay: { gear: ['shoulders', 'chest'] },
  },
  last_of_nine: {
    level: 26, name: 'After You', giver: 'marno', ender: 'halda', after: ['carry_one'], weight: 1.3,
    text: 'No, after you. Oh, you\'ve come to see me?\n\nI was third from the front once, and I let somebody by. That was forty years ago, and I\'ve been stepping aside ever since. I\'d like to see the well. Would you walk with me?',
    calls: 'I\'ll be right behind you! I\'m good at that!',
    wait: 'If anybody wants to come past, let them. I\'ll be right behind you. I\'m good at that.',
    done: 'First, the whole line stood back. Two miles of them, one step to the side, one after the other, like a wind going through.\n\nSecond, he got to the front, and he\'d his cup in his hand. Third, there was a dog. He said, "After you."',
    goals: [escort('marno', 'drywell', [['pusher', 'pusher'], ['pusher', 'pusher_sling'], ['pusher', 'pusher', 'pusher_sling']], 26, 'Marno walked to the front', 'There it is. I\'d got it bigger, in my head, and with more of a rim. No, it\'s lovely. Thank you. I can manage from here, they\'ve left a gap.')], pay: { gear: ['neck', 'ring'] },
  },
  shove: {
    level: 26, name: 'First, He Says', giver: 'halda', after: ['pushers'], hard: true, weight: 1.6,
    text: 'First, his name is Barl, and he\'s my brother. Second, he was always ten minutes after me, and asked our mother about it every night. "Was it close?"\n\nThird, he calls himself First, now. He\'s coming up the line with his shoulder down.',
    calls: 'Step aside when he puts his head down! Then come back!',
    wait: 'First, step aside when he puts his head down. Second, come back.',
    done: 'First. No. Let me do this in order.\n\nHe\'s gone ahead. That\'s what we say. He\'s got in before me. Oh, he\'d be so pleased. He\'ll be stood there with his arms folded, and I\'ll never, ever hear the end of it.',
    goals: [kill('shove', 1, 'Barl Shove stopped', 'long_wait')], pay: { gear: ['weapon', 'chest'], rarity: 'rare' },
  },
  licks: {
    level: 26, name: 'Critics', giver: 'ebb', after: ['carry_one'],
    text: 'Oh, somebody! Have the good stool, I\'ve two, I\'ve never needed two! Cattle lick the rocks down south, and they come out in shapes. I sell bits.\n\nOnly there\'s scorpions on it now. Four blocks? And you\'ll stay and have tea?',
    calls: 'Mind the tails! I\'ll put the kettle on now, and again when you\'re nearer!',
    wait: 'South! Mind the tails! I\'ll put the kettle on now, and then again when you\'re nearer.',
    done: 'It\'s a lady with a goose! No, it\'s the other way up, it\'s a harbour!\n\nYou stayed for both cups. People don\'t. We\'d seven sisters next door, when I was little. I used to stand in the yard and listen to them argue.',
    goals: [use('salt_block', 4, 'Blocks of salt', 'salt_licks'), kill('lick_scorpion', 6, 'Salt scorpions slain', 'salt_licks')], pay: { gear: ['feet', 'legs'] },
  },
  saltcellar: {
    level: 30, name: 'Old Saltcellar', giver: 'juss', after: ['licks', 'token'], hard: true, weight: 1.6,
    text: 'I\'ve a room booked for twelve years. Party of six. They went down to the Licks for a look round, and left their hats.\n\nOne of the rocks got up. It\'s the one that the cows don\'t lick. Would you deal with it?',
    calls: 'White, and shiny! If it\'s got a shadow with too many legs, that\'s the one!',
    wait: 'White. Shiny. If it\'s got a shadow with too many legs, that\'s the one.',
    done: 'And it\'s dead? You leant on it, to be sure?\n\nI\'ll let the room, then. I\'ve dusted those hats every Friday. I used to say, "Won\'t be long now, gentlemen." It\'s the good one, by the way. You can have it.',
    goals: [kill('saltcellar', 1, 'Old Saltcellar slain', 'salt_licks')], pay: { gear: ['offhand', 'legs', 'trinket'], rarity: 'rare' },
  },
  sunward: {
    level: 30, name: 'It\'s Not the Same Salt', giver: 'ebb', after: ['licks', 'token'], weight: 0.7,
    text: 'There\'s a whole town of salt! South, in the Sunscar! They\'ve got it there in slabs like doors, and nobody licks it.\n\nWould you go to their first town, and see if they\'re the sort of people one could send a parcel to?',
    calls: 'Take water! Take more than that!',
    wait: 'South road, till the grass gives up. Take water. Take more than that.',
    done: 'And they asked you what you owed? For being there? Well, you\'d always have something to talk about.\n\nI\'ve sent the parcel. There\'s a jar of curd in it. I said, no hurry. I go out to the gate every morning, to see if they\'ve answered.',
    goals: [{ t: 'explore', area: 'salt_licks', at: { by: 'sunscar_town' }, r: 80, label: 'The first town of the Sunscar' }], pay: { gear: ['back', 'hands'] },
  },
};
