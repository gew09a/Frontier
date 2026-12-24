import { ask, explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of Dawnreach that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  one_kettle: {
    level: 20, name: 'One Kettle', giver: 'thimble', after: ['gates'], minLevel: 18, weight: 1.4,
    text: 'There\'s forty lads in the willows, south, with one kettle, and provost\'s men all round them, so they can\'t light it.\n\nI\'ve made it thick, my duck. Set the pot down by them. And put six provost\'s men down as well.',
    calls: 'Say it\'s from Ma! And I want the pot back, tell them!',
    wait: 'Keep it level. And I want the pot back, tell them.',
    done: 'They sent the pot back. Washed! There was a bit of paper in it. "Forty-one, please."\n\nDon\'t you go telling them up the hill. They\'ll want to know which column it goes in. It\'s soup. It\'s for whoever\'s under the lid.',
    goals: [explore('long_leave', 'Soup, set down in the willows'), kill('provost_man', 6, 'Provost\'s men, seen off', 'long_leave')], pay: { gear: ['waist', 'feet', 'back'] },
  },
  nine_miles: {
    level: 21, name: 'The Grey Won\'t Have It', giver: 'coulter', after: ['east_road'], minLevel: 18, weight: 1.4,
    text: 'The grey stops at the milestone on the east road, and walks round the back of it, and gives me a look.\n\nWould you see what he\'s reading? There\'s a courier been found out there, too.',
    calls: 'Scratch him behind the ear! The left! He doesn\'t care for the right!',
    wait: 'If he\'s there, scratch him behind the ear. The left. He doesn\'t care for the right.',
    done: '"By the King\'s grace. And by forty men with shovels, of whom two." Of whom two what? Oh. He\'s been trying to tell me that since he was four.\n\nI pull up there now, and they all walk round after him.',
    goals: [find('courier_2', 'The courier on the milestone'), find('stone_2', 'The back of the stone')], pay: { gear: ['feet', 'wrists', 'neck'] },
  },
  up_to_the_elbow: {
    level: 22, name: 'Green and Yellow, to the Elbow', giver: 'purl', after: ['whose_shirt'], minLevel: 20, weight: 1.4,
    text: 'There\'s bronze on an officer\'s sleeve, every Wednesday. That\'s the statue, northwest. And yellow clay. There\'s one hole that colour, over west.\n\nWhat does he do out there? I\'d like to know what water to use.',
    calls: 'Bronze is vinegar! Clay\'s a stiff brush!',
    wait: 'Bronze is vinegar. Clay\'s a stiff brush. I don\'t know what the other thing is yet.',
    done: 'The Ninth\'s pay. "Held up." And he counts himself out a week of it.\n\nI did his sleeve in hot. It sets, in hot. "I can\'t seem to get it out, sir," I said. "Whatever is it?"',
    goals: [find('idol_1', 'The Taxpayer, and who leans on him'), find('hollow_3', 'The hole with the yellow clay')], pay: { gear: ['hands', 'chest', 'ring'] },
  },
  left_off: {
    level: 22, name: 'In Case It\'s Me', giver: 'kezia', after: ['sunken'], minLevel: 20, weight: 1.6,
    text: 'I got one that wasn\'t horrid! It\'s only a pen, writing, and it leaves one out.\n\nThere\'s a lamp up northwest, the Unknown Clerk. Would you put this next to it? And tell me what you can see from the hill.',
    calls: 'Hold it by the ring! If you hear a pen, that\'s just him!',
    wait: 'Hold it by the ring. If you hear a pen, that\'s all right. That\'s just him.',
    done: 'They both went on! I knew it.\n\nI\'ve been thinking about who it was that he left off. They\'d never know, would they? It could be anybody. It could be me! I thought, I\'d better have a nice day, then. In case it\'s me.',
    goals: [find('cache_1', 'Somebody\'s good coat'), find('shrine_1', 'The Unknown Clerk'), find('view_1', 'What one sees past the hedge')], pay: { gear: ['head', 'ring', 'back'] },
  },
  deer_read: {
    level: 23, name: 'The Deer Have Read It', giver: 'strood', after: ['collars'], minLevel: 21, weight: 1.5,
    text: 'You\'re standing on a vetch.\n\nThe deer have come in from the northeast, and they look past me. There\'s an old nest empty up that way, and paper in the gorse. Go and look. Walk quietly.',
    calls: 'If you meet a hind, stand still, and think of something dull!',
    wait: 'If you meet a hind, stand still, and think of something dull.',
    done: '"Citizens! Nothing has changed." Some poor man has sat out there, and tried them one after another, and thrown them away.\n\nThe deer can\'t read. But they know the smell of a man who\'s frightened, and says that he isn\'t. They\'ve gone back to eating.',
    goals: [find('eyrie_1', 'The nest, and who has left it'), find('page_4', 'Paper, with crossings-out'), find('den_3', 'The heap that has been gnawed')], pay: { gear: ['shoulders', 'legs', 'offhand'] },
  },
  forty_carts: {
    level: 23, name: 'Socks, Blankets, Mittens, Urgent', giver: 'maudlin', after: ['soles'], minLevel: 21, weight: 1.5,
    text: 'Eleven hundred of the Ninth I\'ve had through here, and not one pair of wool socks. It was sent. I\'ve found the paper.\n\nThere\'s a carter, northeast, who won\'t let anybody near forty carts. Ask him if it\'s socks.',
    calls: 'Be kind, if you can be that and quick!',
    wait: 'Forty. If the brakes are on, leave them on. He\'ll have a reason.',
    done: 'Thirty-one carts of socks. And he was half a day short.\n\nI walked out to him. I said, "I do the Ninth\'s feet." He read his docket, all the way down. "It doesn\'t say which end of the Ninth." He\'s let me have a cart.',
    goals: [[explore('last_convoy', 'What is under the covers'), ask('ferrow', 'Ask Jonas Ferrow if it is socks', 'Socks? There\'s thirty-one carts of socks! "To the Ninth of Foot, urgent." So I was quick. I did it in four days, I had the best horses on the road. And I got as far as this, and there was somebody with a flag, and he said, "Wait here."'), kill('footsore', 6, 'The Footsore, let rest', 'last_convoy')]], pay: { gear: ['feet', 'chest', 'trinket'] },
  },
};
