import { ask, by, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The last lamp on the road, who stands outside it, and what it costs to be let off. Levels 19 and 20. */
export const NORTH: Readonly<Record<string, TaleDraft>> = {
  north_road: {
    level: 19, name: 'The Other One of Everybody\'s', giver: 'linnet', ender: 'hild', after: ['witnesses'], minLevel: 18, weight: 0.6,
    text: 'There was another name on that lease, and I\'ve looked at the rubbing till I saw spots. But somebody must remember. There\'s a house at the end of the north road, the last with a window in it. She pays! Every night for forty years. The oil goes up by cart, and I\'ve only just thought to ask why it\'s so much.\n\nWould you find out who used to live further on? And give her these. They\'re gloves. I\'ve been knitting the other one of everybody\'s, while I waited to be evicted. I had the pattern.',
    wait: 'Past the lake, and keep on. If it\'s dark and you can see your hand, that\'s normal. If you can\'t see your hand, sing.',
    done: 'Two right hands. No, don\'t take them back. I like them.\n\nFurther on, there was Candlecross. My mother used to sell them eggs. Two hundred houses, and such a light over it, she said, you could see it on the clouds from here, like a second evening.\n\nAnd then one autumn they gave up the lamp in the window. She was quite shocked. They told her, why burn good oil for nobody? And after that? I couldn\'t tell you. After that there was no seeing it from here.',
    goals: [see('Speak with Hild at the Last Sill')],
  },
  dusk_posts: {
    level: 19, name: 'Where the Light Stops', giver: 'osk', after: ['north_road'],
    text: 'I\'m a road man, I measure things. So every autumn I put a post in where the light stops. Right on it, one boot in the day and one boot out. Nineteen posts. It went a pace a year, out and back, like a tide, and I thought, well, that\'s weather.\n\nI put in the last one, and turned round, and I couldn\'t see the one before.\n\nI\'ve not been out to read them. I keep finding a culvert that wants me. Would you read five? And hum something. I\'d be able to hear where you\'ve got to.',
    wait: 'Not that tune. I can\'t be doing with that one up here.',
    done: 'A pace. A pace. Two. Then that\'s three winters back, and it\'s eleven. Then thirty. You\'d swear to that? It\'s forty, this year?\n\nIt starts the same winter the ship started.\n\nI always thought it was coming down on us. It isn\'t, is it? It\'s not pushing. It\'s going where there\'s been room made.',
    goals: [use('dusk_post', 5, 'Dusk posts read', 'dim_edge')], pay: { gear: ['feet', 'neck'] },
  },
  what_falls: {
    level: 19, name: 'A Fly, Having a Lovely Day', giver: 'hild', after: ['north_road'],
    text: 'I need a bit of resin for the wick. Only what\'s fallen, mind. I\'m particular. There are people who\'d knock it off with a stick and tell you it was on the ground.\n\nDown in the Moth Lofts there\'s a few that nobody\'s ever got a ladder up, and it comes off them in drips and sets among the needles. Six pieces will do me. The moths sit on it. They seem to feel it\'s theirs. You can tell them they may have it when I\'ve finished with it.',
    wait: 'Lift it, don\'t scrape. And don\'t go putting the big ones in your other pocket, I\'ve known some very nice people do that.',
    done: 'That\'s lovely and old. Hold it up to the fire. Can you see him? There\'s a fly in there, having a lovely day.\n\nOne for the lamp, and one for luck. There always used to be a drop left over in the morning, and I\'d put it on the step for the cat. Now it\'s dry when I come down. It doesn\'t burn any quicker than it did. I\'ve watched it. It\'s only that there\'s more of them.',
    goals: [use('fallen_amber', 6, 'Pieces of amber picked up', 'moth_lofts'), kill(['lamp_moth', 'hollow_bats'], 6, 'Moths and bats told so', 'moth_lofts')], pay: { gear: ['ring', 'wrists'] },
  },
  at_the_window: {
    level: 19, name: 'Up Late for the Fireworks', giver: 'hild', after: ['what_falls'],
    text: 'They come as far as the light does, and there they stand. You\'ll have seen them. They were people, you can tell that by the hats. There\'s no harm in them unless you go in among them, and then they can\'t help it. You\'re warm.\n\nIt\'s one lamp and it doesn\'t reach them all. So take this one, it\'s got a shutter. When one of them\'s nearly worn out, open it, and let him look for as long as he wants. Five of them, if you would. It\'s like a child who\'s been kept up for the fireworks. They\'ll go to bed after that.',
    wait: 'Don\'t talk. They\'d have to listen to you, and they\'ve come to look.',
    done: 'And quietly? I thought so.\n\nThere wasn\'t one with a stick, was there? A blackthorn, with a strap to it. No. No, I only wondered.\n\nMy husband went up there with a lantern, thirty-eight years ago, to see whether anybody wanted anything. That was how he put it. I\'ve still got his supper plate out. I don\'t know why I tell you that. I was going to say something about the wool.',
    goals: [useOn('Shuttered Lamp', 'Letting him look', 'weak', 'thin_shade', 5, 'Shades shown a light', 'dim_edge')], pay: { gear: ['head', 'hands'] },
  },
  edric: {
    level: 20, name: 'Does Anybody Want Anything', giver: 'osk', after: ['at_the_window'], hard: true, weight: 1.8,
    text: 'She won\'t ask you. She asked you about a stick. That\'s as near as she\'ll come.\n\nI\'ve seen him. He\'s bigger than he was. He\'s still got the lantern, only it\'s been out for so long that it\'s started to pull. He stands out there with the rest of them behind him like sheep. I was doing a culvert, and he said, ever so friendly, "Does anybody want anything?" And I did. I\'d have given him anything I had.\n\nSo don\'t answer. If he starts to cry out, stop him. And bring me the stick. I\'ll put it on her step, and say it turned up in a ditch.',
    wait: 'I\'ve been practising it. "Look what was in the ditch." It\'s how you say "look".',
    done: 'I put it on the step. I\'d the whole thing ready, about the ditch.\n\nShe came out, and she looked at it, and then at me. She said, "You\'re a bad liar, Osk, and it wants a new ferrule." And she went in.\n\nAnd then I heard her take the plate down off the dresser. You can hear everything through that wall. She was washing it.',
    goals: [kill('edric', 1, 'Edric let off his round', 'dim_edge')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  good_intention: {
    level: 19, name: 'The Good Intention', giver: 'jorun', after: ['north_road'], weight: 0.8, minLevel: 18,
    text: 'There\'s a ship called the Good Intention. My brother\'s her master. He took a hundred barrels out of Mossmouth last month, chalked up as fish oil, and he told me it wasn\'t, he\'s never been able to keep his mouth shut. She was due back three weeks ago.\n\nThere\'s a shepherd on the cliffs who saw something go by at night, to the north. Like a house on fire, he said, only steady.\n\nYou\'ve the legs for it. Follow the coast road into Skerrow till you can see down into the big harbour, and look at the masts. Hers has got a green top. I\'ll be honest, he\'s a dreadful sailor.',
    wait: 'Green. It was meant to be blue. He\'s a dreadful painter as well.',
    done: 'You weren\'t hurrying, coming back. So there\'s no green one. But there\'s a glow off the point at night, and they don\'t talk about it?\n\nThen she\'s aground, and she\'s still lit. A hundred barrels. You\'d see that for thirty miles. Every ship that comes up that coast is going to steer for it.\n\nHe\'ll be so proud. He always said he\'d have his name up in lights. I\'d better write to somebody.',
    goals: [{ t: 'explore', area: 'last_sill', at: by('skerrow_town'), r: 80, label: 'The masts in Skerrow harbour' }], pay: { gear: ['back', 'ring'] },
  },
  subtenant: {
    level: 20, name: 'What Moved In', giver: 'oda', after: ['signed', 'turn_it_off'], hard: true, group: 3, weight: 2.4,
    text: 'I went up there. It was the tree I hadn\'t asked, so I thought I ought to go and say it to the tree.\n\nI got as far as the door at the top. There are two of them holding it shut, two landlords, with their backs to it and their feet dug in. They looked at me and shook their heads. We let the light out, and something else has taken the room. It seems that is what happens. Nobody told us. I think perhaps somebody tried to.\n\nGo with people you trust, and a lamp each. And when it is over, leave one burning in there. Then come to me first, please. Before Linnet.',
    wait: 'I shall be up. I generally am.',
    done: 'And it stayed alight? How big was it? Show me with your fingers.\n\nThat\'s enough to begin with. That\'s what we put in a window.\n\nThey\'ll want somebody to go and sit with it. No, let me. I\'ve been looking for three years for what this would cost, and I was so afraid that it would be something I hadn\'t got. And it\'s forty steps, and a can of oil.',
    goals: [kill('subtenant', 1, 'The Subtenant put out', 'heart_ground', { inside: 'hollow_heart' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 21 },
  },
  first_frost: {
    level: 20, name: 'First Frost', giver: 'oda', ender: 'linnet', after: ['subtenant'], weight: 0.6,
    text: 'It froze last night. Did you see the well? So today\'s the day.\n\nI told them this morning, in the longhouse. I stood on the table, so they\'d hear at the back. I told them what the flour was. Then I went and packed. I\'m not being put out, I\'m only going up to the Heart. Somebody has to fill that lamp, and I\'ve got a good chair.\n\nYarrow was the only one who said nothing. Would you ask him what he thinks? And then go to Linnet, and ask her what\'s on the doors. I find I can\'t look.',
    wait: 'Yarrow first. I should like to know the worst before the weather.',
    done: 'They\'re gone! Every twig. I\'ve been round with the book. And there\'s a spoon on every step, and a boot, and they\'ve given them all back wrong. Mab\'s got Maris\'s hinge.\n\nThis was on my door. It\'s a receipt. "Paid, the half of it." I said, half? And I turned it over, and it\'s the lease again, the four lines, and both the marks. And on theirs the other one isn\'t cut out. There\'s a line under it and a number, and the number\'s still going up.',
    goals: [ask('yarrow', 'Ask Yarrow what he thinks', 'There\'s four of mine I\'d have planted that winter. I know just where. I\'d the row picked out. You tell her I walked past it this morning, and it\'s nothing but primroses.'), { t: 'talk', label: 'Ask Linnet what\'s on the doors' }], pay: { goods: { bark: 2, might: 2 } },
  },
};
