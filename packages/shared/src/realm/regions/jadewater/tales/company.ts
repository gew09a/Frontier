import { collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the Single Season Company owes, whom it pays, and how long it has been dead. Levels 29 to 31. */
export const COMPANY: Readonly<Record<string, TaleDraft>> = {
  paper_money: {
    level: 29, name: 'Payable Next Season', giver: 'berta', after: ['moth_dust'],
    text: 'Nine years the Company\'s had my mules, and this is what I get. "Payable next season." I\'ve papered the privy with them.\n\nThe men at the Sluices get them too, and each thinks it\'s just him. Get me six of theirs.',
    calls: 'It\'ll be in with whatever they\'ve got of their mother\'s!',
    wait: 'Folded very small. It\'ll be in with whatever they\'ve got of their mother\'s.',
    done: 'Stobbs, the overseer. And Stobbs, and Stobbs. And not one of them signed by the factor.\n\nSo either Harbottle doesn\'t know that they\'re not paid, or he does. He takes his hat off to my mules. I wouldn\'t have thought it of him.',
    goals: [collect(['season_man', 'season_shot'], 6, 'Notes of hand', 'sluices', 0.55)], pay: { gear: ['waist', 'legs'] },
  },
  resigned: {
    page: 9, level: 29, name: 'Sundries', giver: 'percy', after: ['moth_dust'],
    text: 'Somebody who\'d pay to keep her? Oh dear. I\'ve got it in figures. More rain, more jade in the river. It\'s a lovely curve, and there are two villages under it.\n\nI resigned that afternoon. Would you knock out five of the sluice boards?',
    calls: 'The men will object! Hit the boards on the left!',
    wait: 'Hit them on the left. They were put in by a right-handed man, I was there, I held the nails.',
    done: 'It\'s dropped an inch. I had to sit on my hands so as not to write it down.\n\nThere\'s an entry I was never to ask about. "Sundries, for rain." So she\'s the rain, your guest. And we pay Lantern Steps to keep her awake.',
    goals: [use('sluice_board', 5, 'Sluice boards knocked out', 'sluices'), kill(['season_man', 'season_shot'], 6, 'Season men driven off', 'sluices')], pay: { gear: ['chest', 'shoulders'] },
  },
  follow_money: {
    level: 31, name: 'Of Course It Is Numbered', giver: 'percy', after: ['resigned'],
    text: 'Every ninth day a man goes out with a purse, and comes home without it. I followed him, as far as the first tree.\n\nBy the Nine Gutters, to the Loud House. Whose door is it? And bring me five pieces of our silver.',
    calls: 'It\'s numbered! Of course it\'s numbered! I numbered it!',
    wait: 'If anybody asks, say you\'re lost. I\'ve always found it to be very nearly true.',
    done: 'Four hundred and nine. Four hundred and ten. Those are mine.\n\nThey rang nine bells a day, and somebody asked them what a tenth would cost. It\'s what we spend on lamp oil. Would you tell me it was Stobbs? You needn\'t mean it.',
    goals: [[explore('gutters', 'The way by the Nine Gutters', { r: 40 }), explore('loud_house', 'Whose door it is', { r: 40 })], [collect(['bell_spear', 'bell_singer', 'bell_hauler'], 5, 'Numbered silver', 'loud_house', 0.6)]], pay: { gear: ['neck', 'back'] },
  },
  received: {
    level: 31, name: 'Received With Thanks', giver: 'percy', ender: 'factor', after: ['follow_money', 'telling'], weight: 0.7,
    text: 'A letter off that ship, nine years old, and I\'ve seen it before. There\'s a copy in the factor\'s desk. He moved the blotter over it.\n\nI never asked. I\'m asking now, from here. Put it on the blotter, and don\'t say anything.',
    calls: 'It\'s a good sign if he offers you a chair!',
    wait: 'He\'ll offer you a chair. It\'s a good sign, if he offers you a chair.',
    done: 'Ah. Do sit down. "The Company has ceased to exist." Yes. There were sixty men, and I thought, I shall tell them when I have made up the month.\n\nIt is all here. Nine years, every penny. I could not think whose it was.',
    goals: [{ t: 'talk', label: 'Put the letter on his blotter' }], pay: { goods: { bark: 2, might: 2 } },
  },
  nine_seasons: {
    level: 31, name: 'Less Breakages', giver: 'factor', after: ['received'],
    text: 'It would seem to be theirs. I went to the gate with my hat in my hand, and said so, and somebody threw a shovel.\n\nSo you will have to sit them down first. Do let them count it.',
    calls: 'Less breakages! They would think it odd, otherwise!',
    wait: 'I did wonder about the breakages. I have left them in. They would think it odd, otherwise.',
    done: 'Did they count it? I\'m glad.\n\nOne of them came to the window here. He said, "What do we do now, then?" And I said that I hadn\'t the least idea, and we stood there, both of us, looking at the rain.',
    goals: [useOn('Nine Seasons\' Pay', 'Putting it in his hand', 'weak', ['season_man', 'season_shot'], 7, 'Men paid in full', 'sluices')], pay: { gear: ['ring', 'hands'] },
  },
  stobbs: {
    level: 31, name: 'Overseer, Unpaid', giver: 'percy', after: ['received'], hard: true, weight: 1.7,
    text: 'Stobbs knew. He opens the factor\'s post. He\'s been waiting for the old man to die, and then there\'s a strongroom that\'s nobody\'s.\n\nHe\'s moved his bed up to the watch post. He\'s been asking what the factor has for breakfast.',
    calls: 'I\'m a clerk! I can\'t so much as kill a wasp!',
    wait: 'He throws the net first, and then he takes his time about it. He takes his time about everything.',
    done: 'He had a calendar in there. He\'d been marking down the old man\'s cough. How many times a day, in red.\n\nI\'ve been asking myself what I would have done, with a strongroom that belonged to nobody. I\'m rather afraid that I would have numbered it.',
    goals: [kill('stobbs', 1, 'Halk Stobbs stopped', 'sluices')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};
