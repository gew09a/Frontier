import { kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), where people read with their fingers. Here one learns a name. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 36, name: 'Two Hands and a Ladder', giver: 'bet', ender: 'hobday', minLevel: 35,
    text: 'One person on a gate? For twenty-six years? There\'s two of us, and we take turns with the ladder.\n\nSnuffers are on the Round again. Clear me that, and then ask Hobday Fell. He knows everybody who\'s missing.',
    calls: 'And don\'t touch the glass! You\'ve got fingers!',
    wait: 'Down the Round, then Mourners\' Row. He\'ll be the one walking along the front.',
    done: 'Is she one of mine? No, no. Mine stand and look, and there\'s nobody in. Yours is in. She\'s only been left.\n\nThat\'s a different sum. That one you can still get right.',
    cheers: 'Carry one! I mean the box!',
    goals: [kill(['snuffer', 'thin_traveller', 'old_watch'], 8, 'The Round, made safe', 'the_round'), see('Ask the one who counts them')], pay: { gear: ['hands', 'waist'] },
  },
  hatbox_tents: {
    level: 37, name: 'No Fires, Low Voices', giver: 'hobday', ender: 'wilkin', after: ['hatbox'],
    text: 'There\'s pencil under the label. I can feel it, but not read it. The lamps for reading went to the Black Tents.\n\nThere\'s a young man there with a lantern on his head. He sees very little, so he notices a lot.',
    calls: 'If they offer you the chair, say no thank you!',
    wait: 'The Black Tents. If you bump into somebody and it says sorry, that\'s him.',
    done: 'Sorry! Was that your box? I had my ear on it.\n\nIt\'s writing. You want Lettice, at Number Eighty, she does letters you can read in the dark. She did my lantern. It says "this way up".',
    cheers: 'Sorry! I thought you\'d gone!',
    goals: [kill(['snuffer', 'wickcutter', 'lampblack'], 8, 'Low voices, lowered', 'black_tents'), see('Ask the man under the lantern')], pay: { gear: ['head', 'wrists'] },
  },
  hatbox_pencil: {
    level: 38, name: 'Pencil, Under the Label', giver: 'wilkin', ender: 'lettice', after: ['hatbox_tents'],
    text: 'Only there\'s a voice at the Blind Church that reads things out. It does it to anybody who passes with a letter. And once it\'s read it, there\'s nothing on the paper.\n\nMake it be quiet first. Then go to Lettice.',
    calls: 'Hum something! It can\'t read if you hum!',
    wait: 'The Blind Church, and then Number Eighty. Say who you are, or she\'ll do you as "Visitor".',
    done: 'Don\'t breathe on it. "N. Hale. A fortnight only. Somebody will come."\n\nIt\'s underlined, the "will". It\'s a kind hand. It meant it. And then I suppose it was moved to another department.',
    cheers: 'Hale! With an H! Lovely letter, room all round it!',
    goals: [kill(['evening_voice', 'grave_light', 'snuffer'], 8, 'Readers, silenced', 'blind_church'), see('Let Lettice read it')], pay: { gear: ['neck', 'ring'] },
  },
  hatbox_notice: {
    level: 40, name: 'Notice Has Been Given', giver: 'lettice', ender: 'dorrance', after: ['hatbox_pencil'], hard: true, weight: 1.5,
    text: 'A Mr. Dorrance knows how one resigns. He was in service at the House of Curtains. He gave notice, and they wouldn\'t hear it.\n\nThey\'re still asking for him. Go in with friends, and tell them no. Then ask him how one leaves.',
    calls: 'Wipe your feet! They\'re dreadful, but it\'s a good carpet!',
    wait: 'The House of Curtains. They\'ll say it\'s a lovely afternoon. He\'s outside, with the umbrella.',
    done: 'One can\'t simply go. One is holding the tray. Somebody has to come, and put out both hands, and say "Thank you, I have it."\n\nNobody ever said it to me. I put it down on the stairs, and I ran.',
    cheers: 'Both hands! It is so much nicer with both!',
    goals: [kill(['guest', 'footman', 'small_orchestra'], 8, 'Callers told he is out', 'curtains'), see('Ask the footman how one leaves')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 40, name: 'Something for the Dogs', giver: 'dorrance', ender: 'palewaste:hanneke', after: ['hatbox_notice'], minLevel: 37, weight: 0.4,
    text: 'There is a whole Relief in the north, over the snow. One needs a sledge. There is a person at Sledge Camp with forty dogs, and I have this ham. It was for a Thursday.\n\nIt should go to somebody who will be glad.',
    calls: 'Do take the umbrella! No? No. Of course.',
    wait: 'The Pale Waste. One hears the dogs before one sees the tents.',
    done: 'Ham! Sit! SIT! Not you. Well, you as well.\n\nThat\'s Two Suppers, he\'s had it. What\'s in the other one? Is it for eating?',
    cheers: 'Problem! Put the hat down! PROBLEM!',
    goals: [see('Bring the ham to Sledge Camp')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
