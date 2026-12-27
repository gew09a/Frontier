import { collect, escort, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Provident Rendering Company, which has thought about what comes after, and somebody who has never been told whose he is. Levels 47 to 49. */
export const EGGS: Readonly<Record<string, TaleDraft>> = {
  visitors: {
    level: 47, name: 'A Cheerful Prospect', giver: 'cosima',
    text: 'Have you thought about what comes after? People don\'t like to. I\'ve got a leaflet!\n\nOne can breed them. The great dragons used to hatch their eggs on the burning mountain. It was always chancy, and now they can\'t do it at all. So for thirty years they\'ve brought them to us, and we keep them warm, and it\'s a kindness, and we learn how it\'s done. And one day there\'ll be a little herd. With names, I thought.\n\nMy uncle won\'t have me go in, because of the damp. Would you lift the cloth on six of the baskets, and put a hand on the egg? I only want to be able to write "warm". I\'ve had it in pencil since March.',
    wait: 'If the men say that it\'s private, it\'s only private on weekdays.',
    done: 'Cold. Cold. Empty. Empty, with sawdust.\n\nThey\'ll have been moved. There\'ll be another room, for when they. He did say that there was another room.\n\nWhat sort of sawdust?',
    goals: [use('egg_basket', 6, 'Baskets looked into', 'hatchery_yard'), kill(['provident_man', 'provident_nurse'], 6, 'Provident people moved aside', 'hatchery_yard')], pay: { gear: ['wrists', 'legs'] },
  },
  book: {
    level: 48, name: 'Two Hundred and Six', giver: 'cosima', after: ['visitors'],
    text: 'I keep the egg book. In, out, remarks. Two hundred and six in. And under remarks there\'s always the same word, so I\'d rather stopped seeing it. "Failed." Two hundred and six.\n\nI\'ve sent sixty of the letters myself. I did them by hand, I thought that it was more respectful. "We regret."\n\nBut a basket goes from one room to another, and somebody signs for it. There\'s a slip. My uncle\'s people carry them about in their aprons. Would you get me six? I\'d like to see what it says in the other column.',
    wait: 'Yellow slips. He says that they\'re for the laundry.',
    done: '"Hatched. Wings. To the far door." "Hatched. Wings. To the far door." And this one says, "Hatched, upright, none. To the scullery." "Upright. To the laundry."\n\nThey didn\'t fail.\n\nWhat is there behind the far. No. I do know. I\'ve passed the accounts for sawdust.\n\nThe ones who open the doors. The ones who carry the coats. One of them has brought me my tea every day for five years, and I asked him once where he was from, and he said, "One was always here, miss."',
    goals: [collect(['provident_man', 'provident_nurse'], 6, 'Yellow slips', 'hatchery_yard', 0.5)], pay: { gear: ['offhand', 'neck'] },
  },
  third_door: {
    level: 47, name: 'One\'s Hand Might Slip', giver: 'third_door',
    text: 'One begs your pardon. You\'re not going in? Then one needn\'t open it.\n\nOne has been Third Door here for nineteen years. Before that one was Second Umbrella. One hasn\'t got a name, those are for people who have taken something. One has given it a good deal of thought. One has a list.\n\nThere\'s a door at the Hatchery that one was carried out by, when one was small. One remembers the hinge. It sang. If one were to go there, tonight, and if one\'s hand were to slip. Would you walk with one? One has never gone in front of anybody.',
    wait: 'One has left a note on the door. It says "Push".',
    done: 'It\'s in my pocket. It came off quite easily, I\'d brought the right screwdriver, and I stood there and held it, and nobody shouted.\n\nI said "I". Did you hear? I\'d always wondered how one could tell when to start.\n\nHinge. How do you do, I\'m Hinge. It squeaks a bit. I like that. One would always know that it was me. I would.\n\nI ought to go back in, there\'s somebody coming, I\'ve got to open the door. I\'m going to go through it first!',
    goals: [escort('third_door', 'hatchery_yard', [['provident_man'], ['provident_man', 'provident_nurse'], ['provident_man', 'provident_man']], 47, 'Third Door taken to a door', 'That is the door. That\'s the hinge. It\'s so much smaller. Would you look the other way? One feels that it ought to be done properly.')], pay: { gear: ['hands', 'shoulders'] }, weight: 1.2,
  },
  farthing: {
    level: 49, name: 'Eleven Per Cent', giver: 'cosima', after: ['book', 'she_says'], hard: true, group: 2, weight: 1.8,
    text: 'Somebody brought us those eggs. I\'d thought that the mothers came themselves. They don\'t, they send a cousin. He\'s always just popping in. He tells them we\'re marvellous, and he carries the basket, he\'s so sorry for their trouble, and we give him eleven per cent.\n\nHe\'s called Farthing. He is Herself\'s youngest. He told me once that I\'d a wonderful head for figures.\n\nHe\'s up at the Egg Vault, where they put the little stones. He sits there and helps them grieve. He\'ll be lovely to you. When it all goes bright, the only safe place is right up against him, and he knows that. That\'s where he likes people.',
    wait: 'He\'ll say that he was just leaving. He\'s been just leaving for four hundred years.',
    done: 'He\'d got a book too. It\'s so much better kept than mine.\n\n"Rattle, five, eleven per cent." And here in the front, in old ink, "Mother\'s heart, one. To a baker. For a tray of buns."\n\nA tray of buns.\n\nAnd he said what, to you, at the end? That he\'d got to be going?\n\nI\'m taking both of these to Drakewatch, and I\'m going to stand in the street and read them out, every line. Would you hold the ladder? My uncle\'s in these pages somewhere, and I want it heard.',
    goals: [kill('farthing', 1, 'Farthing stopped from leaving', 'egg_vault')], pay: { gear: ['weapon', 'back', 'ring'], rarity: 'rare' },
  },
  little_stones: {
    level: 49, name: 'What Is Known', giver: 'cosima', after: ['farthing'],
    text: 'I can\'t send two hundred and six letters again. What would I say? "We regret the word regret"?\n\nSo I went through the slips, and I\'ve made a list, and I\'d like you to take it to the Egg Vault. There\'s a stone there for each one, with nothing on it. They never put anything on it, because they thought that nothing had happened.\n\nHere\'s a chisel. Write what is known. It\'s not much. "Hatched in May. Had wings." "Hatched. Very loud." Seven, to begin with. I\'ll do the rest. I\'ll do all of the rest, I\'ve handed in my notice.',
    wait: 'Press lightly. Somebody\'s going to put a thumb on it.',
    done: 'I went up behind you with the lamp. There was one of them there already, one of the great ones, grey. She\'d come a long way, she\'d still got sea on her.\n\nShe had her chin down next to a stone, and she was reading it. It said "Hatched. Very loud."\n\nShe asked me if I\'d written it, and I said yes. And I got ready.\n\nShe asked me, "How loud?"\n\nI\'d got it here in the slips. I read it to her. "Could be heard in the counting room." And she made me read it again.',
    goals: [use('egg_stone', 7, 'Stones written on', 'egg_vault')], pay: { gear: ['chest', 'waist'] },
  },
  // ── Inside: only once there is a Hatchery one can go into. Nothing else waits for these ──
  nursery: {
    level: 48, name: 'The Hook', giver: 'cosima', after: ['book'], hard: true, group: 3, weight: 1.8,
    text: 'I\'ve drawn you a plan. There\'s the gallery, there\'s the nests, they run on rails, it\'s all very well thought out. That\'s the scullery. And that\'s the far door.\n\nIt\'s worked from a crane. My uncle was proud of that crane, he had it built out of a dragon that had died. It\'s all bone, with iron bands on, and a hook, and it never gets tired. The men say that it does it by itself now. They say that it\'s stopped waiting for somebody to pull the lever.\n\nThere are some in the nests that aren\'t cold. Get between them and that hook.',
    wait: 'It can\'t see what\'s behind a basket. I don\'t think it wants to.',
    done: 'Eleven of them? Alive?\n\nBring them in here. Shut the door. No, not on the, oh, that\'s the ledger. It doesn\'t matter. It doesn\'t matter. Let them have it, they can make a nest in it.\n\nDo they bite? What do they eat? What do they like? I\'ve kept that book for five years, and I don\'t know one thing about them.\n\nThat one\'s stolen my pen.',
    goals: [kill('the_crane', 1, 'The Crane brought down', 'hatchery_yard', { inside: 'red_hatchery' })], pay: { gear: ['head', 'legs', 'hands'], rarity: 'rare' },
  },
  director: {
    level: 49, name: 'To Whom It May Concern', giver: 'cosima', after: ['book'], hard: true, group: 3, weight: 1.8,
    text: 'I wrote to my uncle. He\'s in the counting room, he\'s always in the counting room. I said, I know. And he wrote back on the same sheet, he never wastes paper.\n\n"You are upset. Consider that for seventy-one years a town of four thousand has not once gone hungry. In two winters it will. I have asked myself every night which of its children I should put down as \'remarks\'. If you can find a better column I should be glad to be shown it."\n\nIt\'s a good letter. That\'s what is so horrible. I\'ve had it by me for three days, looking for the mistake.\n\nI think the mistake is that he only asked himself. You go and ask him.',
    wait: 'He\'ll be polite. He\'ll offer you a chair with a very short leg.',
    done: 'They all came in? The little ones? While he was reading out the minutes?\n\nAnd he looked at them. What did he say?\n\n"I had not realised that they would be warm."\n\nThirty years. He\'d got a visitors\' gallery built, and he never went and stood in it.\n\nHe taught me long division, you know. On that same desk. I was six. I kept on asking him what happened to the ones that were left over.',
    goals: [kill('director_penniman', 1, 'Director Penniman asked', 'hatchery_yard', { inside: 'red_hatchery' })], pay: { gear: ['chest', 'trinket', 'shoulders'], rarity: 'rare' },
  },
};
