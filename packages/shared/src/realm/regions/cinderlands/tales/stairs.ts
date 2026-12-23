import { ask, by, collect, defend, escort, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The road that sinks, and Slagholm: everything the good years have brought, which is all true, and then one drops a stone. Levels 42 to 44. */
export const STAIRS: Readonly<Record<string, TaleDraft>> = {
  stakes: {
    level: 42, name: 'The Road Under the Road', giver: 'crumb',
    text: 'I fill it, it sinks. I fill it, it sinks. First year I thought it was the frost, second year I thought it was the carts, and then I thought it was me, I thought I was getting taller.\n\nI wrote to the Works. They sent a man, he had a look at it, he went away, and he\'s got a very good job now. So I\'m staking it. Every place that\'s gone down since the new moon gets a stake with a rag on. Seven of them. And there\'s hounds. They come and lie in the dips, it\'s warmer in there, or it used to be.',
    wait: 'Red rags. If the stake goes in and keeps on going, let go of it.',
    done: 'It isn\'t just any old where, is it? Come up on the cart, you can see it from the cart. All your rags in a row. You could lay a ruler on that. It starts at the Foundry and it goes off south-west, and it\'s going straight for Cinderwell.\n\nI\'m a road man, I know what makes a road go down in a line. That\'s when there\'s another road under it, and it\'s empty.',
    goals: [use('sunk_place', 7, 'Sunken places staked', 'clinker_halt'), kill('cinder_hound', 6, 'Hounds turned out', 'clinker_halt')], pay: { gear: ['feet', 'head'] },
  },
  message: {
    level: 42, name: 'Mind the Step', giver: 'crumb', ender: 'sund', after: ['to_slagholm'], weight: 0.4,
    text: 'It\'s the Provost you want. He\'s easy to find, he\'s always at the top of something. You\'ll never have seen anything like it up there. Four hundred years they never dared to put on a second floor, and now they\'ve gone mad for them. There\'s a family in Kiln Row built a stair with nothing at the top. They go up it of an evening and stand.\n\nYou tell him about the ropes and the ricks. And then he\'ll show you round, and I\'ll tell you now, he won\'t tell you one word of a lie. I\'d live there myself. It\'s only that I\'ve seen it from underneath.',
    wait: 'Follow the noise. It\'s people going up and down.',
    done: 'From Cinderwell? Then there\'s a twelfth letter? No? She sent a person! Good heavens, now it\'s serious.\n\nMy friend, I\'ve nothing whatever against the ground. I was born on it. But before you tell me that it\'s all a great pity, I would like you to go for a little walk, and look at what we got for it.',
    goals: [see('Speak with Provost Sund')],
  },
  eleven_years: {
    level: 42, name: 'Not a Roof, Not a Cough', giver: 'sund', after: ['message'], weight: 0.7,
    text: 'Eleven years ago I said good morning in this town through a wet cloth. We all did. One knew people by their eyebrows.\n\nGo and talk to three of them. Gideon Stair, by the fountain. Mistress Glim, at the chapel, she will have time for you, and that\'s rather my point. And Hubert Latch, at the inn. Ask them what is different. And then come back and tell me, to my face, that we ought to have left her as she was. I shan\'t be offended. I\'d simply like to hear how you put it.',
    wait: 'Take your time. We\'ve plenty of it now.',
    done: 'Well? No. I can\'t either.\n\nThe last time she fell, I sat in this chair with a list. Three hundred and twelve, and I read them out, from the steps, it took most of the morning. My boy was a drummer, he was on the wall at Bastion. I\'d got to the letter L before I\'d thought.\n\nWhen Quarrel came to me and said that he could stop it, I didn\'t ask him how. I\'ve told everyone since that I did.',
    goals: [
      ask('gideon', 'Ask Gideon Stair', 'Different? I broke my leg. On a stair! First man in the history of Slagholm. You couldn\'t have done it before, there weren\'t any. My old dad never got higher than a ladder in his life, and that was only ever once a year, and for work.'),
      ask('verity', 'Ask Verity Glim', 'The last year I made four hundred and six. Jugs, mostly, it was a year for jugs. This year I\'ve done nineteen, and eighteen of those were just old. I\'ve taken up knitting. I\'m terrible at it. You wouldn\'t believe how nice it is to have the time to be terrible at something.'),
      ask('hubert', 'Ask Hubert Latch', 'Hear that? Upstairs? No, you don\'t, do you. That\'s the children\'s room. My brother coughed in there till he was six. Till he was six, I mean. I put the beds back in, the third year. I\'d been using it for turnips.'),
    ], pay: { gear: ['ring', 'neck'] },
  },
  sulphur: {
    level: 42, name: 'Seven Bright Ones', giver: 'rhoda',
    text: 'You\'re the one from the south. Good. I haven\'t time for the argument, but I\'ve time for somebody with a scraper.\n\nGlass wants sulphur. The sulphur is at the Yellow Vents, twenty minutes from here, and my scrapers won\'t go because of the moths. Seven blooms, bright ones, not merely yellow. Clear out six of the oozes, they lie in the beds. Breathe through your nose. If it stops smelling, leave, that isn\'t it getting better. Thirty-five minutes, there and back. I\'ll put you down for forty.',
    wait: 'Bright. If you have to ask yourself, it isn\'t.',
    done: 'Thirty-eight. Good colour. Clean edges. You\'re wasted on whatever it is that you do.\n\nThat\'s a week of glass. A week of glass pays the harbour, the harbour brings barley, the barley goes to every town in this country that can\'t grow its own any more, and my father worked all that out on the back of a plate. Nobody down there has gone hungry since. I\'d like somebody to put that in a letter.',
    goals: [use('sulphur_bloom', 7, 'Sulphur blooms scraped', 'yellow_vents'), kill('vent_ooze', 6, 'Vent oozes cleared out', 'yellow_vents')], pay: { gear: ['hands', 'back'] },
  },
  drop_stone: {
    level: 43, name: 'Drop a Stone, and Count', giver: 'rhoda', after: ['sulphur', 'stakes'],
    text: 'Hodder\'s road. Yes, I\'ve got his letters. I\'ve eleven of them, they\'ve drawings.\n\nI\'m going to prove him wrong, and then I\'m going to buy him a drink. She\'s fed from below, she runs out at the gate, it balances. In, out. So the ground\'s where it\'s always been. There are holes at the Vents that go straight down into her. Drop a stone in five of them and count until you hear it land. It ought to be about two. It was two when I was a girl, we used to do it for luck.',
    wait: 'Evenly. Say "one barrel, two barrel", that\'s how we did it.',
    done: 'Twelve? You counted slowly. You didn\'t count slowly. And what\'s this, you\'ve drawn a stone, with a question mark.\n\nIt didn\'t land.\n\nThen it isn\'t in and out. It\'s out. He told me that it balanced. I asked him, and he said, "to a barrel", and I wrote it on the wall, there, it\'s what I check everything else against.\n\nI\'ll need to do all of this again from the beginning. Shut the door. No, from the other side.',
    goals: [use('vent_hole', 5, 'Stones dropped', 'yellow_vents')], pay: { gear: ['wrists', 'waist'] },
  },
  first_gate: {
    level: 42, name: 'What He Tried First', giver: 'ragna', after: ['old_iron'],
    text: 'I\'ve cracked it. That hinge. It came from the Black Forge, down past the pumice. That\'s where they cast the first one, before they\'d thought of glass. My uncle was on the bellows. They hung an iron gate in her side, as big as a church, it held for an afternoon, and then she drank it.\n\nWhat gets me is which way it\'s hung. You hang a door to swing the way you want it to go when you\'re not looking. And this one doesn\'t swing shut, it swings open. Get me some pages of their reckonings, if there\'s any left. Five. I can\'t do sums, but I can read a drawing.',
    wait: 'Black books. They weren\'t black when he bought them.',
    done: 'There, look, that\'s him, Quarrel, that\'s a lovely clean line. It is a tap. They never meant to stop her up. It\'s a tap in a barrel, and it\'s propped open with a stick.\n\nWhat\'s it say, there at the bottom? "To be shut as soon as the people are off the river." What people? What river? He\'s underlined it.\n\nThis paper\'s ten years old. How long\'s it take to walk off a river?',
    goals: [use('iron_ledger', 5, 'Pages with drawings', 'black_forge')], pay: { gear: ['offhand', 'legs'] },
  },
  listen: {
    level: 44, name: 'Stamp', giver: 'rhoda', after: ['drop_stone'],
    text: 'Three floors under where I ought to be, in one week. I\'ve stopped sleeping, it\'s very efficient.\n\nEast of here is the Looking-Glass. It\'s one sheet, a mile of it, and it lies on the roof of whatever is down there. I want you to go out on it and stamp. Three places, the near edge, the stones in the middle, and the far side. Then stand still and count how long it goes on. I don\'t want to know what you think. I\'d go, but I\'ve got to be here if I\'m going to be wrong.',
    wait: 'Both feet. And then not a sound.',
    done: 'Something stamped back.\n\nI\'m going to write that down exactly as you said it. "Far side. Something stamped back." There.\n\nSo it\'s a drum. It\'s a drum with a town on it, and a road, and Cinderwell, and the skin gets thinner every day that gate\'s open, and I\'ve been giving out prizes for output.\n\nSo it\'s to be shut. That\'s simple. One winds it shut, she fills, she falls, everybody grumbles and gets a shovel. So why hasn\'t he? He\'s no fool. He\'ll have known this for years. What\'s he waiting for?',
    goals: [explore('looking_glass', 'The near edge', { at: by('looking_glass', 'w', 90), r: 22 }), explore('looking_glass', 'The stones in the middle', { r: 22 }), explore('looking_glass', 'The far side', { at: by('looking_glass', 'e', 90), r: 22 })], pay: { gear: ['head', 'chest'] },
  },
  amble: {
    level: 43, name: 'Mistress Amble Is to Be a Jug', giver: 'verity',
    text: 'You\'ll have noticed that we don\'t throw people away. It\'s only a spoonful, it goes in with the sand, and then you\'ve got a nice bowl, and it\'s Uncle. The one thing I ask is that they say what they\'d like to be while they\'re still in a position to.\n\nMistress Amble\'s eighty-four, and she\'s settled it: a jug, blue, with a proper lip, one that doesn\'t dribble. She\'s been let down by jugs. I want clear sand for her. There\'s some on the Looking-Glass, where it\'s cracked. Seven handfuls, through this sieve. She\'d like to see it before she goes, so that she can criticise.',
    wait: 'If it sparkles, that\'s glass. If it glows, put it down, dear.',
    done: 'Oh, that\'s clear, that\'s like nothing at all. She\'ll pour beautifully.\n\nI do think it\'s nice for people, still being asked for at table. There\'s just the one time I didn\'t get to. After Bastion I had all my benches cleared. Three hundred and twelve, I thought, I\'ll have to make some of them spoons. And I said, bring them in, and they said, we can\'t, dear, they\'re under it.\n\nSo they never got asked. You\'d be surprised how often I think of that. What would they have liked?',
    goals: [use('clear_sand', 7, 'Handfuls of clear sand', 'looking_glass'), kill('glassback', 6, 'Glassbacks swept off it', 'looking_glass')], pay: { gear: ['trinket', 'back'] },
  },
  back_door: {
    level: 43, name: 'Somebody at the Back Door', giver: 'kester',
    text: 'Can you keep something from the guild? Something\'s been coming in my back door at night and sitting in the fire. It was three, last night. Drakelings, big as calves, grey as dishwater. I came down with the hammer, and they looked at me, and then one of them moved up.\n\nThey\'ve gone out, you see. They\'ve no more spark in them than a wet dog. There\'s a whole row of them up on the Cold Shoulder, and they\'ll have somebody\'s house down soon, trying to get into the oven.\n\nI bake bricks, so. Here\'s six, hot, in a blanket. You\'ll have to wear them down a bit before they let you near. Then you tuck it in under the wing.',
    wait: 'The left wing. Don\'t ask me why. They look at you if you do the right.',
    done: 'They let you? Did they do the thing with the chin? They put their chin on you. And you can\'t move, and your arm goes to sleep, and you think, well, I\'ll just stay here then, shall I.\n\nIt won\'t last. It\'s one night, a brick. They want lighting, properly, off her, the way it\'s always been done. I don\'t know how you\'d begin. I\'ve asked in the pub if anybody knows, and I said that it was for a friend.',
    goals: [useOn('Hot Brick', 'Tucking it in', 'weak', 'shivering_drakeling', 6, 'Drakelings warmed', 'cold_shoulder')], pay: { gear: ['hands', 'shoulders'] },
  },
  smutch: {
    level: 44, name: 'Gone Out', giver: 'ivy', after: ['back_door'], hard: true, weight: 1.7,
    text: 'Kester\'s soft on them. I was, till Tuesday. There\'s a grown one up there with spines down his neck, and he has worked out that a chimney has a house on the end of it. He had the roof off the Ambles\' like a pot lid. He put his head in, and breathed in. Fire, lamps, the warm out of the bread. They\'re alive, they\'re in bed at my place, six deep, and they can\'t stop shaking.\n\nFollow the snow. Yes, I know, there\'s no snow here. There is where he\'s been. He breathes it now, so don\'t stand in front. When he\'s failing he\'ll call the little ones round. That isn\'t to fight you. He wants them close.',
    wait: 'If you can see your own breath, he\'s behind you.',
    done: 'I went up afterwards to see him right. I\'ve opened drakes before. There\'s always a coal, far back, about like a plum stone. My grandmother carried one in her pocket for forty years and never bought matches.\n\nHis was grey all the way through. I took it down to Kester. I said, can you do anything? He put it in the forge and he worked the bellows till four in the morning.\n\nNo. But he\'d tried.',
    goals: [kill('smutch', 1, 'Smutch slain', 'cold_shoulder')], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
  kettle_home: {
    level: 45, name: 'Kettle Goes Home', giver: 'kester', after: ['back_door'], weight: 1.2,
    text: 'This is Kettle. Kettle\'s not mine. A smith doesn\'t own one, you leave the door open, and you don\'t mention it to the guild. It came the first winter that she didn\'t fall. It was about the size of a cat, then, and now. Well. That\'s my whole step.\n\nEvery evening it walks to the gate and looks at Old Mother, and comes back, and sighs, and the bellows go out. That\'s where they\'re from. It wants to go home, I think, and it doesn\'t care to pass all those burning things on its own.\n\nI\'d take it myself. I\'d be no use, though, I\'d only keep telling it that it could stay.',
    wait: 'It likes being talked to. I usually do the accounts.',
    done: 'Did it look back?\n\nNo. No, that\'s good, that\'s just how it ought to be. I\'d have been worried if it had.\n\nIt left something on the anvil. Look, it\'s a tooth. Do you think that\'s rent? Do you suppose it\'s been thinking that it owed me rent?',
    goals: [escort('kettle', 'old_mother', [['cinderwick', 'cinderwick', 'cinderwick'], ['homeless_hearth'], ['homeless_hearth', 'cinderwick', 'cinderwick']], 45, 'Kettle seen home', 'It puts one foot over the edge, to see whether it is as warm as it remembers. Then the other three. It has gone before you can think of anything to say.')], pay: { gear: ['feet', 'ring'] },
  },
  tongs: {
    level: 43, name: 'My Good Tongs', giver: 'verity', ender: 'juniper', after: ['amble'], weight: 0.4,
    text: 'There\'s a woman called Juniper Stile who goes about with forty windows on her back, and she\'s got my good tongs. She borrowed them in the spring. She\'ll be over by the Glass Chapel, she\'s forever over there, she says that they\'ve got the best leading in the country, and that nobody appreciates it.\n\nIt\'s round the cold side of the mountain and down. Don\'t go in there, though. Those poor women. They were nursing sisters, you know. It wasn\'t always a place that one ran past.',
    wait: 'She\'ll say she was just about to bring them back. Let her say it, dear.',
    done: 'The tongs! I was just about to bring them back. They\'re here, they\'re under, no, those are my tongs. Those are Verity\'s. I\'ve been using them for toast.\n\nSit down, dear, sit. Not there, that\'s a window. That\'s a window too. There, that\'s a rock.',
    goals: [see('Find Juniper Stile')],
  },
  // ── One for each trade ──
  door_lesson: {
    level: 43, name: 'How One Leaves a House', giver: 'gunnora', classId: 'warrior', weight: 1.2,
    text: 'Every house had one who held the door. Outside it comes up, a hand, an arm, to the lintel, and it weighs like wet sand. You\'ve your back to the wood. Behind you they go out by the roof, one at a time, smallest first, and you count them up the ladder out loud, so they know that you\'re still there.\n\nThere\'s a door standing by the Vents, only the door, the house has gone. Get behind it, shut it, lean. Let them come to you. Don\'t go out to meet them. Anybody can go out. I want to see if you can stay in.',
    wait: 'Back flat. Feet where you\'d want them if you were never going to move again.',
    done: 'You looked over your shoulder. I was watching. There was nobody behind you and you looked, to see if they were out.\n\nGood. That\'s the bit that I can\'t teach.\n\nMy last one was five up the ladder, and the fifth had taken my shield along. She was seven, she thought I\'d finished with it. I dug myself out two days later, and there she sat on the roof, holding it over the cat. Here. It\'s got tooth marks on the strap. Those are the cat\'s.',
    goals: [defend('last_door', [['cinderwick', 'cinderwick', 'cinderwick'], ['house_fire', 'house_fire'], ['slag_brute', 'cinderwick', 'cinderwick']], 43, 'The door held', 'yellow_vents')], pay: { gear: ['offhand', 'chest'], ilvl: 45 },
  },
  jar_lesson: {
    level: 43, name: 'Learn Stopping', giver: 'oriel', classId: 'mage', weight: 1.2,
    text: 'Setting light to things. Everybody who comes up my stairs can do that, and several have done it to the stairs. Now stop it. Not with water, water is only shouting. I mean stop, the way that people stop talking when somebody walks in.\n\nThis is a bell jar. Along the Sinking Road there are fires that used to be houses. Take one down until it\'s low, set the jar over it, and wait. It\'ll look for air. Let it. Then it will look at you. Four of them, please, and I must have the jar back, there\'s a cheese that\'s exposed at present.',
    wait: 'Don\'t lift it to see how it\'s getting on. That\'s what it is hoping for.',
    done: 'And? What was it, yours? They\'re always something.\n\nMine had been a bakery. I was sixteen, I\'d got a hat. It looked at me through the glass, and I understood that it had been keeping somebody\'s bread warm, all that time, in case they came back for it. I took off the hat. I never lit a thing after that without first telling it what it was for, and do you know, they burn a great deal better.',
    goals: [useOn('Bell Jar', 'Setting it down gently', 'weak', 'house_fire', 4, 'Fires stopped', 'clinker_halt')], pay: { gear: ['weapon', 'offhand'], ilvl: 45 },
  },
  wing_lesson: {
    level: 43, name: 'Once the Air Has Decided', giver: 'ivy', classId: 'ranger', weight: 1.2,
    text: 'Look at my left eye. That\'s my grandmother. She lost it at nine, and when she went she said, make me into that, somebody in this family ought to look properly. So Verity did.\n\nShe hunted moths. You\'ll find them at the Vents, as big as a door, and they never go where they\'re going. You can\'t shoot where it is. You can\'t shoot where it\'ll be, it doesn\'t know. You wait until the air\'s decided, and you shoot that. Five wings without a mark on them. She did nine in a morning, but she\'d got the eye.',
    wait: 'If you\'re aiming, you\'re late.',
    done: 'This one\'s got a thumbprint on it. The rest are clean, and this one you picked up, to look at the pattern. So did I. I got a clip round the ear for it, and then she looked at it too, for about an hour.\n\nHold still, I want her to see you. There. She says that you\'ll do. She doesn\'t really, she\'s glass. But you\'d be surprised how people stand up straight.',
    goals: [collect('sulphur_moth', 5, 'Wings without a mark', 'yellow_vents', 0.45)], pay: { gear: ['weapon', 'hands'], ilvl: 45 },
  },
};
