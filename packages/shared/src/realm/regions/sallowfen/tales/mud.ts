import { ask, by, collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Mudhaven, where they left over the vote and say so, and a man on a beach with a bottle. Levels 13 to 18. */
export const MUD: Readonly<Record<string, TaleDraft>> = {
  bet: {
    level: 15, name: 'Never Yet', giver: 'tom', weight: 0.9, after: ['unlicensed'],
    text: 'You\'ll never walk the Give. There\'s four shillings in the pot, and everybody\'s bet the same way.\n\nThere\'s three signposts out there. Stand by all three and walk back, and it\'s yours.',
    calls: 'Never stand still! That\'s what I\'d have told the one with the hat!',
    wait: 'Never stand still. That\'s what I\'d have told the one with the hat.',
    done: 'Well, I never. Four shillings and a button, and some of it\'s mine.\n\nThere\'s a name on the third one? "Tom"? No, that\'d be the other Tom. I\'m not called after him. Never ask my mother about it.',
    goals: [explore('give', 'The first signpost', { at: by('give', 'ne', 90), r: 18 }), explore('give', 'The one with the hat', { r: 18 }), explore('give', 'The third signpost', { at: by('give', 's', 120), r: 18 })], pay: { gear: ['feet', 'legs'] },
  },
  cockles: {
    level: 15, name: 'Two Little Holes', giver: 'harriet', after: ['unlicensed', 'no_post'],
    text: 'What do they feed you on, bread? You look like bread. We live on cockles.\n\nRake me eight beds on the Give. The crabs think it\'s their supper. You tell them.',
    calls: 'Two little holes, close together! One hole\'s a worm! Three\'s Pell\'s boot!',
    wait: 'Two holes. One hole\'s a worm. Three\'s Pell\'s boot.',
    done: 'A whole basket, and you\'re hardly bleeding. Sit. You\'ll have vinegar on it and you\'ll like it.\n\nIn Reedwick they\'d have found it ready cooked, on somebody\'s plate. Ask them whose! I did. I got a look.',
    goals: [use('cockle_bed', 8, 'Beds raked', 'give'), kill('cockle_crab', 6, 'Crabs told', 'give')], pay: { gear: ['waist', 'hands'] },
  },
  /** Nan bets on everything. She has rowed the river for thirty years, and nobody has ever asked her what goes out by it. */
  ask_them: {
    level: 13, name: 'Ask After Their Aunts', giver: 'nan', after: ['riding_lights'], weight: 0.6,
    text: 'I\'ll bet you tuppence. When you\'re back in Reedwick, ask the clerk about his mother. Ask Marget about her aunt.\n\nThey\'ll both say the same three words.',
    calls: 'And then they\'ll look at the floor!',
    wait: 'The same three words. I\'ve got tuppence on it.',
    done: '"Gone to sea." That\'s tuppence.\n\nThirty years I\'ve rowed this river, and I\'ve never seen a thing go out to sea by it. Not a cork. So where do they go? And why does everybody get some ham?',
    goals: [ask('wilkin', 'Ask Wilkin after his mother', 'My mother? She\'s gone to sea. I was nine. She did up my shoes, and said she wouldn\'t be long, and she\'s, well. Gone to sea. Did you want a chair for something?'), ask('marget', 'Ask Marget after Aunt Jonquil', 'Aunt Jonquil! Oh, she\'s gone to sea, years back. Lovely big feet. We had a ham. You always get a ham when somebody\'s gone to sea.')], pay: { gear: ['ring', 'neck'], goods: { cockles: 3 } },
  },
  right_angles: {
    level: 17, name: 'Right Angles', giver: 'harriet', after: ['relief', 'nineteenth'],
    text: 'There\'s men up the beach hitting things flat. They\'ve had Bella\'s henhouse down! It was in the way of a line.\n\nPull up six of their stakes, and see to six of them.',
    calls: 'Bring me the string! I\'ll make you a cake! It\'ll be a fishcake!',
    wait: 'If it\'s straight, it\'s theirs. We\'ve never made a straight thing here in our lives.',
    done: 'Is that all the string? Lovely.\n\nThere was a sergeant here with a paper that says this ground was sold in the spring. Who by? He\'d got his thumb over it. I\'ve never seen a thumb so pleased with itself.',
    goals: [use('line_stake', 6, 'Stakes pulled up', 'stringtown'), kill(['leveller', 'sapper'], 6, 'Levellers levelled', 'stringtown')], pay: { gear: ['head', 'shoulders'] },
  },
  flatt: {
    level: 17, name: 'What Was Under the Thumb', giver: 'harriet', after: ['right_angles'], hard: true, weight: 1.7,
    text: 'Captain Flatt, he\'s called. He\'s laid out a town in string, and he wants mine down because it leans.\n\nHe\'s never learnt corners. I want that paper. I want to see under that thumb.',
    calls: 'He\'ll be the one walking round the corners, instead of over the string!',
    wait: 'You\'ll know him. He\'ll be the one walking round the corners, instead of over the string.',
    done: '"I. Threechairs, Reeve." She\'s sold our beds! "In consideration of which the Company will not at any time enquire into the Mouths."\n\nI\'m going to have my tea, and then I\'m going to be so cross you\'ll hear it from the bridge.',
    goals: [kill('captain_flatt', 1, 'Captain Flatt levelled', 'stringtown')], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
  singles: {
    level: 15, name: 'The Other Boot', giver: 'moll', after: ['unlicensed', 'no_post'],
    text: 'I\'ll be honest with you, sweetheart. I\'ve ninety left boots in there, and I\'ve never had a right one.\n\nThere\'s slubs out on the Give that swallow them. You can see it going round. Get me five.',
    calls: 'Rights, mind! If you bring me another left one I\'ll cry!',
    wait: 'Rights, mind. If you bring me another left one I\'ll cry.',
    done: 'Five rights, and not two of them the same size. It isn\'t that sort of a river.\n\nI know that brown one. My sister had that on. I\'ll take it round tonight. I\'ll tell her it was half price, or she won\'t have it.',
    goals: [collect('slub', 5, 'Right boots', 'give', 0.6)], pay: { gear: ['offhand', 'feet'] },
  },
  bottles: {
    level: 17, name: 'My Dear Brother', giver: 'matthias', after: ['relief'],
    text: 'My brother went over the sea, and I write to him every evening, and throw it in.\n\nI\'ve never liked to look behind the rocks, along the beach. Perhaps you\'d read me eight numbers?',
    calls: 'In the corner, with a small drawing of the weather!',
    wait: 'The number is in the corner, with a small drawing of the weather.',
    done: 'Four. Nineteen, twenty. Two hundred and six. One. You found number one, I see. Then none of them has gone.\n\nDo you know, I believe I\'m happier? I had thought it was him.',
    goals: [use('bottle', 8, 'Numbers read', 'the_bar')], pay: { gear: ['back', 'hands'] },
  },
  from_the_wall: {
    level: 17, name: 'The Lean', giver: 'matthias', after: ['bottles', 'nineteenth'],
    text: 'Everything here leans toward the sea, and nothing ever gets there.\n\nWould you put your hand in, down at the Bar, and tell me which way it is going? And then look south, from the last of the sand.',
    calls: 'I\'ve never dared! I was a clerk! We have a horror of finding the mistake!',
    wait: 'South along the shore, as far as the water that isn\'t the sea. Take your time over it. I shan\'t.',
    done: 'It comes down as far as the beach, and turns round, like somebody who\'s been told that the family\'s out. And there was a line, low down, like a hedge standing in the water?\n\n"My dear brother. Somebody has shut it."',
    goals: [[explore('the_bar', 'Where the river ends', { at: by('the_bar', { want: ['shore', 'low'], within: 170 }), r: 34 })], [explore('the_bar', 'The last of the sand', { at: by('sallowfen_landmark_1'), r: 34 })]], pay: { gear: ['wrists', 'waist'] },
  },
  old_book: {
    level: 17, name: 'As Far as the Fourth Stair', giver: 'matthias', ender: 'harriet', after: ['bottles', 'nineteenth'],
    text: 'There\'s a voice over the water. "Item, the stairs, as far as the fourth." I think the old Reeve made the list while it happened.\n\nHis book will be under Old Reedwick, on a shelf. Take it to Harriet, please.',
    calls: 'The upper shelves! The dead there will want to know if you have a ticket!',
    wait: 'The upper shelves. The dead there are very orderly. They\'ll want to know if you have a ticket.',
    done: '"Voted, to hang hurdles in the Mouths, so that nothing more be lost to us. For, forty. Against, seven." And there\'s my gran, third one down.\n\nThey told us she\'d gone off in a temper. Get me a cloth. It\'s the vinegar.',
    goals: [use('sunk_shelf', 6, 'Shelves felt along', 'old_reedwick')], pay: { gear: ['shoulders', 'legs'] },
  },
  one_missing: {
    level: 18, name: 'Thirty-Nine', giver: 'matthias', after: ['gone_out'], weight: 0.9,
    text: 'There were forty bottles on the beach. This morning there were thirty-nine!\n\nIt\'ll have gone north, to the harbour under the cliffs. Would you stand on the quay for me, just in case?',
    calls: 'It\'s number one! It only says, "Are you there?"',
    wait: 'North, past the great wood, as far as the cliffs. It\'s a green bottle. It was a rather good year.',
    done: 'On a windowsill! With a sprig in it! And whoever has it asks them, off every boat that puts in, have you got a brother?\n\nNo, no answer. But it isn\'t only me who\'s asking now.',
    goals: [explore('stringtown', 'The harbour in the north', { at: by('skerrow_town'), r: 60 })], pay: { gear: ['ring', 'back'], goods: { potion: 2 } },
  },
};
