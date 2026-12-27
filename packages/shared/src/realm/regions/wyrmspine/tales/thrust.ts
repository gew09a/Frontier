import { escort, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Bonepickers' Camp: a knight whose grandfather did it with one thrust, and a huntswoman with a list. Levels 46 to 48. */
export const THRUST: Readonly<Record<string, TaleDraft>> = {
  tickets: {
    level: 46, name: 'With One Thrust', giver: 'auberon',
    text: 'You find us between performances! Ser Auberon Strake. Grandson of the Strake. You\'ll have heard the ballad? "With one thrust, with one thrust"? It\'s extremely long. There\'s a chorus.\n\nMy grandfather slew the greatest dragon that ever drew breath, on this very spot, or near it, and he lies in there with the sword. Fourpence. For sixpence you get a candle. Only the lamps have gone out, and there are birds sitting on him, and it spoils the mood.\n\nLight me seven, would you? And move the birds along. With feeling, if anybody\'s watching.',
    wait: 'As a rule somebody faints. If they don\'t, I do it.',
    done: 'Splendid, splendid. I could see it from here, like a crown. There was a time when we did four a day. I had a wooden horse.\n\nI\'m sixty-three. I\'ve never drawn a sword on anything. One doesn\'t like to mention it, with the name. People up here ask me whose I am, and I say, "Strake\'s", and they look at me, and then they look at my knees.',
    goals: [use('tomb_lamp', 7, 'Lamps lit', 'slayers_tomb'), kill('carrion_judge', 6, 'Birds moved along', 'slayers_tomb')], pay: { gear: ['back', 'legs'] },
  },
  lid: {
    level: 47, name: 'On the Inside of the Lid', giver: 'auberon', after: ['tickets'],
    text: 'You\'ll have felt it, in the night. The ground gave a sort of a shrug. And the lid has come off him.\n\nI can\'t look. It\'s foolish. I\'ve told that story eleven thousand times, I could do it in my sleep, and I\'ve never seen his face. I should like to know if I\'ve got his chin.\n\nThere\'ll be thieves in there by now, there are always thieves. Would you see to them, and set him straight? And there\'s something written on it. I saw it when it went over. It\'s on the inside. Why would anybody write on the inside?',
    wait: 'The sword\'s oak. I may as well tell you. We sold the real one in my father\'s day.',
    done: 'Read it to me. I\'ll sit.\n\n"I killed nobody. I was nineteen, and I was lost. She was very old and could not get up. She asked if I had any bread. I had half a loaf. She ate it, and said that it was a good one, and died. When they found me I was sitting on her foot. They were so happy. I did not know how to say it."\n\nHalf a loaf.\n\nAnd had he? My chin?\n\nI\'ve got a party of nine at two o\'clock. What do I tell them?',
    goals: [[kill(['marrow_man', 'marrow_slinger'], 6, 'Thieves put out', 'slayers_tomb')], [explore('slayers_tomb', 'By the open lid', { r: 26 })]], pay: { gear: ['chest', 'feet'] },
  },
  tags: {
    level: 47, name: 'Thirty', giver: 'magda',
    text: 'Magda Rook. I don\'t shake hands.\n\nThirty of us went out to the Burnt Watch. Four came back. We\'d sat down to eat. I\'d told them it was safe. I\'d said, she never comes down before dark.\n\nThey\'re over there still, by the tents. Everybody had a tag, brass, with the name on. I\'d like all of them. There\'s red drakes about, so I\'ll take six.\n\nDon\'t tell me how it looks.',
    wait: 'Brass. It\'ll have gone black.',
    done: 'Harl. Big Jossy. That\'s the twins, I\'ll put those together. Olly Marsh.\n\nWho\'s Bettine?\n\nI don\'t know who that is. She\'d have come up with the bread cart. She\'d have been there the one night. Nobody ever told me that there was a Bettine.\n\nGive me the knife. She\'s going at the top.',
    goals: [use('hunters_tag', 6, 'Names brought back', 'scorched_tents'), kill('carrion_judge', 6, 'Judges driven off them', 'scorched_tents')], pay: { gear: ['head', 'wrists'] },
  },
  cradles: {
    level: 48, name: 'In Rows', giver: 'magda', after: ['tags'],
    text: 'I\'ve been watching her for two years. Rattle. I\'ve got it all down. She\'ll go over a village, and she\'ll take one thing, and go home. I\'d always thought that it was food.\n\nPockets got close. He says there\'s cradles. Dozens. In rows. He says that she moves them about, and stands back, and looks, and moves them again.\n\nNo. They\'re empty. Nobody\'s lost a baby, I went round and asked. Only the cradle.\n\nLook in six for me. Her people\'ll be there, the red ones. They\'re very quiet and they don\'t stop.',
    wait: 'Don\'t move any. She knows where they all go.',
    done: 'Blankets. Folded? And a stone in every one, about so big. Egg-shaped.\n\nShe\'s keeping them warm.\n\nThen it\'s not temper. Dunmere, and the mill, and all of that. She was only trying to get it hot enough.\n\nThirty of us. We\'d got a fire going, a big one, it was a cold night. She\'d have seen it from up there.\n\nI\'m still going to stop her. But I\'d got something ready to say to her, I\'ve had it ready for two years. And I can\'t use it.',
    goals: [use('cradle', 6, 'Cradles looked into', 'burnt_watch'), kill(['red_bearer', 'ember_reader'], 6, 'Rattle\'s people held off', 'burnt_watch')], pay: { gear: ['waist', 'back'] },
  },
  rattle: {
    level: 48, name: 'Five, All Told', giver: 'magda', after: ['cradles'], hard: true, group: 2, weight: 1.8,
    text: 'She did Saltby last night. Took a cradle, and left the street burning. There was somebody asleep in the next room.\n\nIt\'s got to stop. She breathes long and narrow, so get round to the side of her. She\'ll call the young ones. She says, "Come here to me." She says it very softly, you\'ll hate it.\n\nI don\'t want her head. I did. I\'d cleared a place for it. Just get her so that she\'ll lie still and listen. I don\'t know what you\'d say to her, after that. Somebody must have something to say to her.',
    wait: 'It\'s silver, the thing round her neck. It\'s a baby\'s. Don\'t you break it.',
    done: 'She lay down? Of her own accord?\n\nI went up with the lamp. I\'d got the knife, I had it in my good hand. She looked at it. And then she moved her tail over, so that I shouldn\'t trip.\n\nShe gave somebody five eggs to mind, twenty-six years ago. That\'s all that I could get. "Five." She kept on saying it. "They said that they would write."\n\nDo you know anybody who\'d have written?',
    goals: [kill('rattle', 1, 'Rattle made to lie still', 'burnt_watch')], pay: { gear: ['weapon', 'trinket', 'chest'], rarity: 'rare' },
  },
  pressed_coat: {
    level: 48, name: 'To Be Announced', giver: 'pressed_coat', ender: 'magda', after: ['third_door', 'book', 'rattle'], weight: 1.3,
    text: 'Good afternoon. No. Good afternoon.\n\nIt\'s me, it\'s Hinge. Miss Penniman gave me a slip. She\'d been crying on it. "Five, red. Four to the far door. One, upright, none. To the scullery." And the date on it\'s my birthday. I\'d always had that down as the day I started work.\n\nSo my mother\'s the lady with the cradles. You\'ve met her. You made her lie down.\n\nI\'ve pressed my coat. I\'ve announced a great many people, and I\'ve always known what to say, because they tell you first who they are. Would you walk up with me? You needn\'t announce me. I think I\'d like to try it.',
    wait: 'Is my collar straight? Is it meant to be?',
    done: 'I\'d an arrow on her the whole time. You ought to know that.\n\nShe came right down, with her chin along the ground. She smelt his coat. She said, "Whose are you?" Well. They all say that.\n\nAnd he said, "My name\'s Hinge. I think that I\'m yours."\n\nShe went and got one of the cradles. She looked at it, and she looked at him, he\'s seven foot. And she put it down again, and lay down all the way round him, and there he stood in the middle, holding his hat.\n\nI\'ve unstrung the bow.',
    goals: [escort('pressed_coat', 'burnt_watch', [['red_bearer'], ['red_bearer', 'ember_reader']], 48, 'Hinge walked to the cradles', 'I\'ll go on from here. Thank you. I\'ve always wondered what people do with their hands.')], pay: { gear: ['feet', 'ring', 'neck'] },
  },
};
