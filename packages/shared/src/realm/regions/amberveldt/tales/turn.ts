import { ask, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Whose turn it is. Levels 29 and 30. It ends with what was handed over at the gate. */
export const TURN: Readonly<Record<string, TaleDraft>> = {
  thirteenth: {
    level: 29, name: 'Something That Shuts', giver: 'rain', ender: 'odile', after: ['one_short'], weight: 0.6,
    text: 'I could go myself. I could say, on the eleventh of April you said "I\'ll give it you back in the spring, you old goat." I have it here, in her voice, with the wind in it.\n\nBut then she would say something, and I would have to keep that too. I am one hundred and sixty and there is not so much room.\n\nYou have hands. You can knock. Go in at the door, sit down, and ask her where it is. Do not be angry with her. I was angry for nine years, and it did not make the grass any shorter.',
    wait: 'She will offer you something cold to drink. Say yes. She is more truthful when she has been polite.',
    done: 'The bone. Oh, that. I wondered when they\'d get round to it.\n\nI put it in a drawer. Next April there were walls, and a stove, and a cot with him in it. Would you burn your kitchen? No. Nobody\'d have asked me, either, they\'d got very shy about it. So I said nothing. And the year after I said nothing again, it\'s easy, you get a knack.\n\nI threw it out when he was made headman. It went in the ditch. I\'m not sorry, dear. I had thirty years with a door on.',
    goals: [see('Ask Odile Tedder where it is')],
  },
  birthday: {
    level: 29, name: 'Item Three', giver: 'odile', ender: 'lorne', after: ['thirteenth'], weight: 0.6,
    text: 'He doesn\'t know. He thinks they gave us the land for being tidy.\n\nHe\'s thirty on Thursday. There\'s a committee. There\'s to be a cold cake. And that antelope\'s quite right, you know, it\'s been thirty years, near as makes no difference, and it\'s all lying out there round the back waiting. I hear it settle. I sleep very well, but I hear it.\n\nYou tell him. I would, but he\'d want to talk about how he felt. Tell him it was his turn, and I kept it for him, and I\'d do it again. And tell him that he was nine pounds.',
    wait: 'Big house, blue door. Wipe your feet, he\'s just had it done.',
    done: 'Thirty years. That\'s how long I\'ve, oh. Oh, I see.\n\nSo it isn\'t that they never had anything against us. It\'s that it was our go. And everybody else has been having our go for us. Vanna\'s had it three times. I sent her a card.\n\nI\'ve got a list here. I don\'t know what to do with it. It\'s got bunting on.\n\nItem one. Item one is that we burn it. Isn\'t it? Before it does it by itself. How does one do that with a town in the middle?',
    goals: [see('Tell Lorne Tedder')],
  },
  string: {
    level: 30, name: 'Cut Along the String', giver: 'sedge', after: ['birthday'], minLevel: 28,
    text: 'He\'s asked me. He came to me and he said, "Petronel, how do you burn a field with a town in it?" I\'ve had the plan in my sock drawer since I was sixteen.\n\nYou take it in strips, against the wind, nearest first. Wet blankets on every door. Everyone on the roofs, with a broom. And before all of that you cut a line, right the way round, down to the dirt, so that it knows where to stop. I\'ve pegged it out. I did it last night, in my nightgown.\n\nEight lengths. Down to the dirt, mind. If it\'s got one straw across it, it\'s a bridge. And if there\'s sparks about, see to them, I don\'t want anybody starting without me.',
    wait: 'To the dirt. Sing something. It goes quicker.',
    done: 'That\'s dirt. Look at that. I\'ve never seen it before, that\'s what we\'re standing on. It\'s sort of red.\n\nThe four-legged lot came down to look. I went stiff as a post. And one of them said, "You have left a straw." And I had!\n\nWe did the rest of it together. They can\'t half pull. One of them asked me what the bell was for, and I let him ring it.',
    goals: [use('firebreak', 8, 'Lengths cut', 'the_lie'), kill('stray_spark', 8, 'Sparks put out', 'the_lie')], pay: { gear: ['hands', 'feet'] },
  },
  west_wind: {
    level: 30, name: 'One That Goes All the Way', giver: 'rain', after: ['birthday', 'wind_poles'], minLevel: 28,
    text: 'Fire goes where the wind goes. If it is from the south then there is no more Haysend. If it is from the east it goes to Windrest, and they will be surprised. It must be from the west, it must be all day, and it must not change its mind.\n\nI have waited for that wind for six years. A Hat Went By has heard it. But she is young, and she hears what she likes.\n\nThere are two places where one can be sure. On the Whistling Field, in the middle, and on the head of the Lying Lion. Stand there. If it is on your left cheek in the one and on your left cheek in the other, come and tell me. Do not tell anybody else. They will start.',
    wait: 'Face north. Wet your cheek. If your hat goes, let it. It is on business.',
    done: 'The left. And the left.\n\nThen it is tomorrow. I shall sing it at first light, and they will all come: the horses, and the ones who queue, and those with the wagon. It is thirty years since they all stood together. I know what each of them was wearing.\n\nThere is only the bone. It must be put in the singer\'s hand by whoever\'s turn it is. I do not know how we can do it without the bone. I have thought about it all night.\n\nWhat is it? Why are you looking in your pocket?',
    goals: [explore('whistling_field', 'The middle of the Whistling Field', { r: 28 }), explore('lying_lion', 'The head of the Lying Lion', { r: 30 })], pay: { gear: ['head', 'back'] },
  },
  token: {
    level: 30, name: 'Token, Please', giver: 'rain', ender: 'lorne', after: ['string', 'west_wind'], hard: true, weight: 2.4,
    text: 'A square. Give it here. No. No, do not give it to me yet.\n\nWhere did you have it? He gave it to you at the gate? For a flint? On the fourth of the month, a little after noon, you came past me on the road, and I looked at you, and it was in your pocket.\n\nI shall need a moment.\n\nThen it is quite simple. Go to the man with the box. Give him his token, and he will give you your flint. And then go out into the old grass, to the middle, and strike it. It will come up out of there with thirty years of temper. You must stand until it has finished. We will all be there. It is your turn.',
    wait: 'First the box. Then the grass. It will get up before it lies down, and it will not be only grass.',
    done: 'It took the paint off a hundred and nineteen doors. Mine\'s gone. It\'s just wood. It\'s rather nice wood.\n\nDid you see them? They were all out there with sacks. That man Tolle was holding a bucket for a Saighe. There was one old fellow who kept saying "after you" to the fire.\n\nMother came out. She stood on the step, and she looked at it, all black, right out to the sky. You can see for miles. She said, "Well, it\'s draughty." And then she left the door open.',
    goals: [[ask('lubin', 'Hand in the token', 'Token? Let\'s see. That\'s not brass. That\'s, hang on. That\'s a square.\n\nThat\'s not a square, that\'s a door. That\'d be us, then, wouldn\'t it?\n\nThere\'s your flint. I\'ve kept it dry. I\'ve, I\'ll just come out from behind here. Mind how you go.')], [defend('old_grass', [['stray_spark', 'stray_spark', 'stray_spark', 'stray_spark'], ['grass_fire', 'stray_spark', 'stray_spark'], ['grass_fire', 'front_runner'], ['grass_fire', 'grass_fire', 'front_runner']], 30, 'The oldest grass burned', 'the_lie')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 31 },
  },
  soup: {
    level: 30, name: 'Soup', giver: 'hettie', after: ['token'], weight: 0.8,
    text: 'There\'s nothing left to catch! He\'s signed a paper! I\'ve got a fire in the kitchen, an actual fire, I\'ve been sat on the floor in front of it since five. I\'ve called it Gerald.\n\nI\'m doing soup. Hot. For everybody. I\'ve got a cauldron from Drywell, they said I could go first. And I want them all in here, I want them jammed in with their elbows in each other\'s ears. Would you go round? Ask that singer. Ask her nicely, she\'ll want to stand. And ask Vanna, she\'s to have the first bowl, she\'s to have three.\n\nTell them it\'s called Soup, and they needn\'t bring anything. Tell that horse girl it isn\'t who she thinks.',
    wait: 'It\'s nearly ready! It\'s been nearly ready for an hour, I keep having to test it.',
    done: 'She came! She couldn\'t get in at the door, not with those legs. So Lorne took it off. He just lifted it off the hinges and stood it against the wall.\n\nThey\'re all in there. Listen to the row. Someone\'s asked who\'s last, and someone else has said it doesn\'t matter, and now there\'s a fight.\n\nHere. That\'s yours. Careful, it\'s hot. It\'s hot! Oh, I\'ve waited my whole life to say that to somebody.',
    goals: [ask('rain', 'Ask The Rain Stopped Short', 'Inside? With a roof on?\n\nIn the spring of the two calves a man of that town said to my mother, "You people don\'t come in, do you." She kept that for sixty years, and she gave it to me.\n\nI will come. I would like to have something to put next to it.'), ask('vanna', 'Ask Vanna', 'Three bowls? For the three years? She said that?\n\nThat\'s about the going rate. Cinders, we\'re going out. Get your, no. You haven\'t got anything to get.')], pay: { gear: ['neck', 'ring'] },
  },
};
