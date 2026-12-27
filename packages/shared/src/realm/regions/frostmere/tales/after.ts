import { by, collect, escort, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The people who walk behind the mammoths, and what they do when the mammoths stop. Levels 32 to 35. */
export const AFTER: Readonly<Record<string, TaleDraft>> = {
  stopped: {
    level: 32, name: 'What a Guest Is', giver: 'speaker', ender: 'hurras_first', after: ['arrivals'], weight: 0.5,
    text: 'I\'ll tell you what a guest is, since you\'re one. A guest comes, and brings something, and leaves something, and goes. My people have done it since there were hills. North over the ice in April, south again in October. We don\'t lead the mammoths. Nobody does. We come after.\n\nThis April they got to the lake, and it was wet, and they stopped. They\'re standing there now. My people are standing behind them. It\'s never been up to us before.\n\nGo and see Hurra\'s First. And don\'t thank anybody. It\'s how one says that it\'s over.',
    wait: 'Look for fourteen hills that weren\'t there last week.',
    done: 'You came round behind. Somebody told you.\n\nI was born behind Hurra, and I was the first that year. That\'s my name. It says where I am. She is in front, and then there is me. I have never seen what she sees. I\'ve seen the back of her for fifty-one years.\n\nShe has stopped. I don\'t know what comes after that.',
    goals: [see('Speak with Hurra\'s First')],
  },
  way_round: {
    level: 32, name: 'Where She Can See You', giver: 'hurras_first', after: ['stopped'],
    text: 'There is dry land between the two lakes. One could get round that way, it would be two days more. I know it. The children know it.\n\nShe doesn\'t. She goes where her mother went. I can\'t show her. I have never in my life been in front of her, and I find that my feet won\'t do it.\n\nIf it were somebody else. If somebody walked over to the narrow place, and on as far as the water at the north end, and came back again where she could see. I\'m not asking. I am only saying it where you can hear.',
    wait: 'She\'s watching. She doesn\'t look as if she is. It\'s the ears.',
    done: 'She turned her head when you went, and she turned it back when you came.\n\nI thought that she was lost. She isn\'t lost. I have looked at that back for so long that I can read it like a face. She is waiting. There\'s somebody she won\'t go without. So I counted us last night, and we\'re all here.\n\nI didn\'t count him. We don\'t count him.',
    goals: [explore('neck', 'The narrow place', { r: 26 }), explore('neck', 'The water at the north end', { at: by('neck', 'n', 110, { want: 'shore', within: 90 }), r: 30 })], pay: { gear: ['feet', 'head'] },
  },
  bells: {
    level: 33, name: 'It Says Tonk', giver: 'nobodys', after: ['way_round'],
    text: 'Good morning. You needn\'t bother about my name. There was Oss, and then the First, and the Second, and me. The winter before last Oss got up in the night and walked off, and the other two died looking. So now I\'m Nobody\'s Third. It\'s a sort of joke. It\'s quite a good one, if you\'re not me.\n\nThe mammoths all wear a bell. There are men with saws up along the Long Haul, and they hang the bells on their own harness, for company. It might be that one of them\'s hers. You\'d know it. It\'s cracked. It says "tonk".',
    wait: 'Bring whatever rings. I\'ll know. I walked behind it for thirty years.',
    done: 'Ting. Ting. That\'s a little one, that\'s Bulla\'s calf. Ting.\n\nTonk.\n\nYes. That\'s her. They\'ve sawn through the strap. They\'d never have got near enough if she\'d been standing. So now I know. Everybody tells you it\'s better to know. It isn\'t better, it\'s only shorter.\n\nI\'d still like to see where.',
    goals: [collect(['ivory_man', 'ivory_hook'], 5, 'Harness bells', 'long_haul', 0.5)], pay: { gear: ['neck', 'trinket'] },
  },
  sawn: {
    level: 33, name: 'The Quick', giver: 'hurras_first', after: ['way_round'], weight: 1.3,
    text: 'There are bulls about with no tusks. You may have met one. It will have tried to kill you.\n\nThose men wait until they sleep, and then they saw. They don\'t kill them, a dead one is a lot of meat lying on top of the goods. So he wakes up with the quick laid bare in this wind. If you\'ve ever broken a tooth, you know what he knows.\n\nWe have tar, and moss. Nobody can get near one until he is tired. Four of them. I can\'t ask it of a guest. I have put the pot by the path.',
    wait: 'Wait until he leans. When he leans he\'s done, and he will let you.',
    done: 'They went and stood in the lee, with the sore side out of the wind. One of them came here in the night. He stood behind the tents, at the very back, behind the children, where he had no business to be.\n\nHe was coming after us. I\'ve never heard of that. I lay awake. It is a great responsibility.',
    goals: [useOn('Tar and Moss', 'Packing the wound', 'weak', 'sawn_bull', 4, 'Bulls dressed', 'standing')], pay: { gear: ['shoulders', 'back'] },
  },
  names_on: {
    level: 34, name: 'By the Pound', giver: 'nobodys', after: ['bells'],
    text: 'I followed one of their sledges last night. I\'m good at following. It goes up to the long lake, to the place where they stop. We don\'t go there. I lay in the heather and looked at what was on the sledges.\n\nYou\'d say tusks. But we cut our names in them, on the inside, when we\'re born. It doesn\'t hurt her, it\'s like having your hair cut. Hurra\'s got fifty-one.\n\nThey\'re weighing us out by the pound. I\'d like to take some of us back. Six, that\'s all I could carry. I can\'t pay you. I\'ve got a bell.',
    wait: 'It isn\'t stealing. If anybody asks, say you\'re with the family.',
    done: 'Bulla\'s First, Bulla\'s Second. Sool\'s Fourth, she could whistle. Here\'s somebody who only ever got as far as half a name.\n\nNone of them\'s Oss. So she isn\'t out here, she\'s further in. I\'ve been telling myself that she went in there on her own feet, as they do when they\'re old, and lay down, and nobody touched her.\n\nI notice that I\'m telling it to myself quite loudly.',
    goals: [use('marked_tusk', 6, 'Tusks brought away', 'white_goods'), kill(['ivory_man', 'ivory_hook'], 7, 'Ivory men slain', 'white_goods')], pay: { gear: ['legs', 'chest'] },
  },
  mrs_purchase: {
    level: 35, name: 'What Everything Is Worth', giver: 'hurras_first', after: ['names_on'], hard: true, weight: 1.7,
    text: 'There is a woman up there who buys. She sits before a tent with a pair of scales, and she has a nice way with her. She came to us first. She said, "What do you do with them when they\'re finished?" As if they were plates.\n\nI told her that she was welcome. She stayed for one night, and ate, and asked what everything was worth.\n\nWe have never told a guest to go. But when she went, there was a bell missing from the tent pole. I am telling you this. She has a net, and men, and kegs that go off.',
    wait: 'She will be polite to you. Count your buttons.',
    done: 'She had a book. Sool\'s Second has read it out to us. Combs, four hundred. Umbrella handles. "One set of harmonium keys, sixty-one, for Elkford."\n\nSo there is a woman down there who plays hymns on somebody\'s grandmother.\n\nI thought that I\'d be angry. We went and stood on the bridge, and listened to her. It\'s rather flat. We stayed until the end.',
    goals: [kill('mrs_purchase', 1, 'Mrs Purchase out of business', 'white_goods')], pay: { gear: ['weapon', 'ring', 'legs'], rarity: 'rare' },
  },
  where_they_stop: {
    level: 35, name: 'Where They Stop', giver: 'nobodys', after: ['mrs_purchase', 'sawn'], hard: true, weight: 1.8,
    text: 'The place is in there, behind the winch. They walk in by themselves when they\'re old, and they lie down, or some of them don\'t lie down. We never go nearer than the bend. It isn\'t a rule. It\'s only that nobody\'s ever had a reason to be in front of one.\n\nI think Oss is in there. I\'d like to hang her bell back on her.\n\nThe men with the hooks have still got the path. Would you walk ahead of me? I\'m no use in front. But I\'ve followed all my life, and I can promise you that you won\'t lose me.',
    wait: 'I\'m here. If you stop, I\'ll stop. I can do this all day.',
    done: 'She was in the second row, at the end, standing quite straight, with frost on her eyelashes. Nobody had touched her. There was one place empty beside her, and I stood in it for a while.\n\nThen I came out again, and there was Hurra. She\'d come all that way, and all of them behind her. She looked at me. And she took one step to the side.\n\nSo I\'m to go first. How is that done? Does one just start?',
    goals: [escort('nobodys', 'white_goods', [['ivory_man', 'ivory_hook'], ['pantry_weevil', 'pantry_weevil', 'pantry_weevil'], ['ivory_man', 'ivory_man', 'ivory_hook']], 35, 'Nobody\'s Third brought to the door', 'That\'s near enough. That\'s the bend. I\'ll go on from here by myself. No, stay there, it\'s all right. I want to see what it\'s like.')], pay: { gear: ['chest', 'trinket', 'back'], rarity: 'rare' },
  },
  makers_mark: {
    level: 35, name: 'A Little Owl', giver: 'nill', after: ['mrs_purchase'], hard: true, group: 3, weight: 1.8,
    text: 'I sold a hundred and twenty saws last spring. Long ones, fine in the tooth. I asked the man what for, and he said "timber", and I looked at him, and I looked at the saw, and I took his money.\n\nI put a small owl on everything I make. One of the mammoth people came in yesterday and laid a blade on my counter, with the owl up, and said nothing at all.\n\nThe ivory men have a foreman, Ropewalk Jack. He\'s gone down the hole with his winch and the rest of the saws. I\'d like it to stop. I\'d like it to be me that asked.',
    wait: 'They\'re the best I ever made. You\'ll see that. It\'s the worst part.',
    done: 'He used to come in with his hat in his hand, Jack. "The usual, Mr Nill."\n\nI\'ve melted what you brought back. It made one bell. It isn\'t a very good one, bells aren\'t my trade. I took it up there, and they looked at it for a while, and hung it up with the others.\n\nThey said they\'d carry that. I said it wasn\'t heavy. They said no, it was.',
    goals: [kill('ropewalk_jack', 1, 'Ropewalk Jack stopped', 'white_goods', { inside: 'mammoth_vault' })], pay: { gear: ['weapon', 'hands', 'offhand'], rarity: 'rare' },
  },
  up_and_down: {
    level: 36, name: 'Walking Up and Down', giver: 'hurras_first', after: ['where_they_stop'], hard: true, group: 3, weight: 2,
    text: 'Nobody\'s Third told us what else he saw in there. He didn\'t like to tell you.\n\nThere is one right at the back who doesn\'t stand. She\'s only bones. She goes up and down. We think that she was the first who ever came to that place, and there was nobody in front of her then, and now the saws have woken her she can\'t find where it was.\n\nAll the rest of them came after her. So did we, if you go back far enough. I\'m telling you where she is. I am telling you that she has been walking since the spring.',
    wait: 'When the ground shakes, that\'s the others going by behind her. They keep to their lanes.',
    done: 'She lay down. He went in and looked. She\'d put her head on her feet like a calf.\n\nThere is a thing we say when somebody has done what can\'t be paid. We say, "I\'ll carry that." I\'ve been trying to say it since you came in at the door, and I find it won\'t go. It\'s too big to get hold of.\n\nSo I shall have to do the other thing. Thank you. There. I\'ve never said that before. It\'s quite short.',
    goals: [kill('mother_oss', 1, 'The first one laid down again', 'white_goods', { inside: 'mammoth_vault' })], pay: { gear: ['chest', 'trinket', 'legs'], rarity: 'rare' },
  },
};
