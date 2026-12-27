import { kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), in a country without doors. Here one learns that a person was sent along with it. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 32, name: 'A Bit of Oak, If She Can Spare It', giver: 'thole', ender: 'tilda', after: ['arrivals'], minLevel: 30,
    text: 'I\'ll tell you what I\'d do. I\'d have it weighed. Tilda Hundredweight, at Elkford, she can hold a thing and tell you what it is, and she\'s never been wrong but once, and he\'d put on weight for a bet.\n\nThe wolves have come down on the Neck, and they\'ve no respect for a parcel. And listen, when you get to this gate. If there\'s a splinter come off it, I\'d pay the post.',
    wait: 'Over the Neck, to Elkford. Ask for the Head Porter. Don\'t let her pick you up.',
    done: 'Give it here. No, don\'t tell me.\n\nEleven ounces and a half. That\'s cloth, a bit of cord, and a bit of brass. It\'s nothing. I\'ve carried a stove up a stair with a cat in it.\n\nBut you put it down as if it was two hundredweight, do you know that? That\'s not the box. That\'s the being late.',
    goals: [kill(['shore_wolf', 'gut_crow', 'rag_elk'], 8, 'Beasts off the Neck', 'neck'), see('Have it weighed in Elkford')], pay: { gear: ['wrists', 'feet'] },
  },
  hatbox_last: {
    level: 33, name: 'Somebody Walks Behind', giver: 'tilda', ender: 'nobodys', after: ['hatbox'],
    text: 'There\'s one of the Afterfolk pitches a tent on the Long Haul, all alone, behind a mammoth that isn\'t there. They know more about waiting than any of us. If I\'d a thing that was twenty-six years late, that\'s who I\'d ask what to say when I got there.\n\nIt\'s an ivory road. The men on it will want to look in the box. They look in everything, and then they saw it off.',
    wait: 'Sledge ruts, a foot deep. The tent\'s at the very end, and there\'s a gap in front of it. Walk round the gap.',
    done: 'You came round it. People walk through.\n\nYou want to know what to say to her. We don\'t say anything. One goes first, and one comes after, and when the first one is tired, the next one walks up beside her. That\'s all. Then she knows.\n\nYou\'ve come up the whole world behind her. You\'re nearly beside her now.',
    goals: [kill(['ivory_man', 'ivory_hook'], 8, 'Ivory men, not shown the box', 'long_haul'), see('Ask at the last tent of all')], pay: { gear: ['back', 'ring'] },
  },
  hatbox_relief: {
    level: 34, name: 'The Hat Goes by Post', giver: 'nobodys', ender: 'lowe', after: ['hatbox_last'],
    text: 'There is a man in the Stave Church who had a box like that. I saw it on the sledge when he came. He was sent here after somebody as well.\n\nThe house is full, and they don\'t get up. They\'ll want you to sit down with them. They have been wanting that for two hundred years, and there\'s one place left in the back row. Don\'t.',
    wait: 'The Stave Church. The one who is glad to see you is the one who\'s alive.',
    done: 'A hatbox! I had one! I\'m the Relief Preacher, you see, and it\'s how it\'s done. They send your hat on by post, so that it\'s there when you are, and they send you by coach. It was a very nice hat. It\'s on the font, it\'s keeping the snow out.\n\nSo it isn\'t a present, I shouldn\'t think. It\'s somebody\'s luggage! Only then, where\'s the somebody?',
    goals: [kill(['congregant', 'cantor'], 8, 'Congregation, left in their seats', 'stave_church'), see('Ask the preacher about his hat')], pay: { gear: ['shoulders', 'neck'] },
  },
  hatbox_person: {
    level: 35, name: 'Paid For: One Person', giver: 'lowe', ender: 'aldis', after: ['hatbox_relief'], hard: true, weight: 1.5,
    text: 'You want somebody from the post. There\'s Miss Crane, at the Trappers\' Lodge. She had ten dogs and the whole of the rules by heart, and she\'s still got the rules.\n\nThe tariff\'s in her old sledge box, and that went to White Goods, with everything else that was ever left standing for a minute. They weigh things there. They\'d have weighed me, only I began to sing. Go with company, get it away from them, and ask her what the stamps on yours are for.',
    wait: 'White Goods, by the winch. Then the Lodge. Hang your hat up. Not that one.',
    done: 'Letters before parcels, parcels before persons. Turn it over. That\'s nine pence, that\'s the parcel. And that\'s two crowns and four. That isn\'t for a parcel, that\'s for a seat by the window.\n\nOne hat, and one person to wear it. Paid through to the end of the line, both. The hat went west. I\'d say that the person sat waiting for it, and then went home.\n\nNobody\'s used that seat, you know. It doesn\'t run out. That\'s in the regulations.',
    goals: [kill(['ivory_man', 'ivory_hook'], 10, 'Ivory men at the scales', 'white_goods'), see('Ask what the stamps are for')], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 35, name: 'Forty Posts, and a Ladder', giver: 'aldis', ender: 'gloamwood:bet', after: ['hatbox_person'], minLevel: 33, weight: 0.4,
    text: 'Whoever went home without a hat, it wasn\'t past us. So try the other road, west, along the Gloam. It\'s dark there. I mean that it\'s dark at noon. The post goes as far as a hut called First Post, and I\'m told it isn\'t named after us, but I\'ve chosen to be pleased.\n\nIt\'s two people and a ladder. Give them this, it\'s nineteen weeks of their letters. It\'s all bills. And stay on the side with the lamps.',
    wait: 'The Gloam, by the south road. First Post is the first one. You\'d be surprised who asks.',
    done: 'Top up, trim, wipe. Hold that. No, the rag. What\'s in the box, is it a globe? We\'re short a globe.\n\nIt\'s a hat. Well, put it on the shelf. Dob! We\'ve got company, and it\'s got a hat!',
    goals: [see('Bring the letters to First Post')], pay: { goods: { potion: 2, swift: 1 } },
  },
};
