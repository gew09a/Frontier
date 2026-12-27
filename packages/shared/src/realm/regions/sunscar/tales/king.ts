import { ask, by, collect, explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One cup, whose it was, and what was over the door all the time. Levels 34 to 36. */
export const KING: Readonly<Record<string, TaleDraft>> = {
  one_cup: {
    level: 34, name: 'There You Are, My Dear', giver: 'ume', after: ['short_a_cup'],
    text: 'So you\'re the one that Juna sent! She always was a nosy child. Sit, sit, have some of this, no, put your hand on it. Well, you\'ve caught me. I\'m eighty, and I came down on my knee on Sunday, and I can\'t get up there tonight, and I have never once missed.\n\nWould you take the cup for me? It goes to the King\'s Table, right at the foot. There\'s a crack in the rock with a bit of reed in it. You pour it in slowly, and you say, there you are, my dear. That\'s all. My mother showed me and hers showed her. I did ask who it was for. She said, somebody who\'s thirsty. I\'d have thought that one would want a better reason not to.',
    wait: 'It\'s a long way, and it\'s all uphill, and you mustn\'t spill it. Isn\'t that funny? You mustn\'t spill it.',
    done: 'Slowly? And you said it?\n\nI\'ll tell you a thing that I\'ve never told anybody. When I\'ve said it, and I\'m on my way back down, I can hear it go. Not down the rock. It\'s only a little noise. You\'d know it anywhere, if you\'ve ever sat up with a child.\n\nIt\'s somebody swallowing.',
    goals: [explore('kings_table', 'One cup, at the crack', { at: by('kings_table', 's', 130, { want: 'flat' }), r: 26 })], pay: { gear: ['feet', 'trinket'] }, weight: 1.1,
  },
  eighth: {
    level: 35, name: 'What Do You Guard?', giver: 'juna', after: ['one_cup', 'eight_holes', 'ditch'], hard: true, weight: 1.8,
    text: 'Do you know what I have on this table? A strip of linen that says "he is warm". A form about six hundred barrels. A washerwoman who says that he swallows. And an Under-Cup, who tells me there\'s an eighth hole in a list that he was only supposed to dust. What would you say that comes to?\n\nThere\'s a doorman at the foot of the King\'s Table, one of the great stone ones. I asked the Measure what he guards, and they wrote back "nothing". In writing! Have you ever known anybody to put a guard on nothing? Would you ask him to step aside? I\'ll sign for it. I should like to be the one who signed.',
    wait: 'If he throws something, would you mind bringing me a piece of it? As an exhibit?',
    done: 'A bed? And he\'s how old? And wrapped up to there, with a reed coming through the wall over his mouth?\n\nI did a sum while you were away. I had nothing to do with my hands. Two hundred years, one cup a day. It\'s seventy-three thousand cups. Isn\'t that the largest debt that there has ever been in this country?\n\nAnd do you know, I can\'t think of anybody whom it\'s owed to, except a washerwoman?',
    goals: [kill('eighth_doorman', 1, 'The Eighth Doorman moved', 'kings_table')], pay: { gear: ['weapon', 'legs', 'shoulders'], rarity: 'rare' },
  },
  rain_on_hand: {
    level: 35, name: 'Is It Raining at Home?', giver: 'maruen', after: ['eighth', 'belts'], weight: 1.2,
    text: 'He lies on his back, wrapped to the chin in forty ells of linen. His face is an old man\'s face, and it does not look as though anybody has told it.\n\nHis lips move. "Is it raining at home?" It is asked politely, the way one asks a servant. Then he waits. One can see him waiting. There is no knowing how often he has asked it, and nobody has ever said anything back.\n\nHe does not hear you. But the officers up here carry flasks of foreign rain, it is said to be good for the skin. Perhaps, if he could feel some.',
    wait: 'He has breathed in. There is time.',
    done: 'You let it run over the back of his hand. After a while he turns the hand over.\n\n"Oh," he says. "Then I\'m late."\n\nHe opens his eyes, and he looks at you, and at the reed, and at the place where there used to be a wall. He tries to sit up, and it takes him some time to find out where everything is.\n\n"I only came back for the stone," he says. "I said I\'d be a moment. Has somebody offered our visitor a chair?"',
    goals: [collect(['officer', 'crossbow'], 4, 'Flasks of foreign rain', 'kings_table', 0.6)], pay: { gear: ['chest', 'back'] },
  },
  in_office: {
    level: 36, name: 'A Slight Cold', giver: 'juna', after: ['rain_on_hand'], hard: true, group: 2, weight: 2.4,
    text: 'It\'s all over the town, and the First Measure has written to say that he will be attending in person. Do you know how long it is since anybody saw him? I looked it up. He had that cold before my grandmother was born. Has his signature ever altered? It hasn\'t, has it?\n\nHe\'s gone up to the Table with his officers. I think he means to finish the wrapping. He was the old king\'s chancellor, wasn\'t he, and he signed it, and then he had himself done as well, so as to stay on? Would you bring him here to me? And if he won\'t be brought? He\'ll tell you what you owe. Must you let him get to the end of the sum?',
    wait: 'You\'ll be careful? Is that something that a judge may say?',
    done: 'Dry as paper, and he was still counting? Then hold the ladder for me.\n\nI\'ve walked in under this stone every morning for thirty years. PAID. Is it only hung on a nail? Now, hand me the other one. Ume\'s, that came up from her nephew in the bread tin.\n\nDoes it click? It doesn\'t, does it, it just stops being two. And there\'s writing, now the edges meet, can you read that? You read it. My eyes are being ridiculous.\n\n"Good for one rain. Bearer to collect."',
    goals: [kill('first_measure', 1, 'The First Measure out of office', 'kings_table')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 38 },
  },
  a_moment: {
    level: 36, name: 'I\'ll Only Be a Moment', giver: 'dova', ender: 'jadewater:vigil', after: ['in_office'], weight: 1.2,
    text: 'I\'ve an old gentleman here on the good camel. He\'s come down from Saltgate in the night, sitting straight up, with that stone in his lap like a pie. He\'s got Pavo\'s best hat. He wouldn\'t come without one. He\'d been wearing a hat, he said.\n\nHe\'s afraid that he\'s late. I said, for what? And he went all red. He\'d like somebody to go on ahead and say he\'s coming. It\'s an old lady, in a place with lamps, in the wet. Tell Yssa on the way, at the stones. And they\'re to have a doctor by, he nods off. We\'ll be right behind you. My camels have never met a puddle, I want to see their faces.',
    wait: 'He keeps asking me if he looks all right. I\'ve said yes. I\'ve said it about every half a mile.',
    done: 'I have never had that gate oiled, so that I should hear it.\n\nHe took off his hat. He said, "I am so very sorry. I have it here." And he held it out in both hands, and they shook, and I was six years old.\n\nFor two hundred years I have had something ready to say, about punctuality. I said it was no trouble, she was good company. And he stood there with the rain running down his face, as if he did not know that one can come in out of it.\n\nSo I said that. I said, do come in.',
    goals: [ask('jadewater:yssa', 'Tell Yssa at the wet stone', 'Him? Here? Walking? Then he can have my arm over the line. We\'ll go across together, he can have the wet side, he\'s waited longer. No, I\'ll go first and hold the. What does one hold? There isn\'t a door!'), ask('jadewater:blount', 'Ask Doctor Blount to stand by', 'He was asleep for two hundred years, and he woke up because somebody answered him? I\'ve given them bark, and broth, and turned them over twice a day. It never once crossed my mind that they were asking me. Bed two\'s been asking since spring. Excuse me.')], pay: { gear: ['neck', 'ring', 'head'], goods: { potion: 3 } },
  },
  hands_off: {
    level: 36, name: 'Shade, for Nothing', giver: 'bo', ender: 'juna', after: ['a_moment'], weight: 1.4, minLevel: 34,
    text: 'Somebody\'s selling shade for NOTHING! It came over from the west this morning, and it\'s as big as the whole market, and there\'s nobody holding it up. I\'ve been underneath and looked. There\'s no stick.\n\nThe Judge says that everybody\'s to stop where they are and not touch anything. She\'s standing out there by herself in the middle, in her good shoes. I think she\'d like somebody to stand next to her. She never buys any off me. She says that it might look like a bribe. But I\'ve been giving her some for years, from behind, on the quiet.',
    wait: 'It smells funny. Does it smell funny to you? It smells like when you lick a knife.',
    done: 'Is that it? Is it meant to be so cold?\n\nWas that one? There, on the stone, and there? Three. Is that a fourth? I always supposed that when it came, one would know what to do. Look at them. The whole market, stock still, and every one of them has a cup in his hand, and every one has his other hand on top.\n\nWill you hold my book? How did you do this, where you come from? Do you simply take your hand away?\n\nThere.\n\nOh. It rings.',
    goals: [explore('saltgate', 'In the market, under a cloud', { r: 34 }), { t: 'talk', label: 'Stand next to the judge' }], pay: { gear: ['wrists', 'hands', 'feet'], rarity: 'uncommon' },
  },
};
