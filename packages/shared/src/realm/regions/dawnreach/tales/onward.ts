import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who sends one on: to the villages of this country that nobody spoke of, and over its border. Errands, all of them: they never go stale, and nothing waits for them. */
export const ONWARD: Readonly<Record<string, TaleDraft>> = {
  from_the_fair: {
    level: 18, name: 'What Was Over', giver: 'marlow', ender: 'elias', weight: 0.4,
    text: 'Poor Elias Crome. His farm was burnt over his head. We had a collection, and there\'s a kettle over.\n\nNobody\'s had the heart to take it. You go in with your sad face on, and he laughs.',
    calls: 'Just hold it out!',
    wait: 'South, where it\'s all black. If he laughs, just hold the kettle out.',
    done: 'Another kettle! Ha! That\'s four. I\'ve only the one fire, and I\'m sitting in what\'s left of it.\n\nNo, give it here. You\'ve not said that you\'re sorry yet. Go on, I\'ll wait. No? Then maybe you\'ll do.',
    goals: [see('Take Elias Crome a kettle')], pay: { goods: { potion: 2 } },
  },
  one_stitch: {
    level: 20, name: 'It Came Back Too Clean', giver: 'kole', ender: 'purl', minLevel: 19, weight: 0.4,
    text: 'I sent eleven coats down to the Bleachfields, to be cleaned. I got twelve back.\n\nThe odd one\'s a soldier\'s. It\'s been washed twice, and there\'s a darn in the front, as wide as a thumb. Ask Agnes Purl whose it was.',
    calls: 'Ask her whose it was!',
    wait: 'West, by the river. It\'s all white, you\'ll want to wipe your feet.',
    done: 'That got in with yours. I\'ve such a lot of those. It\'ll be the front that wants doing, it\'s always the front.\n\nNo, I don\'t ask, my love. If I started asking, I\'d have to ask how many.',
    goals: [see('Take the coat to the Bleachfields')], pay: { goods: { potion: 2 } },
  },
  civil_enough: {
    level: 21, name: 'They Opened the Gate', giver: 'shaw', ender: 'strood', minLevel: 20, weight: 0.4,
    text: 'You hear that, at night? Hounds. The good houses keep forty, and nobody walks them, and somebody opened the gate and felt very kind about it.\n\nThey\'re up in the Chase. The Keeper will shoot them. Ask her what else could be done.',
    calls: 'Don\'t tread on anything!',
    wait: 'North, where the park is. Look where you put your feet. She\'ll be looking.',
    done: 'You\'re from Shaw. You walked on the edges. Somebody\'s told you something, then.\n\nI\'ve had them in my sights since Tuesday. I lift my arm, and they sit down and look at it. I can\'t shoot a thing that\'s doing as it\'s told.',
    goals: [see('See the Keeper of the Chase')], pay: { goods: { potion: 2 } },
  },
  spent_ones: {
    level: 21, name: 'Where the Old Lamps Go', giver: 'noll', ender: 'kezia', minLevel: 20, weight: 0.4,
    text: 'A man comes with a cart for the dead lamps. He says that they\'re seen to.\n\nI say good evening to those lamps. He goes up to Lampwater, and he\'s always wet to the knee. Would you go and look?',
    calls: 'Say good evening from me!',
    wait: 'North, by the lake. If they\'ve got a shed, tell me it\'s a nice shed.',
    done: 'He chucks them in! He stands just there and goes splosh. I\'ve got a whole shelf of them.\n\nSomebody says good evening to them? Every one? Oh. I think some of them would\'ve said it back.',
    goals: [see('Look for the lamps at Lampwater')], pay: { goods: { potion: 2 } },
  },
  feet_and_names: {
    level: 22, name: 'He Used to Send for Bandage', giver: 'maudlin', ender: 'lull', minLevel: 21, weight: 0.4,
    text: 'Up. Sit. Good, you can walk. Brother Lull has the hospital, at Saint Orrin\'s. He used to send down for bandage every week. Now he sends down for chalk.\n\nI know when somebody\'s stopped lying down. See if he\'s eating.',
    calls: 'Before four! And keep your voice down!',
    wait: 'North, up the road. Go before four. Keep your voice down when you get there.',
    done: 'Chalk! Oh, bless her. Would you put it down softly?\n\nShe\'ll want to know about my feet. Tell her that they\'re no trouble. I don\'t use them much. Everybody comes to me, you see. They\'ve been coming since the autumn.',
    goals: [see('Take the chalk to Brother Lull')], pay: { goods: { potion: 2 } },
  },
  another_war: {
    level: 21, name: 'There\'s Another War', giver: 'bray', ender: 'highmarch:morrit', minLevel: 20, weight: 0.4,
    text: 'Good news! There\'s another war! In the Highmarch, seventy-two years, and they\'re said to be enjoying it!\n\nOnly I can\'t cry it if I don\'t know the score. Would you ask Chief Varrick, at Stanmoor, who\'s winning?',
    calls: 'Ask it cheerfully!',
    wait: 'Southeast, and then up. If somebody hits you, it\'s probably the war. Ask if it\'s a good one!',
    done: 'Who\'s WINNING? Sit down! Two hundred and thirteen to them, two hundred and twelve to us, and one that landed on the wall!\n\nIt\'s a beautiful war. What\'s yours like? No? Then don\'t tell me before I\'ve got a drink in you.',
    goals: [see('Ask at Stanmoor who\'s winning')], pay: { goods: { potion: 2, stew: 1 } },
  },
};
