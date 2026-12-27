import { collect, escort, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The clear: what it is, who buys it, and a kind judge who lets everybody sleep. Levels 48 to 49. */
export const CLEAR: Readonly<Record<string, TaleDraft>> = {
  wages: {
    level: 48, name: 'Thirty on the Books', giver: 'bryde', after: ['hold_this'],
    text: 'Before you start, I know what they say in Edge. They say we\'re selling the floor. I\'ve thirty on the books, and every one of them\'s got a mother. You can\'t eat rope.\n\nThis is clear. It\'s what\'s left when two of them have stopped arguing. A drip and a hot stone, say, and one day there\'s no more hiss, and there\'s this. It lights a room for a year. Dawnhold can\'t get enough. I\'m seven pieces short on the week, and I\'ve nobody left who\'ll go in. Cut it at the root. Don\'t hold it to your ear.',
    wait: 'At the root, on a slant. And not to your ear. I did say that.',
    done: 'You held it to your ear.\n\nEverybody does. You\'d think there\'d be a sea noise, wouldn\'t you? We had a lad used to say it was like knocking on a door when they\'ve moved out. I pay him a bit extra.\n\nSeven. That\'s the week. Here\'s your share. Count it in front of me, please, I\'ve had words about that before.',
    goals: [use('clear_seam', 7, 'Pieces of clear', 'faultworks')], pay: { gear: ['wrists', 'waist'] },
  },
  foreman: {
    level: 48, name: 'Number Four', giver: 'bryde', after: ['wages'], hard: true, weight: 1.6,
    text: 'My gaffer was called Jonas Clear. That\'s his real name, it was on the payroll, we\'d all made the joke by the second week. Loud man! You could hear him in the next shaft telling you you\'d the shovel in the wrong hand.\n\nThree weeks back an Assize man went down Four with a paper, to settle something, so as we could work it in peace. It went quiet. And Jonas didn\'t come up. He\'s in it. He\'s in the stone. And he\'s still doing his round, and there\'s beetles following him about like the night shift.\n\nI want the noise back. If I can\'t have that, I want him to lie down.',
    wait: 'You\'ll see him before you hear him. That\'s how I know he\'s dead.',
    done: 'I went and looked. He\'d his mouth open. He was in the middle of telling somebody something.\n\nI\'ve sold eleven crates out of Four since they settled it, and I never asked what was in them. Thirty families, and a good price, and I didn\'t ask. This lump came off his hand. If I put that on the scale I could pay everybody till spring. I\'d like to know what Mr. Tallis thinks it is.',
    goals: [kill('gaffer_clear', 1, 'Gaffer Clear laid down', 'faultworks')], pay: { gear: ['chest', 'hands', 'ring'], rarity: 'rare' },
  },
  what_it_fetches: {
    level: 48, name: 'What It Fetches', giver: 'bryde', ender: 'tallis', after: ['foreman'], weight: 0.5,
    text: 'Ambrose Tallis buys all I cut. He\'s down at Sunder Quay, he\'s got a coat with a fur collar, and he\'s never once haggled, and I ought to have wondered at that. Go and put this on his counter. Don\'t say where it\'s from. Say, what would you give for it? I want to know if he asks.\n\nGo by coach, or by the stones. I\'d not walk it. There\'s a stretch in the middle that\'s the sort of quiet you\'ve just been in.',
    wait: 'He\'ll offer you a chair. If you take the chair it costs you ten in the hundred.',
    done: 'My dear friend, what a piece. May I? Oh, that is clear. One sees that perhaps once a year. There\'s a whole temperament in there. Two hundred. Two hundred and fifty, and I don\'t ask where you had it, you\'ll notice. I find people so much happier if one doesn\'t.\n\nNo? Sentimental value. I quite understand. My door is always open! It has to be, the frame\'s moved.',
    goals: [see('Show the lump to Ambrose Tallis')],
  },
  tide_book: {
    level: 48, name: 'Bungs', giver: 'lucasta', after: ['arrivals'],
    text: 'Harbour log. Wind west, light. Visibility good. Tide absent.\n\nI write it every morning. This was the best deep water on the east coast. Then we went up. A hundred and sixty-seven metres as of this week, and forty-one boats went up with us, at their moorings, and the crabs. The crabs still go to the edge at six and look over.\n\nThey\'ve taken to the boats, and so have the dredgers, who were thieves at sea level. Would you look over five boats, and shift the crabs? I need to know which would float. There\'ll come a day, and I won\'t have it find us with our bungs out.',
    wait: 'Under the stern bench there\'s a name and a year. If a crab objects, don\'t take it to heart, they object to everybody.',
    done: 'Patience, sound. Good Intent, sound. Two Brothers, stove in, I\'ll see to it. Constance, sound. And you\'ve put this one down as "full". Full of what?\n\nRain. With a fish in it. There\'s a fish in Margery\'s boat, a hundred and sixty-seven metres up, going round and round. Where did it come from? No, don\'t tell me. I\'ll log it. Arrivals, one!',
    goals: [use('high_boat', 5, 'Boats looked over', 'tideline'), kill('tide_crab', 6, 'Crabs persuaded', 'tideline')], pay: { gear: ['back', 'feet'] },
  },
  writ: {
    level: 49, name: 'A Writ of Quiet', giver: 'stroud', after: ['tide_book'],
    text: 'You must be tired. Do sit. I always ask people that first, and they always say no, and then they sit.\n\nMy name is Stroud. I\'m a judge, and I was asked to come. The water that\'s loose on the tideline has been shouting at these houses day and night for a year. There are children here who have never slept through. I can make it stop. It isn\'t killing. One reads it the writ, and it listens, and then it needn\'t shout any more. Tire it first, or it can\'t hear you. Seven of them. I think you\'ll have done harder things for people, and been thanked less.',
    wait: 'Read it slowly, all the way to the end. The end is the part they have waited for.',
    done: 'Listen. No, that\'s what I mean. You can\'t hear anything.\n\nThey\'ve opened their windows down there. I saw a woman put her child in its cot, and stand there with her hands still out, as if it might be a trick. That\'s all I\'ve ever wanted to do for anybody. Go to bed. The Harbourmistress is giving you the front room. I don\'t sleep much myself. I shall sit up and listen to all of you doing it.',
    goals: [useOn('The Writ', 'Reading it out', 'weak', 'undertow', 7, 'Waters settled', 'tideline')], pay: { gear: ['neck', 'legs'] },
  },
  good_night: {
    level: 49, name: 'Berth Four', giver: 'lucasta', after: ['writ'],
    text: 'Harbour log. No. I\'m not writing it yet.\n\nI slept. I\'ve not slept like that since I was a girl. The whole quay did, there wasn\'t a gull. I got up and put the kettle on and went out to look at the day, and Berth Four\'s not there. There was a berth, and a net shed, and Cobb\'s brother had his hut behind it, and he\'d a dog.\n\nNobody heard it. Nobody heard anything! There are pegs along the quay, with brass heads, we measure from those. Would you read me five? I want to know if it\'s finished.',
    wait: 'There\'s a figure on each, for the height. Read what\'s there. Don\'t tell me what you think I\'d like.',
    done: 'Down a hand. Down a hand. Two hands, that\'s by the inn.\n\nWe\'ve gone up every year since it tore, a yard, a yard and a half. I\'ve cursed that. I\'ve never seen us go down. And you read seven of those papers out there, in a nice clear voice, we all heard you. I\'m not putting it on you. I asked her to come. I wrote the letter. I\'ve got the copy here, I\'ve very good handwriting.\n\nHe\'d a dog. I\'ve said that.',
    goals: [use('survey_peg', 5, 'Pegs read', 'quay')], pay: { gear: ['ring', 'trinket'] },
  },
  triplicate: {
    level: 49, name: 'In Triplicate', giver: 'crispin', after: ['good_night', 'slack'],
    text: 'I\'m a clerk of the Assize, second class. I copy. I don\'t read what I copy, one isn\'t supposed to, it slows the hand. I have copied the word "settled" four hundred and six times.\n\nLast night I read one. Because I couldn\'t hear the sea. There\'s a schedule attached. It says what each one weighs, after, and what Mr. Tallis gives for it by the pound, and there\'s a column for the ground underneath, and that column is headed "Loss". Next on the list is Quarrel Down, east of here. I should like to hear it before I sign it. I\'m not brave. I\'d like that minuted.',
    wait: 'I\'ll walk behind you. I\'m making a note of everything. It helps, if one is making a note.',
    done: 'I\'ve made it in triplicate, and I can\'t read any of them, my hand\'s all over the place.\n\nThe seal on Corin Slack\'s purse was ours. It wasn\'t hers. The Justice doesn\'t know about the ropes! It was Mr. Tallis, he borrowed the seal to do a letter, and I lent it to him, he said thank you so nicely. A cut rope goes quiet by itself, you see. One saves the price of the writ.\n\nI ought to have told somebody. I suppose I\'m telling you.',
    goals: [escort('crispin', 'quarrel_down', [['dredger', 'dredger_gun'], ['usher', 'pleader'], ['usher', 'usher']], 49, 'Crispin brought to hear it', 'They\'re all shouting at once! That one says it was here first, and the wet one says first isn\'t the same as welcome. Oh. There\'s one lying here already, with a label on. It says "Sample". That was somebody\'s chimney fire. It has a sort of a face, and it\'s turned towards the others. I think it was still listening.')], pay: { gear: ['shoulders', 'head'] },
  },
  settled: {
    level: 50, name: 'Overruled', giver: 'crispin', after: ['triplicate'],
    text: 'I\'ve looked it up. A ruling can be set aside if either party objects in reasonable time. It doesn\'t say what\'s reasonable. I shall argue it!\n\nThey can\'t object, that\'s the trouble. They\'ve been quieted. But they\'re only stone on the outside. I was so frightened out there that I dropped my inkwell on the sample, and it cracked, and something in there drew breath and called me a name. I\'ve got a hammer. Would you? The rest are standing in the Hush, north, over the gap, where I can\'t get in these shoes. Put them down first, they\'re very strong. Then crack them across the middle and stand well back. Six. Let them say what they like.',
    wait: 'Across the middle. You\'re overruling it. You may say so out loud, if you want to. I did.',
    done: 'I heard that from the road! There was steam coming up like a laundry, and somebody was shouting about a bucket. It\'s been in there a year, and it was still in the middle of the sentence.\n\nI\'ve drafted my resignation. One copy. I\'ve read it through twice, and I wouldn\'t change anything, only I seem to have thanked them for the pen.',
    goals: [useOn('Crispin\'s Hammer', 'Cracking it', 'dead', ['settled_fire', 'settled_water'], 6, 'Rulings set aside', 'hush')], pay: { gear: ['hands', 'wrists'] },
  },
};
