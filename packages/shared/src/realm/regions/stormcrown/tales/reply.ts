import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does on the Stormcrown, and to whom. For thirty years people have come up here to complain, and nobody has
 * answered. Now somebody has: the complaint has been received, and it will be dealt with. Levels 43 to 47.
 */
export const REPLY: Readonly<Record<string, TaleDraft>> = {
  wrote_back: {
    level: 43, name: 'We Have Received Yours Of', giver: 'osgood', after: ['pane_seventeen'], minLevel: 40, weight: 1.2,
    text: 'They wrote back! Thirty years, and somebody\'s written back! "Dear Mr Tilley. We have received yours of the fourth. It will be dealt with." Dealt with! I had to go and lean on a wall.\n\nIt\'s not from him upstairs. It\'s from the Host. They\'ve taken it on. They\'ve put a big light at the bottom of the first step, so that everybody can see where the queue is.\n\nOnly it shines straight in at Mrs Peverell\'s. And they\'ve got a man there who writes down who goes up. And who comes down. And I said that nobody comes down, and he wrote that down as well.\n\nI\'m not one to make a fuss. But would you mind?',
    wait: 'I wouldn\'t like them to think that I was complaining.',
    done: 'It\'s gone dark. That\'s better. You can see who you\'re standing behind.\n\nI\'ve got their book here. It\'s got me in it. "Tilley, 43rd, glass, bears a grudge." I don\'t! I\'ve never borne a grudge in my life. I\'ve only got a list.\n\nHe\'d put a line under it. "Useful." I don\'t know why, but that\'s the bit I don\'t care for.',
    goals: [hold('first_step_beacon', 'The First Step Beacon put out')], pay: { gear: ['back', 'neck', 'hands'] },
  },
  a_cup_a_day: {
    level: 43, name: 'A Cup a Day', giver: 'sabeen', after: ['calves'], minLevel: 40, weight: 1.3,
    text: 'There was a man at our fire. He had a clean coat. He said, "You are thirsty? There is work. A cup a day." Eleven of us went with him.\n\nIt is a meadow, to the southwest. They cut stone there, round stones, with a hole through. A rod stands in the hole. I asked my cousin what it is for. He said, "I do not know. It is a cup a day."\n\nHe has drunk half of it, each day. The other half he brings to my daughter, under his shirt. He walks slowly, so as not to spill.\n\nWe have walked for two months to find out who has our rain. I did not come up here to sell him my cousin.',
    wait: 'They will not stop when you shout. They have been told that who stops gets nothing. Take away the hammers.',
    done: 'He has slept for two days. We put a cloth on his hands.\n\nThere was a barrel, where the man with the coat sat. It was full. It had been full the whole time, with a lid on. He used to sit on it.\n\nMy daughter asked me why he did not give it to them. I have told her many things on this road, and I always knew the answer, or I made one. This time I said, "Drink."',
    goals: [hold('chisel_meadow', 'Chisel Meadow shut')], pay: { gear: ['hands', 'legs', 'offhand'] },
  },
  brown_with_barley: {
    level: 44, name: 'It\'s Brown, It\'s Got Barley In', giver: 'betha', after: ['four_hours'], minLevel: 41, weight: 1.3,
    text: 'It\'s brown and it\'s got barley in. That\'s all I can say for it tonight.\n\nThere\'s no wood. There\'s always wood, up here! It blows in. Whole trees, some mornings. All you\'ve to do is go round with a barrow. And now they\'ve a yard, southeast of here, Windfall, and they\'ve got saws going, and a man who says that everything that falls is theirs. He\'s got it on a board. "What falls is the Host\'s."\n\nI\'ve had four people come down off that ridge, struck, blue to the elbows, and I gave them it cold. And one of them said, "Lovely, Betha." And his teeth were going.\n\nI\'m not having it.',
    wait: 'Take the barrow. If it\'s got leaves on, leave it, it spits.',
    done: 'Hear that? That\'s a boil. That\'s the best noise there is.\n\nI\'ve turned his board round and I\'ve written on the back. "What falls, come and get it."\n\nThere was a door in with the wood, a whole one, painted blue, with a number seven. I wasn\'t going to burn that. I\'ve stood it up behind the tent. They go out by it, when they go on watch, and they knock on it when they come back. I never told them to.',
    goals: [hold('windfall_yard', 'Windfall Yard shut')], pay: { gear: ['chest', 'waist', 'trinket'], goods: { watch_soup: 3 } },
  },
  basket: {
    level: 44, name: 'Nine Times a Night', giver: 'nan', after: ['touch_ground'], minLevel: 41, weight: 1.2,
    text: 'Eleven years I\'ve been here. I\'ve stood on the roof with a spoon. I\'ve stood on the roof with a tray! They\'ve all been so kind about it.\n\nAnd now there\'s a basket. Soldiers put it up, on a hill up north, for a fire. It\'s iron, it\'s on a pole. It\'s been here since March. And it gets struck nine times a night! A basket!\n\nThey\'re delighted. They\'ve run a wire down it, into a big jar, and when the jar\'s full they cart it off. I don\'t know what they want with it. I went up there, and I asked if I could stand a bit nearer, and he said, "This is a military installation."\n\nI\'ve never begrudged anybody theirs. But that\'s queue-jumping.',
    wait: 'Don\'t touch the pole. Or do! No. Don\'t, I\'d never hear the end of it.',
    done: 'It\'s down? I went up myself, last night, as soon as I\'d shut the shop. I stood just where it had been. With the spoon.\n\nAnd it came! I saw it come! It went, "Oh," and the whole hill was white, and I thought, here we are, Nan.\n\nIt hit the basket. It was lying there next to me, on its side.\n\nThey\'ve been so kind about it.',
    goals: [hold('cloud_foot_beacon', 'The Cloud Foot Beacon put out')], pay: { gear: ['wrists', 'head', 'ring'] },
  },
  pear_tree: {
    level: 45, name: 'Tied to a Pear Tree', giver: 'gundel', ender: 'wilfred', after: ['arrived'], minLevel: 42, weight: 1.3,
    text: 'There\'s sixty soldiers camped on that ledge to the northwest. Nobody\'d told them about the wind. The first night they lost the cook tent, and a cook.\n\nSo now they tie everything down. Tents to pots, pots to boots, and the boots to each other. And all of it\'s tied to the one thing up there that\'s never moved. It\'s a pear tree. I don\'t know how it got there. It\'s in fruit.\n\nThere\'s a man on the ledges who\'s asked every soul that\'s come by here for three years if they\'ve seen a pear tree, about so high.\n\nI\'ve got it in the book. "Wilfred Orme, going up, for a tree." I\'d like to put something in the other column.',
    wait: 'If you cut a rope, look first what\'s on the end of it. Then stand back.',
    done: 'About so high? With a bit off, on the left, where the swing was?\n\nThat\'s her. That\'s her! She\'s got a tent peg in her. She\'s got eleven pears on. She never did more than nine, at home.\n\nI went and sat with my back against her. It was just the same. You know that knot, that gets you under the shoulder. I\'d thought that I\'d take her home. But there\'s a view here, and she\'s got her feet down.\n\nI\'ve sent Gundel a pear. I\'ve asked her to put, "Found."',
    goals: [[hold('tied_down', 'The camp Tied Down cut loose')], [see('Tell Wilfred about the tree')]], pay: { gear: ['feet', 'shoulders', 'back'], goods: { cloud_cheese: 3 } },
  },
  out_of_breath: {
    level: 45, name: 'When They\'ve Got Their Breath', giver: 'talla', after: ['about_enough'], minLevel: 42, weight: 1.4,
    text: 'We\'ve had visitors. Sixty! They came up the short way, in iron, the great lumps, and not one of them could speak. They sat along my wall like washing. I gave them tea. It took the big one till the second cup.\n\nHe says that they\'ve come to deal with Hanno. There\'s been complaints. I said, have a biscuit.\n\nAnd they\'re to count the beasts. Four hundred and eleven, he had it on a paper, and they\'re wanted, for the war. I said, "What does anybody want with a cloud in a war?" And he looked at it, up there, and I didn\'t like how he looked.\n\nThey\'ve put their tents just down the hill, till they\'ve got used to the air. That\'ll be Thursday.',
    wait: 'He\'s not heard a word of it. He waved to them. He thinks that they\'ve come about the dog.',
    done: 'Off down the hill, the whole lot, bumpety-bump. I felt quite sorry. That one with the ears had asked me for the recipe.\n\nHe says, "Have they gone, the young people?" I said, "Yes, Hanno." He says, "They\'d very good manners. Nobody said a word."\n\nI\'ve washed sixty cups. My knee says there\'ll be more. Who sent them, dear? What complaints?\n\nOh, you needn\'t. I can see that you know. Have a biscuit.',
    goals: [hold('thin_air', 'The camp Thin Air cleared')], pay: { gear: ['legs', 'chest', 'neck'] },
  },
  withdrawn: {
    level: 47, name: 'Cannot Be Withdrawn', giver: 'winifred', after: ['wrote_back', 'out_of_breath'], minLevel: 44, weight: 2.4, hard: true, group: 3,
    text: 'It is minuted that we have withdrawn it. All forty-four complaints. Proposed by Mr Tilley, who then had to sit down.\n\nI wrote to them. I used the good paper. The reply: "A complaint, once received, cannot be withdrawn. It has been passed to the Rodman, for Thursday."\n\nHe is at the Rodhouse. He stands where it strikes, and he keeps it. In jars. I asked what one does with a year of lightning. They said, "One sends it up to the person concerned."\n\nHe is ninety-three! There is a counter-motion. That it be stopped. Carried. Nobody against. You will want two or three to go with you.',
    wait: 'It\'s Wednesday. I only mention it.',
    done: 'Then it is minuted.\n\nThey let it go, you know, all of it, when the house came down. It went straight up. We stood on the steps and watched it. And it did no harm to anybody, it lit the whole mountain, and one could see right to the top. There\'s a light in a window there. There\'s washing.\n\nMr Voss said, "Is that all it is?" Nobody answered him. I have put it down as a question from the floor.\n\nIs there any other business? No? I believe that\'s the first time.',
    goals: [hold('rodhouse', 'The Rodhouse taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 48 },
  },
};
