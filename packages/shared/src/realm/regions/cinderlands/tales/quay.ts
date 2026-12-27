import { by, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ember Quay, where one leaves from, and the empty country beyond it. Levels 42 to 46. */
export const QUAY: Readonly<Record<string, TaleDraft>> = {
  trunks: {
    level: 42, name: 'Nobody Goes Without a Trunk', giver: 'sabra',
    text: 'Listen, you\'ve got a strong back and an honest face, and I\'m only interested in the back. I sell passages. Cheap, clean, out by Thursday. But they\'ve to wait for the boat, so they\'ve put up tents, and by the time I call their name they\'ve been relieved of everything but the ticket.\n\nI can\'t send people off with nothing. You should hear them. There was one lady wanted to know if there\'d be sheets. Get me six of the trunks back, and knock a few of those Slagjacks about while you\'re there, it\'s bad for business. They\'ve started giving receipts.',
    wait: 'The brass-bound ones first. People cry less about brass.',
    done: 'That\'s the sheets. That\'s, oh, that\'s a wedding cake. That was a wedding cake. That\'s a bucket, who takes a bucket to sea?\n\n"One bucket, my mother\'s, good." Oh, bless her.\n\nTwo thousand I\'ve put on boats since it stopped falling. I\'ve got a house here for myself, five rooms, I bought it for a ham. And I walk round in it of an evening and I think, well, Sabra, you\'re coming up in the world, and there isn\'t a light on in the whole street.',
    goals: [use('lost_trunk', 6, 'Trunks brought back', 'left_tents'), kill(['slagjack', 'slagjack_slinger'], 6, 'Slagjacks knocked about', 'left_tents')], pay: { gear: ['back', 'legs'] },
  },
  cass: {
    level: 43, name: 'Left Luggage', giver: 'dolly', after: ['trunks'], hard: true, weight: 1.6,
    text: 'Cass Tongs. We came here on the same boat, her and me, with the one trunk between us. We tossed for it. She always said that I\'d cheated. Well, I did cheat. It was a very good trunk.\n\nSo I\'ve got a shop, and she\'s got the road, and I\'ve been buying her stock off her for nine years, through my cousin, so she needn\'t know. It was nice. It was like getting letters.\n\nBut last week she took a trunk with somebody still holding on to the handle, and I can\'t have that on my shelf. She\'ll hook you in and then she swings. She\'s left-handed. She\'ll have her hat on.',
    wait: 'If she says sorry, duck. That\'s how I knew, over the trunk.',
    done: 'That\'s the hat. Put it down there. Is it raining out?\n\nShe\'d still got it? Our trunk? I sold it. I sold it in the first year, to a man with a bird. She must have gone after him. She must have gone all that way after him, and she never said. And what was in it?\n\nNothing. No, there wouldn\'t be. We never did have anything to put in it. We were going to get things.',
    goals: [kill('cass_tongs', 1, 'Cass Tongs stopped', 'left_tents')], pay: { gear: ['feet', 'ring', 'waist'], rarity: 'rare' },
  },
  nobody_home: {
    level: 44, name: 'The Key Is Under the Pot', giver: 'sabra', after: ['trunks'],
    text: 'There\'s a village out north, across the red, eleven houses. They all went on the one boat. They swept up, they locked up, they put the keys under the pots, and I\'ve still got their cat. And now I\'ve had a letter. One of them\'s coming back. She says she can\'t get on with trees.\n\nShe\'ll want something lit when she comes in. In the grate, I mean. I\'m not going to say it, you know what I mean. Lay six of the hearths for her, I can\'t remember which one\'s hers.\n\nAnd there\'s fires walking about out there that used to have a house, and nobody ever lets them in. Take a taper. See if you can\'t get a few of them to follow you home.',
    wait: 'Paper, sticks, and leave a gap for it to breathe. My gran could do it in the dark.',
    done: 'There\'s lights in the windows? In all of them? But there\'s nobody in.\n\nOh, don\'t. I\'ve gone all over goose. They\'ll have been walking up and down out there for years, wanting to be asked, and all it needed was for somebody to go round and lay the.\n\nI\'m not crying, I\'m from the harbour. I\'m going to write to her. I\'m going to say, the chimney draws, the cat\'s fat, and somebody\'s kept it warm for you.',
    goals: [use('cold_hearth', 6, 'Hearths laid', 'last_farm'), useOn('Lit Taper', 'Holding the door open', 'weak', 'house_fire', 4, 'Fires led home', 'last_farm')], pay: { gear: ['head', 'hands'] },
  },
  last_stone: {
    level: 46, name: 'As Far as the Horses Go', giver: 'hamo', weight: 0.5,
    text: 'There\'s a stone on the south road, past the Heaps, and that\'s as far as my horses will take you. I\'ve never told them to stop there. They stop, they look, and then the grey one lies down.\n\nBeyond that it\'s the Riven. I\'d a lad come up from there last week on foot. He\'d got a rope round his middle, and he wouldn\'t take it off, not even for soup. He said, is it always so still here? I said, we\'ve had it quite lively. He held on to the table the whole time.\n\nIf you\'re thinking of going that way, go and stand by the stone first, and see what you hear. I\'d like to have something to tell the horses.',
    wait: 'The stone with the hoof marks. You\'d think that somebody had been trying to turn round in a hurry.',
    done: 'Wind? What, from underneath?\n\nRight. I\'ll say that it\'s wind. The grey one won\'t believe me, but it\'ll be something to talk about.\n\nYou\'re going, aren\'t you? I can always tell, they start looking at their boots. Here, take these. And if you find yourself being polite to a draught, don\'t be embarrassed. The lad was. He said good morning to our chimney.',
    goals: [explore('smelters_camp', 'The last stone', { at: by('waystone_14', { within: 40 }), r: 26 })], pay: { goods: { swift: 3, potion: 3 } },
  },
};
