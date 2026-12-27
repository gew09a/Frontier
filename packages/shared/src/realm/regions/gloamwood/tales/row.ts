import { by, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who stands looking south, at what; and a garden made of ash. Levels 36 and 37. */
export const ROW: Readonly<Record<string, TaleDraft>> = {
  facing_south: {
    level: 36, name: 'Don\'t Push in Front', giver: 'hobday', after: ['to_candlecross'],
    text: 'I used to teach sums, now I count these. A hundred and sixty-one, all in line, all facing south.\n\nSo, what\'s south? Go to the end of the Row, and look where they\'re looking.',
    calls: 'Show your working! And don\'t push in front!',
    wait: 'Show your working.',
    done: 'A light, a long way down. A window, no shutter, and a woman at it!\n\nA hundred and sixty-one people, to look in at a stranger\'s window. Why hers? Because it\'s the only one that\'s open. I rather wish that it hadn\'t come out so exactly.',
    goals: [{ t: 'explore', area: 'mourners_row', at: by('mourners_row', 's', 110), r: 26, label: 'Looked where they look' }], pay: { gear: ['shoulders', 'hands'] },
  },
  tell_her: {
    level: 37, name: 'She Ought to Know', giver: 'hobday', ender: 'elderwood:hild', after: ['facing_south'], weight: 0.9,
    text: 'If you\'d a hundred and sixty-one people looking in at you every night, you\'d want to know. You might dust.\n\nThere\'s a road round by the west. Find out whose window it is. And ask why it\'s left open.',
    calls: 'Walk toward the light! I believe that\'s generally advised against!',
    wait: 'South. Walk toward the light. I believe that\'s generally advised against, so mind how you go.',
    done: 'A hundred and sixty-one! And I\'ve had washing hung in it. It\'s on the lease, that\'s all I know. A light in every window that isn\'t for you.\n\nBut it won\'t be mine they\'re after. They\'ve two hundred of their own up there, poor souls.',
    goals: [see('Find whose window it is')], pay: { gear: ['neck', 'feet'] },
  },
  marigolds: {
    level: 37, name: 'Against Advice', giver: 'elke', after: ['to_candlecross'], minLevel: 36,
    text: 'I\'ve put in marigolds for nine years, down in the ash. They come up grey, and those great undertakers eat them.\n\nDig me six beds. If one of those birds says it\'s no use, hit it with the spade.',
    calls: 'Deep! Get the glass out! There\'s always glass!',
    wait: 'Deep. Get the glass out. There\'s always glass.',
    done: 'What\'s that you\'ve turned up? A tag, with a lamp on it. Number one! The very first lamp, and it\'s been lying under my marigolds.\n\nGive me that. I\'m going to put it under the compost.',
    goals: [use('ash_bed', 6, 'Beds dug over', 'ashgarden'), kill('undertaker', 6, 'Undertakers hit with a spade', 'ashgarden')], pay: { gear: ['legs', 'waist'] },
  },
  verdict: {
    level: 37, name: 'He Sits on the Wall', giver: 'elke', after: ['marigolds'], hard: true, weight: 1.6,
    text: 'There\'s a big bird sits on my wall. He looks at my beds, and he shakes his head. This year I thought, he\'s right, you know. And I put the trowel down.\n\nGet him off.',
    calls: 'Don\'t look at his face! It\'s a very reasonable face!',
    wait: 'Don\'t look at his face. It\'s a very reasonable face.',
    done: 'He\'s quite small, isn\'t he, off the wall? I found seeds where he sat. Nine years of them. He\'d never even eaten them.\n\nI\'ve put the lot in. I\'ve no idea what they are. I\'m not going to have an opinion about it till June.',
    goals: [kill('verdict', 1, 'The Verdict overturned', 'ashgarden')], pay: { gear: ['weapon', 'back', 'head'], rarity: 'rare' },
  },
};
