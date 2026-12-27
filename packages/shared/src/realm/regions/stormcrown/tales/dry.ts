import { by, collect, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** People from valleys where it does not rain. They are plain, and thirsty, and they have walked for two months. Levels 43 to 46. */
export const DRY: Readonly<Record<string, TaleDraft>> = {
  calves: {
    level: 43, name: 'It Was Crying', giver: 'tobias', minLevel: 41,
    text: 'There\'s men come past in the dark with a net on a pole. What\'s in it was crying, like a kettle does before it boils.\n\nThey\'re camped to the south-east. Cut five nets open?',
    calls: 'Cut from the bottom! Then stand back, and let her find out for herself!',
    wait: 'Don\'t pull at it. Cut from the bottom, and then stand back and let her find out for herself.',
    done: 'Straight up, and round your head? I felt that. A bit of drizzle went over, only on my roof.\n\nIt\'s only weather. Who\'d steal weather? You\'d have to be somebody who hadn\'t got any.',
    goals: [use('netted_calf', 5, 'Calves cut loose', 'dry_camp')], pay: { gear: ['wrists', 'waist'] },
  },
  damp_rag: {
    level: 44, name: 'One Cup', giver: 'sabeen', after: ['calves'], minLevel: 42,
    text: 'I have no water to offer you. It is a shame to me. At home it has not rained in my life.\n\nThey carry a calf down, and by the foothills it is a rag. Bring me five.',
    calls: 'They keep them inside the shirt! I do not think they know why!',
    wait: 'They keep them inside the shirt. I do not think that they know why.',
    done: 'Hold the jar. I will wring. Five little clouds, and it is one cup, and one of us would have to drink it on the way home.\n\nI heard them cry at night, and I said, my daughter also cries. That is how I counted.',
    goals: [collect(['rain_thief', 'cloud_netter'], 5, 'Damp rags', 'dry_camp')], pay: { gear: ['hands', 'head'] },
  },
  harl: {
    level: 44, name: 'He Promised Them', giver: 'sabeen', after: ['damp_rag'], minLevel: 42, weight: 1.3, hard: true,
    text: 'I showed Harl the cup. He knocked it down, and then he put his face to the wet stone.\n\nHe told them all, "I will bring you rain." He cannot go home. Stop him, please. He taught me most of my words.',
    calls: 'He will be at the big tent! He will offer you a seat!',
    wait: 'He will be at the big tent. He will offer you a seat. He was always polite.',
    done: '"Tell them that it was on its way." Yes. That is Harl.\n\nI will tell it to his wife. And then I will have to make it true. It is heavier than the jar.',
    goals: [kill('harl_dry_well', 1, 'Harl Dry-Well stopped', 'dry_camp')], pay: { gear: ['weapon', 'offhand', 'shoulders'], rarity: 'rare' },
  },
  is_it_allowed: {
    level: 45, name: 'Is It Allowed to Ask', giver: 'sabeen', ender: 'talla', after: ['harl'], minLevel: 43,
    text: 'There is an old woman up there. In two months nobody has said, "We could go and ask." Is it allowed?\n\nLook first, from Hammerhead, south-east, where the green stops. Then go and ask her.',
    calls: 'It stops in a line! You will not have to search for it!',
    wait: 'It stops in a line. You will not have to search for it.',
    done: 'South of the green? But we send there every year! And it doesn\'t come? They\'ve been going over, full, and that poor woman\'s been looking up at them. And they can\'t let down. Oh, love.\n\nShe could have knocked. Why does nobody ever knock?',
    goals: [explore('hammerhead', 'The low country, seen from above', { at: by('hammerhead', { want: 'flat', within: 80 }), r: 26 }), see('Talla asked')], pay: { gear: ['feet', 'back'] },
  },
  nettie: {
    level: 46, name: 'Somebody\'s Own', giver: 'ilka', ender: 'sabeen', after: ['is_it_allowed', 'licks'], minLevel: 44, weight: 1.5,
    text: 'It\'s Nettie, the little brown one. Hanno picked her for the dry valleys. "They\'ve never had one. They\'d better have a good one."\n\nTake her down the Long Drive to where it drops. And then let go of the rope. I can\'t.',
    calls: 'Talk to her! She likes to hear about vegetables!',
    wait: 'Talk to her. It doesn\'t matter what about. She likes to hear about vegetables.',
    done: 'That one is for us? She has a name? Then somebody has given her up. I know what that looks like.\n\nShe will be over the ridge on Thursday. My daughter will be in the yard. I had a speech. I think it only said "please".',
    goals: [escort('nettie', 'long_drive', [['rain_thief', 'cloud_netter'], ['weather_drake'], ['rain_thief', 'well_singer', 'cloud_netter']], 46, 'Nettie brought to the edge', 'She stops at the edge. She looks at the drop, and then at you. There is a very small rumble. Then she leans out, and the wind has her, and she goes, wobbling a bit, with her rope still on.'), see('Sabeen shown which one')], pay: { gear: ['chest', 'neck', 'legs'] },
  },
};
