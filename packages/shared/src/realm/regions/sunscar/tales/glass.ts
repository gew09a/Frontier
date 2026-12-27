import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** People with mirrors for faces, where it last rained, and what likes a drum. Levels 31 to 34. */
export const GLASS: Readonly<Record<string, TaleDraft>> = {
  looking_well: {
    level: 31, name: 'You\'re Looking Well', giver: 'aunt',
    text: 'You\'re tired. You\'ve sand in the left eye, and you\'re thinking that this is an odd way to begin. You are also eighty-one and would like to sit down. That last bit was about the one who is speaking. One gets used to it.\n\nThese mirrors are worn so that nobody can say they were looked at first. But there are some who wear them to get close. They\'re camped on the Glass Field. They stand in the road and show people themselves, and while people are looking, somebody else goes through the bags. From the front one can\'t tell. So bring the faces of six of them, and let us both see who you\'ve been talking to.',
    wait: 'West of here. If you meet somebody and take to them at once, hit them.',
    done: 'Look at the back of it. Plaster and string. That\'s a butcher from Saltgate. This one\'s a schoolmaster, he\'s done the edge so neatly.\n\nAnd this is real, this is ours. You knew her mother. You taught her how to grind it, she was the best you ever had, she used to put her tongue out while she did it.\n\nYou\'re angry. No, that was you, that time. Thank you. It\'s nice to have company in it.',
    goals: [collect(['mirror_blade', 'mirror_bow', 'burning_glass'], 6, 'Faces', 'glass_field', 0.55)], pay: { gear: ['head', 'feet'] },
  },
  rain_map: {
    level: 32, name: 'Somebody Being Taken for a Walk', giver: 'aunt', after: ['looking_well'],
    text: 'When the sky strikes sand it leaves a root. Green, hollow, as long as an arm. Everybody thinks we pick them for the knives. You do pick them for the knives. But first it\'s written down where each of them stood, because there\'s never a strike without rain.\n\nThere is a map. You\'re leaning on it, it\'s on the inside of the tent. There\'s a gap still, on the Glass Field, on the north side. Bring six. You\'ve wanted to see this finished since you were a girl, and you would like to do it before the other eye goes. That was about.\n\nYes. You\'re getting quicker.',
    wait: 'Stand it upright in the bag, the way that it grew. It remembers which way is up.',
    done: 'There, and there. Now step back.\n\nHere they\'re lying anyhow, as one drops beans. And from this one on, they go in a line. You see? West. A day\'s walk from each to the next. That isn\'t weather. That\'s somebody being taken for a walk.\n\nAnd here\'s the last of them, that\'s the Pit. The rain struck once there, as hard as she could, and after that she went along. You\'ve known women who did that. In a doorway, with their bag in their hand.',
    goals: [use('sky_glass', 6, 'Sky-glass dug up', 'glass_field')], pay: { gear: ['trinket', 'shoulders'] },
  },
  nobody_you_know: {
    level: 33, name: 'Two Suppers', giver: 'nele', after: ['looking_well'], hard: true, weight: 1.7,
    text: 'A man came in here last week and ordered two suppers. He said there was a fellow coming on behind him and it was him. The same boots, the same limp. They\'d met on the Glass Field and they\'d had a good long chat. And he had told this fellow everything, where he keeps his money, what his wife said when she left, because he said, who can you tell if you can\'t tell yourself?\n\nHe orders the two suppers every night. He eats both. He keeps looking at the flap. That\'s the seer out there who does it, and nobody has ever seen a face behind the glass. Go with somebody who knows you.',
    wait: 'Think of something that you\'d never tell anybody, and don\'t.',
    done: 'What did he look like, then? With it off?\n\nNo? You\'d rather not. You know, that\'s three people now who\'ve said that to me, in just that voice, and all three of them have had a second helping.\n\nI\'ve told him that the fellow isn\'t coming. He thought about it for a bit, and then he said, what, never? And I said, love, he\'s been here since Monday.',
    goals: [kill('nobody_you_know', 1, 'Nobody You Know unmasked', 'glass_field')], pay: { gear: ['weapon', 'offhand', 'hands'], rarity: 'rare' },
  },
  long_swallow: {
    level: 34, name: 'And a Band', giver: 'nele', after: ['out_of_step'], hard: true, group: 2, weight: 1.9,
    text: 'He told you that he lost the last lot? Thirty-one, and a band. They were to play at a wedding in Hook Harbour, my cousin\'s. She waited till the candles were down.\n\nWe call it the Long Swallow. It doesn\'t mind a foot. It minds two feet that agree. The wedding drums are still out there, by the carts in the Long Dunes, they\'re the winding sort, for when the drummer wants his dinner. Set three of them going and it\'ll come up. And then you\'ll have to do something about it, you and whoever\'s with you. Only don\'t stand together, and don\'t whatever you do hit it in time.',
    wait: 'Before it comes, the sand goes smooth. Tahl says it\'s like a sheet being pulled straight. That\'s when you move.',
    done: 'Dead? I\'ll tell him. No. I\'ll let him find out by himself.\n\nWhile you were gone I took him out behind the awning, where nobody could see, and I said, go on, march. Left, right. And he stood there. He got the one foot up. He said, Nele, I can\'t remember how it goes.\n\nSo we did it with me counting. He\'s dreadful at it. There were tears running down his face, and he was ever so out of time. We\'re going to do it again tomorrow.',
    goals: [[use('drum', 3, 'Drums set going', 'long_dunes')], [kill('long_swallow', 1, 'The Long Swallow slain', 'long_dunes')]], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  // ── For when the way down is open. Nothing waits for it. ──
  last_bolt: {
    level: 33, name: 'It Has Not Landed', giver: 'aunt', after: ['rain_map'], hard: true, group: 3, weight: 1.7,
    text: 'You\'ll have seen the Pit. There\'s a way down now, somebody has cut steps. There\'s light under there at night. Not fire.\n\nIt\'s the last bolt. It came down on the day the rain left, and the sand shut over it, and it has been going round and round in there ever since, looking for the ground. It thinks that it\'s still raining. There\'s a man down there who has a wheel, a polisher. He sells what it breaks off.\n\nStop his wheel, and take a copper rod with you. Lead the bolt down into the ground. You held it in your hand once, through the glass, when you were small. It was like holding a bird.',
    wait: 'Hold the rod low and let it come to you. It has had two hundred years of missing.',
    done: 'You heard it from up here. One. Quite a small one, at the end, when it finally got there. And afterwards there was that smell. You don\'t know what that is, do you? You\'re too young. That was about. No. No, it wasn\'t, it was about both of us.\n\nThat was what it smells like, before.',
    goals: [kill('the_polisher', 1, 'The wheel stopped', 'glass_field', { inside: 'glass_pit' }), kill('the_last_bolt', 1, 'The Last Bolt led to ground', 'glass_field', { inside: 'glass_pit' })], pay: { gear: ['weapon', 'trinket', 'shoulders'], rarity: 'epic', ilvl: 35 },
  },
};
