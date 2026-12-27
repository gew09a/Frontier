import { by, collect, defend, kill, see, use } from '../../../author.ts';
import type { GoalDraft, TaleDraft } from '../../../draft.ts';

/** Those who put them out, one who cannot get it off, and what the word means. Levels 37 to 41. */
const within = (enemy: string, label: string): GoalDraft => kill(enemy, 1, label, 'abbey_ground', { inside: 'unlit_abbey' });
export const UNLIT: Readonly<Record<string, TaleDraft>> = {
  tin_head: {
    level: 37, name: 'Soup Through the Spout', giver: 'wilkin', after: ['to_candlecross'], minLevel: 36,
    text: 'Hello? Is that me? I clank. They set a lantern over your head, and turn a key, and you\'re meant to feel a great calm. I felt a great itch.\n\nThe snuffers have the keys. Fetch five?',
    calls: 'If one says "Wilkin" on it I\'m going to feel very silly!',
    wait: 'If you find one that says "Wilkin" on it I\'m going to feel very silly.',
    done: 'Not that one. Ow. Nor that. Well, you get used to it.\n\nThere\'s a name in here, on the base, right in front of my nose. It\'s Susan. I put her out, you see, to get in. I do keep wondering if she minded.',
    goals: [collect('snuffer', 5, 'Little keys', 'black_tents', 0.55)], pay: { gear: ['wrists', 'feet'] },
  },
  deacon: {
    level: 38, name: 'You Have to Lean In', giver: 'wilkin', after: ['tin_head'], hard: true, weight: 1.7,
    text: 'It was Deacon Hush who did mine. You lean in, and you lean in a bit more, and then you\'ve a lantern on.\n\nHe\'s at the Blind Church, north of here, with a list of every lamp in town. And my key.',
    calls: 'Hum! Don\'t listen to him, he\'s awfully good!',
    wait: 'Hum. That\'s what I\'d do. Only when I do it, it\'s deafening.',
    done: 'That\'s the one! It\'s turning. No. Turn it back. You\'d take it off me, and it\'d be just as dark, and I\'d have put her down somewhere.\n\nI\'ll have the key on a string. I\'ll do it myself when there\'s something to see.',
    goals: [kill('deacon_hush', 1, 'Deacon Hush silenced', 'blind_church')], pay: { gear: ['head', 'shoulders', 'weapon'], rarity: 'rare' },
  },
  heaps: {
    level: 39, name: 'A Barrow With a Good Wheel', giver: 'sorley', after: ['whose'], minLevel: 38,
    text: 'They put the lamps out, and I tipped the empties on the Heaps. One night I could hear them ticking. They were still cooling.\n\nNobody read the names. Would you read seven? Aloud?',
    calls: 'Slowly! The whole name! And see if anybody turns round!',
    wait: 'Slowly, if you can. The whole name.',
    done: 'Not one? They used to stand at the windows, looking in. I took it for hunger. So I thought, put it out, and he can go home. He didn\'t go home. He only stopped looking.\n\nI whistled, you know. It was a very good barrow.',
    goals: [use('dead_lantern', 7, 'Names read aloud', 'lantern_heaps')], pay: { gear: ['chest', 'hands'] },
  },
  nine_faces: {
    level: 39, name: 'Nine Faces, One Opinion', giver: 'sorley', after: ['heaps'], hard: true, weight: 1.7,
    text: 'That singing at the Heaps is Evensong. I sang in that choir. I had a sore throat that week. The rest share one gown now.\n\nThere\'s only the one word, and it\'s "hush". Stop it, if you can.',
    calls: 'The one on the end\'s called Ned! He\'ll be flat!',
    wait: 'Ned was always flat. We used to nudge him.',
    done: 'At the end somebody was going on by himself for a bar and a half. That was Ned. He never could tell when a thing was over.\n\nIt\'s quite a nice tune. I\'ve put other words to it. They\'re about soup.',
    goals: [kill('evensong', 1, 'Evensong ended', 'lantern_heaps')], pay: { gear: ['neck', 'legs', 'back'], rarity: 'rare' },
  },
  not_burnt: {
    level: 40, name: 'What the Word Means', giver: 'sorley', after: ['heaps'], weight: 1.4, minLevel: 38,
    text: 'There\'s one tree left, by the lake, that they never tapped. The Unlit Tree. It only means that nobody\'s burnt it yet.\n\nNow the Chandlery\'s up there, with a drill. Go and knock. Somebody should ask how it is.',
    calls: 'Three times, and then you wait! However long it takes!',
    wait: 'Three times, and then you wait. My gran had that. I never knew what it was from.',
    done: 'Nobody\'s spoken to it for ninety years. And it dropped you that? On to your boot? It\'s an acorn. Let me sit.\n\nWe had a hymn for the day the tree spoke. I can\'t think of a line of it. It\'s got its little hat on.',
    goals: [defend('tree_root', [['trimmer', 'trimmer'], ['masked', 'snuffer'], ['trimmer', 'sitter', 'trimmer'], ['masked', 'evening_voice']], 40, 'Waited till it answered', 'unlit_tree')], pay: { gear: ['ring', 'offhand'] },
  },
  acorn: {
    level: 41, name: 'Take What Falls', giver: 'sorley', ender: 'elke', after: ['not_burnt'], weight: 0.6, minLevel: 39,
    text: 'I can\'t grow things. I had a cactus. Take the acorn down to that stubborn woman at Ashgarden.\n\nOnly tell her that it was given. I should like that to be the first thing anybody ever says about it.',
    calls: 'Don\'t put it in a pocket with a hole! I would have!',
    wait: 'Don\'t put it in a pocket with a hole. I would have.',
    done: 'Give it here. You\'ve had it in your hand the whole way, it\'s warm. Pointy end down? No. On its side. They sort it out. Given? Right.\n\nI\'ll be up with it nights for thirty years, I hope you realise that. Pass me that tent.',
    goals: [see('Take the acorn to Elke')], pay: { goods: { bark: 2, might: 2 } },
  },
  your_lamp_please: {
    level: 40, name: 'Your Lamp, Please', giver: 'sorley', after: ['nine_faces'], hard: true, group: 3, weight: 1.9, minLevel: 39,
    text: 'A hundred and eighty-seven lamps in Candlecross, and every one of them\'s a who. I can\'t just go on peeling carrots.\n\nGo into the Abbey. There\'s the Doorkeeper, and then the choir, all on one note. Take friends.',
    calls: 'He swallows your lamp! Hit him in the ribs, and he\'ll give it back!',
    wait: 'Don\'t take a torch. It only shows you the torch.',
    done: 'It\'s quiet. I\'ve had that note in my back teeth for eleven years. I keep going to lean on it.\n\nAnd up the stairs there\'s Ansgar, writing. He took me on. He said, "It\'s quite simple, it\'s only a matter of catching up."',
    goals: [within('doorkeeper', 'The Doorkeeper let off his chain'), within('one_note', 'The Choir of One Note stopped')], pay: { gear: ['chest', 'shoulders', 'weapon'], rarity: 'rare' },
  },
};
