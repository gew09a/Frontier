import { ask, by, collect, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The town that moves up a floor each year, and a shop that is being minded. Levels 26 to 28. */
export const VERDANCE: Readonly<Record<string, TaleDraft>> = {
  acting: {
    level: 26, name: 'One Season', giver: 'crewe', weight: 0.5,
    text: 'Name? Business? And how long will you be with us. No, don\'t think about it, I\'ve a stamp. One season. There. Everybody gets the same one.\n\nNow you\'ll want a bed, and that\'s Connie Hatch at the Dry Hat, and you\'ll want to know which floor\'s the ground floor this year, and that\'s Jossel Upham, and you do want to know, people have walked out of the wrong door. Ask them both and come back. I\'d show you myself, only I\'m not really here. I\'m acting.',
    wait: 'Connie\'s at the inn. Jossel\'s wherever there\'s hammering. If you can hear hammering and splashing, that\'s him too.',
    done: 'You came back by the stairs. Good.\n\nFour hundred and six stamped in for one season, since I sat down. Thirty-one have gone home. I don\'t know why I keep count, it isn\'t my job, it\'s his. I only want it to be tidy for him when he comes. Here, buy yourself an oilskin.',
    goals: [ask('connie', 'Ask Connie Hatch for a bed', 'A bed? Third floor. It was the second floor when I made it up this morning, so take your boots in with you. One season, is it? That\'s what I said. It\'s what it says on the lease.'), ask('jossel', 'Ask Jossel Upham about the floor', 'This one! The one you\'re standing on. That one you see through the gap was the ground floor when my girl was born. She\'s nine. She learned to swim in the pantry.')],
    pay: { goods: { eel_skewer: 4, potion: 2 } },
  },
  ground_floor: {
    level: 26, name: 'Should Do', giver: 'jossel', after: ['acting'],
    text: 'You\'ve good shoulders! Can I borrow them? I\'ve the baker to lift before the week\'s out, six yards of house with an oven in it, and no timber. What grows here goes soft while you\'re nailing it.\n\nBut the old floors, out in the Drowned Gardens. Ironwood. My father laid them. Thirty years under water, and they ring like a bell. Six beams would do the baker. There\'s spiders living in the sheds, I\'d knock first. Not for manners. So they come out on the side you\'re looking at.',
    wait: 'West of the wall. Mind the ducks, they nest on the landing. It used to be a landing.',
    done: 'Hear that? You can\'t buy that. And look, he\'s cut the year in, they all do it, so whoever lifts it next knows how long it\'s been good for.\n\nHere\'s what he wrote underneath. "Should do." Every beam. There are nine floors down there, he went up a yard at a time till his back gave, and each one of them was going to be the last. Should do! I\'m going to put that on the baker.',
    goals: [use('ironwood', 6, 'Ironwood beams', 'gardens')], pay: { gear: ['hands', 'chest'] },
  },
  frog_night: {
    level: 26, name: 'Not Dogs', giver: 'connie', after: ['acting'],
    text: 'You\'ll hear them tonight. It isn\'t dogs. It\'s eleven o\'clock, and every frog in the Drowned Gardens is the size of a calf and has something to say. Guests ask me what breed. I tell them, big ones, they keep the thieves off.\n\nFaith used to go out on the balcony and sing at them. It worked. They\'d stop, out of politeness. I can\'t sing. Do something about them for me and bring back half a dozen throats. Ralf next door wants them for a bellows, and I owe him for some curtains.',
    wait: 'They hook you with the tongue. Everybody says they\'d see it coming.',
    done: 'Listen. Rain, and nobody barking. That\'s how it was the week we came, the two of us with one trunk. She stood there and said, well, this\'ll do for a season. She\'d picked those curtains out herself.\n\nI\'ve changed them. They\'d rotted, I\'d no choice. I\'ve told her so in four letters now, and I\'ve not sent one.',
    goals: [collect('barker', 6, 'Frog throats', 'gardens', 0.6)], pay: { goods: { leaf_crab: 5, potion: 2 }, gear: 'waist' },
  },
  third_step: {
    level: 27, name: 'Mind the Third Step', giver: 'crewe', after: ['acting'], hard: true, weight: 1.6,
    text: 'There are nine steps down to the Old Landing. People come off the boat, they put their trunk down on the third one while they look for their papers, and when they look up there\'s no trunk. I\'d put it down to theft.\n\nThen last week it was a man who had sat down on it. He\'d paid for his room in advance, that\'s how I noticed.\n\nI went at it with a boathook. It\'s the right colour, it\'s got moss on. It breathes in about once every quarter of an hour. Would you remove it? And then I suppose we shall need a step.',
    wait: 'Third from the top. The others are only stone, I\'ve poked them.',
    done: 'Eleven trunks. A birdcage. And a brass plate with the screws still in it, "Harbourmaster".\n\nThat\'ll be from the old office. It must have gone in during a move. I\'d have known, wouldn\'t I, if he\'d come? I\'d have seen him. I\'ve been sitting right here.',
    goals: [kill('third_step', 1, 'Third Step slain', 'landing')], pay: { gear: ['weapon', 'legs'], rarity: 'rare' },
  },
  old_prices: {
    level: 26, name: 'The Shop Is Being Minded', giver: 'tilly', after: ['acting'],
    text: 'Good morning. Averill\'s. If it\'s about the delivery, I\'m afraid it\'s late. They put it off at the Old Landing, and nobody would stop to sign, and now it\'s in the water.\n\nI can\'t order more. He didn\'t say I could order. He said, "Mind the shop, Tilly, I\'m only going to change a silver." So I mind it. Could you fish out what\'s still floating? Six would keep us going. It\'s mostly crabs down there. I\'m allowed to give something for inconvenience, it\'s in the book.',
    wait: 'They\'ve his name on, in white. I\'ve been over the A again since, it had faded.',
    done: 'Lamp glass, and not one of them cracked. That\'s how he packs.\n\nPeople ask me how long he\'s been gone, and I say, a while. I was twelve. I had to stand on a box to see over the counter. I\'ve still got the box. I put things on it.',
    goals: [use('stray_trunk', 6, 'Deliveries fished out', 'landing')], pay: { gear: ['feet', 'back'] },
  },
  change_for_silver: {
    level: 27, name: 'Change for a Silver', giver: 'tilly', ender: 'averill', after: ['old_prices'], weight: 0.6,
    text: 'May I ask you something that isn\'t about rope? A customer gave me this yesterday. It\'s a silver, with a nick over the crown. I know that nick. I took this coin out of the till for him eleven years ago, so that he could change it.\n\nShe says she had it in Low Palms, off a man who sells palm wine. He\'d given her too much change.\n\nI can\'t go. Who\'d mind the shop? But you could take him his hat.',
    wait: 'It\'s been brushed. He may tell you it isn\'t his. He\'s very modest.',
    done: 'No. That\'s not mine, I never. Is that the good hat?\n\nShe\'s kept the shape. She\'s had paper in it. Sit down, will you, before I do. I went out to change a silver, and there was a dice game. I had change for about a minute and a half. So I thought, I\'ll win it back, and then I\'ll go in. That\'s all it is. That\'s eleven years. I\'ve been just about to go in.',
    goals: [{ t: 'talk', label: 'Take the hat to Low Palms' }], pay: { goods: { swift: 2, eel_skewer: 3 } },
  },
  deed: {
    level: 27, name: 'Whoever Is Minding It', giver: 'averill', ender: 'tilly', after: ['change_for_silver'],
    text: 'I\'ve had the change for years. It\'s in this jug. It isn\'t about the change any more, I simply can\'t walk in there and say good morning.\n\nBut it ought to be hers. There\'s a deed. I buried it, so that I shouldn\'t play for it, out in the Stilt Roots under a post that leans. I\'d had a drink. I remember thinking, I\'ll know it again, it leans. Well, go and look at them. They all lean. Try three, and start with whichever looks most like a good idea at the time.',
    wait: 'It\'s in a biscuit tin. There may be a biscuit.',
    done: '"To whoever is minding it." That\'s his writing. And he\'s put the date. It\'s the same week. He\'d been gone four days.\n\nSo it was mine all along, and I\'ve been asking him for permission.\n\nThere\'s a customer. Excuse me. Good morning! Yes, it is. No, I\'m afraid not. Rope has gone up.',
    goals: [use('deed_post', 3, 'Leaning posts dug under', 'stilt_roots')], pay: { gear: ['trinket', 'waist'] },
  },
  nine_to_one: {
    level: 27, name: 'Nine to One', giver: 'ferdy',
    text: 'Lean out and look along it. Isn\'t she lovely? Seven floors, and she\'s been about to fall since before there was a Verdance. My father took bets on it. I take bets on it. Nine to one says she\'s down by the new moon.\n\nOnly there\'s a gentleman who has put forty gold on. And I\'ve heard something at night. Knocking. Round the back, at the bottom, where it leans. If some swine\'s been at the foundations, I\'m ruined. Have a look at five of the stones there for me, would you? I daren\'t go under it. I know the odds.',
    wait: 'Round the back. If you hear a creak, that\'s only the creak. It does that.',
    done: 'Wedges? Not cut out, put in. Fresh ones, and old ones, and really old ones, and this one says "Sallis". That\'s Dad\'s mallet, I know the dent.\n\nHe was propping it up! He took all that money, and he\'d never have been able to pay it, so every night he went out and. And who\'s doing it now? He\'s eighty-four. He\'s got a chest.\n\nLend me that mallet. No, don\'t tell him. I\'ll go round about ten, when he\'s asleep.',
    goals: [use('wedge', 5, 'Stones looked at', 'leaning_house'), kill(['stayer', 'stilt_crab'], 6, 'The back of it cleared', 'leaning_house')], pay: { gear: ['ring', 'shoulders'] },
  },
  // ── Lessons ──
  tin_roof: {
    level: 28, name: 'Under a Tin Roof', giver: 'barnabas', classId: 'warrior', after: ['acting'],
    text: 'WHAT? Oh. Yes! A shield\'s a roof. That\'s all it is! Everybody wants to hit things, and I tell them, what do you do when it rains? You get under something and you wait.\n\nCrabs at the Old Landing. BIG ones. They hammer. Go and let eight of them hammer on you, and don\'t shift your feet, and listen for the gap. There\'s always a gap in rain. That\'s when you nip out and get the washing in.',
    wait: 'DID YOU HEAR IT? The gap! No? Then you were talking.',
    done: 'You\'re holding your head on one side! That\'s it. That\'s how you know somebody who\'s heard it.\n\nI was under a gatehouse once, four days, and they dropped the wall on us a bit at a time. I lived in those gaps. I still hear them. It\'ll stop over the roof, just for a breath, and I\'m awake with one boot on. Take this. It\'s loud, but it\'s a good one.',
    goals: [kill('landing_crab', 8, 'Crabs stood under', 'landing')], pay: { gear: ['weapon', 'offhand'], ilvl: 30 }, weight: 1.2,
  },
  copper_rod: {
    level: 28, name: 'Told Something Very Quickly', giver: 'sibyl', classId: 'mage', after: ['acting'],
    text: 'I need to see a bolt go in from close to. Not into me, I\'ve tried me. It\'s like being told something very quickly by somebody who\'s leaving. No, I want to see it go into water that\'s standing up.\n\nThere\'s some at the Nine Gutters. Rain that has got to its feet and walks about, I can\'t explain it, I\'ve stopped sleeping. Take these rods. When one of them\'s worn thin, push it in and let go. If there\'s any doubt about the order, let go first. Five.',
    wait: 'Write it down at once. One forgets one\'s own name for a minute or two, that\'s perfectly normal.',
    done: 'Blue, then green, and then it said what?\n\nNo, I believe you. There\'s a letter in the tower that the builders left, on how one speaks to rain, and it\'s all manners. One says good evening. One asks how was the journey. I\'d filed it under poetry. Would you stand away from the window, please? I should like to say good evening to it.',
    goals: [useOn('Copper Rod', 'Pushing it in', 'weak', ['loose_water'], 5, 'Rods set', 'gutters')], pay: { gear: ['weapon', 'offhand'], ilvl: 30 }, weight: 1.2,
  },
  wet_leaves: {
    level: 28, name: 'Count What Breathes', giver: 'oil', classId: 'ranger',
    text: 'You hunt with the eye. It is a good eye. But here it rains, and the eye sees rain.\n\nGo up to the terraces and stand in three places. In the middle, where the granary was. At the low wall. At the last lamp. Do not look at anything. Count what breathes. When you are sure of it, bring me a number.',
    wait: 'If you have a number already, it is wrong. Stand longer.',
    done: 'Seven. There were eight. The eighth was me.\n\nWhen you are uneasy you put your weight on the left foot. I would not say it to a stranger. This was with my teacher, and with his teacher. It has never missed. That is a hard thing to have in the hand, because then one knows whose fault it was.',
    goals: [{ t: 'explore', area: 'terraces', r: 22, label: 'Where the granary was' }, { t: 'explore', area: 'terraces', at: by('terraces', 's', 90), r: 20, label: 'The low wall' }, { t: 'explore', area: 'terraces', at: by('terraces', 'n', 95), r: 20, label: 'The last lamp' }], pay: { gear: ['weapon', 'offhand'], ilvl: 30 }, weight: 1.2,
  },
};
