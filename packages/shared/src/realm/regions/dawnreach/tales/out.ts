import { ask, explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of Dawnreach that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  one_kettle: {
    level: 20, name: 'One Kettle', giver: 'thimble', after: ['gates'], minLevel: 18, weight: 1.4,
    text: 'You\'re thin. Sit down. I\'ll tell you while you eat.\n\nThere\'s forty lads down in the willows, south of here, with one kettle. They went on leave three winters back, and they\'ve never come off it. And there\'s provost\'s men sat all round them in the bushes, waiting for one to put his head up. So they can\'t light it. The kettle. They\'ve been drinking the river!\n\nI\'ve made it thick, my duck. You set the pot down by where they are, and you say that it\'s from Ma. And you put those provost\'s men down as well. Not by the fire.',
    wait: 'Keep it level. And I want the pot back, tell them.',
    done: 'They sent the pot back. Washed! Somebody\'s mother did something right.\n\nThere was a bit of paper in it. "Forty-one, please." So there\'s another one. He\'ll have come in while it was hot. They do, they smell it.\n\nI\'ll do it Tuesdays. Don\'t you go telling them up the hill. They\'ll want to know whose it is, and which column it goes in. It\'s soup. It\'s for whoever\'s under the lid.',
    goals: [explore('long_leave', 'Soup, set down in the willows'), kill('provost_man', 6, 'Provost\'s men, seen off', 'long_leave')], pay: { gear: ['waist', 'feet', 'back'] },
  },
  nine_miles: {
    level: 21, name: 'The Grey Won\'t Have It', giver: 'coulter', after: ['east_road'], minLevel: 18, weight: 1.4,
    text: 'It\'s those milestones. I\'ve told people "nine miles" for twenty years, and the grey won\'t have it. He stops at the one on the east road, and he walks round the back of it, and he stands there. I say, "Come on. It\'s only nine." And he gives me a look.\n\nI\'m late as it is. I\'ve got a coach full of people. I can\'t get down and look at the back of a stone.\n\nWould you? I want to know what he\'s reading. And there\'s a courier been found out that way, sat on one. He was a decent sort. I\'d like to think that it wasn\'t the stone that did it.',
    wait: 'If he\'s there, scratch him behind the ear. The left. He doesn\'t care for the right.',
    done: '"By the King\'s grace. And by forty men with shovels, of whom two."\n\nOf whom two what? Oh.\n\nHe\'s been trying to tell me that since he was four years old. I always said that he was political.\n\nI pull up there now. I say to the passengers, "There\'s a view." And he walks round the back, and they all walk round after him, to see what he\'s looking at. Some of them get in again. And some of them say that they think they\'ll walk.',
    goals: [find('courier_2', 'The courier on the milestone'), find('stone_2', 'The back of the stone')], pay: { gear: ['feet', 'wrists', 'neck'] },
  },
  up_to_the_elbow: {
    level: 22, name: 'Green and Yellow, to the Elbow', giver: 'purl', after: ['whose_shirt'], minLevel: 20, weight: 1.4,
    text: 'I notice things. There\'s bronze in my rinse. Every Wednesday, a bit of green, off somebody\'s sleeve. And I know what that is. It\'s off the Taxpayer. He\'s a statue, northwest of here, with his pockets out. So somebody leans on him, of a Tuesday night.\n\nAnd the same sleeve has got clay on it, up to the elbow. Yellow. There\'s only one hole I know with clay that colour, and it\'s over to the west.\n\nIt\'s an officer\'s sleeve. I don\'t say anything. I only wash it. But I\'d like to know what he does out there, so that I know what water to use.',
    wait: 'Bronze is vinegar. Clay\'s a stiff brush. I don\'t know what the other thing is yet.',
    done: 'Pay. The Ninth\'s pay. "Held up." And he goes out there of a Tuesday, and he sits down by the Taxpayer, and he counts himself out a week of it.\n\nI\'ve got forty shirts here that nobody was ever paid for. I know who wore them. I know them by the darns.\n\nI\'ve done his sleeve. I did it in hot. It sets, in hot. He\'ll have that on him until he\'s buried, green and yellow, up to the elbow. "I can\'t seem to get it out, sir," I said. "Whatever is it?"',
    goals: [find('idol_1', 'The Taxpayer, and who leans on him'), find('hollow_3', 'The hole with the yellow clay')], pay: { gear: ['hands', 'chest', 'ring'] },
  },
  left_off: {
    level: 22, name: 'In Case It\'s Me', giver: 'kezia', after: ['sunken'], minLevel: 20, weight: 1.6,
    text: 'I got one up today that wasn\'t horrid! It\'s only somebody writing. You can hear the pen. And then it stops, and it doesn\'t write the next one. And then it goes on with the one after. That\'s all there is. And it\'s ever so warm.\n\nI think that he was a clerk. I think he\'d got a list, and he left somebody off.\n\nThere\'s a lamp up in the northwest that people go and fill. They call it the Unknown Clerk. Would you put this one next to it? I\'d go, but I\'ve only got the one breath. And there\'s a hill up there, with a hedge round the top. Tell me what you can see from it. I only ever see underneath.',
    wait: 'Hold it by the ring. If you hear a pen, that\'s all right. That\'s just him.',
    done: 'Next to the other? And did they go out, or did they both go on?\n\nThey both went on! I knew it.\n\nI\'ve been thinking about who it was that he left off. They\'d never know, would they? They\'d be walking about. They\'d be having their dinner, and saying that it was cold. It could be anybody. It could be me!\n\nI came up with spots in front of my eyes this morning. And I thought, I\'d better have a nice day, then. In case it\'s me.',
    goals: [find('cache_1', 'Somebody\'s good coat'), find('shrine_1', 'The Unknown Clerk'), find('view_1', 'What one sees past the hedge')], pay: { gear: ['head', 'ring', 'back'] },
  },
  deer_read: {
    level: 23, name: 'The Deer Have Read It', giver: 'strood', after: ['collars'], minLevel: 21, weight: 1.5,
    text: 'You\'re standing on a vetch. No. The other foot.\n\nThe deer have moved. They\'ve come in from the northeast, the whole herd, and they stand here, and look past me. They don\'t do that for wolves. They did it the year that the King stopped coming.\n\nThere\'s a nest up that way, as big as a cart, and the old birds have left it. They\'ve had that tree since my grandfather. There\'s paper blowing about in the gorse, with crossings-out on. And there\'s a heap that\'s been gnawed. Go and look, would you? Walk quietly. And mind the orchids, on the left.',
    wait: 'If you meet a hind, stand still, and think of something dull.',
    done: '"Citizens! Nothing has changed."\n\nSo that\'s where it\'s been written. Some poor man has sat out there, under a hedge, with his ink, and tried them one after another. And he\'s thrown them away, and the deer have found them.\n\nThey can\'t read, of course. But they know the smell. That\'s a man who\'s frightened, and who\'s saying that he isn\'t.\n\nI told them. I said, "He knows that it\'s not true." And they\'ve gone back to eating. I think they only wanted somebody to say so.',
    goals: [find('eyrie_1', 'The nest, and who has left it'), find('page_4', 'Paper, with crossings-out'), find('den_3', 'The heap that has been gnawed')], pay: { gear: ['shoulders', 'legs', 'offhand'] },
  },
  forty_carts: {
    level: 23, name: 'Socks, Blankets, Mittens, Urgent', giver: 'maudlin', after: ['soles'], minLevel: 21, weight: 1.5,
    text: 'The Ninth had no winter things. I\'ve had eleven hundred of them through here, one way and another, and I\'ve not seen one pair of wool socks. They went up to the Dyke in what they\'d got on.\n\nIt was sent. That\'s what I can\'t get past. I\'ve found the paper. "Socks, blankets, mittens, urgent."\n\nAnd there\'s a carter, out on the flat, northeast of here. Ferrow. He\'s got forty carts, and he won\'t let anybody near them without a signature. I\'d taken him for simple, God forgive me. I never asked what was in them. Would you ask him if it\'s socks? There are some of ours about there, on foot. Be kind, if you can be that and quick.',
    wait: 'Forty. If the brakes are on, leave them on. He\'ll have a reason.',
    done: 'Thirty-one carts of socks. And he was quick! And he was half a day short.\n\nSo I walked out to him. I said, "I\'ve got people in Aldercote with cold feet." He said that it\'s for the Ninth. I said, "I do the Ninth\'s feet. I\'ve done eleven hundred."\n\nHe thought about that. He got his docket out, and he read it, all the way down. And he said, "It doesn\'t say which end of the Ninth."\n\nHe\'s let me have a cart. He\'s written it down.',
    goals: [[explore('last_convoy', 'What is under the covers'), ask('ferrow', 'Ask Jonas Ferrow if it is socks', 'Socks? There\'s thirty-one carts of socks! "To the Ninth of Foot, urgent." So I was quick. I did it in four days, I had the best horses on the road. And I got as far as this, and there was somebody with a flag, and he said, "Wait here."'), kill('footsore', 6, 'The Footsore, let rest', 'last_convoy')]], pay: { gear: ['feet', 'chest', 'trinket'] },
  },
};
