import { collect, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Candlecross, not one chink, and who it is that knocks so low on the door. Levels 36 to 40. */
export const SHUTTERS: Readonly<Record<string, TaleDraft>> = {
  chinks: {
    level: 36, name: 'Not One Chink', giver: 'hesper', after: ['to_candlecross'],
    text: 'One rule. Light gets out, and what\'s outside comes up to it, and then you\'ve all night to hear it breathing on the glass. So the shutters are shut, and the gaps are stuffed, and there\'s a man who goes round and looks. There was a man.\n\nIn here I can answer for it. It\'s the High Numbers, out east beyond the wall. They\'ve got slack. Go round on the outside, and where you see light, stuff it. Here\'s wax. Six at least. And if there\'s somebody standing there already, go round behind him. Don\'t push in front.',
    wait: 'Press it with your thumb till it\'s warm. If you can still see your thumb, more wax.',
    done: 'I went up on the wall. Not a thing out there. Black as a boot, all the way to the trees, and I thought, that\'s right, that\'s how it should be.\n\nAnd they\'d moved off, had they? How did they go? Slowly. They would. And they look round. My mother used to tell us it was only the way they had their hats on.',
    goals: [use('chink', 6, 'Chinks stuffed with wax', 'high_numbers')], pay: { gear: ['chest', 'head'] },
  },
  knock: {
    level: 36, name: 'Low Down on the Door', giver: 'cress', after: ['to_candlecross'],
    text: 'Cress Abel, Number Forty. Something knocks at my door. Every evening, at third candle, and not up here where you\'d knock. Down there. I used to have a mat.\n\nMy mother never answered it, nor hers. It isn\'t only us, it\'s every door in the town, the paint\'s off them all at the one height. What people do is, they talk louder till it stops. But there\'s been nobody at Forty since the autumn, only me. So I hear it. And do you know, it\'s ever so patient.\n\nThey\'ve something in their hands. Go out where they go, and find out what.',
    wait: 'Three, and a stop, and three. It never tries the handle.',
    done: 'Bowls. Little wooden bowls. They were holding them out?\n\nNinety years we\'ve been shouting so as not to hear somebody ask for something. And this has never had a thing in it, look, it\'s gone right across with the dry. And they\'ve kept it so clean.\n\nWhat do you put in it?',
    goals: [collect('knocker', 6, 'What they had in their hands', 'high_numbers', 0.55)], pay: { gear: ['wrists', 'ring'] },
  },
  never_crowed: {
    level: 36, name: 'The Eleventh of His Line', giver: 'ferris', after: ['to_candlecross'], weight: 0.9,
    text: 'Ferris Loam, Nineteen. And that\'s Hector. There\'s always been a cock at Nineteen, it\'s in the deeds. He\'s the eleventh, and not one of them has ever crowed. What at? He doesn\'t know what it is he\'s missing. But he\'ll get up on the rail some nights, and he breathes in, and you think, here we go. And then he looks about him as if he\'d gone upstairs for something and forgotten what.\n\nHis hens are out. Somebody left the run open. It was me. They\'re in the High Numbers, going round and round people\'s houses, and he\'s off his corn. Would you? There\'s five.',
    wait: 'They answer to Hen. All of them.',
    done: 'Count them, Hector. Go on. He can\'t count, but I like him to feel it\'s his.\n\nHe did it again last night, the breath. He held it so long that I came down in my shirt. My father used to wait for it, and his did. You don\'t like to go to bed, you see. In case.',
    goals: [use('pale_hen', 5, 'Hens brought home to Nineteen', 'high_numbers')], pay: { gear: ['trinket', 'back'] },
  },
  sunk_lamps: {
    level: 38, name: 'With a Ribbon On', giver: 'isbel', after: ['chinks'], minLevel: 37,
    text: 'Ketch, Sixty. You\'ll have been told that\'s stars. In the water. You\'ll have been told it by somebody who\'s never fished.\n\nThey\'re on the bottom, and they don\'t move. I got one up in the net last week. It was a lamp. It\'s been down there since before my mother was born, and it was lit, and it wasn\'t even wet inside. I put it back. I\'d the feeling I\'d walked in on something.\n\nI\'d like to know, though. There\'s a few in the shallows, on this side. Would you bring up five? And look at the bases.',
    wait: 'Lift slowly. They\'ve been asleep.',
    done: 'Four, eleven, twelve, twenty-nine, thirty-three. So there\'s forty, I\'d say, the first forty that were ever made. And there\'s a ribbon on each. That\'s silk, that was.\n\nSomebody rowed out here at night and let them down over the side. One at a time. You\'d not tie a ribbon on a thing you were throwing away.\n\nI\'ll put them back. I\'ll tie the bow again on that one.',
    goals: [use('sunk_lamp', 5, 'Lamps brought up', 'blackwater')], pay: { gear: ['neck', 'hands'] },
  },
  what_colour: {
    level: 39, name: 'Don\'t Tell Me What I Want to Hear', giver: 'ure', after: ['chinks'], minLevel: 37,
    text: 'Ure, Eleven. I\'m ninety-six and I\'ve seen the sky. I was four. I was sat on a wall. Nobody believes it, and that\'s all right, they don\'t believe in my hip either. They\'ll say to me, what colour was it, Gran? And I tell them, and I can hear them look at each other.\n\nNow, there\'s a pool in the north, past Dimhollow. My brother used to say that it never got the news. You look in, and it\'s still got it in there, the wrong way up. I can\'t do that hill any more. You go. And don\'t you tell me what I want to hear! I\'ve had ninety years of people being nice. You tell me what\'s there.',
    wait: 'Get right down and put your face to it. If all you see is your face, wait till you\'ve stopped minding it.',
    done: 'Say it again.\n\nBlue. I told them. I told them it was blue! And was there a white bit? A sort of a. That moved? There was. Oh, there was a white bit. I\'d forgotten that.\n\nI\'d begun to think, you know. When there\'s only you. I\'d begun to think that I was a silly little girl who\'d seen a plate.',
    goals: [{ t: 'explore', area: 'still_pool', r: 24, label: 'Looked into the Still Pool' }], pay: { gear: ['head', 'ring'] },
  },
  fourth_candle: {
    level: 38, name: 'What You Put in It', giver: 'cress', after: ['knock', 'tell_her'],
    text: 'So that\'s what goes in it. A light, in the window, not for us. And we shut the window, and they thought there must be some mistake, and they\'ve come round every evening since to see if it\'s been put right.\n\nI\'d like to put it right. I\'ve been saving ends, I\'ve a whole tin. But they\'ve been told no for so long that they come at you now, you can\'t get near the bowl. You\'d have to hold on to one until it stops. And then put the end in, and light it, and mind you let go.\n\nDo six. I\'ll do the one who comes here.',
    wait: 'Light it first, then let go. I don\'t want them thinking it\'s a trick.',
    done: 'It was third candle, and I\'d my hand on the latch before it had finished knocking. I\'d a bun, as well as the end, I didn\'t know what one did.\n\nIt looked at the bun. Then it looked past me, down the whole of the hall, as if it was reading it. And it took the light in both hands, and made me a bow, and it went and did the next door.\n\nIt didn\'t say anything about the ninety years. I\'d have said something.',
    goals: [useOn('Lit Candle End', 'Putting it in the bowl', 'weak', 'knocker', 6, 'Bowls with something in', 'high_numbers')], pay: { gear: ['shoulders', 'waist'] },
  },
  landlord: {
    level: 40, name: 'Has Been Very Patient', giver: 'cress', after: ['fourth_candle'], hard: true, group: 2, weight: 1.8, minLevel: 38,
    text: 'They\'ve stopped coming. After I\'d got the cushion. There was one, last night, and it knocked, and it put down its bowl and pushed it at me with its foot, and pointed up the hill. And then it ran.\n\nThere\'s a big one. I think that he\'s who they bring it to, and I think he\'s done his sums. He\'s up by the Still Pool, and he\'s not waiting to be asked in any more. He\'s begun to take it off people directly.\n\nHe rings the ground, and he pulls you in. I don\'t say that he isn\'t owed. But you can\'t be owed Mrs Pettifer.',
    wait: 'Take him the bowl back. After, I mean. When he can hold it.',
    done: 'He sat down? Just like that, in the road, with his knees up. And you put a light in, and he held it, and he got smaller.\n\nHe\'ll have been that size to begin with. It\'s only waiting that does it. I had an aunt who waited.\n\nThey\'re back. All of them, third candle, on the dot. I\'ve had to buy a second tin.',
    goals: [kill('landlord_north', 1, 'The Landlord of the North sat down', 'still_pool')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
};
