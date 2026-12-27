import { ask, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who brought the case, who won it, and what is still lying asleep in the middle. Levels 48 to 50. */
export const RULING: Readonly<Record<string, TaleDraft>> = {
  old_case: {
    level: 48, name: 'Somebody Against the Weather', giver: 'ferrand', after: ['hold_this'],
    text: 'Do forgive the crumbs, it\'s the only dry step. Ferrand Oke. I keep the archive at Dawnhold, or it keeps me. I came for the weekend. In June.\n\nIt\'s the finest case I ever read, and nobody\'s heard of it! Fire, Water, Stone and Air, summoned by name, all four, to answer for the noise they make. And they came! And they lost! It\'s in there, in rolls, and so is the jury, nobody\'s told them they can go home. I can\'t bend down and run at the same time. Fetch me six rolls, red tape, and send the jury home? Is that ham, in that parcel? No? No, never mind.',
    wait: 'Red tape, black seal. If a juror asks you whether it\'s over, don\'t say yes. They\'ll want their expenses.',
    done: 'You\'ve found the fourth day! I\'ve been starving for the fourth day. Water addressed the court for eleven hours. Fire interrupted two hundred and six times. The clerk has counted, look, there\'s a little stroke for each, and in the margin she\'s drawn a cat.\n\nThen there\'s a sitting marked "Judgment", and after that nothing. It isn\'t lost. There\'s a stack of clean paper, cut and ruled for the next day, and nobody\'s written on it.',
    goals: [use('court_roll', 6, 'Court rolls', 'hall_of_four'), kill('juror', 6, 'Jurors discharged', 'hall_of_four')], pay: { gear: ['neck', 'chest'] },
  },
  sleepwalkers: {
    level: 48, name: 'Guests of the House', giver: 'dunstan', after: ['night_bells', 'finish_it'],
    text: 'This is a delicate matter, it\'s about guests. The ones who walk about at the Split Temple in their nightshirts, with half of them gone. People call them ghosts. That\'s Mr. Averay from nine! He\'d a cold.\n\nThe line went down the middle of the corridor, and some of the beds were on it. So there\'s half of them on this side, up and about, looking for the rest, and they\'ve never woken. They\'ve overslept, that\'s all that\'s wrong with them. Here\'s the rattle from the landing. Get them to stand still, which takes some doing. Then shake it right by the ear.',
    wait: 'By the ear, and tell them the time. People like to be told the time.',
    done: 'Seven. And they looked round, and then they weren\'t there? Well, I should think not. If you wake up with half of you in one room and half in another, you go where your feet are. They\'ll be down to breakfast by now. Over there. I\'ll mark them as left.\n\nI was night porter. I\'d gone to lie down for five minutes, because it was so quiet. I had that rattle on the chair next to me.',
    goals: [useOn('Night Porter\'s Rattle', 'Waking them', 'weak', 'sleeper', 7, 'Sleepers woken', 'split_temple')], pay: { gear: ['head', 'back'] },
  },
  still_sitting: {
    level: 49, name: 'Still Sitting', giver: 'ferrand', after: ['old_case'], hard: true, group: 2, weight: 1.8,
    text: 'The petition\'s missing. Who asked for it, you see! Who on earth takes the weather to court? It\'s been cut out of the roll, very neatly. I\'ve turned out every chest, and there\'s only one place left, and he\'s sitting on it.\n\nLord Justice Ormerod. He began to read out the Ruling, and it came true when he\'d got to the second page, and he\'s still reading. Whenever he gets to the end of a paragraph something outside falls down. Don\'t let him finish one! Cough, shout, hit him with something. And do wipe your hands before you touch the paper.',
    wait: 'The moment he draws breath to read. If you catch yourself wanting to hear how it ends, think of lunch.',
    done: '"We, the undersigned." Four hundred and thirty names. "Being worn out with the noise of it."\n\nIt was them. It was the town. That\'s every household in the parish. They asked for it, and they got it. There\'s a thumbprint in jam, look. And the first name of all, quite large, as if she\'d wanted it seen, is Matilda Post.\n\nPost. Isn\'t that the lady with the rope? Oh dear. I\'ve gone right off my cheese.',
    goals: [kill('lord_ormerod', 1, 'Lord Justice Ormerod adjourned', 'hall_of_four')], pay: { gear: ['weapon', 'neck', 'head'], rarity: 'rare' },
  },
  who_asked: {
    level: 49, name: 'The Undersigned', giver: 'ferrand', ender: 'berengaria', after: ['still_sitting', 'roster'],
    text: 'I\'m used to people who are dead. One can be as curious as one likes. I can\'t go in there and ask them, I\'d only say something learned.\n\nWould you? You\'ve carried things for them, they\'ll tell you. The baker, and the man who does the burying, both their families signed. I don\'t want to know whose fault it was. I want to know what it was like, that night. It isn\'t anywhere in the rolls, it\'s the one thing nobody has written down. And then take this to Berengaria Post. It\'s hers, really. It\'s her mother\'s hand.',
    wait: 'You needn\'t write it down. Or do, if you can bear to. It\'ll be the only account there is.',
    done: 'She collected the names herself. She went from door to door in the rain, with a board to lean on. She\'d buried two of us from the damp, so don\'t think she was a fool.\n\nIt worked. That\'s what nobody can forgive. It was the best night\'s sleep we ever had, and we woke up, and half the street was gone, and not one of us had heard it go. So we tell people it was the noise. And we get up at three.\n\nNow you know. You can leave your hand on that rope, or you can take it off.',
    goals: [
      ask('hesper', 'Ask Hesper about that night', 'Who told you? No. It was lovely. That\'s what you want to know, isn\'t it. No wind in the chimney. The tap didn\'t drip. I\'d had words with Corm, I\'d told him he could get his own supper, and I lay there being angry, and it was so quiet I couldn\'t keep hold of it. I slept like a stone.\n\nI never even heard him not come to bed.'),
      ask('ivo', 'Ask Ivo about that night', 'I was nine. My mother came and stood in the door, and she said, listen. And we listened. She was crying. She said, that\'s what it\'s meant to be like.\n\nIn the morning the door was there, and she was behind me, and there was no room in front of us. My brothers had the other room. I\'ve never told anybody she said that.'),
    ], pay: { gear: ['waist', 'back'] },
  },
  cooper_street: {
    level: 49, name: 'Cooper Street', giver: 'berengaria', after: ['who_asked'], hard: true, group: 3, weight: 1.8,
    text: 'There\'s a way down. There always was. Cooper Street went east from the well, and the near half of it is still hanging there on the wall of the thing, house under house. We don\'t go. You\'d be walking into people\'s bedrooms.\n\nBut if they\'re awake at three over there, same as us, I want to know what it is that\'s asleep in the middle. Corwen was watchman that night. He had the bells for the whole street. He was to ring if anything was wrong, and nothing was, that\'s just it. Take friends. If he nods off in front of you, ring something.',
    wait: 'East, to the Sundering, and down. Say whose house you\'re coming through. It\'s only polite.',
    done: 'So he\'d lain down. Dunstan lay down, I lay down, why shouldn\'t Corwen. I\'ve called that man names for twenty-six years.\n\nYou say the tables are laid? All the way down? And the candles standing there lit, and not moving. Then it\'s still going on in there. It never got to be morning.',
    goals: [kill('watchman', 1, 'The Watchman relieved', 'sundering', { inside: 'the_sundering' })], pay: { gear: ['weapon', 'offhand', 'feet'], rarity: 'rare' },
  },
  left_on: {
    level: 50, name: 'I Left the Oven On', giver: 'hesper', after: ['cooper_street'], hard: true, group: 3, weight: 1.7,
    text: 'I\'m going to ask you something, and you\'re not to look at me while I do it. If you go down Cooper Street, ours is the sixth along. It says LOAM over the door, the L\'s loose.\n\nI left the oven on.\n\nI went to bed in a temper, and I left it on for him to see to, and he\'ll have left it on for me to see to. You can laugh. I\'ve lain awake over that more than over all the rest of it, because the rest of it I can\'t think about. The damper\'s at the back, on the left. You have to kick it.',
    wait: 'On the left. Kick it low down.',
    done: 'Is it off? You\'re sure. You put your hand on it.\n\nHe\'d set the table. Two places. No, say that again. He\'d done his own supper, and he\'d done mine, with a plate over it.\n\nI need to get on. I\'ve forty loaves to do. Would you mind standing there a minute while I do them? You don\'t have to say anything. You could pass me things.',
    goals: [kill('left_on', 1, 'The oven turned off', 'sundering', { inside: 'the_sundering' })], pay: { gear: ['chest', 'hands', 'waist'], rarity: 'rare' },
  },
  good_sleep: {
    level: 50, name: 'The Good Night', giver: 'berengaria', after: ['cooper_street'], hard: true, group: 3, weight: 2,
    text: 'At the bottom of the street there isn\'t a bottom, there\'s just that night, sitting there. I\'ve thought about what you told me. Nothing has been able to get from them to us by that road in all this time, and I don\'t think it\'s the drop. I think anybody who goes in there lies down.\n\nMake a noise. I mean it. Bang on things. Sing, and if you can\'t sing, so much the better. It\'ll tell you how tired you are, and it\'ll be right. I\'d have given anything to sleep like that again. I still would. That\'s why I\'m asking you, and not going.',
    wait: 'Take a pan. Don\'t laugh. Hesper\'s lent you her good one.',
    done: 'It was nearly three, and I was on my round, and I heard a cock crow. Under the ground! I\'d swear to it in front of, well, not a judge.\n\nAnd then every rope in this town gave a jump. It\'s morning down there. Somebody over there has opened a shutter and let the day in, I don\'t know how else to say it.\n\nI\'m going to sit down. No, you hold this.',
    goals: [kill('good_night', 1, 'The Good Night ended', 'sundering', { inside: 'the_sundering' })], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare', ilvl: 51 },
  },
  her_ruler: {
    level: 50, name: 'With a Ruler', giver: 'berengaria', ender: 'stroud', after: ['who_asked', 'good_night', 'immovable'],
    text: 'The scholar sent me this. It was in the old judge\'s desk. It\'s a school ruler, boxwood. There\'s initials cut in it, A.S., and a cat.\n\nHis clerk was from here. Averil Stroud, she was nineteen, her father had the chandler\'s. They gave her the map and told her to draw it straight. I want you to walk it. Hold that thing up at the Arches, and at the Last Fire, and at the Gate, and see what it goes through. Then go down to Sunder Quay, and give the judge her ruler back, and tell her what you saw.',
    wait: 'Shut one eye. It ought to be one straight line. It is, that\'s what\'s so dreadful about it.',
    done: 'That\'s Biscuit. The cat. I\'d wondered where it went.\n\nYes, I drew it. They\'d said not to look at the houses, only to keep the pencil upright. It goes through our bedroom. My sister had the window side.\n\nHow many quarrels have you ended, on your way here? And how many of them are quiet because there is only one side left? I\'m not reproaching you. I\'ve done the same. It hurts because it isn\'t finished. I shall go up to the Gate and finish it, and nobody need hear a rope again.',
    goals: [
      explore('arches', 'The line at the Arches', { r: 28 }), explore('last_fire', 'The line at the Last Fire', { r: 28 }), explore('gate_field', 'The line at the Gate', { r: 28 }), see('Give Averil Stroud her ruler'),
    ], pay: { gear: ['legs', 'ring'] }, weight: 1.2,
  },
};
