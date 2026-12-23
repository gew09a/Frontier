import { explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Windrest and the Tessar: one is with somebody. Levels 26 to 29. */
export const WITH: Readonly<Record<string, TaleDraft>> = {
  up_north: {
    level: 26, name: 'A Letter for a Horse', giver: 'ketta', ender: 'bettan', weight: 0.5,
    text: 'If you\'re going up to Windrest you could take something. It\'s for Soup. It\'s not for Bettan, she\'ll say it is.\n\nBiscuit and he were foals together. I write it, he leans on me while I\'m doing it. It\'s not a long letter. It\'s mostly where the grass is.\n\nAnd when you get there, you\'ll be asked who you\'re with. If you\'ve no horse you say "Nobody." They won\'t not talk to you. But there\'ll be a bit of a silence, and somebody will bring you a drink. Let them.',
    wait: 'North road, two days or one bad one. You\'ll see the tents, and before that you\'ll see horses looking at you.',
    done: 'This is Soup. Who are you with? Ah.\n\nSomebody get them a drink.\n\nIs that from Biscuit? Hold it where he can see. No, he can\'t read. He likes to be shown it, though. He says it isn\'t bad news. He says the grass by Haysend smells wrong, and it\'s been smelling wrong for years, and he\'d not go there if you paid him. I don\'t always agree with him. I do about that.',
    goals: [see('Show the letter to Soup')], pay: { goods: { cold_pie: 3, swift: 1 } },
  },
  wind_poles: {
    level: 26, name: 'So the Wind Knows Where It Is', giver: 'hat',
    text: 'You have hands and you are not busy. Come and look at a thing.\n\nWhen there were only the Saighe and the grass, the wind used to go wrong. It would come over the pass and it would forget. It would go round and round and get upset. So we put up poles, and cut holes in them, and it goes through and it hears itself, and it thinks, oh, I am here.\n\nSix have turned. Now there are winds down there that do not know who they are. Turn them back until they hum. If it is flat, it is not enough. I would do it, but I am too tall. I get it in the eye.',
    wait: 'Until it hums. You will feel it in your teeth. That is right. That is where it goes in.',
    done: 'Listen! That is the low one, and that is the one with the crack, and there, that is all of it. My grandmother says it is a semitone off since the spring of the two calves. She will tell anyone.\n\nThere is a west wind in it. There has not been a west wind for a long time that went all the way. The Rain Stopped Short will want to know that. She has been waiting for one. She would not say what for.',
    goals: [use('wind_pole', 6, 'Poles turned', 'whistling_field'), kill('dust_devil', 6, 'Lost winds quieted', 'whistling_field')], pay: { gear: ['head', 'back'] },
  },
  foals: {
    level: 28, name: 'Bells', giver: 'bettan', after: ['up_north'],
    text: 'We put a bell on a foal. It isn\'t so we can find it. It\'s so that its mother can stop looking for a minute.\n\nThey\'re going up. Up there, on the Steps. You\'ll hear it, it\'s not loud: ting, and then ting, and higher up, ting. And there\'s forty mares down here with their heads all pointing at the sky, and Soup\'s not eaten since Sunday.\n\nYou won\'t find a foal. I\'m not asking you to say anything about it if you do. Five bells. I want them down off there. I can\'t have it ringing.',
    wait: 'It\'s not a bad climb. Look up. If the light goes, get against the rock.',
    done: 'That\'s Pocket. That\'s Thursday. That\'s the one that hadn\'t got a name yet, we\'d only got as far as "Oi".\n\nI\'ll hang them in the big tent, by the smoke hole. No, not to ring. I\'ve stuffed them.\n\nSoup\'s put his head on my shoulder. It isn\'t light, a horse\'s head. I\'m not complaining of it.',
    goals: [use('foal_bell', 5, 'Bells brought down', 'feather_steps')], pay: { gear: ['shoulders', 'hands'] },
  },
  eldest: {
    level: 29, name: 'The West Wind\'s Eldest', giver: 'bettan', after: ['foals'], hard: true, group: 2, weight: 1.8,
    text: 'She\'s called that because of my grandfather. He said the West Wind had nine children, and eight of them did well.\n\nShe\'s got a ledge near the top, and she can sit on it and see every foal between here and the lake. She doesn\'t take the slow ones. It\'s not hunger, a hungry thing takes the slow ones. She takes the one that\'s looking the other way, being happy about something.\n\nTake a friend. When she lifts, get under something, and when she opens her beak put your fingers in your ears, I\'m not joking. Soup would come. I\'ve told him no. He\'s not speaking to me.',
    wait: 'She\'ll be looking down at you. She\'ll have been doing it for a while.',
    done: 'It got dark. In the middle of the day. That was her coming down, was it? The horses all lay flat.\n\nI\'ve a feather here as long as I am. I thought I\'d be glad. You know what I thought? I thought, now there\'s nothing up there. I looked up at it, and it was only sky.\n\nThen a foal went by with its legs all going in different directions. I\'ll get used to it.',
    goals: [kill('eldest', 1, 'The West Wind\'s Eldest slain', 'feather_steps')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  with_nobody: {
    level: 27, name: 'With Nobody', giver: 'joren', after: ['up_north'],
    text: 'He was called Table. He\'d four good legs. I was six, I thought it was the funniest thing anybody\'d ever said.\n\nTwenty-six years. It was a kettle, he went into it in the dark, on the old east road, there hadn\'t been a kettle there. We, I\'d been looking the other way.\n\nThey say there\'s no use looking for another. You go down and stand on the Straight, and you wait, and either you get walked up to or you don\'t. I went once. I kept my hands in my pockets. Would you go and stand there first? Just to see if it\'s a thing a person can do.',
    wait: 'In the middle. You don\'t call. You don\'t hold anything out. You just let yourself be looked at.',
    done: 'You stood there. And what came?\n\nNothing? For how long? And it was all right?\n\nI came down after you. I was behind the flags. I saw you standing there like a post with nobody coming, and I thought, well, that\'s not so bad. That\'s not the worst thing. So I went and stood a bit further along.\n\nShe\'s over there. She\'s not mine. She\'s just not gone away.',
    goals: [explore('the_straight', 'Stood on the Straight', { r: 26 })], pay: { gear: ['ring', 'neck'] }, weight: 0.8,
  },
  ribbons: {
    level: 28, name: 'Best of Five', giver: 'anneke', after: ['up_north'],
    text: 'You\'ve seen them, the gold ones, on the Straight. They\'re not horses, they\'re not anything, they\'re just fast. And they race. Every evening. They line up, and off they go, four miles, and I\'ve sat here with Regret for three summers trying to see who wins, and I can\'t, they all look the same!\n\nHere\'s ribbons. Five colours. Get one winded, get it round its neck, quick, before it\'s got its breath. Then I\'ll have something to shout at!\n\nRed\'s mine. I mean the red one\'s going to win. I\'m not saying I\'ve a favourite.',
    wait: 'Round the neck, not the horns, they\'ll have it off. And let go after. I had to say that to the last person.',
    done: 'Did you see it? Did you see! Blue led to the second flag, and Red was coming up on the inside, and then Green, Green! Where did he come from?\n\nBut there was another one. No ribbon. He came out of the sun. He wasn\'t even running, he was just further on. And they all stopped. They all stopped and put their heads down.\n\nWho\'s that? Regret\'s gone all peculiar. He\'s never been looked at like that. Nor have I.',
    goals: [useOn('Five Ribbons', 'Tying the ribbon', 'weak', 'veldt_runner', 5, 'Runners ribboned', 'the_straight')], pay: { gear: ['legs', 'feet'] },
  },
  favourite: {
    level: 28, name: 'The Favourite', giver: 'anneke', after: ['ribbons'], hard: true, weight: 1.6,
    text: 'I raced him. Don\'t tell Bettan. I went down at sunrise and he was there, and I put Regret on the line, and he waited for us. He let us have the first mile.\n\nI looked round and he was right there by my knee, going like it was nothing, and he looked at me, and I thought, I\'d not mind dying now. And that\'s when I saw what was in the grass, all along the side. Saddles. There were dozens of saddles. Really old ones.\n\nThat\'s what he does. You don\'t stop. You don\'t ever want to stop. Regret\'s lame, and I can\'t close my hands, and I want to go again tomorrow. So you\'ve got to.',
    wait: 'Don\'t race him! Whatever he does. If he puts his head down and waits, don\'t you dare.',
    done: 'He let you get close, didn\'t he? He\'d never been caught. I don\'t think it was that he couldn\'t be.\n\nI\'m all right. I\'ve cried on Regret. He\'s a good horse, he\'s a slow horse. I\'ve never said that out loud before.\n\nI went and picked up the saddles. I thought I\'d oil them. There\'s forty-one. One of them\'s got my aunt\'s initials on, and they always told me that she got married.',
    goals: [kill('favourite', 1, 'The Favourite outrun', 'the_straight')], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'rare' },
  },
};
