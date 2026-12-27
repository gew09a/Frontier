import { by, collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A lake, what they say about it, and what is done with it at night. Levels 33 to 35. */
export const HOOK: Readonly<Record<string, TaleDraft>> = {
  salt_fish: {
    level: 33, name: 'It Says Salt Fish', giver: 'nele', ender: 'ebbe', weight: 0.5,
    text: 'This barrel came up from Hook Harbour, and it\'s got "salt fish" on the side. I can read. But I\'ve been keeping an inn for twenty years, and I know the difference between a barrel that\'s full of fish and one that goes slap.\n\nI haven\'t opened it. I haven\'t asked. I\'ve only stood next to it. Would you roll it back to them, and say that there has been a mistake with the label? And have a look round, while you\'re at it. My cousin went to live there. She used to write twice a week, and now I get a card at new year, and it says that they are all well and the lake is salt.',
    wait: 'Down the road to the end, and then up. It\'s the only harbour I know of that you have to climb to.',
    done: 'Slaps? Does it? Fish do slap. They\'re very fresh. Salt ones, I mean. Fresh salt ones.\n\nIt\'s the lake that\'s salt. Have I said? I like to say it early. I\'m Ebbe Saltwater, we\'re all called that, it\'s by order, it does save time at parties. You\'ll be going straight back, I expect. No? You\'ll be staying. How nice.',
    goals: [see('Take the barrel back')], pay: { goods: { date_goat: 3, potion: 2 } },
  },
  terribly_salt: {
    level: 33, name: 'The Frogs We Haven\'t Got', giver: 'ebbe', after: ['salt_fish'],
    text: 'You may have heard something in the night. It sounded a bit like frogs. It can\'t have been, because frogs can\'t live in salt water, everybody knows that, any child will tell you. So there aren\'t any.\n\nIt\'s just that there are such a lot of them this year. And there\'s a caravan due, and we\'ve only the one trumpet, we can\'t play it all night. I\'d be so grateful if you\'d go along the Salt Shore and do away with eight of the frogs that we haven\'t got. If anybody should ask you, you were bird-watching.',
    wait: 'You can\'t miss them. I mean that there\'s nothing to miss.',
    done: 'Much quieter! That is, it\'s just the same. It was always quiet.\n\nYou\'ve a bit of weed on your shoulder there, with a flower on. A water li. No. You got that somewhere else. You got that before you came. Let me just. There. It\'s in my pocket. Now neither of us has seen it. Good heavens, is that the time?',
    goals: [kill('frog', 8, 'Frogs there never were', 'hook_shore')], pay: { gear: ['legs', 'wrists'] },
  },
  hiccups: {
    level: 34, name: 'Hiccups', giver: 'merle', after: ['terribly_salt'],
    text: 'I\'m not to talk to strangers. I took the oath like everybody, hand on the post, "the water is salt". And I got the hiccups. I\'ve had them for nineteen years. It\'s only when I say it. The water is, hic. The water. You see? They put me in a boat when there\'s visitors and send me out to the middle.\n\nWould you do me a favour? Go down to the shore, to the end, where the reeds are, when there\'s nobody about. Put your hand in, and lick it. And then come back here and tell me what it tasted of. I only want to hear somebody say it.',
    wait: 'Not where the boats are. They\'ve put salt in round the boats.',
    done: 'Say it again?\n\nSweet. It\'s sweet. The water is sweet, the water\'s as sweet as anything, it\'s sweet, the water. They\'ve gone! Listen. Nothing. Nineteen years!\n\nOh. But now you know it as well. You\'ll have to go about with it, and mind who you\'re sitting next to. I\'m ever so sorry, I didn\'t think about that part.',
    goals: [explore('hook_shore', 'A taste of the lake', { at: by('hook_shore', { want: 'shore', within: 130 }), r: 18 })], pay: { gear: ['ring', 'waist'] },
  },
  lids: {
    level: 34, name: 'How Long Before It Lands', giver: 'gran', after: ['hiccups'],
    text: 'I was the first to put my hand on that post. I was seventeen. They said that we\'d be looked after, and we have been. Nobody here has ever owed a cup in their life. All that we had to do for it was say one word.\n\nThere were nine wells on the road, up at the Dry Wells. I used to walk out there with somebody. They weren\'t dry. The Measure put the lids on, for what\'s the use of selling water when there\'s some at every bend? I\'d like to hear one of them again. Break me five of the lids. Drop in a stone, and count, and show me how long.',
    wait: 'A flat stone, and let go, don\'t throw. Throwing is for boys.',
    done: 'Show me with your hands. One, and two, and. Yes. That\'s the fourth along. That one\'s ours.\n\nHe asked me to marry him, there. I said, yes, but there\'s the oath. And he said, what oath? So I told him, and he looked at me, and then he looked at the town. He went off that same week with the salt.\n\nI\'ve been owed nothing, and I\'ve owed nothing, for sixty years. You can\'t think how quiet it is.',
    goals: [use('well_lid', 5, 'Lids broken', 'dry_wells'), kill(['officer', 'crossbow'], 6, 'Officers sent off', 'dry_wells')], pay: { gear: ['back', 'shoulders'] },
  },
  ditch: {
    level: 34, name: 'So as Not to Attract Remark', giver: 'merle', after: ['hiccups'],
    text: 'The lake never goes up, that\'s the thing. I\'ve been out in the middle of it for nineteen years with nothing to look at. Three springs run in there. It ought to come over the top and go off down the valley, right down to the wells. And it stays at the same stone.\n\nThere are officers on the Salt Shore who don\'t do anything all day. At night they\'ve lanterns, and there\'s a noise. Nobody asks. I\'d ask, now. I\'d ask anybody anything! They\'ll have it written down somewhere, they can\'t scratch themselves without a form. Get me what they\'ve got in their pockets.',
    wait: 'It\'ll have a number on it, and a little silver spout stamped at the top.',
    done: '"To be let out at the cliff, nightly, six hundred barrels, so that the level does not attract remark."\n\nInto the sea? They let it out into the sea. I\'ve heard that every night of my life. I thought it was the tide.\n\nThere\'s an old woman up in Saltgate who\'s going to be tried for one cup, did you know? It\'s all down the road. You\'ll take her judge this, won\'t you? I\'d bring it myself. I could, now. I could say it right out in court.',
    goals: [collect(['officer', 'crossbow'], 5, 'Orders from the Measure', 'hook_shore', 0.6)], pay: { gear: ['neck', 'hands'] },
  },
};
