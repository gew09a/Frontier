import { by, collect, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** People from valleys where it does not rain. They are plain, and thirsty, and they have walked for two months. Levels 43 to 46. */
export const DRY: Readonly<Record<string, TaleDraft>> = {
  calves: {
    level: 43, name: 'It Was Crying', giver: 'tobias', minLevel: 41,
    text: 'Ling, Thirty-First. Stables. I\'m up at night with the mules, and so I see who goes by.\n\nThere\'s men come past here in the dark, with a pole between them, going downhill. There\'s a net on the pole. There\'s something in the net, and it drips. I wouldn\'t say anything. It\'s a free path. Only it was crying. It was crying like a kettle does before it boils.\n\nI went after them as far as I could still see my own door. They\'re camped a good way to the south-east, all barrels. There\'ll be more of the little things in there. Somebody ought to cut them loose. I\'d do it, but. You know. Thirty-First.',
    wait: 'Don\'t pull at it. Cut from the bottom, and then stand back and let her find out for herself.',
    done: 'Up? Straight up, and round your head, and then up?\n\nI felt that. There was a bit of drizzle went over about noon, only on my roof, only for a minute. The mules looked up. I thought, hello.\n\nI don\'t complain as a rule, I mean not beyond the one. But you should have heard it. What do they want with them? It\'s only weather. Who\'d steal weather? You\'d have to be somebody who hadn\'t got any.',
    goals: [use('netted_calf', 5, 'Calves cut loose', 'dry_camp')], pay: { gear: ['wrists', 'waist'] },
  },
  damp_rag: {
    level: 44, name: 'One Cup', giver: 'sabeen', after: ['calves'], minLevel: 42,
    text: 'You are the one who cut the nets. Sit. I am not angry. I have no water to offer you. That is a shame to me, so I say it at once.\n\nWhere I live it has not rained in my life. My mother saw it. She said that it was loud. The river is a road now. Nine of us walked here for two months, with Harl, who told us there was a place where the rain is kept.\n\nThey carry a calf down. By the foothills it is a rag. Harl does not say this to the others. Take five of those rags off his people, and bring them to me. I wish to do a sum.',
    wait: 'They keep them inside the shirt. I do not think that they know why.',
    done: 'Hold the jar. I will wring.\n\nThere. All five. That is one cup.\n\nFive of her children, and it is one cup, and one of us would have to drink it on the way home, so as to arrive.\n\nI stood in that camp for a month, and I heard them cry at night, and I said to myself, my daughter also cries. I thought that that was a sum. It was not. This is the sum.',
    goals: [collect(['rain_thief', 'cloud_netter'], 5, 'Damp rags', 'dry_camp')], pay: { gear: ['hands', 'head'] },
  },
  harl: {
    level: 44, name: 'He Promised Them', giver: 'sabeen', after: ['damp_rag'], minLevel: 42, weight: 1.3, hard: true,
    text: 'I showed him the cup. He knocked it out of my hand.\n\nThen he got down on his knees, and put his face to the stone where it had been. So I know that he can do the sum as well as I can.\n\nHe was the best of us. He dug nineteen wells. He stood up on the last of them, and he said to four hundred people, "I will bring you rain." You can\'t go home after that. Not with a rag. So he will stay here, and take one more, and one more, until there are no more, and he will call it nearly.\n\nI cannot stop him. I have tried it with words. He taught me most of the words.',
    wait: 'He will be at the big tent. He will offer you a seat. He was always polite.',
    done: 'Did he say anything?\n\n"Tell them that it was on its way."\n\nYes. That is Harl.\n\nI will tell them so. I will tell it to his wife. And then I will have to make it true, because I am not him, I can\'t carry a thing like that about with me for the rest of my life. It is heavier than the jar.',
    goals: [kill('harl_dry_well', 1, 'Harl Dry-Well stopped', 'dry_camp')], pay: { gear: ['weapon', 'offhand', 'shoulders'], rarity: 'rare' },
  },
  is_it_allowed: {
    level: 45, name: 'Is It Allowed to Ask', giver: 'sabeen', ender: 'talla', after: ['harl'], minLevel: 43,
    text: 'I have a question. You will think that it\'s a foolish one.\n\nThere is an old woman, up there. I have seen her at the wall. In two months nobody among us has said, "We could go to the door and ask." We said, it\'s kept there. We said, they have it, and we don\'t. We made a plan with nets.\n\nIs it allowed? To ask?\n\nLook first. South-east of here is a shoulder that they call Hammerhead. From there you see the whole of the low country, where it is green, and where it stops. You see it as they see it. Then go to her, and tell her where it stops.',
    wait: 'It stops in a line. You will not have to search for it.',
    done: 'South of the green? With the dry river? But that\'s Thornsill way! We send there every year! I pick her out myself, a good heavy one, and I say to her, you go right on over, and give them all of it.\n\nAnd it doesn\'t come. None of it? For how long?\n\nThey\'ve been going over. Full. And that poor woman\'s been standing in her yard looking up at them. And they can\'t let down. Oh, love.\n\nShe could have knocked. Why does nobody ever knock?',
    goals: [explore('hammerhead', 'The low country, seen from above', { at: by('hammerhead', { want: 'flat', within: 80 }), r: 26 }), see('Talla asked')], pay: { gear: ['feet', 'back'] },
  },
  nettie: {
    level: 46, name: 'Somebody\'s Own', giver: 'ilka', ender: 'sabeen', after: ['is_it_allowed', 'licks'], minLevel: 44, weight: 1.5,
    text: 'She\'s ready. She\'s had her salt. Look at her, she can hardly keep it in.\n\nIt\'s Nettie. The little brown one that he gives his crusts to. He picked her himself. He went along the whole row, and he stopped, and I said, "Not Nettie," and he said, "They\'ve never had one. They\'d better have a good one."\n\nShe\'s just over there, by the road. She has never been further than the wall. You walk in front, and she\'ll come. Take her down the Long Drive to where it drops, and there\'ll be Harl\'s lot on the way who\'ve not heard. And then you\'ll have to let go of the rope. I can\'t. I\'ve tried. I got as far as the gate.',
    wait: 'Talk to her. It doesn\'t matter what about. She likes to hear about vegetables.',
    done: 'That one. The brown one. That is for us?\n\nShe has a name? And somebody has given her up. I know what that looks like.\n\nIt is Tuesday. With this wind she\'ll be over the ridge on Thursday, in the forenoon. My daughter will be in the yard. She has never seen one with its sleeves rolled up.\n\nI had a speech for them. I have carried it for two months, next to the jar. I think it only said "please". Is it too late to say the other one?',
    goals: [escort('nettie', 'long_drive', [['rain_thief', 'cloud_netter'], ['weather_drake'], ['rain_thief', 'well_singer', 'cloud_netter']], 46, 'Nettie brought to the edge', 'She stops at the edge. She looks at the drop, and then at you. There is a very small rumble. Then she leans out, and the wind has her, and she goes, wobbling a bit, with her rope still on.'), see('Sabeen shown which one')], pay: { gear: ['chest', 'neck', 'legs'] },
  },
};
