import { collect, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the Single Season Company owes, whom it pays, and how long it has been dead. Levels 29 to 31. */
export const COMPANY: Readonly<Record<string, TaleDraft>> = {
  paper_money: {
    level: 29, name: 'Payable Next Season', giver: 'berta',
    text: 'Nine years the Company\'s had my mules, and this is what I get. "Payable next season." I\'ve papered the privy with them. I\'m not joking, go and look, it\'s very restful.\n\nThe men up at the Sluices get the same, and some of those have families. Only each of them thinks it\'s just him. I\'ve never had one show me his, they go red. So get me six. You\'ll have to knock them down for it. I want to lay the whole lot out on a floor and see whose name is at the bottom.',
    wait: 'Folded very small. It\'ll be in with whatever they\'ve got of their mother\'s.',
    done: 'That\'s the overseer\'s fist. Stobbs. And that\'s Stobbs, and that\'s Stobbs. Nine years of Stobbs, and not one of them signed by the factor.\n\nSo either Harbottle doesn\'t know that they\'re not paid, and he\'s a fool, or he does know, and he\'s something else. He takes his hat off to the mules. Every time, to each of them. I wouldn\'t have thought it of a man like that.',
    goals: [collect(['season_man', 'season_shot'], 6, 'Notes of hand', 'sluices', 0.55)], pay: { gear: ['waist', 'legs'] },
  },
  resigned: {
    level: 29, name: 'Sundries', giver: 'percy', after: ['paper_money'],
    text: 'I\'ll give you the figures. When I came out here the river gave us two baskets of jade a week. Now it\'s seven. It washes out of the hills. More rain, more jade, I drew a graph of it, it\'s a lovely curve.\n\nThen I noticed that below the Sluices there used to be a village. Two villages. The curve goes through them. I resigned that afternoon. Would you knock out five of the sluice boards for me? And see to the men. I mean, I don\'t mean see to them. Well. They\'ll object.',
    wait: 'Hit them on the left. They were put in by a right-handed man, I was there, I held the nails.',
    done: 'It\'s running clear. It\'s dropped, can you hear? About an inch. I had to sit on my hands so as not to write it down.\n\nI used to say it\'s only weather. Nobody\'s to blame for weather. But there\'s an entry I was never to ask about, every ninth day, as regular as a clock, and it\'s been going up for three years. "Sundries, for rain."',
    goals: [use('sluice_board', 5, 'Sluice boards knocked out', 'sluices'), kill(['season_man', 'season_shot'], 6, 'Season men driven off', 'sluices')], pay: { gear: ['chest', 'shoulders'] },
  },
  follow_money: {
    level: 30, name: 'Of Course It Is Numbered', giver: 'percy', after: ['resigned'],
    text: 'Every ninth day a man goes out by the north gate of the Sluices with a purse, and he comes home without it. I followed him once, as far as the first tree. I\'m not built for it.\n\nHe goes up by the Nine Gutters, and round behind the temple to a place they call the Loud House. Would you go and stand in both, and tell me whose door it is? And if anybody there is carrying Company silver, I should like five pieces of it back. It\'s numbered. Of course it\'s numbered. I numbered it.',
    wait: 'If anybody asks, say you\'re lost. I\'ve always found it to be very nearly true.',
    done: 'Four hundred and nine. Four hundred and ten. Those are mine.\n\nThey rang nine bells a day up there, and that was the rain. Then somebody wanted a little more of it, just for the season, and asked them what it would cost. It isn\'t even a wicked sum. It\'s what we spend on lamp oil.\n\nI\'ve something awful to ask you. Would you tell me that it was Stobbs? You needn\'t mean it. Just say it was Stobbs.',
    goals: [[explore('gutters', 'The way by the Nine Gutters', { r: 40 }), explore('loud_house', 'Whose door it is', { r: 40 })], [collect(['bell_spear', 'bell_singer', 'bell_hauler'], 5, 'Numbered silver', 'loud_house', 0.6)]], pay: { gear: ['neck', 'back'] },
  },
  received: {
    level: 30, name: 'Received With Thanks', giver: 'percy', ender: 'factor', after: ['follow_money', 'telling'], weight: 0.7,
    text: 'This came out of that ship. A whole sack for the Company, nine years old, and on top of it there\'s a letter that I\'ve seen before. I\'d know it anywhere. There\'s a copy in the factor\'s desk. I came on it my first week, and he said, that\'s private, Mr. Fennimore, and he moved the blotter over it.\n\nI never asked. I\'m asking now, only I\'m asking from here. Would you take it to him? Put it on the blotter and don\'t say anything. He\'ll straighten it. After that he\'ll talk.',
    wait: 'He\'ll offer you a chair. It\'s a good sign, if he offers you a chair.',
    done: 'Ah. Do sit down.\n\n"We regret to inform our agents that the Company has ceased to exist." Yes. It came by another ship, the same week. There were sixty men out at the Sluices, and it was raining, and I thought, I shall tell them when I have made up the month. And then one must make up the next.\n\nIt is all here. Nine years, every penny. I never touched it, I could not think whose it was.',
    goals: [{ t: 'talk', label: 'Put the letter on his blotter' }], pay: { goods: { bark: 2, might: 2 } },
  },
  nine_seasons: {
    level: 31, name: 'Less Breakages', giver: 'factor', after: ['received'],
    text: 'It would seem to be theirs. I have been through it twice, and there is nobody else left for it to belong to.\n\nI have made up packets. Nine seasons\' wages each, less breakages. I went out to the gate this morning, with my hat in my hand, and said that they were to be paid, and somebody threw a shovel. One sees it from their side. So I am afraid you will have to sit them down first. When a man has stopped getting up, put it in his hand and tell him that it is all there. He will want to count it. Do let him count it.',
    wait: 'I did wonder about the breakages. I have left them in. They would think it odd, otherwise.',
    done: 'Did they count it? I\'m glad. I should have been sorry if they had not.\n\nOne of them came to the window here. He had a black eye. He said, "What do we do now, then?" And I said that I hadn\'t the least idea, and we stood there, both of us, looking at the rain.\n\nI don\'t believe I had said that to anybody since I was a boy.',
    goals: [useOn('Nine Seasons\' Pay', 'Putting it in his hand', 'weak', ['season_man', 'season_shot'], 7, 'Men paid in full', 'sluices')], pay: { gear: ['ring', 'hands'] },
  },
  stobbs: {
    level: 31, name: 'Overseer, Unpaid', giver: 'percy', after: ['received'], hard: true, weight: 1.7,
    text: 'Stobbs knew. He opens the factor\'s post, he always has. He\'s signed "next season" for sixty men, and told every one of them that it was only him. And he wasn\'t stealing it, that\'s what\'s so queer. He\'s been waiting for the old man to die. Then there\'s a strongroom with nine years in it, and just one person who knows that it\'s nobody\'s.\n\nHe\'s moved his bed up to the watch post, and he\'s got the powder in there with him. He\'s been asking what the factor has for breakfast. I\'m a clerk. I can\'t so much as kill a wasp.',
    wait: 'He throws the net first, and then he takes his time about it. He takes his time about everything.',
    done: 'He had a calendar in there. He\'d been marking down the old man\'s cough. How many times a day, in red.\n\nSixty men, and it never crossed my mind to put their notes side by side, and I was the one who did the filing. I\'ve been asking myself what I would have done, with a strongroom that belonged to nobody. I\'m rather afraid that I would have numbered it.',
    goals: [kill('stobbs', 1, 'Halk Stobbs stopped', 'sluices')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};
