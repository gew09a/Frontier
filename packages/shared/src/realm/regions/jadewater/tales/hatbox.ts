import { explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), among people who are only here for the season. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 27, name: 'What Are the Odds', giver: 'crewe', ender: 'ferdy', after: ['acting'], minLevel: 26,
    text: 'It\'s got about. I\'ve had three people in this morning to look at it, and one of them had a hook. The salvors on the Punctual Shore hold that anything unclaimed for nine years is theirs, and yours has been unclaimed nearly three times over.\n\nI should go down there first, before they come up here. And then there\'s a Mr. Sallis, at the Leaning House, who is taking bets on what\'s in it. I\'d like that stopped. I\'ve got two silver on a teapot.',
    wait: 'The shore, and then the house that isn\'t upright. Don\'t let him hold the box.',
    done: 'Is that it? May I? I won\'t touch. Oh, that\'s smaller than they said.\n\nHat\'s the favourite, naturally. Nine to one a teapot, forty to one a head. But most of the money\'s on nobody ever opening it. That\'s what my father would have taken. He always said, back the thing that\'s been happening.',
    goals: [kill(['salvor', 'salvor_gun'], 8, 'Salvors put off', 'punctual_shore'), see('Speak with the man who takes bets')], pay: { gear: ['wrists', 'head'] },
  },
  hatbox_warden: {
    level: 28, name: 'Nobody Told Him', giver: 'ferdy', ender: 'cassia', after: ['hatbox'],
    text: 'I\'ve had a big stake come in from the divers. They say there\'s a door down in the Sunken Courts with a warden at it, blind as a post, and still at it. Two hundred years, that would be. And they want even money that the hat\'s his.\n\nI can\'t pay out on hearsay. Go and see. Then find the girl who counts for them, at Held Breath, and get it from her in as many words as she can spare. She\'s careful with them.',
    wait: 'The Sunken Courts. If he hears you, you\'ll know. Then Held Breath, and talk softly there.',
    done: 'Four and thirty. Not his?\n\nFive and thirty. No. He\'d not see the label. Nobody came to tell him either. Six and thirty.\n\nYou could tell yours. Seven and thirty. That\'s the difference. Go on. Eight.',
    goals: [explore('courts', 'The warden\'s door', { r: 40 }), kill(['court_ward', 'court_warden', 'stayer', 'stayer_novice'], 8, 'The Courts\' household', 'courts'), see('Ask who counts at Held Breath')], pay: { gear: ['waist', 'shoulders'] },
  },
  hatbox_pea: {
    level: 29, name: 'What It Rattles In', giver: 'cassia', ender: 'poll', after: ['hatbox_warden'],
    text: 'It rattles. Nine and forty. Not a stone. Lighter. I listen for a living.\n\nThere\'s a man up on the Knuckles. Ears like a bat. Knows what a thing is from the noise. Fifty. Take it to him.\n\nThe apes throw. Duck. One and fifty.',
    wait: 'Up the Knuckles. He\'ll say shh. Everybody up there says shh.',
    done: 'Shh! Again. Once more, to the left. Oh, my dear friend. That isn\'t a rattle, that\'s a pea!\n\nThere\'s a whistle in there. A good one, brass, government issue, G sharp. You\'d have it on a cord. And something soft round it, that\'s your hat, it takes the top off the sound.\n\nNow who sends a person a whistle? It isn\'t for playing. It\'s for when you want somebody to come.',
    goals: [kill(['knuckle_ape', 'ape_thrower'], 8, 'Apes who throw', 'knuckles'), see('Let Ignace Poll listen to it')], pay: { gear: ['neck', 'ring'] },
  },
  hatbox_bells: {
    level: 31, name: 'They Have Their Own', giver: 'poll', ender: 'vigil', after: ['hatbox_pea'], hard: true, weight: 1.5,
    text: 'I ought to have thought of it! There\'s a gate at the top of the Temple Yard, and the Bells have the keeping of it. They ring to say who may come in, and lately it\'s nobody.\n\nIf there\'s a keeper short of a hat, that\'s where to look. They sing before they strike, so you\'ve a bar and a half to get out of the way. Take friends, and keep them off the beat. Afterwards ask Long Vigil, on the Steps. She keeps something too.',
    wait: 'The Temple Yard. Whoever is singing, stop that one first.',
    done: 'They have their own hats. They are very tall. No, it is not for the Bells.\n\nAnd not for me. I keep the steps, which is only sweeping. We are guests here, we have looked after a house for two hundred years for somebody who has gone out. One does it. One does not ask how long.\n\nBut if a person came up those steps one day and said, you may sit down now, I do not know what I would do with my face.',
    goals: [kill(['bell_spear', 'bell_singer', 'bell_hauler'], 8, 'Bells silenced', 'temple_yard'), see('Ask the Keeper of the Steps')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 31, name: 'A Gate and No Wall', giver: 'vigil', ender: 'sunscar:orru', after: ['hatbox_bells'], minLevel: 28, weight: 0.4,
    text: 'The traders with the red cord speak of a gate, on the dry side. There is no wall to it, they say, and nobody has ever gone round. That is either a very good gate or a very good keeper.\n\nIt is over the hills. Please drink something before you go, and again when you have gone. And carry it on the side away from the sun. It has been rained on since you came, and it is only card.',
    wait: 'Over the last wet stone and down, to Last Shade. If it is no trouble.',
    done: 'A thing for a thing. You tell me what\'s in it, and I\'ll tell you where the gate is.\n\nA whistle, a hat, and you don\'t know. That\'s three things. Hm. Then I\'m two in your debt, and I don\'t sleep on that. Sit down, have a cup, and that\'s one. The gate\'s at Saltgate. We\'re even.',
    goals: [see('Ask in Last Shade')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
