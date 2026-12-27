import { explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Windrest and the Tessar: one is with somebody. Levels 26 to 29. */
export const WITH: Readonly<Record<string, TaleDraft>> = {
  up_north: {
    level: 27, name: 'A Letter for a Horse', giver: 'ketta', ender: 'bettan', weight: 0.5, after: ['muddy_sticks'], minLevel: 24,
    text: 'You\'re going by Windrest? It\'s a letter for Soup. It\'s not for Bettan, she\'ll say it is. Biscuit and he were foals together.\n\nYou\'ll be asked who you\'re with. If you\'ve no horse, you say "Nobody." Somebody will bring you a drink. Let them.',
    calls: 'Show it to Soup! Not to Bettan! She\'ll say that it\'s for her!',
    wait: 'North road, two days or one bad one. You\'ll see the tents, and before that you\'ll see horses looking at you.',
    done: 'Is that from Biscuit? Hold it where he can see. No, he can\'t read. He likes to be shown it, though.\n\nIt\'s mostly where the grass is. He says that it isn\'t bad news. He says, that\'s just what he\'d have written.',
    goals: [see('Show the letter to Soup')], pay: { goods: { cold_pie: 3, swift: 1 } },
  },
  wind_poles: {
    level: 28, name: 'So the Wind Knows Where It Is', giver: 'hat', after: ['muddy_sticks'],
    text: 'You have hands, and you are not busy. The wind forgets who it is, coming over the pass. So we put up poles with holes in, and it hears itself, and thinks, oh, I am here.\n\nSix have turned. Turn them until they hum.',
    calls: 'You will feel it in your teeth! That is right! That is where it goes in!',
    wait: 'Until it hums. You will feel it in your teeth. That is right. That is where it goes in.',
    done: 'Listen! That is the low one, and that is the one with the crack. My grandmother says it is a semitone off, since the spring of the two calves.\n\nThere is a west wind in it. The Rain Stopped Short has been waiting for one.',
    goals: [use('wind_pole', 6, 'Poles turned', 'whistling_field'), kill('dust_devil', 6, 'Lost winds quieted', 'whistling_field')], pay: { gear: ['head', 'back'] },
  },
  foals: {
    page: 9, level: 28, name: 'Bells', giver: 'bettan', ender: 'rain', after: ['which_way'],
    text: 'We put a bell on a foal so that its mother can stop looking for a minute.\n\nFive have gone up. You\'ll hear it on the Steps, ting, ting. Bring the bells down, and take them to the singer. I can\'t have it ringing.',
    calls: 'Look up! If the light goes, get against the rock!',
    wait: 'It\'s not a bad climb. Look up. If the light goes, get against the rock.',
    done: 'Do not tell me whose they are. Pocket. Thursday. Button. Late Again. And one that was not called anything yet.\n\nI have them. Now she need not. Sit down. I will count something into your hands.',
    goals: [use('foal_bell', 5, 'Bells brought down', 'feather_steps')], pay: { gear: ['shoulders', 'hands'] },
  },
  eldest: {
    level: 29, name: 'The West Wind\'s Eldest', giver: 'bettan', after: ['foals'], hard: true, group: 2, weight: 1.8,
    text: 'My grandfather said that the West Wind had nine children, and eight of them did well. She\'s got a ledge up there. She doesn\'t take the slow foals. She takes the one that\'s looking the other way, being happy.\n\nTake a friend.',
    calls: 'When she opens her beak, put your fingers in your ears! I\'m not joking!',
    wait: 'She\'ll be looking down at you. She\'ll have been doing it for a while.',
    done: 'It got dark, in the middle of the day. That was her, coming down?\n\nI thought I\'d be glad. I looked up, and it was only sky. Then a foal went by, with its legs all going in different directions. I\'ll get used to it.',
    goals: [kill('eldest', 1, 'The West Wind\'s Eldest slain', 'feather_steps')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  with_nobody: {
    level: 28, name: 'With Nobody', giver: 'joren', after: ['up_north'],
    text: 'He was called Table. He\'d four good legs. Twenty-six years. It was a kettle, he went into it in the dark.\n\nYou stand on the Straight, they say, and either you get walked up to or you don\'t. Would you stand there first?',
    calls: 'You don\'t call! You don\'t hold anything out! You just let yourself be looked at!',
    wait: 'In the middle. You don\'t call. You don\'t hold anything out. You just let yourself be looked at.',
    done: 'Nothing came? For how long? And it was all right?\n\nI saw you standing there like a post, and I thought, that\'s not the worst thing. So I stood a bit further along. She\'s over there. She\'s not mine. She\'s just not gone away.',
    goals: [explore('the_straight', 'Stood on the Straight', { r: 26 })], pay: { gear: ['ring', 'neck'] }, weight: 0.8,
  },
  ribbons: {
    level: 28, name: 'Best of Five', giver: 'anneke', after: ['up_north'],
    text: 'You\'ve seen them, the gold ones, on the Straight? Every evening they line up, and off they go, four miles, and I can\'t see who wins, they all look the same!\n\nHere\'s ribbons. Five colours. Get one winded, tie it round the neck, quick!',
    calls: 'Round the neck, not the horns! And let go after!',
    wait: 'Round the neck, not the horns, they\'ll have it off. And let go after. I had to say that to the last person.',
    done: 'Did you see! Blue led to the second flag, and then Green, Green! Where did he come from?\n\nBut there was another one. No ribbon. He wasn\'t even running, he was just further on. They all stopped, and put their heads down. Who\'s that?',
    goals: [useOn('Five Ribbons', 'Tying the ribbon', 'weak', 'veldt_runner', 5, 'Runners ribboned', 'the_straight')], pay: { gear: ['legs', 'feet'] },
  },
  favourite: {
    level: 28, name: 'The Favourite', giver: 'anneke', after: ['ribbons'], hard: true, weight: 1.6,
    text: 'I raced him. Don\'t tell Bettan. He let us have the first mile, and then he was there by my knee, and I saw what was in the grass. Saddles. Really old ones.\n\nRegret\'s lame, and I want to go again tomorrow. Stop him.',
    calls: 'Don\'t race him! If he puts his head down and waits, don\'t you dare!',
    wait: 'Don\'t race him! Whatever he does. If he puts his head down and waits, don\'t you dare.',
    done: 'He let you get close, didn\'t he? I don\'t think it was that he couldn\'t be caught.\n\nI went and picked up the saddles. There\'s forty-one. One of them\'s got my aunt\'s initials on, and they always told me that she got married.',
    goals: [kill('favourite', 1, 'The Favourite outrun', 'the_straight')], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'rare' },
  },
};
