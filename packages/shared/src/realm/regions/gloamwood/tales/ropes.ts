import { ask, by, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Dimhollow, where they do without, and where one is told who is walking behind one. Levels 38 and 39. */
export const ROPES: Readonly<Record<string, TaleDraft>> = {
  second_bend: {
    level: 38, name: 'He Stops When You Stop', giver: 'hesper', ender: 'benet', after: ['knock'], weight: 0.6, minLevel: 37,
    text: 'Dimhollow, north, past the lake. They have no lamps, and they are perfectly cheerful, and it gets on my nerves.\n\nThey ring a bell for us at noon. They haven\'t rung since Tuesday. Find out if they\'re dead.',
    calls: 'There\'s a rope the whole way! Hold on, and don\'t let them make you sing!',
    wait: 'There\'s a rope the whole way. Hold on to it, and don\'t let them make you sing.',
    done: 'No, don\'t tell me. Tall-ish. You had an onion. And who\'s that with you? He\'s got a bad left foot, and he stops when you stop.\n\nI don\'t want to put you off your supper. Would you put that lamp out? You\'re blinding everybody.',
    goals: [see('Look in on Dimhollow')],
  },
  mend_ropes: {
    level: 38, name: 'Just a Knot', giver: 'maudie', after: ['second_bend'],
    text: 'That\'s why there\'s no bell. It\'s on a rope, and it\'s been cut! It\'s how we get about, love. There\'s a knot, you turn left, there\'s your sister\'s.\n\nSix are down, on the hill side. Splice them like you\'d plait bread.',
    calls: 'Over one, under one! Shut your eyes, you\'ll only get in your own way!',
    wait: 'Over one, under one. If it comes out as a bow, you were thinking of somebody.',
    done: 'That\'s tidy, that\'s tidy, and that one says "mind your head", and there\'s nothing there. I\'ll leave it. Do people good.\n\nWe\'ve never had anybody go thin in Dimhollow. They ask how it\'s done. I say, well, who\'s holding your other end?',
    goals: [use('cut_rope', 6, 'Ropes spliced', 'roperies'), kill(['gloam_stalker', 'white_bats'], 7, 'Prowlers seen off the paths', 'roperies')], pay: { gear: ['waist', 'hands'] },
  },
  six_hundred: {
    level: 38, name: 'Count to Six Hundred', giver: 'benet', after: ['second_bend'],
    text: 'How dark it is, you say. You\'re looking at a lamp!\n\nShut his shutter. Stand out on the ropes, in three places, and count to six hundred. Then come and tell me if it\'s dark.',
    calls: 'Properly! One, and two, and three! I can hear if you skip!',
    wait: 'Properly. One, and two, and three. I can hear if you skip.',
    done: 'Edges first? And then the trees, ever so faint, like breath on a window. Yes. That\'s what we go by.\n\nTry telling that in Candlecross. They\'d want to know how many hours you could burn it for.',
    goals: [{ t: 'explore', area: 'roperies', at: by('roperies', 'n', 100), r: 20, label: 'Stood by the top rope' }, { t: 'explore', area: 'roperies', at: by('roperies', 'sw', 105), r: 20, label: 'Stood by the long knot' }, { t: 'explore', area: 'roperies', at: by('roperies', 'e', 95), r: 20, label: 'Stood where the ropes end' }], pay: { gear: ['ring', 'trinket'] },
  },
  his_face: {
    level: 39, name: 'What He Looks Like', giver: 'sibbie', after: ['second_bend'], weight: 0.7, minLevel: 37,
    text: 'I\'ve been married to that for forty years, and I\'ve never seen his face. What if he\'s handsome?\n\nYou\'ve got a lamp. Have a look at him, he\'s with the mules. And tell me the truth. Quietly.',
    calls: 'And look at the ears! I\'ve always had my suspicions about the ears!',
    wait: 'And look at the ears. I\'ve always had my suspicions about the ears.',
    done: 'Kind. What d\'you mean, kind? That\'s not a shape. And the ears? I knew it. And he said that? He\'s got it just how he wants it?\n\nThe silly old. You\'re not to tell him I laughed. You can tell him I sniffed.',
    goals: [ask('wat_hark', 'Have a look at Wat Hark', 'Get that out of my eyes! What are you looking at? Did she send you? Forty years. Well, you can tell her I\'ve still got all my teeth. And then you come back here, and you tell me what she. No. No, don\'t. I\'ve got it just how I want it.')], pay: { gear: ['back', 'neck'] },
  },
  soft: {
    level: 39, name: 'There, Now', giver: 'maudie', after: ['mend_ropes'], hard: true, weight: 1.7,
    text: 'There\'s one out on the ropes that I can\'t hear. It leans on the rope, and you\'d think, that\'s friendly. And then the rope\'s cut.\n\nSoft, we call it. If you hear nothing, and then you hear less, move.',
    calls: 'Hum something! It has to stop and listen, and then you\'ve got it!',
    wait: 'Hum something. It has to stop and listen, and then you\'ve got it.',
    done: 'I heard that. The whole village heard that! It had a voice after all, it was only keeping it.\n\nListen. That\'s the wash-house rope, that\'s the inn, that\'s Mother Thrum\'s. All creaking. That\'s somebody going home on every one of them.',
    goals: [kill('soft', 1, 'Soft slain', 'roperies')], pay: { gear: ['weapon', 'hands', 'legs'], rarity: 'rare' },
  },
};
