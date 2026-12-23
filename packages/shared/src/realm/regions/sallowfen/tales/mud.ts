import { ask, by, collect, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Mudhaven, where they left over the vote and say so, and a man on a beach with a bottle. Levels 13 to 18. */
export const MUD: Readonly<Record<string, TaleDraft>> = {
  bet: {
    level: 13, name: 'Never Yet', giver: 'tom', weight: 0.9,
    text: 'You\'ll never walk the Give. I don\'t say it to be rude. There\'s a pot on it, behind the bar, with four shillings in, and everybody who ever put in has bet the same way.\n\nThere\'s three signposts. The first is easy. The second\'s got somebody\'s hat on it. The third I\'ve never seen, so I couldn\'t say. Stand by all three and walk back here, and it\'s yours. You never will, though. Do you want your soup first, or shall I keep it?',
    wait: 'Never stand still. That\'s what I\'d have told the one with the hat.',
    done: 'Well, I never.\n\nFour shillings and a button. I\'d put in against you myself. I never lost money and liked it so much.\n\nThere\'s a name scratched on the third one? "Tom"? No. No, that\'d be the other Tom. I\'m not called after him. Never ask my mother about it.',
    goals: [explore('give', 'The first signpost', { at: by('give', 'ne', 90), r: 18 }), explore('give', 'The one with the hat', { r: 18 }), explore('give', 'The third signpost', { at: by('give', 's', 120), r: 18 })], pay: { gear: ['feet', 'legs'] },
  },
  cockles: {
    level: 13, name: 'Two Little Holes', giver: 'harriet',
    text: 'What do they feed you on, up there, bread? You look like bread. We live off what the river doesn\'t bring us, and that\'s cockles, and we\'ve paid for every last one in knees.\n\nLook for two little holes, close together, and rake under. Eight beds would do tonight\'s pot. The crabs think it\'s their supper, and I\'ve told them it isn\'t. You tell them. You\'ve got the arms for it. Lord knows you haven\'t got the hat.',
    wait: 'Two holes. One hole\'s a worm. Three\'s Pell\'s boot.',
    done: 'A whole basket, and you\'re hardly bleeding. Sit. Eat. You\'ll have vinegar on it and you\'ll like it.\n\nNow in Reedwick they\'d have found all that lying about, ready cooked, on a plate with somebody\'s crest on. Ask them where the plate\'s from! I did. I got a very old-fashioned look.',
    goals: [use('cockle_bed', 8, 'Beds raked', 'give'), kill('cockle_crab', 6, 'Crabs told', 'give')], pay: { gear: ['waist', 'hands'] },
  },
  ask_them: {
    level: 14, name: 'Ask After Their Aunts', giver: 'harriet', after: ['cockles'], weight: 0.8,
    text: 'I\'ll bet you a cup of the good stuff. You go back up to Reedwick, with that nice open face, and ask two people after their families. Ask the clerk about his mother. Ask her at the inn about her Aunt Jonquil. Go on.\n\nThey\'ll both tell you the same three words, and they\'ll both look at the floor after. Then you come back here, and we\'ll have a think, you and me, about where that river goes.',
    wait: 'The same three words. I\'ll have it poured.',
    done: '"Gone to sea." There you are. Drink up, you\'ve won. I only bet so you\'d go.\n\nNow tell me one thing that\'s ever gone to sea from here. One plank. One cork. I\'ve lived on that beach for fifty years, and it\'s the cleanest beach in the world.\n\nIt\'s women they send. One every seven years or so. And then everybody gets some ham.',
    goals: [ask('wilkin', 'Ask Wilkin after his mother', 'My mother? She\'s gone to sea. I was nine. She did up my shoes, and said she wouldn\'t be long, and she\'s, well. Gone to sea. Did you want a chair for something?'), ask('marget', 'Ask Marget after Aunt Jonquil', 'Aunt Jonquil! Oh, she\'s gone to sea, years back. Lovely big feet. We had a ham. You always get a ham when somebody\'s gone to sea.')], pay: { gear: ['ring', 'neck'], goods: { cockles: 3 } },
  },
  right_angles: {
    level: 15, name: 'Right Angles', giver: 'harriet', after: ['cockles'],
    text: 'There\'s men up the beach who go about hitting things flat. They\'ve had Bella\'s henhouse down, because it was in the way of a line. What line? I\'ve looked. It\'s in their heads!\n\nThey\'ve staked us out all round, with string on. Six of those up, and as many of them down as you\'ve patience for, and I\'ll make you a cake. It\'ll be a fishcake. And bring me the string.',
    wait: 'If it\'s straight, it\'s theirs. We\'ve never made a straight thing here in our lives.',
    done: 'Is that all the string? Lovely.\n\nThere was a sergeant of theirs came by, while you were out, and showed me a paper with a seal on. It says that this ground was sold in the spring. Sold! Who by? I couldn\'t make it out. He\'d got his thumb over it. I\'ve never seen a thumb so pleased with itself.',
    goals: [use('line_stake', 6, 'Stakes pulled up', 'stringtown'), kill(['leveller', 'sapper'], 6, 'Levellers levelled', 'stringtown')], pay: { gear: ['head', 'shoulders'] },
  },
  flatt: {
    level: 16, name: 'What Was Under the Thumb', giver: 'harriet', after: ['right_angles'], hard: true, weight: 1.7,
    text: 'Flatt, he\'s called. Captain. He built roads in some war, and I don\'t suppose anybody told him it was over. He\'s laid out a town up there, in string. He wants mine down, because it leans, and it puts him off his food.\n\nHe goes in straight lines, and if you\'re on one he goes through you. So get round the corner of him. He\'s never learnt corners. I want that paper. I want to see what was under that thumb.',
    wait: 'You\'ll know him. He\'ll be the one walking round the corners, instead of over the string.',
    done: '"I. Threechairs, Reeve." Well, there it is.\n\nShe\'s sold our beds. And look what for, she\'s had it written in, she\'s not even ashamed. "In consideration of which the Company will not at any time enquire into the Mouths."\n\nWe\'re what you pay so that somebody won\'t ask a question. I\'m not cross. I\'m going to have my tea, and then I\'m going to be so cross you\'ll hear it from the bridge.',
    goals: [kill('captain_flatt', 1, 'Captain Flatt levelled', 'stringtown')], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
  singles: {
    level: 15, name: 'The Other Boot', giver: 'moll',
    text: 'I\'ll be honest with you, sweetheart. It\'s bad for business, but I\'ll be honest. I\'ve got ninety left boots in there, and I\'ve never had a right one. You\'d think the river\'d be fair.\n\nThere\'s slubs out on the Give that wear them. They go over a thing, and if they can\'t eat it they keep it, and you can see it in there going round. Get me five rights. I\'ll go halves with you. I\'ll go a quarter.',
    wait: 'Rights, mind. If you bring me another left one I\'ll cry.',
    done: 'Five rights! And not two of them the same size. Well, no. It isn\'t that sort of a river.\n\nI know that brown one, with the patch. My sister had that on. She\'s got the other still, on the windowsill, she says it\'s for the plant. I\'ll take it round there tonight. I\'ll tell her it was half price, or she won\'t have it.',
    goals: [collect('slub', 5, 'Right boots', 'give', 0.6)], pay: { gear: ['offhand', 'feet'] },
  },
  bottles: {
    level: 14, name: 'My Dear Brother', giver: 'matthias',
    text: 'My brother Edric went over the sea eight years ago, and said he would write. And I thought, perhaps he has, and it\'s only the post. So I came as far as there\'s land, and I write to him. Every evening. Then I put it in a bottle, and throw it in where the river goes out.\n\nYou came along the shore, didn\'t you? I\'ve never liked to look behind the rocks. If there should be any, they\'re numbered, in the corner. Perhaps you\'d read me eight or so.',
    wait: 'The number is in the corner, with a small drawing of the weather.',
    done: 'Four. Nineteen, twenty. Two hundred and six. One.\n\nYou found number one. I see. Then they haven\'t any of them gone.\n\nDo you know, I believe I\'m happier? I had thought it was him. I\'d thought of all sorts of reasons for him. And it\'s only the sea. But what sort of a sea is it that won\'t take a bottle?',
    goals: [use('bottle', 8, 'Numbers read', 'stringtown')], pay: { gear: ['back', 'hands'] },
  },
  from_the_wall: {
    level: 15, name: 'The Lean', giver: 'matthias', after: ['bottles'],
    text: 'I\'ve put your question in last night\'s letter. Everything here leans toward the sea. The trees do, and the posts, and all of Mudhaven, as if they were trying to see over somebody\'s shoulder. And nothing ever gets there.\n\nWould you walk down to the Bar, where the river ends, and put your hand in, and tell me which way it is going? And then go up on the last of the sand, and look along the shore, to the south, and tell me what one sees. I\'ve never dared. I was a clerk. We have a horror of finding the mistake.',
    wait: 'South along the shore, as far as the water that isn\'t the sea. Take your time over it. I shan\'t.',
    done: 'It isn\'t going. It comes down as far as the beach, and stops there, and turns round. Like somebody who\'s been told at the door that the family\'s out.\n\nAnd from the sand there was a line? All along the south, low down, like a hedge standing in the water. I see.\n\n"My dear brother. It is not the sea. Somebody has shut it."',
    goals: [[explore('the_bar', 'Where the river ends', { at: by('the_bar', { want: ['shore', 'low'], within: 170 }), r: 34 })], [explore('the_bar', 'The last of the sand', { at: by('sallowfen_landmark_1'), r: 34 })]], pay: { gear: ['wrists', 'waist'] },
  },
  old_book: {
    level: 16, name: 'As Far as the Fourth Stair', giver: 'matthias', ender: 'harriet', after: ['from_the_wall'],
    text: 'There\'s a voice, on a still night. It comes right over the water, from where the first village went under. I took some of it down. "Item, one door. Item, one window. Item, the stairs, as far as the fourth." I think it\'s an inventory. I think he was making it while it happened.\n\nThe Keep\'s first book would have been upstairs in that house, on a shelf, if there\'s a shelf. Would you feel along what\'s left of them? And then take it to Harriet, please, and not to Reedwick. I\'ve an idea that it\'s about her.',
    wait: 'The upper shelves. The dead there are very orderly. They\'ll want to know if you have a ticket.',
    done: 'Is that writing? It\'s like a spider having a think.\n\n"Voted, in the barn, to hang hurdles in the Mouths, so that nothing more be lost to us. For, forty. Against, seven." And there\'s my gran, third one down. And by all seven of them, after, in another ink, "come to rest".\n\nThey told us she\'d gone off in a temper.\n\nShe wasn\'t wrong. She wasn\'t even wrong! Get me a cloth. It\'s the vinegar.',
    goals: [use('sunk_shelf', 6, 'Shelves felt along', 'old_reedwick')], pay: { gear: ['shoulders', 'legs'] },
  },
  tobias: {
    level: 17, name: 'Is There a Light', giver: 'matthias', after: ['old_book'], hard: true, weight: 1.7,
    text: 'It\'s the first Reeve. Tobias Threechairs. He went under with the old house, upstairs, with the book. He stands where his window was, and toward midnight he asks the same question. "Is there a light?" It\'s very civilly put. I\'ve lain here two years and not answered.\n\nIt was his wife who went to hold the hurdles, the first of them. Nobody sent her. He\'s written "against my wish", and crossed it out. I think that somebody ought to go and tell him he can go to bed. I\'m afraid it had better be somebody who can fight.',
    wait: 'He has never liked the answer.',
    done: 'I heard him ask. Then I heard you. And then I didn\'t hear him ask.\n\nI went and stood up on the sand with my own lamp. I held it up for a minute, toward the south. I don\'t believe anybody\'d ever thought of doing it from this side.\n\nI wouldn\'t swear to it. But I think something down there did the same.',
    goals: [kill('reeve_tobias', 1, 'Reeve Tobias sent to bed', 'old_reedwick')], pay: { gear: ['weapon', 'trinket', 'shoulders'], rarity: 'rare' },
  },
  one_missing: {
    level: 18, name: 'Thirty-Nine', giver: 'matthias', after: ['gone_out'], weight: 0.9,
    text: 'There were forty on the beach last night. I\'d stood them in a row. This morning there were thirty-nine, and a mark in the sand going down to the water.\n\nI\'ve sat down and got up again eleven times. I can\'t leave, what if it comes back? But if it\'s gone, it\'ll have gone north with the current, and there\'s a harbour up there under the cliffs where things fetch up. Would you stand on the quay for me, just in case? It\'s number one. It only says, "Are you there?"',
    wait: 'North, past the great wood, as far as the cliffs. It\'s a green bottle. It was a rather good year.',
    done: 'On a windowsill! With a sprig of something in it?\n\nShe\'d dried the letter by the stove. And she asks them, does she, off every boat that puts in, have you got a brother? A person I\'ve never met. She asks all of them.\n\nNo, no answer. No. But it isn\'t only me who\'s asking now.',
    goals: [explore('stringtown', 'The harbour in the north', { at: by('skerrow_town'), r: 60 })], pay: { gear: ['ring', 'back'], goods: { potion: 2 } },
  },
};
