import { escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Mossmouth: oil from no fish, a clerk who wants to be stolen, and whose name is on the paper. Levels 16 to 18. */
export const HARBOUR: Readonly<Record<string, TaleDraft>> = {
  follow_nose: {
    level: 16, name: 'Till Your Eyes Water', giver: 'mab', ender: 'petra', after: ['notice'], weight: 0.4,
    text: 'I don\'t repeat what I hear. But Mossmouth\'s got new roofs. Slate! And it isn\'t the leather.\n\nGo and see Petra Vell at the tan pits, west down the river. Say Mab sent you.',
    calls: 'If you can still smell the river you\'re not there yet!',
    wait: 'If you can still smell the river you\'re not there yet.',
    done: 'Mab! Does she still tell the one with the goat? There were two goats. The other one was hers.\n\nSlate, yes. And one ship a month, down to her marks when she goes. I\'ve stood here and thought, what with?',
    goals: [see('Speak with Petra Vell in Mossmouth')],
  },
  fish_oil: {
    level: 16, name: 'Oil From No Fish', giver: 'odger', after: ['follow_nose'],
    text: 'Fish oil. That\'s what\'s chalked on them. Three hundred barrels, out on the Spill. I made those barrels. Last week I rolled one, and it never slopped. Oil slops.\n\nKnock the bung out of five, and look.',
    calls: 'And knock it back in, would you! That\'s nice work!',
    wait: 'Get your thumb over it if it comes quick. Then have a look at your thumb.',
    done: 'Don\'t wipe it off! That\'s resin, that\'s never this year\'s. You can see your own bones through it.\n\nI\'ve a lump the size of a pea, still going after thirty-one years. And they\'ve got three hundred barrels. How big\'s the hole?',
    goals: [use('oil_barrel', 5, 'Barrels looked into', 'spill')], pay: { gear: ['waist', 'hands'] },
  },
  clerk: {
    level: 17, name: 'Lost in Transit', giver: 'ambrose', ender: 'petra', after: ['fish_oil'],
    text: 'I wish to leave the Company. The last man to give notice was found in a vat.\n\nI therefore propose to be stolen. If you would walk me to Mossmouth, and if it looked like force, I should be obliged.',
    calls: 'I shall protest a little as we go! Kindly take no notice!',
    wait: 'I shall protest a little as we go. Kindly take no notice.',
    done: 'He\'s round the back with his feet in a bucket, telling my girls about double entry. They\'re spellbound.\n\nHe\'s got a ledger, and he went pink. He says it\'d be better if we had it from the paper.',
    goals: [escort('ambrose', 'mossmouth', [['tapper', 'company_shot'], ['tapper', 'tapper']], 17, 'Ambrose Finch stolen', 'That is a tan pit. That is really the most dreadful smell. I don\'t believe I have ever been so glad of anything.')], pay: { gear: ['back', 'wrists'] },
  },
  in_writing: {
    level: 17, name: 'Somebody Said Yes', giver: 'petra', after: ['clerk'],
    text: 'Somebody said they could. You can\'t take three hundred men into that wood on the quiet.\n\nThere\'s a strongbox in their tents on the Spill, with a contract in. Get me both copies, and duck a few of those fellows.',
    calls: 'If there\'s a third I\'ll have that as well! They\'ve been washing in my pits!',
    wait: 'Two copies. If there\'s a third I\'ll have that as well.',
    done: '"Two hundred trees, in the far part, where it will not be seen." And they paid in flour. I remember that flour. We all had it.\n\nI know that O. She never quite joins it up. Oh, you silly woman. Oh, love.',
    goals: [use('strongbox', 2, 'Copies of the contract', 'spill'), kill(['tapper', 'company_shot', 'cooper'], 8, 'Company men ducked', 'spill')], pay: { gear: ['legs', 'head'] },
  },
  factor: {
    level: 18, name: 'The Company Regrets', giver: 'sculley', after: ['in_writing'], hard: true, weight: 1.7,
    text: 'They only want the harbour till the wood\'s finished, Mr Prewett said. And he\'s got my bell.\n\nHe\'s in the big tent on the Spill, and he throws fire about. If you could see that he\'s, well. Finished.',
    calls: 'He\'ll say "kindly"! Don\'t let it get to you, it got to me!',
    wait: 'He\'ll say "kindly". Don\'t let it get to you, it got to me.',
    done: 'My bell! He\'d not even polished it.\n\nThere\'s half a letter here. It says the Rows are as good as dry, and it\'s all hands to the Heart now. It ought to see them through to spring. What are they going to do in the summer?',
    goals: [kill('factor_prewett', 1, 'Factor Prewett slain', 'spill')], pay: { gear: ['weapon', 'offhand', 'head'], rarity: 'rare' },
  },
  signed: {
    level: 18, name: 'An O That Doesn\'t Close', giver: 'petra', ender: 'oda', after: ['in_writing'], weight: 0.9,
    text: 'I can\'t take it to her. I\'d shout, and then I\'d cry, and she\'d make me tea. You\'re a stranger. That\'s what strangers are for.\n\nTake both copies to Rootholm, and put them in front of Oda.',
    calls: 'Don\'t say anything! She\'ll know by how you\'re holding it!',
    wait: 'Both copies. She\'ll look for the second one.',
    done: 'Yes. That is my O.\n\nWe had boiled the harness. He came with one cart of flour. And I did not ask the trees, because I knew what they would say. I would do it again. That is what I lie awake over.',
    goals: [see('Lay the contract before Oda')], pay: { goods: { potion: 2 } },
  },
};
