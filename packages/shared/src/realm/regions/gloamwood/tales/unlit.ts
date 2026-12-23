import { by, collect, defend, kill, see, use } from '../../../author.ts';
import type { GoalDraft, TaleDraft } from '../../../draft.ts';

/** Those who put them out, one who cannot get it off, and what the word means. Levels 37 to 41. */
const within = (enemy: string, label: string): GoalDraft => kill(enemy, 1, label, 'abbey_ground', { inside: 'unlit_abbey' });
export const UNLIT: Readonly<Record<string, TaleDraft>> = {
  tin_head: {
    level: 37, name: 'Soup Through the Spout', giver: 'wilkin', after: ['to_candlecross'], minLevel: 36,
    text: 'Hello? Is there somebody, or is that me? I clank. Wilkin. I can\'t see you, it\'s nothing personal.\n\nI joined in the spring. They\'re ever so nice! They sit with you, and nobody\'s loud. And then there\'s a do, at the end, and they take the first lamp you ever put out and set it down over your head, and turn a little key, and you\'re meant to feel a great calm. I felt a great itch. I\'ve been in here since May. I have my soup through the spout.\n\nThe snuffers have all got a key on a string. It\'s bound to be one of them. Five to start with?',
    wait: 'If you find one that says "Wilkin" on it I\'m going to feel very silly.',
    done: 'Not that one. Not that one. Ow. Try the, no. Nor that.\n\nOh. Well, never mind. You get used to it, in a way.\n\nThere\'s a name in here, did you know? On the base, so it\'s right in front of my nose, only it\'s back to front. It\'s taken me since May. It\'s Susan. I put her out, you see, to get in. I do keep wondering if she minded.',
    goals: [collect('snuffer', 5, 'Little keys', 'black_tents', 0.55)], pay: { gear: ['wrists', 'feet'] },
  },
  deacon: {
    level: 38, name: 'You Have to Lean In', giver: 'wilkin', after: ['tin_head'], hard: true, weight: 1.7,
    text: 'It was Deacon Hush who did mine. I should\'ve said. He\'s got such a low voice that you lean in, and you lean in a bit more, and then you\'ve a lantern on.\n\nHe\'ll be at the Blind Church, up north of here. They\'ve bricked up the windows. He goes through the stones there, and he\'s got a list of all the lamps in the town, and he crosses off. When he\'s done with the list he\'s going in to fetch them. He told us like you\'d tell somebody about a birthday.\n\nHe\'s got my key. On his watch chain. Don\'t listen to him, he\'s awfully good.',
    wait: 'Hum. That\'s what I\'d do. Only when I do it, it\'s deafening.',
    done: 'That\'s it. That\'s the size! I can feel it catch. It\'s turning.\n\nNo. No, leave it. Turn it back.\n\nIt\'s only, what is there to look at? You\'d take it off me, and it\'d be just as dark, and I\'d have put her down somewhere. I\'ll have it on a string. I\'ll do it myself when there\'s something to see.',
    goals: [kill('deacon_hush', 1, 'Deacon Hush silenced', 'blind_church')], pay: { gear: ['head', 'shoulders', 'weapon'], rarity: 'rare' },
  },
  heaps: {
    level: 39, name: 'A Barrow With a Good Wheel', giver: 'sorley', after: ['whose'], minLevel: 38,
    text: 'I was the one with the barrow. They put them out, over there in the Works, and write it all down, and I wheeled the empties across to the Heaps, and tipped them. For eleven years. And one night I\'d a stone in the wheel, and I stopped, and there was a noise that didn\'t stop. A sort of ticking. It was the load. They were still cooling.\n\nI haven\'t been back. But they\'ve never been read. Nobody ever read one out before we did it. Would you do seven? Aloud. And look about you, when you say it, at the ones who are standing there. See if anybody turns round.',
    wait: 'Slowly, if you can. The whole name.',
    done: 'Not one? You said "Walter Penhale", and nobody so much as.\n\nIf I went by a window in the town, and there was a lamp in there, there would always be one of them outside, looking. I took it for hunger. So I thought, put it out, and he can go home.\n\nHe didn\'t go home. He only stopped looking.\n\nI whistled, you know. It was a very good barrow.',
    goals: [use('dead_lantern', 7, 'Names read aloud', 'lantern_heaps')], pay: { gear: ['chest', 'hands'] },
  },
  nine_faces: {
    level: 39, name: 'Nine Faces, One Opinion', giver: 'sorley', after: ['heaps'], hard: true, weight: 1.7,
    text: 'You\'ll have heard singing over there. That\'s Evensong. There were nine of us in the first pew, and we used to hold hands. I had a sore throat that week.\n\nIt\'s all one gown now. They go about over the Heaps, and they sing to them, and I used to think that was the only decent thing we did. But listen to what it is. It\'s the word "hush".\n\nWhen the big mouth opens, stop it, if you can. And when they put the cold down in a ring, get in close. The one on the end\'s called Ned. He\'ll be flat.',
    wait: 'He was always flat. We used to nudge him.',
    done: 'You can hear most things from a fire. One of them went, and then the next, and right at the end there was somebody going on by himself for a bar and a half. That was Ned. He never could tell when a thing was over.\n\nI\'ve been trying the tune. It\'s quite a nice tune. I\'ve put other words to it. They\'re about soup.',
    goals: [kill('evensong', 1, 'Evensong ended', 'lantern_heaps')], pay: { gear: ['neck', 'legs', 'back'], rarity: 'rare' },
  },
  not_burnt: {
    level: 40, name: 'What the Word Means', giver: 'sorley', after: ['heaps'], weight: 1.4, minLevel: 38,
    text: 'I\'ll tell you what we\'re called after. Everybody has it wrong, and so did we by the end.\n\nThere\'s a tree by the lake, on this side. It\'s the last one. All the others they tapped, and this one they were saving up, and then the men wouldn\'t go. That\'s the Unlit Tree. It doesn\'t mean dark. It means that nobody\'s burnt it yet. We were to look after it. That was the whole of the rule, there wasn\'t a word in it about anybody\'s lamp.\n\nNow there\'s readers up there who want it to themselves, and there\'s the Chandlery, with a drill. Go and knock. Somebody should ask it, with all that going on, how it is.',
    wait: 'Three times, and then you wait. My gran had that. I never knew what it was from.',
    done: 'It took its time. It would, nobody\'s spoken to it for ninety years. And it dropped you that? All the way down, through the dark, on to your boot.\n\nIt\'s an acorn. Let me sit. We used to have a hymn for this, for the day the tree spoke. Eleven verses. I can\'t think of a line of it. It\'s so small. It\'s got its little hat on.',
    goals: [defend('tree_root', [['trimmer', 'trimmer'], ['masked', 'snuffer'], ['trimmer', 'sitter', 'trimmer'], ['masked', 'evening_voice']], 40, 'Waited till it answered', 'unlit_tree')], pay: { gear: ['ring', 'offhand'] },
  },
  acorn: {
    level: 41, name: 'Take What Falls', giver: 'sorley', ender: 'elke', after: ['not_burnt'], weight: 0.6, minLevel: 39,
    text: 'I can\'t grow things. I had a cactus. And I don\'t like to keep it here, there\'s always someone up in the night, and we are none of us quite sure of ourselves yet about small bright objects.\n\nThere\'s a woman at Ashgarden who\'s stubborn. Take it down to her. You needn\'t say where it comes from, or tell her what it is. She\'ll know what it is. Only tell her that it was given. That it wasn\'t taken. I should like that to be the first thing anybody ever says about it.',
    wait: 'Don\'t put it in a pocket with a hole. I would have.',
    done: 'Give it here. Oh, you\'ve had it in your hand the whole way, it\'s warm. Pointy end down? No. On its side. They sort it out.\n\nGiven? Who by?\n\nRight. Right. You stand there, and be a wall. I\'m not having some great crow come and sit on this. I\'ll be up with it nights for thirty years, I hope you realise that. I\'ve never been so annoyed in my life. Pass me that tent.',
    goals: [see('Take the acorn to Elke')], pay: { goods: { bark: 2, might: 2 } },
  },
  your_lamp_please: {
    level: 40, name: 'Your Lamp, Please', giver: 'sorley', after: ['nine_faces'], hard: true, group: 3, weight: 1.9, minLevel: 39,
    text: 'They\'ll be bringing the carts round. There\'s a new list, there always is after a deacon goes. A hundred and eighty-seven lamps in Candlecross, and every one of them\'s a who, I know that now. I can\'t just go on peeling carrots.\n\nYou get in by the porch. The Doorkeeper asks for your lamp. He\'s not bad, he was a pit pony, more or less. He swallows it. Hit him in the ribs, and he\'ll give it back. And then there\'s the long hall, and a choir that sings one note, and goes up, and up. There\'s three great pipes. Somebody has to stand in each of them. I used to be somebody.',
    wait: 'Don\'t take a torch. It only shows you the torch.',
    done: 'It\'s quiet. I\'ve had that note in my back teeth for eleven years. I keep going to lean on it.\n\nAnd beyond that there\'s the stairs, and at the top of the stairs there\'s Ansgar. He\'ll be writing. He was already old when he took me on. He said, "It\'s quite simple, it\'s only a matter of catching up."',
    goals: [within('doorkeeper', 'The Doorkeeper let off his chain'), within('one_note', 'The Choir of One Note stopped')], pay: { gear: ['chest', 'shoulders', 'weapon'], rarity: 'rare' },
  },
};
