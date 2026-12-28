import { ask, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Craghollow, where nobody is in the song: props, a door, a bell in a drawer. Levels 22 to 25. */
export const SKARN: Readonly<Record<string, TaleDraft>> = {
  not_in_the_song: {
    level: 24, name: 'It\'s Got No Tune', giver: 'agna', after: ['what_they_bought'], minLevel: 22,
    text: 'There\'s a verse in that song for a goose. We dug all the iron in it, and we\'ve not got a line.\n\nSix props have gone soft, under the Tips, and the burrowkin steal the good ones. Set five.',
    calls: 'If it says "tock", it\'s not done! If it says nothing, walk backwards!',
    wait: 'If it says "tock", it\'s not done. If it says nothing, walk backwards.',
    done: 'Rings. Rings. That one\'s sulking, but it\'ll do its job.\n\nThat\'s forty people home for their supper on Friday. Somebody\'ll say, "Stew." And the roof stayed up. You see? It\'s got no tune, has it.',
    goals: [use('pit_prop', 5, 'Props set', 'tips'), kill(['gallery_kin', 'gallery_fuse'], 6, 'Burrowkin sent home', 'tips')], pay: { gear: ['head', 'shoulders'] },
  },
  two_cows: {
    level: 24, name: 'Could It Be a Dragon', giver: 'jonna', after: ['not_in_the_song'], minLevel: 22, weight: 0.8,
    text: 'My husband was Tam. The water came into Number Nine, and he held the door while nineteen got past.\n\nI\'ve saved two cows. That\'s what a verse costs. Would you ask Barto Ledder what it\'s going to say?',
    calls: 'He was five foot three! In case it helps with the rhyme!',
    wait: 'He was five foot three. You might tell him that. In case it helps with the rhyme.',
    done: 'A dragon. He was frightened of geese. There\'s a goose in that song already, he\'d have had to walk past it.\n\nSay the bit about the gate again. No. That\'s enough. I\'ll keep my cows.',
    goals: [ask('barto', 'Ask Barto Ledder about the wording', 'Tam Skarn! Oh, a beautiful piece. We\'ve all been in tears. The door I\'d keep. The water I\'d change, nobody ever wept over water. What would she say to a dragon? And could it be a gate? And, my dear friend, between ourselves. Could he be taller?')], pay: { goods: { potion: 3, bark: 1 } },
  },
  three_and_three: {
    level: 24, name: 'Three, and Three', giver: 'agna', after: ['what_they_bought'], minLevel: 22,
    text: 'There\'s knocking from Number Nine. We sealed it eleven weeks ago, with Tam in it. Three, and three. That\'s "here".\n\nThere\'s old pipes on the Tips. Listen at four, and tell me what I\'m hearing.',
    calls: 'Count between them! It\'s what it does in between!',
    wait: 'Count between them. That\'s the thing to listen for. What it does in between.',
    done: 'Always the same gap? For an hour? Then it isn\'t a man. A man\'d stop and swear. It\'s the pump, gone on by itself.\n\nSo Nine\'s dry. So we can go in and get him. Give me a minute, I\'m going to shout at somebody.',
    goals: [use('speaking_pipe', 4, 'Pipes listened at', 'tips')], pay: { gear: ['wrists', 'neck'] },
  },
  held_door: {
    level: 24, name: 'The Same Door', giver: 'agna', ender: 'jonna', after: ['three_and_three', 'two_cows'], weight: 1.4, minLevel: 23,
    text: 'We\'re going in for him, four of us and a stretcher. If anything comes in behind us we\'ve nowhere to go.\n\nThe door swings. That\'s why he. Put your back against it till we\'ve come by.',
    calls: 'There\'ll be five of us! And you\'re not to let go to look!',
    wait: 'Both feet. Low. The way you\'d lean on somebody you were fond of.',
    done: '"He\'d still got his shoulder to it. We had to ask him to let go." That\'s how Agna put it.\n\nNineteen men have been in this kitchen today, one at a time. They all knew about the geese. He never told me they knew.',
    goals: [defend('ninth_door', [['pit_bats', 'pit_bats'], ['walking_spoil', 'pit_bats'], ['walking_spoil', 'walking_spoil'], ['pit_bats', 'walking_spoil', 'pit_bats']], 24, 'The door held till five came by', 'shaft_head')], pay: { gear: ['shoulders', 'chest', 'hands'] },
  },
  bell: {
    level: 24, name: 'If Found, Return to the Top', giver: 'greta', ender: 'perrock', after: ['not_in_the_song', 'whole_song'], minLevel: 22, weight: 0.9,
    text: 'Fifty-five years ago there was a boy on that step, six years old, a bell round his neck. "I\'ve come for the salt," he says. That was Perrock.\n\nIt\'s got writing inside. Take it to him?',
    calls: 'Don\'t ring it! I did, on Monday, and the cat\'s not come out since!',
    wait: 'Don\'t ring it. I did, on Monday. There was one great clap of thunder and the cat\'s not come out since.',
    done: '"If found, return to the top. He bites." I did bite. I was six.\n\nI say, my dad keeps weather, and they all fall about and give me a cup. I\'ve never told a lie in my life. I\'ve never found the way back up, either.',
    goals: [see('Take the bell to Perrock')], pay: { gear: ['neck', 'trinket'] },
  },
  bareheaded: {
    level: 25, name: 'Sixty Helmets', giver: 'rolf', after: ['held_door'], minLevel: 23,
    text: 'You put your helmet down to eat an onion, there\'s a gust, and you\'re a man with an onion. It\'s the marchwings.\n\n Fetch us six out of the Eyries? Tip them out slowly.',
    calls: 'If it hisses, that\'s the chick! If it doesn\'t, that\'s the mother!',
    wait: 'If it hisses, that\'s the chick. If it doesn\'t hiss, that\'s the mother, and she\'s behind you.',
    done: 'This one\'s Lorn\'s. This one\'s Big Lorn\'s. And there\'s an egg in this one. It\'s warm.\n\nI can\'t give it back like that, he\'ll put it on. It can go under my coat. You tell them it was a dented one.',
    goals: [use('helmet_nest', 6, 'Helmets tipped out, gently', 'eyries'), kill('fledgling', 6, 'Young marchwings seen off', 'eyries')], pay: { gear: ['head', 'back'] },
  },
  gust: {
    level: 25, name: 'Taken Up', giver: 'rolf', after: ['bareheaded', 'quorum'], hard: true, weight: 1.7,
    text: 'Grandmother Gust, up at the Eyries. She doesn\'t steal helmets. She steals helmets with men in.\n\nShe had me up in the spring. I landed on a hay cart. The next man mightn\'t have a hay cart.',
    calls: 'Watch for the shadow, and be next to it!',
    wait: 'If you do get picked up, have a look round. It\'s worth it. It\'s just the end that\'s bad.',
    done: 'The top wing feather. It\'s as long as a door. Do you know, I\'m sorry.\n\nBoth halls, from up there, looked like two bits of cheese somebody was fighting over. I\'ve told them. They want to know which was the bigger.',
    goals: [kill('grandmother_gust', 1, 'Grandmother Gust brought down', 'eyries')], pay: { gear: ['weapon', 'legs', 'wrists'], rarity: 'rare' },
  },
  canary: {
    level: 25, name: 'Nobody Went Back For It', giver: 'agna', after: ['held_door'], hard: true, group: 3, weight: 2,
    text: 'There\'s eleven weeks of rock down Nine with nobody to tip it. It\'s got impatient.\n\nAnd four years ago somebody took a canary down for the gas, and forgot it. It\'s bigger now. Take two people into the shaft.',
    calls: 'Go where the note is, not away! I\'ve told forty that! Thirty-nine ran!',
    wait: 'There\'s a tarpaulin. If you get it over its head it thinks it\'s night.',
    done: 'Forty down, forty up. I found the cage. It was behind the door, with the seed still in the dish. It had been that small.\n\nI\'ve put a new rule up. It\'s not about gas. It says, "Count everything."',
    goals: [kill('the_load', 1, 'The Load tipped', 'shaft_head', { inside: 'griffon_shaft' }), kill('canary', 1, 'The Canary covered', 'shaft_head', { inside: 'griffon_shaft' })], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
};
