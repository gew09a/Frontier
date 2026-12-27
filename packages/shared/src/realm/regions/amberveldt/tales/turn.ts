import { ask, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Whose turn it is. Levels 29 and 30. It ends with what was handed over at the gate. */
export const TURN: Readonly<Record<string, TaleDraft>> = {
  thirteenth: {
    page: 10, level: 29, name: 'Something That Shuts', giver: 'rain', ender: 'odile', after: ['foals'], weight: 0.6,
    text: 'Twelve. There were thirteen. The last was a square. It was the hay people\'s turn, thirty years ago. A woman was having a child, and I gave her the bone to bite on. I said, next year.\n\nAsk Odile what she did with it.',
    calls: 'Do not be angry with her! I was, for nine years! It did not make the grass shorter!',
    wait: 'She will offer you something cold to drink. Say yes. She is more truthful when she has been polite.',
    done: 'The bone. I wondered when they\'d ask.\n\nI put it in a drawer. Next April there were walls, and a cot with him in it. Would you burn your kitchen? I threw it in the ditch when he was made headman. I\'m not sorry, dear.',
    goals: [see('Ask Odile Tedder where it is')],
  },
  birthday: {
    page: 11, level: 29, name: 'Item Three', giver: 'odile', ender: 'lorne', after: ['thirteenth'], weight: 0.6,
    text: 'My son thinks they gave us the land for being tidy. He\'s thirty on Thursday, and there\'s to be a cold cake.\n\nYou tell him. Tell him it was his turn, and I kept it for him, and I\'d do it again.',
    calls: 'Wipe your feet! He\'s just had the step done!',
    wait: 'Big house, blue door. Wipe your feet, he\'s just had it done.',
    done: 'Thirty years. That\'s how long I\'ve, oh. Oh, I see. So it was our go. And Vanna\'s had it for us three times. I sent her a card.\n\nItem one is that we burn it. Isn\'t it? How does one, with a town in the middle?',
    goals: [see('Tell Lorne Tedder')],
  },
  string: {
    page: 12, level: 29, name: 'Cut Along the String', giver: 'sedge', ender: 'rain', after: ['birthday'],
    text: 'Lorne asked me how you burn a field with a town in it. I\'ve had the plan in my sock drawer since I was sixteen!\n\nCut a line, down to the dirt. Eight lengths, I\'ve pegged them out. Then tell that singer we\'re ready.',
    calls: 'To the dirt! One straw across it, and it\'s a bridge!',
    wait: 'To the dirt. Sing something. It goes quicker.',
    done: 'You have left a straw. No, there. Now it is a line.\n\nThe wind is from the west. They are coming already: the horses, and the ones who queue, and those with the wagon. There is only the bone. Why are you looking in your pocket?',
    goals: [use('firebreak', 8, 'Lengths cut', 'the_lie')], pay: { gear: ['hands', 'feet'] },
  },
  west_wind: {
    level: 30, name: 'One That Goes All the Way', giver: 'rain', after: ['token', 'wind_poles'],
    text: 'It has burned. Now there is nothing between the pass and the salt, and the wind can go all the way. I have waited six years to hear one do it.\n\nStand on the Whistling Field, and on the head of the Lying Lion.',
    calls: 'If your hat goes, let it! It is on business!',
    wait: 'Face north. Wet your cheek. If your hat goes, let it. It is on business.',
    done: 'The left cheek. And the left. Then it went all the way.\n\nI know what each of them was wearing, out there, with their sacks. I shall sing it on Thursday. There is a man in it who said "after you" to the fire.',
    goals: [explore('whistling_field', 'The middle of the Whistling Field', { r: 28 }), explore('lying_lion', 'The head of the Lying Lion', { r: 30 })], pay: { gear: ['head', 'back'] },
  },
  token: {
    page: 13, level: 30, name: 'Token, Please', giver: 'rain', ender: 'lorne', after: ['string'], hard: true, weight: 2.4, minLevel: 28,
    text: 'A square. He gave it to you at the gate? You came past me, and it was in your pocket. I shall need a moment.\n\nGo to the man with the box. Then into the old grass, and strike it. It is your turn.',
    calls: 'First the box! Then the grass! It will get up before it lies down!',
    wait: 'First the box. Then the grass. It will get up before it lies down, and it will not be only grass.',
    done: 'It took the paint off a hundred and nineteen doors. Mine\'s just wood. It\'s nice wood.\n\nThey were all out with sacks. One old fellow kept saying "after you" to the fire. Mother looked at it, right out to the sky, and left the door open.',
    goals: [[ask('lubin', 'Hand in the token', 'Token? That\'s not brass. That\'s, hang on. That\'s a square.\n\nThat\'s not a square, that\'s a door. That\'d be us, then, wouldn\'t it?\n\nThere\'s your flint. I\'ve kept it dry. Mind how you go.')], [defend('old_grass', [['stray_spark', 'stray_spark', 'stray_spark', 'stray_spark'], ['grass_fire', 'stray_spark', 'stray_spark'], ['grass_fire', 'front_runner'], ['grass_fire', 'grass_fire', 'front_runner']], 30, 'The oldest grass burned', 'the_lie')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 31 },
  },
  soup: {
    level: 30, name: 'Soup', giver: 'hettie', after: ['token'], weight: 0.8,
    text: 'He\'s signed a paper! I\'ve got a fire in the kitchen, an actual fire! I\'ve called it Gerald. I\'m doing soup. Hot. For everybody.\n\nWould you go round? Ask that singer, nicely, she\'ll want to stand. And ask Vanna. She\'s to have three bowls.',
    calls: 'It\'s nearly ready! It\'s been nearly ready for an hour, I keep having to test it!',
    wait: 'It\'s nearly ready! It\'s been nearly ready for an hour, I keep having to test it.',
    done: 'She couldn\'t get in at the door, not with those legs. So Lorne took it off, and stood it against the wall.\n\nHere. That\'s yours. Careful, it\'s hot. It\'s hot! Oh, I\'ve waited my whole life to say that to somebody.',
    goals: [ask('rain', 'Ask The Rain Stopped Short', 'Inside? With a roof on?\n\nA man of that town said to my mother once, "You people don\'t come in, do you." She kept that for sixty years, and she gave it to me. I will come. I would like to have something to put next to it.'), ask('vanna', 'Ask Vanna', 'Three bowls? For the three years? She said that?\n\nThat\'s about the going rate. Cinders, we\'re going out.')], pay: { named: { warrior: 'own_flint_mail', mage: 'own_flint_cloth', ranger: 'own_flint_leather' } },
  },
};
