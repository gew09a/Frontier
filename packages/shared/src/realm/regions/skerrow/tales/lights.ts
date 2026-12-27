import { by, defend, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The honest light, which was let go out, and the other one, which has a storm in it. Levels 19 to 22. */
export const LIGHTS: Readonly<Record<string, TaleDraft>> = {
  oil: {
    level: 20, name: 'Sixty Pairs of Hands', giver: 'walt', after: ['smoke'], minLevel: 18,
    text: 'Ferris is lighting her? Then he\'ll want oil, and it\'s the Pennant that\'s got it. Tarpot, down the hill. Five kegs.\n\nWe\'ve not lifted a thing in eleven years that wasn\'t a spoon. You only have to get it as far as the door. We\'ll carry.',
    calls: 'Don\'t smoke down there! I\'m not joking! I had eyebrows!',
    wait: 'Don\'t smoke down there. I\'m not joking. I had eyebrows.',
    done: 'Four nights, if he\'s mean with it. He\'ll be mean with it.\n\nThey\'re fighting about who gets to carry. There\'s lads in there putting their good boots on, to go up a hill in the dark. You\'ve no idea what you\'ve done, have you?',
    goals: [use('oil_keg', 5, 'Kegs of oil', 'tarpot')], pay: { gear: ['feet', 'hands'] },
  },
  up_the_cape: {
    level: 19, name: 'She\'ll Be Cold', giver: 'loy', after: ['eleven_more'], minLevel: 18, weight: 1.2,
    text: 'I can carry the can, or the wick, or I can look behind me. I can\'t do all the three.\n\nThere\'s some of that Pennant sat in my kitchen, up the Cape. Would you walk up there with me?',
    calls: 'She\'ll be cold! She used to stay warm till noon, like a horse!',
    wait: 'I\'m not slow. I\'m looking at it.',
    done: 'I\'d a speech ready. "Well, old girl." And then I just stood there and cleaned her. That\'s eleven years of gulls.\n\nShe\'ll go. She only wants somebody to put a match to her who isn\'t going to mind what comes.',
    goals: [escort('loy', 'cape', [['pennant_hand', 'pennant_hand'], ['squall'], ['pennant_hand', 'pennant_gunner']], 19, 'Ferris Loy walked up the Cape', 'They\'ve had the brass. They\'ve had the stairs, near enough. They never got the lens! They couldn\'t get it out through the door. I said to the fellow who built it, you\'ll never get that out through the door.')], pay: { gear: ['shoulders', 'wrists'] },
  },
  sky_glass: {
    level: 21, name: 'That\'s Only a Tuesday', giver: 'merrin', after: ['date_on_it'], minLevel: 19,
    text: 'Where it strikes the sands it leaves a finger of glass, and I can see the storm that made it. I\'m looking for one in particular.\n\nSeven, please. And break up six that walk.',
    calls: 'Snap them low down! One or two are still cross!',
    wait: 'Snap them low down. They\'re sharp, and one or two are still cross.',
    done: 'That\'s only a Tuesday. That\'s the one that had the henhouse. It isn\'t here. So it never struck.\n\nHe got it back into the glass, and he\'s been sitting on the lid ever since. That\'s why he can\'t come down to dinner.',
    goals: [use('sky_glass', 7, 'Fingers of glass', 'glass_sands'), kill('fulgur', 6, 'Struck sand broken up', 'glass_sands')], pay: { gear: ['shoulders', 'legs'] },
  },
  wedding_gale: {
    level: 21, name: 'Not on the List', giver: 'merrin', after: ['as_ordered'], hard: true, weight: 1.6,
    text: 'One came to my cousin\'s wedding. It took the tent, the cake, and the best man. We did get the best man back.\n\nIt\'s still on the sands, going round with the ribbons. Would you stop it?',
    calls: 'If a chair goes by, there are eleven more behind it!',
    wait: 'If a chair goes by, there are eleven more behind it.',
    done: 'Wind dropped at twenty past.\n\nYou\'ve got cake on you. It can\'t be cake, it\'s six years. That\'s marzipan! She\'ll be so pleased. It\'s only that she\'s never since been able to hang out a tablecloth.',
    goals: [kill('wedding_gale', 1, 'The Wedding Gale shown out', 'glass_sands')], pay: { gear: ['weapon', 'back', 'ring'], rarity: 'rare' },
  },
  // The way up to the light, for whoever has just come to Skerrow: nothing has to be done first.
  not_swede: {
    level: 20, name: 'He Doesn\'t Like Swede', giver: 'merrin', after: ['you_never_saw_me'], minLevel: 19,
    text: 'I leave his dinner on the stair, and next day the plate\'s out, washed. Eight years. Today there wasn\'t a plate.\n\nGo down on the Glass Sands and look up at the lamp. Tell me what\'s in the windows.',
    calls: 'Count the windows! If one of them\'s snowing, that\'s all right! That\'s only the pantry!',
    wait: 'Glass Sands, and look up. If one of the windows is snowing, that\'s all right. That\'s only the pantry.',
    done: 'Different weather in each? Then the corks are out, and he\'s up at the top with it.\n\nDon\'t take a crowd. He can\'t bear a crowd, he starts counting them. One person, who wipes their feet. He might let one person up.',
    goals: [explore('glass_sands', 'What is in the windows')], pay: { gear: ['back', 'feet'] },
  },
  long_wednesday: {
    level: 21, name: 'Nine Days of It', giver: 'merrin', after: ['not_swede'], hard: true, weight: 2,
    text: 'He\'s let one out inside, to keep people off the stairs. We call it the Long Wednesday. It went on for nine days. You just stop seeing the point.\n\nIt\'s on the third landing. Go up and finish it.',
    calls: 'Nag yourself! If you notice you\'re sitting down, get up!',
    wait: 'If you notice that you\'re sitting down, get up.',
    done: 'You came out, and asked me what year it was. Don\'t worry, everybody does.\n\nThe plate\'s gone from the landing. So he\'s only got the other one with him now. There\'s somebody else who should decide about that. I\'ve got as far as the hat.',
    goals: [kill('long_wednesday', 1, 'The Long Wednesday over', 'glass_sands', { inside: 'stormglass_light' })], pay: { gear: ['legs', 'chest', 'neck'], rarity: 'rare' },
  },
  rowan_night: {
    level: 22, name: 'It\'s Only Wind', giver: 'isa', after: ['long_wednesday'], hard: true, weight: 2.4,
    text: 'They\'ve still got it, up there in a glass. The one that did it.\n\nI don\'t want it killed. It\'s weather. Get the old man down to his dinner, then let it out, and stand well back.',
    calls: 'I\'ll be on the quay. I want to have a look at it.',
    wait: 'I\'ll be on the quay. I want to have a look at it.',
    done: 'It came right over. It\'s only wind. It was very big, and very loud, and it hadn\'t an idea in its head. It went out past the Needles, and then you could see the stars.\n\nSo that\'s me done waiting. What wants doing?',
    goals: [kill('rowan_night', 1, 'The Rowan Night let go', 'glass_sands', { inside: 'stormglass_light' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 23 },
  },
  her_light: {
    level: 22, name: 'Somebody to Count Them', giver: 'isa', ender: 'loy', after: ['rowan_night', 'lit'], weight: 0.6,
    text: 'The light\'s cold, says Ferris Loy, and you\'ve to be up all night. I said, is that supposed to put me off?\n\nHere\'s the stone off my roof. Leave it on the step, up at the Cape.',
    calls: 'By the door, on the left! So the wind knows I\'m in! I\'m bringing the cat!',
    wait: 'By the door, on the left. So the wind knows I\'m in.',
    done: 'One stone? Put it there.\n\nShe\'s been up already. There was a sail, and she said "One," and wrote it down. I said, you\'ve to count them out again as well. She said, "Mr Loy. I\'m very good at it."',
    goals: [explore('cape', 'The step of the old light', { at: by('skerrow_ruin_1'), r: 24 }), see('Tell Ferris Loy she\'s coming')], pay: { gear: ['neck', 'ring'], goods: { suet_pudding: 3 } },
  },
};
