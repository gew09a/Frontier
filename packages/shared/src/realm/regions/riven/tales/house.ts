import { ask, collect, kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The baths at Ember and Tide: two people who quarrelled for a living, and signed something. Levels 47 to 48. */
export const HOUSE: Readonly<Record<string, TaleDraft>> = {
  towels: {
    level: 47, name: 'About the Towels', giver: 'corbin', weight: 0.6,
    text: 'Would you do me a favour. It\'s four steps, she\'s just there. Would you tell her the towels are wet.\n\nI could tell her myself. We\'re not, it isn\'t that we\'re not speaking. We signed something. A gentleman came through and watched us for an afternoon, and he said had we thought how it would be, not to have this every day. We looked at each other, and we hadn\'t. Nineteen years. So now it\'s very pleasant. She hasn\'t thrown anything since Tuesday week.\n\nOnly the water\'s gone cold.',
    wait: 'Just the towels. You needn\'t say how I said it.',
    done: 'She\'s well. I see.\n\nYou know how one heats water here? There\'s a fire that lives under the house and a spring that lives beside it, and they can\'t stand each other. I used to lie there at night listening to them hiss. I thought, if they\'d only stop. And now there\'s nothing in the pipes but two people being polite.',
    goals: [
      [ask('tilda', 'Tell Tilda about the towels', 'Are they. Tell him there\'s a line for them, where he could have hung them any day in nineteen years.\n\nNo. Don\'t tell him that. I\'ve signed. Tell him thank you for letting me know.')],
      [ask('corbin', 'Tell Corbin what she said', '"Thank you for letting me know." She said that? Tilda did? In those words?\n\nOh, that\'s bad. That\'s worse than the kettle. Go and ask her if she\'s well.')],
      [ask('tilda', 'Ask Tilda if she is well', 'If I\'m well. Nineteen years I\'ve told that man he leaves the boiler door open, and nineteen years he\'s told me it\'s the water\'s fault, and it\'s never once gone out. Now nobody says anything, and you could keep fish in there.\n\nTell him I\'m well.')],
    ], pay: { goods: { half_loaf: 3 } },
  },
  cold_jug: {
    level: 47, name: 'Somebody to Say It To', giver: 'tilda', after: ['towels'],
    text: 'You want to know about fire, I\'ll tell you about fire. It has to have somebody to say it to. Give it water and it\'ll spit and carry on all day and never leave the hearth. Take the water away and it goes out looking.\n\nThey\'re all over the Scald, the ones without anybody. They\'ll go for the grass, the goats, your trousers. So don\'t just put them out, that\'s rude. Take the jug. Get one tired first, and then throw it right in the face, as if you meant it. Seven of them. You\'ll hear the difference.',
    wait: 'Cold, and in the face. If it goes "tss" you\'ve done it right. If it goes "whoomp" you were early.',
    done: 'I stood on the step and listened. Tss, tss. It was like having the neighbours back.\n\nI did that to Corbin once, with this jug. Our second winter. He\'d said my mother had a voice like a gate. He stood there with it running off his nose, and he said, "Well, she has," and I thought, yes, I\'ll keep this one. I don\'t know why I\'m telling you. There\'s nobody to tell anything in this house.',
    goals: [useOn('Tilda\'s Jug', 'Throwing it', 'weak', 'hearthless', 7, 'Fires answered', 'scald')], pay: { gear: ['hands', 'waist'] },
  },
  old_simmer: {
    level: 48, name: 'Kept in One Pot', giver: 'corbin', ender: 'tilda', after: ['cold_jug'], hard: true, weight: 1.7,
    text: 'I\'ve read the thing now. I ought to have done it the other way round. "The parties undertake to raise no further matter." There are copies in those tents up on the Scald, ours and other people\'s. Bring me four. Ours is bound to be in there.\n\nAnd there\'s this. There was something under the boiler before there was a boiler. My father said the first lot from the Assize put it there, a fire and a water shut in one pot with the lid on, to teach them manners. It never stirred, for all the shouting upstairs. Now it\'s quiet upstairs, and it\'s got out.',
    wait: 'When it lifts the lid, be right up against it or a long way off. That\'s how I\'ve always done it with her.',
    done: 'He burnt it in the grate. He didn\'t say a word, he looked at me and he put it in the grate. And I said, "That\'s the good grate, you\'ll have it all over ash," and he said, "It\'s a grate, woman, what do you think it\'s for," and there was a bang under the floor like a barn door, and every tap in the house came on.\n\nHot. We\'ve had the whole of it since. The towels, my mother, everything. He\'s hoarse. I\'ve not been so happy in a year. Have a bath.',
    goals: [[collect(['usher', 'pleader'], 4, 'Copies of agreements', 'scald', 0.6)], [kill('old_simmer', 1, 'Old Simmer let out', 'scald')]], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'rare' },
  },
};
