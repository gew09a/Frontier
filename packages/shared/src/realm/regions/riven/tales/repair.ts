import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Riven, and to whom. It mends it: there is a work order, and nine screws as long as a man. Where they
 * have been turned, nothing moves any more, and the ropes on that side have gone slack. Levels 49 and 50.
 */
export const REPAIR: Readonly<Record<string, TaleDraft>> = {
  hole_and_a_half: {
    level: 49, name: 'A Shilling for the Hole', giver: 'mab', after: ['let_it_bang'], minLevel: 47, weight: 1.3,
    text: 'They\'ve put a gate on a gap. I\'ll say that again, because I had to. There\'s a crack in the road, it\'s four foot wide, the horses step over it. And now there\'s a bar, and a hut, and a man, and he wants a shilling.\n\n"What for?" I said. "For the crossing." "It\'s a hole!" I said. He looked it up. It\'s a shilling and a half for a hole.\n\nAnd on Tuesday it had moved! It does, it gets about. It was twenty yards down the road, by itself. And there was him, with his bar across a bit of perfectly good road, and he still wanted it!\n\nPerrin\'s laughing at me. Get that bar off my road, would you?',
    wait: 'Don\'t pay. If you pay the once, they write it down as a road.',
    done: 'I went through there at a canter! We took it, all four wheels, and there was a lady from Dawnhold who screamed, and then she asked if there was another one.\n\nI think it\'s pleased. The hole. It was waiting for me at the bend this morning. I\'ve started lifting my hat to it.\n\nI\'ve told Perrin that I\'ve got a gap on my road that likes me. He\'s gone very quiet.',
    goals: [hold('gap_gate', 'The Gap Gate taken down')], pay: { gear: ['feet', 'wrists', 'back'] },
  },
  half_price_tents: {
    level: 49, name: 'Nineteen Tents', giver: 'ottilie', after: ['arrivals'], minLevel: 47, weight: 1.3,
    text: 'It blows over, it blows over, and I pick it up, and I sell it. That\'s the whole trade. And there\'s sixty soldiers gone and camped out there on the grass, in the four winds, with everything just standing about. Well! I\'ve had nineteen tents. I\'ve had a field kitchen.\n\nAnd I\'ve sold them back, I\'ve sold them back, at half price, very fair. Only on Monday one of them looked at the pole, and it had his name on.\n\nThey\'re coming to go through my stock. They don\'t mean the tents. There\'s things here off the other side, that people have mended, and sent. They call that "contraband". Get that camp shifted, love?',
    wait: 'If it\'s flapping it\'s mine. If it\'s flapping it\'s mine, love.',
    done: 'Gone, and all in the one night, and I never even had the shutters up! There\'s a tuba. There\'s a tuba come over, and I don\'t know what I\'m to do with it.\n\nI\'ve been through the shelves. It\'s all there. I\'d put the darned ones up at the top, behind the hats, where that soldier would\'ve had to ask me for the steps.\n\nI\'d have told him that they\'d blown away. I\'d have told him that they\'d blown away, and he\'d have believed me. He\'d nineteen tents\' worth of reason to.',
    goals: [hold('four_winds_camp', 'The Four Winds Camp blown away')], pay: { gear: ['head', 'legs', 'trinket'] },
  },
  ten_past_eleven: {
    level: 50, name: 'They Slept Through Three', giver: 'dunstan', after: ['night_bells'], minLevel: 47, weight: 1.4,
    text: 'You\'ll be woken at three. It\'s included. Only there\'s a beacon now, out on the rock, and they light it whenever the ground shakes, so that their people can put down their spanners. And it always shakes! So we\'ve been woken at ten. And at eleven. And at ten past eleven.\n\nNow this is what I don\'t care for. I went round with the bell this morning, at three, as you do. And nobody swore. I rang, and I rang. They\'d had enough of being woken up. They just lay there.\n\nYou know what we get up for. Somebody\'s got to be. I did it by myself, last night. The whole town. I got as far as the chapel, and I sat down. Put that beacon out?',
    wait: 'I\'m all right. I\'m only sitting down. Don\'t let me sit down.',
    done: 'It\'s dark. You could sleep in that. And they did, and I went round at three, and I rang the once, outside Hesper Loam\'s.\n\nWell! I\'ve written it down, I\'d never heard the second half before.\n\nThere were nineteen windows lit down our lane by five past, and everybody hanging out of them being rude. I stood there in the road. I\'m a sentimental man. I rang it again.',
    goals: [hold('tremor_beacon', 'The Tremor Beacon put out')], pay: { gear: ['neck', 'chest', 'ring'], goods: { half_loaf: 3 } },
  },
  bet_you_a_supper: {
    level: 50, name: 'Two Suppers', giver: 'linnet', after: ['arrivals'], minLevel: 47, weight: 1.3,
    text: 'Bet you a supper you can\'t tell me where the Shifting Tents are. No. They were there on Monday.\n\nThey put up sixty tents on a loose piece, and they went to sleep, and it walked. It does that every night! They get up, and they salute, and it\'s a different hill. They\'ve got a sentry who hasn\'t been relieved since Thursday. They can\'t find him.\n\nI had a week\'s suppers out of that. And then last night it came in past the wall. They woke up in our market. I don\'t know who was more surprised.\n\nAnd they had a look round. And the sergeant said, "Well, since we\'re here," and he\'s counted the houses. Go and strike their tents, would you?',
    wait: 'It\'ll have moved by the time you\'ve laced that boot. Watch the grass. It\'s the bit that isn\'t leaning.',
    done: 'You found it? Where? Never! That\'s two suppers, then. That\'s one I owe you, and one that I bet Anselm.\n\nIt went off by itself, the hill, with only the tent pegs on. It looked quite lonely.\n\nAnd the sentry\'s here. He\'d been stood on his rock the whole week, with his pike, going round and round us. He says that he\'s got rather fond of the place. He\'s seen it from every side.\n\nI\'ve bet him a supper that he stays.',
    goals: [hold('shifting_tents', 'The Shifting Tents struck')], pay: { gear: ['feet', 'shoulders', 'hands'] },
  },
  three_fridays: {
    level: 50, name: 'Three Fridays', giver: 'bryde', after: ['foreman'], minLevel: 47, weight: 1.4,
    text: 'There\'s a seam they\'ve opened, right down in the southeast. They came to me for hands. Thirty, they said, and paid on the day. I\'ve thirty on the books, and a mother to every one. So I signed.\n\nThat\'s three weeks. Pay\'s Friday. There\'ve been three Fridays.\n\nI went over there with the book. And the man at the top said, "They\'re working." I said, "Then I\'ll see them." He said, "You can hear them, can\'t you?" And you can\'t. It\'s the clear they\'re cutting. There\'s not a sound comes up.\n\nThey\'re on my books. They\'re not on his. You go down there, and you fetch me thirty.',
    wait: 'Count them. Don\'t let anybody tell you a number. Put your hand on each one, and count.',
    done: 'Thirty. I had my hand on every one of them. I\'ll do it again in a minute.\n\nThey couldn\'t hear me. I was shouting at them, and they looked at me ever so kindly. It\'s wearing off. Young Pell said "What?" just now, and I\'ve never been so pleased with a word.\n\nI\'ve crossed the Host out. I\'ve a line in the book for people we don\'t work for. There wasn\'t anybody on it. I\'d always said that you can\'t eat rope.\n\nFriday\'s still Friday. I\'m paying them for the three.',
    goals: [hold('seam_below', 'The Seam Below shut')], pay: { gear: ['waist', 'offhand', 'wrists'] },
  },
  other_side_of_it: {
    level: 50, name: 'Stop Where You Are', giver: 'tobit', after: ['three_oclock'], minLevel: 47, weight: 1.4,
    text: 'It\'s warm on my left. It never was. That\'ll be a fire, then.\n\nThe boy says it\'s a beacon, the last one they\'ve got. Right out at the end, past the Gate, where the road stops. It\'s big, he says. You\'d see it from the sea.\n\nYou\'d see it from over there.\n\nThey\'ve had cloud for twenty-six years. They come out at three, and they knock, and they go in again. And now one of them looks up, and there\'s a light. And you\'d think, wouldn\'t you, that somebody had put a light on for you. And you\'d walk to it.\n\nThere\'s nothing under it. Put it out. Put it out now, I\'ve got my hand on forty ropes and they\'re all of them listening.',
    wait: 'I\'m knocking. I\'ve been knocking since you started talking. Go on.',
    done: 'It\'s gone cold on that side. Good.\n\nOne did come. I felt him. He was on the green one, he\'d got hold of it, and he was coming along. And I knocked, and I kept on knocking. I didn\'t know what to knock for "stop". We\'ve never had one.\n\nAnd then it went slack, and I thought, that\'s him gone.\n\nAnd then he knocked. The once.\n\nI\'m going to teach them that. One\'s for "stop where you are". I\'ll do it tonight. I\'ll do it till they\'ve got it.',
    goals: [hold('last_beacon', 'The Last Beacon put out')], pay: { gear: ['neck', 'ring', 'back'] },
  },
  out_of_true: {
    level: 50, name: 'Out of True', giver: 'hod', after: ['arrivals'], minLevel: 47, weight: 1.8, hard: true,
    text: 'They\'ve a string. Lead on the end.\n\nThey hold it up by your wall. "Out of true," they say. Then they pull it down.\n\nNineteen walls. Nothing wrong with them. They lean. Ground leans. You\'d lean.\n\nThere\'s a fort, southeast. Plumbline. Built it dead straight. It\'s the only thing here that is, and it\'s cracked top to bottom. They\'ve had to put props in. I\'ve not said anything.\n\nThey\'ve been at my mother\'s house. It\'s stood out of true for ninety years. Go and have a word.',
    wait: 'Lean a bit. When you\'re in there. It\'ll go better.',
    done: 'Went over and had a look. Fort\'s coming down by itself. Didn\'t need much telling.\n\nGood stone, though. They\'d squared it. Shame. Takes the character out.\n\nI\'ve put the nineteen back. One on two, two on one. A bit to the left. They look right.\n\nI kept the string. It\'s a good string. I\'ve got a bean up it.',
    goals: [hold('fort_plumbline', 'Fort Plumbline taken')], pay: { gear: ['weapon', 'shoulders', 'chest'], rarity: 'rare' },
  },
  very_long_screws: {
    level: 50, name: 'The Right Shape for Being Half', giver: 'berengaria', after: ['ten_past_eleven', 'out_of_true'], minLevel: 47, weight: 2.6, hard: true, group: 3,
    text: 'Take this end. No, properly.\n\nThey\'ve come to mend us. There\'s a work order. "Damage, split. Remedy, to be closed." They\'ve screws as long as a man, and they\'ve turned nine of them, up at the Splint. And you can stand on the grass there, and it doesn\'t move! People go up on a Sunday and take a rug.\n\nAnd I\'ve eleven lines gone slack on that side. I felt them go. It\'s like when somebody stops in the middle of a word.\n\nYou can\'t screw down half of a thing. You only make it into the right shape for being half.\n\nThere\'s a great burnt fellow up there who turns them. Take three or four with you, and turn them back.',
    wait: 'To the left. They\'re ordinary screws. I asked.',
    done: 'Did you feel that? I had my cup on the wall, and it walked off the edge.\n\nIt\'s moving. Oh, it\'s a horrible feeling, isn\'t it? I\'d missed it.\n\nAnd I had my hands on the eleven, and there was nothing, and nothing. And I thought, that\'s it, they\'ve gone in, they\'ve given us up. And then the washing line went tight, and it had me clean over the bench!\n\nThere\'s no harm done. I\'ve a bruise the shape of a cleat. I\'ve been showing it to everybody.',
    goals: [hold('splint', 'The Splint undone')], pay: { gear: ['weapon', 'chest', 'neck'], rarity: 'epic', ilvl: 52 },
  },
};
