import { ask, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Craghollow, where nobody is in the song: props, a door, a bell in a drawer. Levels 22 to 25. */
export const SKARN: Readonly<Record<string, TaleDraft>> = {
  not_in_the_song: {
    level: 22, name: 'It\'s Got No Tune', giver: 'agna', minLevel: 21,
    text: 'Skarn. It\'s the name of the place, and it\'s all of our names, so if you shout it you\'ll get forty people.\n\nYou\'ll have been given the song by now. There\'s a verse in it for a goose. We dug the iron for every blade in the thing and we\'ve not got a line. I\'m not complaining. A song\'s no use down a hole.\n\nProps are. Six have gone soft, under the Tips, and the burrowkin come through at night and take the good ones for their own ceilings. Set me six. You hit it till it rings. Then once more, for the next man. Then you stop.',
    wait: 'If it says "tock", it\'s not done. If it says nothing, walk backwards.',
    done: 'Rings. Rings. That one\'s sulking, but it\'ll do its job.\n\nThat\'s forty people home for their supper on Friday who might not have been. And they\'ll sit down and say, "What is it?" and somebody\'ll say, "Stew."\n\n"And the roof stayed up." You see? It\'s got no tune, has it.',
    goals: [use('pit_prop', 6, 'Props set', 'tips'), kill(['gallery_kin', 'gallery_fuse'], 7, 'Burrowkin sent home', 'tips')], pay: { gear: ['head', 'shoulders'] },
  },
  two_cows: {
    level: 23, name: 'Could It Be a Dragon', giver: 'jonna', after: ['not_in_the_song'], minLevel: 21, weight: 0.8,
    text: 'My husband was called Tam. He\'s eleven weeks down Number Nine. The water came in, and there\'s a door in there, and he got his back against it and held it while nineteen got past him. And then he\'d nobody to hold it for him.\n\nI\'ve got two cows saved. That\'s what a deed costs. I went down to the Bar, and they were very nice, and they cried, and they said that they\'d let me know about the wording.\n\nThey haven\'t. I don\'t like to go back. It\'s a long way for me to stand there. Would you ask that Barto what it\'s going to say?',
    wait: 'He was five foot three. You might tell him that. In case it helps with the rhyme.',
    done: 'A dragon.\n\nHe was five foot three. He was frightened of geese. There\'s a goose in that song already, isn\'t there, he\'d have had to walk past it.\n\nSay it to me again, the bit about the gate. No. No, that\'s enough.\n\nI\'ll keep my cows.',
    goals: [ask('barto', 'Ask Barto Ledder about the wording', 'Tam Skarn! Oh, a beautiful piece. We\'ve all been in tears. The door I\'d keep. The water I\'d change, nobody ever wept over water. What would she say to a dragon? And could it be a gate? And, my dear friend, between ourselves. Could he be taller?')], pay: { goods: { potion: 3, bark: 1 } },
  },
  three_and_three: {
    level: 23, name: 'Three, and Three', giver: 'agna', after: ['not_in_the_song'], minLevel: 22,
    text: 'I\'ll say this flat, because I\'ve not said it to anyone. There\'s knocking from Number Nine. We sealed Nine eleven weeks ago with one of ours in it. Three, and three. That\'s our knock. That\'s "here".\n\nI know what eleven weeks is. I\'m not a fool. But I\'ve been out to that pipe every night with a lamp, and I put my ear to it, and I come in again and I look at Jonna\'s window.\n\nThere\'s old pipes all over the Tips that go down to it. Go round five. Take your time at each. Then tell me what I\'m listening to. I\'ve got to have it from somebody who never met him.',
    wait: 'Count between them. That\'s the thing to listen for. What it does in between.',
    done: 'Always the same? At every pipe, the same gap? For an hour?\n\nThen it isn\'t a man. A man gets tired. A man\'d stop and swear.\n\nIt\'s the pump. It\'s got nobody at it, and it\'s gone on by itself, all this time, three strokes and three. So Nine\'s dry. It\'ll be dry as a cupboard.\n\nSo we can go in and get him. I\'d not let myself think as far as that. Give me a minute, I\'m going to shout at somebody.',
    goals: [use('speaking_pipe', 5, 'Pipes listened at', 'tips')], pay: { gear: ['wrists', 'neck'] },
  },
  held_door: {
    level: 24, name: 'The Same Door', giver: 'agna', ender: 'jonna', after: ['three_and_three', 'two_cows'], weight: 1.4, minLevel: 23,
    text: 'We\'re going in for him. Four of us, and a stretcher. It\'s not the water I\'m worried about, it\'s what\'s got into the top workings since. Bats, spoil that\'s got up. If it comes in behind us we\'ve nowhere to go but further in.\n\nThere\'s the door. It swings. It\'s always swung, that\'s why he. It wants somebody with his back against it, from the outside, till we\'ve come by. You\'ll know when it\'s all of us. There\'ll be five.\n\nI\'m asking you because you don\'t talk much. You\'re not to let go to look.',
    wait: 'Both feet. Low. The way you\'d lean on somebody you were fond of.',
    done: 'They had to ask him to let go. That\'s how Agna put it to me. She said, "He\'d still got his shoulder to it, and we had to ask him."\n\nHe\'s on the hill now. Boots on, facing the door. And there\'s been nineteen men in and out of this kitchen today, one at a time, with their caps in their hands, and they each told me something about him that I didn\'t know.\n\nThey all knew about the geese. He never told me that they knew.',
    goals: [defend('ninth_door', [['pit_bats', 'pit_bats'], ['walking_spoil', 'pit_bats'], ['walking_spoil', 'walking_spoil'], ['pit_bats', 'walking_spoil', 'pit_bats']], 24, 'The door held till five came by', 'shaft_head')], pay: { gear: ['shoulders', 'chest', 'hands'] },
  },
  bell: {
    level: 24, name: 'If Found, Return to the Top', giver: 'greta', ender: 'perrock', after: ['not_in_the_song', 'whole_song'], minLevel: 22, weight: 0.9,
    text: 'You\'ll know Perrock. I had the bringing up of him. Fifty-five years ago I opened that door there to put the cat out, and there\'s a boy of about six on the step with snow up to here and a bell round his neck, and he says to me, "I\'ve come for the salt." Like that. As if I\'d kept him waiting.\n\nI said what salt. He said, for up top. Well, he had an imagination, he always did. I gave him some soup, and I took the bell off him, and it\'s been in the drawer with the string.\n\nI turned that drawer out on Monday. It\'s got writing on the inside. It\'s too small for me. You take it to him. He\'ll make something of it, he\'s wonderful.',
    wait: 'Don\'t ring it. I did, on Monday. There was one great clap of thunder and the cat\'s not come out since.',
    done: 'That\'s it! That\'s my bell. "If found, return to the top. He bites."\n\nI did bite. I was six.\n\nThey laugh, you know. I get up and I say, my dad keeps weather, and my mam sees to it, and she\'s got a bad knee, and they all fall about and give me a cup. I\'ve got seven. I\'ve never told a lie in my life. I don\'t know how it\'s done. I just say it, and off they go.\n\nI got the salt, the first week. It\'s by the bed. I\'ve never been able to find the way back up.',
    goals: [see('Take the bell to Perrock')], pay: { gear: ['neck', 'trinket'] },
  },
  bareheaded: {
    level: 25, name: 'Sixty Helmets', giver: 'rolf', after: ['not_in_the_song'], minLevel: 23,
    text: 'You see this? That\'s my head. You\'re not supposed to be able to see it.\n\nIt\'s the marchwings. They like a thing that shines and holds water. You put your helmet down for as long as it takes to eat an onion, and there\'s a gust, and you\'re a man with an onion. Sixty they\'ve had. They put moss in them, and then they put an egg on the moss.\n\nWe can\'t go down without. Agna\'d have our ears. Would you fetch me back six? You\'ll find somebody at home in most of them, so tip it out slow. They can\'t fly yet, but they can hold a grudge.',
    wait: 'If it hisses, that\'s the chick. If it doesn\'t hiss, that\'s the mother, and she\'s behind you.',
    done: 'This one\'s Lorn\'s. This one\'s Big Lorn\'s. And this is, hang on. There\'s an egg in this one.\n\nIt\'s warm.\n\nWell, I can\'t give that back to him like that, can I? He\'ll put it on. No, leave it, I\'ll. It can go under my coat. Just till it\'s. Don\'t tell the others. You tell them it was a dented one.',
    goals: [use('helmet_nest', 6, 'Helmets tipped out, gently', 'eyries'), kill('fledgling', 6, 'Young marchwings seen off', 'eyries')], pay: { gear: ['head', 'back'] },
  },
  gust: {
    level: 25, name: 'Taken Up', giver: 'rolf', after: ['bareheaded'], hard: true, weight: 1.7,
    text: 'There\'s the old one. Grandmother Gust. She was here before the shaft was, and she\'s got a wing on her that takes the roof off the winding house. She doesn\'t steal helmets. She steals helmets with men in.\n\nShe had me up, in the spring. By the chinstrap. I\'d say that I was up there for a minute, and I could see the whole of the Highmarch, both halls, and the wall in the middle, and they looked about as big as two bits of cheese somebody was fighting over. And then the strap went.\n\nThere\'s hay carts, I\'ll say that for summer. But the next man mightn\'t have a hay cart. She drops on you. Watch for the shadow, and be next to it.',
    wait: 'If you do get picked up, have a look round. It\'s worth it. It\'s just the end that\'s bad.',
    done: 'So that\'s the top wing feather. It\'s as long as a door.\n\nDo you know, I\'m sorry. I\'ve stopped being able to sleep on my back since, but I\'m sorry. Nobody else is ever going to show me that.\n\nI\'ve told them all what it looks like. Two bits of cheese. They don\'t care for it. They want to know which was the bigger.',
    goals: [kill('grandmother_gust', 1, 'Grandmother Gust brought down', 'eyries')], pay: { gear: ['weapon', 'legs', 'wrists'], rarity: 'rare' },
  },
  canary: {
    level: 25, name: 'Nobody Went Back For It', giver: 'agna', after: ['held_door'], hard: true, group: 3, weight: 2,
    text: 'Nine\'s open. We went down on Monday to start the bottom road, and we came up again quicker. There\'s eleven weeks of rock down there with nobody to tip it, and it\'s got impatient. That\'s the one thing.\n\nThe other\'s a canary. Four years ago somebody took a chick down for the gas, and there was a rush at the end of the shift, and nobody went back for it. It was so big. It was yellow. It\'s still yellow.\n\nIt sings when there\'s gas. There\'s something wrong with that now. It\'s more that there\'s gas when it sings. Take two with you, and go where the note is, not away from it. I know. I\'ve told forty people that, and thirty-nine ran.',
    wait: 'There\'s a tarpaulin. If you get it over its head it thinks it\'s night.',
    done: 'Forty down, forty up. I\'ve written it on the slate and underlined it.\n\nI found the cage. It was behind the door, on the hook, with the seed still in the dish. It had been that small.\n\nI\'ve put a new rule up. It\'s not about gas. It says, "Count everything."',
    goals: [kill('the_load', 1, 'The Load tipped', 'shaft_head', { inside: 'griffon_shaft' }), kill('canary', 1, 'The Canary covered', 'shaft_head', { inside: 'griffon_shaft' })], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
};
