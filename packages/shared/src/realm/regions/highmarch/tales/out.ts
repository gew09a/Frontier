import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Highmarch that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  tell_the_bees: {
    level: 23, name: 'You\'re Supposed to Tell Them', giver: 'tobber', after: ['fourth_man'], minLevel: 20, weight: 1.5,
    text: 'I used to keep bees. I\'ve mentioned it. Nobody ever says, "What sort?"\n\nI\'d eleven hives, down on the Summer Grass. I was going to see to them on the Tuesday, only I was in the song on the Monday. And I\'ve wondered, since, if anybody told them. You\'re supposed to, when somebody\'s died. You knock on the hive, and you say it. Or they go.\n\nI know that it\'s been a while. But you\'re going about, and I\'ve not got the knees. If there should be any, down there, would you tell them? There\'ll be bears. There were always bears.',
    wait: 'South of here, where it\'s green. Knock first. Three times, not hard.',
    done: 'There were bees? What sort?\n\nAnd you told them. And did they go quiet, and then start up again, a bit lower? That\'s right. That\'s what they do.\n\n"Full of flowers." And I suppose nobody\'s said. No. They\'d sooner lose an arm. I used to see old Ulf Varrick go down there of an evening, with that great axe, and lie on his back.\n\nWell. That\'s off my mind. That\'s the only thing I\'d left on.',
    goals: [explore('summer_grass', 'The bees, told'), kill('hill_bear', 6, 'Bears, sent off the honey', 'summer_grass')], pay: { gear: ['shoulders', 'neck', 'hands'] },
  },
  the_first_item: {
    level: 24, name: 'Item One', giver: 'bodil', after: ['higher_wall'], minLevel: 21, weight: 1.5,
    text: 'It\'s the oldest entry in the book. It\'s before the cows. "Item one, the lintel."\n\nThere are two stones, up north of here. They put them up together, both clans, the first summer that they were here. And then they couldn\'t agree who was to lift the one that goes across.\n\nIt\'s not been settled! It\'s been carried forward every year since. I\'ve never seen it. No umpire has, we\'ve only gone on writing it down.\n\nWould you go and look if it\'s still there? It ought to be lying in the grass. And I\'d want to know how heavy. Mind the wolves. They weren\'t in the original complaint.',
    wait: 'Don\'t lift it. That would be a point for somebody.',
    done: 'It\'s how long? But that\'s not heavy! That\'s four people. Two at each end.\n\nSo neither could have done it on their own. And they\'d both have seen that, straight away. And they\'d have stood there.\n\nI\'ve put it down for the spring. "Item one. Bring gloves." I\'ve sent the same to both halls. Morrit\'s written back, "Which end?" And so has Ulla. It\'s word for word.',
    goals: [explore('north_gate', 'The lintel, in the grass'), kill('scree_wolf', 8, 'Wolves, not in the complaint', 'north_gate')], pay: { gear: ['wrists', 'legs', 'offhand'] },
  },
  nobody_there: {
    level: 24, name: 'I\'m Nobody', giver: 'fenn', after: ['whole_song'], minLevel: 21, weight: 1.5,
    text: 'I\'m a Brask. There\'s one of us. I\'ve lived in the loft over Hask for nine years, and he snores in verse.\n\nThere\'s a valley to the east, the Long Valley. It\'s the best grass in the Highmarch, and neither of them will claim it. Morrit says that\'s because she\'s generous. Ulla says that she\'s more generous. They\'ve both told me, twice, that nobody\'s using it.\n\nSo I thought, well. I\'m nobody.\n\nI\'d like to know what\'s on it. I don\'t need it empty. There can be a stag or two. I only want a corner where the wind isn\'t, and where there\'s no bear in it already.',
    wait: 'Look for two rocks, with a stream behind. I\'m only guessing.',
    done: 'By the two rocks, with the stream behind. Yes. I know the one. I\'ve been up there eleven times. I only wanted to hear somebody else say it.\n\nI\'m going to put a door in. I\'ve got the door. I\'ve had it under the bed.\n\nMorrit asked me what verse it\'s going to be in. I said it isn\'t in the song. She had a think about that. She said, "Then how will anybody know that you\'re there?" I said, "There\'ll be smoke."',
    goals: [explore('long_valley', 'A corner where the wind isn\'t'), kill('hill_bear', 6, 'Bears, asked to move along', 'long_valley')], pay: { gear: ['back', 'head', 'ring'] },
  },
  verse_please: {
    level: 25, name: 'VERSE PLEASE', giver: 'barto', after: ['two_sixty_fours'], minLevel: 22, weight: 1.5,
    text: 'I\'ve had a commission! From a giant! He put it through the window. He put it through the whole window. It\'s a slate, and it says, "VERSE PLEASE", and there\'s a sheep with it, on account.\n\nNow, I measure. I\'ve never done a verse without seeing where the client sits. They\'ve a chair up there, to the east, it\'s a mountain with a dent in it, and they take turns. I\'d want to know, is it comfortable? What does he look at? And there\'s harpies, that peck at whoever\'s in it. You can\'t scan with that going on.\n\nGo and sit in it for me. Don\'t hurry.',
    wait: 'Lean back. See where it catches you. That\'s where the pause goes.',
    done: 'You can see both halls? Both? From the one seat?\n\nSo he\'s sat there, all this time, and he\'s watched the whole feud. He\'ll know who threw the first stone! He\'ll know who moved the cows! And nobody\'s ever thought to ask him, because we were all shouting.\n\nI\'ve got the first line. "I was there, and I was sitting down." It\'s slow. But it\'s got weight.\n\nHe\'s paid. There\'s eleven sheep in my shop. I\'ll have to do him a chorus.',
    goals: [explore('giants_chair', 'The chair, sat in'), kill('crag_harpy', 6, 'Harpies, kept off the client', 'giants_chair')], pay: { gear: ['chest', 'waist', 'trinket'] },
  },
  with_a_spoon: {
    level: 23, name: 'With a SPOON?', giver: 'hask', after: ['whole_song'], minLevel: 20, weight: 1.5,
    text: 'There\'s a Skarn woman who killed a bear with a SPOON! It\'s on a stone! I\'ve had four people tell me, and they were Skarns, and they were all very quiet about it. That\'s how I know that it\'s true!\n\nI\'ve been teaching the axe. Thirty years! What have I been DOING?\n\nIt\'s down southeast, by Craghollow. Go and read it to me, every word! I want to know which end! I want to know, was it wood, or was it iron! And there\'s been a lowlander about, taking down the song, further out that way. See if he\'s got her verse!',
    wait: 'Was there a run-up? Find out if there was a run-up!',
    done: '"It was a big spoon." That\'s all? That\'s ALL?\n\nAnd no verse.\n\nShe killed a bear, and she put the stone up herself, because nobody else was going to. And then I expect that she went home and finished the soup.\n\nI\'ve got nineteen lads out there with an axe each. I\'ve sent them down to the kitchen! "Come back when you\'ve each got a spoon," I said. One of them\'s come back with a whisk.\n\nI don\'t know what to do about him. I\'m frightened of him.',
    goals: [find('stone_4', 'Grete Skarn, and her stone'), find('courier_2', 'The lowlander with the song')], pay: { gear: ['weapon', 'wrists', 'hands'] },
  },
  shut_it: {
    level: 25, name: 'Were You Born in a Gale?', giver: 'ulla', after: ['same_nine_cows'], minLevel: 22, weight: 1.6,
    text: 'I\'m perfectly calm. It\'s only that I\'ve had a letter, about my grandmother\'s house, up at the north end. "There is nothing left of it but the door."\n\nWell, that\'s exactly like her. She\'d never have it left open. She used to say, "Were you born in a gale?" And we\'d say, "Yes, Gran." Because we were.\n\nI can\'t go. If I go then I\'m a chief, and I\'ve got to do something about it. You\'re nobody in particular. Go and see if it\'s shut. There are bilberries on the slope, to the northwest, and gentian, higher up. You\'ll want to bring something. She wouldn\'t have liked you to come with your hands empty.',
    wait: 'North. If you hear somebody say "Wipe your feet", then wipe your feet.',
    done: 'Shut. With the key in it. And a note.\n\n"Take what you need. Shut it after you." That\'s not her hand, she\'s been dead for thirty years. That\'s whoever was stopping there. They\'d nothing left, and the roof was going, and they stood out there in the wind. And they shut the door.\n\nI\'m not upset. There\'s something in my eye. It\'s this hall, there\'s always a draught.\n\nWHO LEFT THAT OPEN?',
    goals: [find('fruit_7', 'Bilberries, not to come empty'), find('herb_2', 'Gentian, higher up'), find('cellar_2', 'The door, and whether it is shut')], pay: { gear: ['neck', 'back', 'shoulders'] },
  },
};
