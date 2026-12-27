import { ask, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), in the country where a relief once came on time. Here one learns whose hat it is. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 38, name: 'Two Suppers Has Had the Label', giver: 'hanneke', ender: 'tib', minLevel: 36,
    text: 'He\'s had a corner off the label. Sorry. You can still read "Gate".\n\nThere\'s a gate up here, and there\'s sentries. Old Tib at Bonechapel knows who everybody was. The wolves are between. Shout "Lady", and look big.',
    calls: 'Not at Problem! Never shout at Problem!',
    wait: 'Past the wolves, and Bonechapel. They\'ll each say they\'re somebody else. Tib\'s three.',
    done: 'N. Hale? Never had her. Who\'s being her, then, while she\'s away?\n\nNobody? Oh, my dear. Then she can\'t have been away. Not for an hour.',
    cheers: 'One of mine says good luck! One of them doesn\'t!',
    goals: [kill(['bald_skua', 'table_wolf', 'shawl_ram'], 8, 'Beasts, shouted at', 'low_town'), see('Ask Old Tib who she was')], pay: { gear: ['feet', 'legs'] },
  },
  hatbox_password: {
    level: 39, name: 'Halt', giver: 'tib', ender: 'lantern', after: ['hatbox'],
    text: 'The sentries at the old Gate stand there yet. They were to be relieved at eight. It\'s nine hundred years.\n\nWould the hat be theirs? See if they\'ll let you ask. Then go to Whitefall. That\'s where their relief lives.',
    calls: 'If they say halt, dear, they do mean it!',
    wait: 'The Gate, then Whitefall. The password\'s "button".',
    done: 'Soft cap, brass whistle, cord. That\'s not a present, friend. That\'s issue. That\'s what a relief gets handed, the night before.\n\nIt was never for her. It\'s for whoever goes up there and says, "I\'ve got it now."',
    cheers: 'Pass, friend! No, really! Pass!',
    goals: [kill(['gate_sentry', 'court_archer'], 8, 'Sentries, halted', 'old_gate'), see('Ask who commands the Relief')], pay: { gear: ['shoulders', 'back'] },
  },
  hatbox_dinner: {
    level: 41, name: 'Dinner, Continued', giver: 'lantern', ender: 'tray', after: ['hatbox_password'], hard: true, weight: 1.5,
    text: 'So who was sent? There\'s a palace under the Skylights, and every post there is has a card on their dinner table.\n\nThey don\'t like to be interrupted. Go in strength. Then ask Mr. Tray.',
    calls: 'And if you\'re late, say so! It saves nine hundred years!',
    wait: 'The Skylights. After that Rimewatch, and the Under-Butler. He\'ll be expecting you. He always is.',
    done: '"Midmost, the Gate, Keeper of." I have tied it to your string. And one behind it, for "Relief". That one is blank.\n\nOne leaves it blank until one knows who will come. Shall I fill it in? Or would you sooner see the place first?',
    cheers: 'I have sharpened the pencil! In case!',
    goals: [kill(['footman', 'court_fiddle', 'lady_in_waiting'], 8, 'Diners excused', 'skylights'), see('Ask the Under-Butler for the card')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 41, name: 'Somewhere to Get Warm', giver: 'tray', ender: 'cinderlands:dolly', after: ['hatbox_dinner'], minLevel: 39, weight: 0.4,
    text: 'No map of ours has a Midmost. Luggage people know every place there ever was, so I have written to Ember Quay. You are expected.\n\nThe horses go to Hearthmere. There is a notary near by. Have it witnessed.',
    calls: 'And wipe your feet! For them, not for us!',
    wait: 'The notary at the Leaning Ice, and then east, to Ember Quay. If nobody there expects you, say that I do.',
    done: 'You\'re expected! I\'ve had a card, with a crest! I never had a card before.\n\nOoh. Is it unclaimed? It isn\'t? Twenty-six years, and somebody still wants it. That\'s made my week.',
    cheers: 'If she changes her mind, I\'m here till six!',
    goals: [[ask('frostmere:ambrose', 'Have the parcel witnessed', 'One hatbox. Present. Unopened. Bitten. Signed, Tilling.\n\nMay I say that it is a pleasure? I sit here and certify that a thing is getting smaller. This is the first I have had that was getting nearer.')], [see('Ask for the luggage on Ember Quay')]], pay: { goods: { potion: 2, swift: 1 } },
  },
};
