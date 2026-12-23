import { ask, by, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Dimhollow, where they do without, and where one is told who is walking behind one. Levels 38 and 39. */
export const ROPES: Readonly<Record<string, TaleDraft>> = {
  second_bend: {
    level: 38, name: 'He Stops When You Stop', giver: 'hesper', ender: 'benet', after: ['knock'], weight: 0.6, minLevel: 37,
    text: 'Dimhollow. North, up the road past the lake. They\'re our cousins, and I\'ll say no more than that. They have no lamps. They\'ve had none for four generations, and they are perfectly cheerful, and it gets on my nerves.\n\nThey ring a bell for us at noon, and we ring back. They haven\'t rung since Tuesday. Go and find out if they\'re dead or only pleased about something. And if they start telling you that it isn\'t dark at all, you\'ll oblige me by not repeating it here.',
    wait: 'There\'s a rope the whole way. Hold on to it, and don\'t let them make you sing.',
    done: 'No, don\'t tell me. Tall-ish. Something heavy on the left hip. You had an onion.\n\nAnd who\'s that with you?\n\nWell, there\'s somebody. He\'s got a bad left foot, and he stops when you stop. He\'s been behind you since the lake. I don\'t want to put you off your supper. Only I\'d want to be told. Would you mind putting that lamp out? You\'re blinding everybody.',
    goals: [see('Look in on Dimhollow')],
  },
  mend_ropes: {
    level: 38, name: 'Just a Knot', giver: 'maudie', after: ['second_bend'],
    text: 'That\'s why there\'s no bell. The bell\'s on a rope! They\'re all on a rope, love, it\'s how we get about. You take hold, you walk, there\'s a knot, you turn left, there\'s your sister\'s.\n\nAnd they\'ve been cut. Not frayed, I know frayed. Right through, and so clean, and I never heard a thing, and I can hear a mouse change its mind. There\'s six down that I know of, on the hill side. I\'ve had two people out all night holding hands in a circle.\n\nYou do a splice like you\'d plait bread. Shut your eyes for it, you\'ll only get in your own way.',
    wait: 'Over one, under one. If it comes out as a bow, you were thinking of somebody.',
    done: 'I went along them with my hand. That\'s tidy, that\'s tidy, that one says "mind your head", and there\'s nothing there. I\'ll leave it. Do people good.\n\nWe\'ve never had anybody go thin in Dimhollow. Did you know that? Not one. They ask us how it\'s done. I say, well, who\'s holding your other end? And they laugh. But I\'m asking.',
    goals: [use('cut_rope', 6, 'Ropes spliced', 'roperies'), kill(['gloam_stalker', 'white_bats'], 7, 'Prowlers seen off the paths', 'roperies')], pay: { gear: ['waist', 'hands'] },
  },
  six_hundred: {
    level: 38, name: 'Count to Six Hundred', giver: 'benet', after: ['second_bend'],
    text: 'You go about with that held up in front of you, and you say, how dark it is. Well, of course it is. You\'re looking at a lamp.\n\nShut his shutter. He won\'t mind, he could do with the rest. Then go and stand out on the ropes, three places, away from anybody, and count to six hundred. People give up at about ninety. They come back and tell me they were right! It takes you ten minutes to stop seeing a thing. I\'d say that\'s about the quickest anybody ever stops.\n\nThen come back and tell me if it\'s dark.',
    wait: 'Properly. One, and two, and three. I can hear if you skip.',
    done: 'Edges first. That\'s what I get as well. And then the trees, down in the grain of them, ever so faint? Like breath on a window. Yes. That\'s what we go by.\n\nThey\'ve not got much. But we\'ve never had anything off them here, and they\'ve never had anything off us. We say good morning.\n\nYou try telling that in Candlecross. They\'d want to know how many hours you could burn it for.',
    goals: [{ t: 'explore', area: 'roperies', at: by('roperies', 'n', 100), r: 20, label: 'Stood by the top rope' }, { t: 'explore', area: 'roperies', at: by('roperies', 'sw', 105), r: 20, label: 'Stood by the long knot' }, { t: 'explore', area: 'roperies', at: by('roperies', 'e', 95), r: 20, label: 'Stood where the ropes end' }], pay: { gear: ['ring', 'trinket'] },
  },
  his_face: {
    level: 39, name: 'What He Looks Like', giver: 'sibbie', after: ['second_bend'], weight: 0.7, minLevel: 37,
    text: 'Sibbie Hark. I\'ve been married to that for forty years and I\'ve never seen his face. Nor he mine. It doesn\'t come up, here. I know how it goes, mind you. There\'s a nose, and then there\'s the beard.\n\nBut I woke up on Tuesday and I thought, what if he\'s handsome? What if he\'s been handsome this whole time, and I\'ve been speaking to him like that?\n\nYou\'ve got a lamp. Go and have a look at him, he\'s with the mules. Don\'t say it was me! And then you\'re to come and tell me the truth. Quietly.',
    wait: 'And look at the ears. I\'ve always had my suspicions about the ears.',
    done: 'Well?\n\nKind. What d\'you mean, kind? That\'s not a shape. And the ears? Oh, are they. I knew it.\n\nAnd did he say anything about me? He said. He\'s got it just how he wants it.\n\nThe silly old. No, I\'m all right. You\'re not to tell him that I laughed. You can tell him I sniffed.',
    goals: [ask('wat_hark', 'Have a look at Wat Hark', 'Get that out of my eyes! What are you looking at? Did she send you? Forty years. Well, you can tell her I\'ve still got all my teeth. And then you come back here, and you tell me what she. No. No, don\'t. I\'ve got it just how I want it.')], pay: { gear: ['back', 'neck'] },
  },
  soft: {
    level: 39, name: 'There, Now', giver: 'maudie', after: ['mend_ropes'], hard: true, weight: 1.7,
    text: 'There\'s one out there that I can\'t hear.\n\nI didn\'t say it before, because I didn\'t like how it sounded. You know where a cat is by where the noise isn\'t. Well, this is a big piece of no noise. It comes down along the rope with its side against it, and you\'d think, that\'s friendly. And then the rope\'s cut, and there\'s somebody at the end of it who\'s been told there, now, and gone off to see who said it.\n\nSoft, we call it. It\'ll jump. If you hear nothing, and then you hear less, move.',
    wait: 'Hum something. It has to stop and listen, and then you\'ve got it.',
    done: 'I heard that. The whole village heard that! It had a voice after all, then, it was only keeping it.\n\nListen. No, shush a minute. There. That\'s the wash-house rope, that\'s the inn, that\'s Mother Thrum\'s. They\'re all creaking. That\'s somebody going home on every one of them.',
    goals: [kill('soft', 1, 'Soft slain', 'roperies')], pay: { gear: ['weapon', 'hands', 'legs'], rarity: 'rare' },
  },
};
