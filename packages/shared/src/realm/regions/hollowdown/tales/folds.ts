import { by, collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Up on the grass: who takes sheep, who keeps them, and ten stones called the Nine Aunts. Levels 8 to 12. */
export const FOLDS: Readonly<Record<string, TaleDraft>> = {
  to_the_fold: {
    level: 8, name: 'Up to High Fold', giver: 'maud', ender: 'noakes', after: ['headcount'], weight: 0.4,
    text: 'Gaffer Noakes has kept the High Fold for fifty years. He counts in the old way, yan, tan, tethera, and he\'s never been one out. At midsummer he sent me his number, and it was a word I had to look up.\n\nIt means "some".\n\nGo up and see him. Take him this tobacco. If he\'s started talking to the fence, sit with him a bit.',
    wait: 'West along the road until it runs out of hedge. Keep to the road, the grass has teeth in it.',
    done: 'From Maud? She\'ll be wanting a number. I\'ll give her one when there\'s one to give.\n\nSit. That\'s Rosamund\'s chair, but she\'s out whistling. She does it every evening. There\'s nothing left to come, but she does it.',
    goals: [see('Speak with Gaffer Noakes')],
  },
  yan_tan: {
    level: 9, name: 'Yan, Tan, Tethera', giver: 'noakes', after: ['to_the_fold'],
    text: 'They\'re not all dead, you know. A sheep that\'s lost doesn\'t go anywhere. She stands on the last bit of grass she understood, and she waits for it to make sense again.\n\nThere\'s a good few about on the Sheepwalks. You don\'t drive them. Get in front, talk quietly, and turn her head for home. She knows the rest. Eight would do me. Eight\'s methera twice.',
    wait: 'What you say to them doesn\'t matter. I generally tell them about my wife.',
    done: 'Yan. Tan. Tethera. Methera. And again.\n\nThey came in one behind the other, very cross, as if it was me who\'d been away. I\'d a job counting, for some reason. Dust.',
    goals: [use('stray_ewe', 8, 'Ewes turned home', 'sheepwalks')], pay: { gear: ['back', 'head'] },
  },
  dogs_wont: {
    level: 9, name: 'What Dogs Won\'t Do', giver: 'rosamund', after: ['to_the_fold'],
    text: 'Fly, Moss, Nell and Captain. I\'m only telling you so somebody else has heard it.\n\nThey weren\'t killed over a sheep. There was a dead sheep right there, and it hadn\'t been touched. The wolves went for the dogs, one each night, the best one first. That\'s thinking. Thin them out for me. I want them to have something else to think about.',
    wait: 'They\'ll come round the side of you. The one you\'re looking at is only there to be looked at.',
    done: 'I heard it from the gate. I kept wanting to call you in.\n\nThere\'s one you won\'t have seen, or you\'d have said. White in the face. The others look at her before they do anything. I watched her watch me bury Captain.',
    goals: [kill('down_wolf', 9, 'Down wolves slain', 'sheepwalks')], pay: { gear: ['legs', 'wrists'] },
  },
  grey_nan: {
    level: 10, name: 'Grey Nan', giver: 'rosamund', after: ['dogs_wont'], hard: true, weight: 1.6,
    text: 'Grey Nan, my father calls her. She\'s outlived three bounties and one lord. She won\'t come to a trap and she won\'t come to a shot. But she\'s old, and there are mornings she can\'t keep up, and then she eats what\'s been left.\n\nLay mutton out for her, on the flat stones, in three places. Then go where the bones are and wait. She\'ll leap from further off than you\'d think, and at the end she\'ll call her daughters. I\'d have done the same.',
    wait: 'Three stones, so it looks like plenty. One stone looks like me.',
    done: 'She\'s smaller than I thought. They always are, when they\'ve stopped.\n\nI was going to nail her to the barn. I think I\'ll put her up by Captain instead. She earned a hill. Don\'t tell my father, he\'ll say I\'ve gone soft, and then he\'ll come and help me dig.',
    goals: [[use('mutton', 3, 'Mutton laid out', 'sheepwalks')], [kill('grey_nan', 1, 'Grey Nan slain', 'sheepwalks')]], pay: { gear: ['weapon', 'trinket'], rarity: 'rare' },
  },
  man_with_tape: {
    level: 8, name: 'The Man With the Tape', giver: 'rosamund', ender: 'frye', after: ['to_the_fold'], weight: 0.4,
    text: 'There\'s a scholar camped out by the White Ewe. He came up here in good shoes and asked my father who cut her, and my father told him the weather, and he wrote it down.\n\nNobody\'s seen him since Sunday. He pays for his milk, so I\'d like to know he\'s not dead. West, till you smell the sea. If he\'s talking to himself that\'s nothing, he does that.',
    wait: 'If he offers you a biscuit, it\'s from Dawnhold, and it\'s from last year.',
    done: 'Sunday? I have been here since Sunday? How very good of her. Is she the one with the whistle?\n\nI am quite well. I\'ve been measuring. Do sit down, only not there, that is where the hill was yesterday.',
    goals: [see('Look in on Lucian Frye')],
  },
  chalk_ewe: {
    level: 9, name: 'The Ewe on the Hill', giver: 'frye', after: ['man_with_tape'],
    text: 'You have seen her from the road, I suppose. A ewe, ninety paces from nose to tail, cut in the turf before anybody here could write. The village scours her every seven years. I asked who began it, and they changed the subject to weather.\n\nMy predecessor measured her in the year of the comet. I should like the same three points again. Stand on the nose, the heart and the tail, look down at the river from each, and tell me what you can see.',
    wait: 'Nose, heart, tail. Do not walk across the eye. I can\'t defend that scientifically.',
    done: 'From the nose you cannot see the river? He could. He is quite clear. "The Wend very fine from the nose."\n\nThen either the hill has grown, or she has turned her head. I shall write that the hill has grown.',
    goals: [
      { t: 'explore', area: 'white_ewe', at: by('white_ewe', 'e', 45), r: 18, label: 'The nose' }, { t: 'explore', area: 'white_ewe', r: 18, label: 'The heart' }, { t: 'explore', area: 'white_ewe', at: by('white_ewe', 'w', 45), r: 18, label: 'The tail' },
    ], pay: { gear: 'head' }, weight: 0.9,
  },
  nine_aunts: {
    level: 10, name: 'The Nine Aunts', giver: 'frye', after: ['chalk_ewe'],
    text: 'Northeast of here, and it is a good step, are nine stones. Aunt Bet, Aunt Sorrow, Aunt Nine-Times, and so on. They are said to be sisters who stood too long gossiping. It\'s always gossiping, have you noticed? Never a stone for a man who wouldn\'t stop explaining.\n\nThere are marks cut in them. Bring me rubbings from six. Harpies have moved in, which is not in my notes, because the notes stop the day he went up there.',
    wait: 'Lay the paper flat and rub sideways. Look up now and then.',
    done: 'Good clean work, thank you. Bet, Sorrow, Long Meg, this is the one they call Quiet, and here. Well, that\'s odd.\n\nThis stone has no marks at all. It\'s warm on the paper. How many did you say were standing there? No. No, count them for me again.',
    goals: [use('aunt_stone', 6, 'Rubbings taken', 'nine_aunts')], pay: { gear: ['shoulders', 'ring'] },
  },
  lambs: {
    level: 10, name: 'Taken Up', giver: 'noakes', after: ['yan_tan'],
    text: 'A wolf takes from the edge. A thief takes at night. What does a man do about something that takes from the top?\n\nThey\'ve nests up by the Aunts. My lambs are in them, and they\'re not all eaten. They like them to keep. I can hear them from the yard when the wind\'s off the sea, and I\'ve taken to sleeping on the other side of the longhouse. Empty five of those nests for me.',
    wait: 'Put your hand in slowly. If it\'s wool, pull. If it isn\'t, don\'t.',
    done: 'Three walking, and one I\'ll have to carry about in my coat till spring. That\'s all right. I\'ve got a big coat.\n\nHere. We had this on the wall for if things got bad. I don\'t know what we thought that would look like.',
    goals: [use('harpy_nest', 5, 'Nests emptied', 'nine_aunts'), kill(['harpy', 'harpy_scold'], 6, 'Harpies slain', 'nine_aunts')], pay: { gear: ['chest', 'feet'] },
  },
  tenth: {
    level: 11, name: 'Ten of Nine', giver: 'frye', after: ['nine_aunts'], hard: true, weight: 1.6,
    text: 'I went up last night with a lantern. Nine stones, nine names, and a tenth with no name, standing a little closer to the path than the rest. I said good evening to it. I don\'t know why. One does.\n\nIt had its eyes shut. That is the only thing I can tell you for certain, and the reason I can tell you is that it then opened them.\n\nShe cries out when she\'s hurt. Stop her, if you\'ve the means. And there\'ll be others coming. She has a large family.',
    wait: 'The one without lichen. I should have seen it. Two hundred years of rain, and no lichen.',
    done: 'Nine. I counted them from the wall with a glass, three times.\n\nMy predecessor\'s last page says "Tonight I shall introduce myself." I found his spectacles in the grass. I have written him down as a colleague.',
    goals: [kill('eldest_aunt', 1, 'The Eldest Aunt slain', 'nine_aunts')], pay: { gear: ['shoulders', 'trinket'], rarity: 'rare' },
  },
  better_shepherd: {
    level: 11, name: 'A Better Shepherd', giver: 'noakes', after: ['lambs'],
    text: 'I\'ll tell you something I haven\'t told my daughter. I know where two hundred of ours are. They\'re on Wether Tor. An ogre\'s got them.\n\nHe\'s not eating them. He\'s keeping them. I lay up in the bracken half a day and watched him trim a hoof. The bellwethers wear our bells, and the rest follow the bells. Bring me six of those, and the flock will follow you down, whatever they think of it.',
    wait: 'Stroke him under the jaw and he\'ll let you have it. The sheep, I mean.',
    done: 'That\'s Abel\'s bell, and that\'s the one with the crack. He\'s polished them.\n\nEighty came down behind you, fat as bishops, not a rotten foot among them. I\'ve been at this for fifty years. I don\'t know what to say about that.',
    goals: [use('sheep_bell', 6, 'Bells brought back', 'wether_tor')], pay: { gear: ['legs', 'hands'] },
  },
  buttons: {
    level: 11, name: 'Sewn On Neatly', giver: 'rosamund', after: ['better_shepherd'],
    text: 'Father thinks I don\'t know about the ogre. I\'ve known since May. I sell in Dawnhold, and somebody\'s been selling there too, big grey fleeces, clean as snow, and the man who carries them won\'t say who shears.\n\nThey\'re doing business. I want to know how much business. The ogres up there carry tally cords, with knots in, same as ours used to. Four of them would tell me.',
    wait: 'On the belt, left side. They\'re left-handed, it\'s worth knowing before you duck.',
    done: 'One knot a fleece, a big one for a hundred. That\'s eleven hundred, and here\'s a different cord, short, with black wool in it.\n\nThat\'s lambs lost. He\'s kept a cord for them. We only ever wrote it off as weather.',
    goals: [collect('tor_ogre', 4, 'Tally cords', 'wether_tor', 0.6)], pay: { gear: 'wrists', goods: { pasty: 3, bark: 1 } }, minLevel: 10,
  },
  grumbald: {
    level: 12, name: 'Shepherd of the Tor', giver: 'noakes', after: ['better_shepherd'], hard: true, group: 2, weight: 1.8,
    text: 'I went up to talk to him. One shepherd to another. I took a cheese.\n\nHe\'d heard about the bells by then. He was going round the empty fold touching the hurdles. Then he saw me, and I left the cheese.\n\nHe\'ll come down for them, and he\'ll come through the village to do it, and he won\'t mean any harm by it. He throws stones like I\'d throw a crust. Take somebody with you. I\'d ask you to be quick with him. I\'d ask that for any of mine.',
    wait: 'He\'s called Grumbald. He told me. It was the first thing he said.',
    done: 'Is it done? Did he say anything?\n\nThey\'ve been stood at the top wall all evening, looking at the tor. I called them in. They know my voice, I\'ve had some of them from the bottle. They looked round, very polite, and then they looked back at the hill.',
    goals: [kill('grumbald', 1, 'Grumbald slain', 'wether_tor')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  look_from_tor: {
    level: 11, name: 'All of It at Once', giver: 'frye', after: ['chalk_ewe'],
    text: 'I need a map, and I have a bad stomach for heights. From the top of Wether Tor one is supposed to see the whole of the Wend, from the mills down to the fen. Would you go up and draw it? A line will do. I can put in the trees.\n\nOnly be exact about the river. I have four maps here from four different centuries, and it is in a different place on each of them, and always a little nearer the abbey.',
    wait: 'To the very top, please. My predecessor drew it from halfway up and put in a lake that was a cloud.',
    done: 'You\'ve drawn it with an arm. Out to the side, over the fields and in at the abbey door. Well, one\'s hand does slip at that height.\n\nIt isn\'t a slip. Four hundred years it\'s been leaning that way, a yard at a time, and two winters ago it reached. What on earth did they have in there that it wanted back?',
    goals: [explore('wether_tor', 'The top of Wether Tor', { at: by('wether_tor', { want: 'high' }), r: 26 })], pay: { gear: 'trinket' }, weight: 0.8, minLevel: 10,
  },
};
