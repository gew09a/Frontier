import { escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Mossmouth: oil from no fish, a clerk who wants to be stolen, and whose name is on the paper. Levels 16 to 18. */
export const HARBOUR: Readonly<Record<string, TaleDraft>> = {
  follow_nose: {
    level: 16, name: 'Till Your Eyes Water', giver: 'mab', ender: 'petra', after: ['notice'], weight: 0.4,
    text: 'So you\'re asking who\'s been taking things. Well! I don\'t repeat what I hear. But Mossmouth\'s got new roofs. Slate! And nobody\'s wearing more shoes that I\'ve noticed, so it isn\'t the leather.\n\nYou go and see Petra Vell at the tan pits. Say Mab sent you, and say she still owes me for the wedding. Not hers. It\'s a long story and it finishes with a goat. West down the river, till your eyes water.',
    wait: 'If you can still smell the river you\'re not there yet.',
    done: 'Mab! Does she still tell the one with the goat? There were two goats. She always leaves out the other one, because it was hers.\n\nSlate, yes. That\'s Sculley, he\'s got slate and a brass bell. One ship a month, and she sits down to her marks in the water when she goes, and I\'ve stood here and thought, what with? There\'s bark in Mossmouth and there\'s hides. I know where both of those are. I\'m generally in them.',
    goals: [see('Speak with Petra Vell in Mossmouth')],
  },
  fish_oil: {
    level: 16, name: 'Oil From No Fish', giver: 'odger', after: ['follow_nose'],
    text: 'Fish oil. That\'s what\'s chalked on them. Three hundred barrels, out on the Spill.\n\nI made those barrels. Good oak, twenty gallon, tight as a drum. And last week I rolled one for them, as a favour, and it never slopped. Oil slops. And who\'s fishing? You\'ve seen the harbour. There\'s Sculley, and he does it to get out of the house.\n\nKnock the bung out of five and look. And then knock it back in, would you. That\'s nice work.',
    wait: 'Get your thumb over it if it comes quick. Then have a look at your thumb.',
    done: 'Don\'t wipe it off! Give me your hand here. What d\'you mean, light?\n\nOh, that\'s never. That\'s resin. That\'s old, that\'s not this year\'s, nor my grandfather\'s. You can see your own bones through it. I\'ve a lump the size of a pea that I was given for my wedding, and it\'s still going, on the shelf there, thirty-one years.\n\nAnd they\'ve got three hundred barrels. How big\'s the hole?',
    goals: [use('oil_barrel', 5, 'Barrels looked into', 'spill')], pay: { gear: ['waist', 'hands'] },
  },
  clerk: {
    level: 17, name: 'Lost in Transit', giver: 'ambrose', ender: 'petra', after: ['fish_oil'],
    text: 'To whom it may concern, which I very much hope is you. I wish to leave the Company. The period of notice is five years, and the last man to give it was found in a vat. He is quite well preserved.\n\nI therefore propose to be stolen. It happens to goods all the time, there is a column for it. If you would walk with me to Mossmouth, and if it looked at all like force, I should be obliged. I have packed. It is only the one case, and that is mostly the ledger.',
    wait: 'I shall protest a little as we go. Kindly take no notice.',
    done: 'He\'s round the back with his feet in a bucket, telling my girls about double entry. They\'re spellbound. I\'d say by Friday one of them will have asked him to a dance.\n\nHe\'s put his ledger on my table and he won\'t say what\'s in it. He went pink. He says there\'s a paper goes with it, and it would be better if we had it from the paper.',
    goals: [escort('ambrose', 'mossmouth', [['tapper', 'company_shot'], ['tapper', 'tapper']], 17, 'Ambrose Finch stolen', 'That is a tan pit. That is really the most dreadful smell. I don\'t believe I have ever been so glad of anything.')], pay: { gear: ['back', 'wrists'] },
  },
  in_writing: {
    level: 17, name: 'Somebody Said Yes', giver: 'petra', after: ['clerk'],
    text: 'This says who was paid. It doesn\'t say who said they could. And somebody did. You can\'t take three hundred men into that wood and nobody hear the hammering.\n\nHe says there\'s a strongbox in the tents out there, and a contract in it. Two copies. Get me the pair. I don\'t want one left lying about for somebody to find who\'s not as nice as me. And duck a few of those fellows while you\'re there. They\'ve been washing in my pits.',
    wait: 'Two copies. If there\'s a third I\'ll have that as well.',
    done: '"Two hundred trees, standing, in the far part, where it will not be seen." Two hundred. And they\'ve not paid money for it. They\'ve paid in flour. Come round by sea, in January, three winters back.\n\nI remember that flour. We all had it. We said, wasn\'t that lucky.\n\nI know that O. She starts it at the bottom and she never quite joins it up. Oh, you silly woman. Oh, love.',
    goals: [use('strongbox', 2, 'Copies of the contract', 'spill'), kill(['tapper', 'company_shot', 'cooper'], 8, 'Company men ducked', 'spill')], pay: { gear: ['legs', 'head'] },
  },
  factor: {
    level: 18, name: 'The Company Regrets', giver: 'sculley', after: ['in_writing'], hard: true, weight: 1.7,
    text: 'They\'ve stopped work on the harbour wall. Well. They\'d not started. I went over to ask, I took my drawing, and Mr Prewett was ever so civil. He said that they\'d only want the harbour till the wood was finished, and after that they wouldn\'t be wanting it.\n\nI said, how d\'you mean, finished?\n\nI\'d like my bell back. I lent it him for the light on the end of the wall. He\'s in the big tent on the Spill. He throws fire about, and then he puts it down as breakages. If you could see that he\'s, well. Finished. I\'ve never said anything like that before.',
    wait: 'He\'ll say "kindly". Don\'t let it get to you, it got to me.',
    done: 'My bell! He\'d not even polished it.\n\nThey\'ll send another one, won\'t they? That sort\'s like gulls. But there\'s half a letter here. It says the Rows are as good as dry, and it\'s all hands to the Heart now. The Heart! You can see it from Oda\'s door. Nobody goes near, it\'s manners. It says it ought to see them through to spring.\n\nWhat are they going to do in the summer?',
    goals: [kill('factor_prewett', 1, 'Factor Prewett slain', 'spill')], pay: { gear: ['weapon', 'offhand', 'head'], rarity: 'rare' },
  },
  signed: {
    level: 18, name: 'An O That Doesn\'t Close', giver: 'petra', ender: 'oda', after: ['in_writing'], weight: 0.9,
    text: 'I can\'t take it to her. I\'ve known her since we\'d both got plaits. I\'d shout, and after that I\'d cry, and she\'d make me tea.\n\nYou\'re a stranger. That\'s what strangers are for. Take it up to Rootholm and put it in front of her, both of them, and don\'t say anything. And if there\'s people in the longhouse, wait. She\'ll send them out herself. She\'ll know what it is by how you\'re holding it.',
    wait: 'Both copies. She\'ll look for the second one.',
    done: 'Yes. That is my O.\n\nThere was nothing left. We had boiled the harness. He came with a contract and one cart of flour to show me, and I thought, two hundred, far in, nobody need know. And I did not ask. I knew what the answer would be, you see.\n\nNobody died that winter. You will have heard them say it, they are proud of it. I would do it again. That is what I lie awake over. It isn\'t that I did it.',
    goals: [see('Lay the contract before Oda')], pay: { goods: { potion: 2 } },
  },
};
