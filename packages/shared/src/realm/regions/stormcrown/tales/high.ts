import { by, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Washing, glass, a chair at the top. People who are up here for a reason of their own. Levels 42 to 46. */
export const HIGH: Readonly<Record<string, TaleDraft>> = {
  lenses: {
    level: 42, name: 'Smuts on the Glass', giver: 'emeric', minLevel: 41,
    text: 'Kindly don\'t stand in the light. There isn\'t any, but it\'s the principle.\n\nLodd, Emeritus. I have been here for eleven years to observe the stars. I have observed cloud. I have eleven thousand entries that say "cloud". One is sent these letters, too, from some person in the Highmarch, a Miss Crane-Foot, once of my own college, who believes that clouds have ears. I had my secretary ask her whether she was sleeping.\n\nThe great lenses fell out when the tower did. If five of them were cleaned one might at least see over the top of the nuisance.',
    wait: 'With a soft cloth. In circles. Not with that. What IS that?',
    done: 'Much better. Now. Up a little. Cloud, cloud. It\'s a good deal closer than I\'d\n\nIt blinked.\n\nThat is, there was a, one moment. Left side. There is a nick out of the left side. There are three, at equal distances. There is one behind it, with the same three. It has eyelashes.\n\nI should like to sit down. I\'ve eleven thousand entries that say "cloud". She sent me nine letters. I had my secretary ask her if she was SLEEPING.',
    goals: [use('lens', 5, 'Lenses cleaned', 'observatory')], pay: { gear: ['head', 'trinket'] },
  },
  no_ash: {
    level: 43, name: 'Regarding Your Ash', giver: 'emeric', after: ['lenses'], minLevel: 41,
    text: 'Since you have legs. One used to correspond with a colleague in the Cinderlands. Fire mountains, soot, a cloud of ash that one could set one\'s watch by. Dreadful place, excellent instruments. She writes that there has been none. For eleven years! People there are hanging out white shirts.\n\nShe would like to know if the ash is with us. One had meant to write back something amusing.\n\nAnd now I find that I\'m not amused. Would you go over there and look at their sky for me? In person? I don\'t trust anything I\'ve looked at from here. I\'m no longer sure that it wasn\'t looking back.',
    wait: 'Look straight up from the town. If it\'s black, I\'ve been a fool only once this week.',
    done: 'Clear. With a small white one, sitting on its own, over the crater? Sitting how? Like a hen.\n\nLike a hen. On the warm.\n\nSo the ash goes up as it always did, and something is sitting on it. And somebody, one supposes, put her there. Every morning, in the Cinderlands, they get up and breathe in, and nobody has ever thought to write to anybody about that.\n\nI\'ll put it in the book. I won\'t put "cloud". What does one call a thing like that? I suppose that she\'ll have a name.',
    goals: [explore('observatory', 'The sky over the Cinderlands', { at: by('cinderlands_town'), r: 60 })], pay: { gear: ['ring', 'neck'] },
  },
  washing: {
    level: 43, name: 'Whites on a Monday', giver: 'tirza', minLevel: 41,
    text: 'Hold that end. No, by the hem. Now walk backwards. That\'s it. That\'s tomorrow, that is, between here and Highanvil, and I\'ve only just got the fog out of it.\n\nSomebody\'s got to do it. You think it comes up blue by itself? It\'s been over the Gloam, it\'s been over Skerrow. You should see what comes off. I\'ve got a bucket there that\'s nothing but Sallowfen.\n\nThe wind had five pieces off the line last night. They\'ll be round about the tarn. Fold them before you pick them up, or they\'ll have you off the ground.',
    wait: 'If there\'s a gap in it tonight and you can see right through, that\'ll be the piece you haven\'t brought me.',
    done: 'One, two, that\'s a bit of dawn, that wants doing by hand. Four. Five.\n\nShe comes down here, the old lady, with her knee, and she says to me, "Tirza, you\'ve got that lovely." In seventy years she\'s the only one that ever has. I don\'t do it for that. But I noticed.\n\nYou look up tomorrow, about eleven. East side. There\'s a darn in it. You won\'t see it if I don\'t tell you, but I\'ve told you.',
    goals: [use('washing', 5, 'Pieces of sky taken in', 'widow_tarn')], pay: { gear: ['chest', 'back'] },
  },
  aunt_hail: {
    level: 44, name: 'She Means Well', giver: 'tirza', after: ['washing'], minLevel: 42, weight: 1.3, hard: true,
    text: 'I\'ll say this quietly. She\'s just the other side of that rock.\n\nAunt Hail. She\'s not anybody\'s aunt. She was the oldest ewe in the flock, and she\'s got it into her head that she\'s a help. She sees me rinsing, and over she comes, and she rinses. With stones, as big as your head! She\'s been through three nights and a sunrise. And then she stands there looking at me. She\'s so pleased.\n\nI can\'t tell her. I\'ve tried. She thinks I\'m thanking her. You\'ll have to do it, and I\'ll be in the hut with a pillow on my head.',
    wait: 'She\'ll come up to you all friendly. That\'s how it starts.',
    done: 'Is it quiet? It\'s very quiet.\n\nShe didn\'t understand it, did she. No. She\'d have thought that you were playing.\n\nI\'ve got a sheet here with her all over it. It\'s full of holes. I was going to cut it up for dusters. I think I\'ll put it up as it is, one night in August, when it\'s warm and they\'re all lying out on the grass. They\'ll say, "Ooh, look at the stars."',
    goals: [kill('aunt_hail', 1, 'Aunt Hail thanked', 'widow_tarn')], pay: { gear: ['weapon', 'offhand', 'head'], rarity: 'rare' },
  },
  humming: {
    level: 44, name: 'Slightly Flat', giver: 'lucas', minLevel: 42,
    text: 'Would you mind breathing through your nose? Thank you.\n\nI write music. I had two rooms over a cooper\'s, under a dancing master. I came up here because I\'d read that there was a place where nobody had ever been heard to make a sound. The Stone Choir. It\'s perfectly true. They haven\'t started yet. They\'ve been about to start for four thousand years, and I can\'t sleep for it.\n\nAnd when the wind\'s in the west, some of them hum. Every one of those is flat. If you\'d turn five of them, just a hand\'s breadth. I can\'t. I\'ve tried it, and I hug them and cry.',
    wait: 'Towards you. Then stop, and listen, and then a hair back.',
    done: 'There. No, don\'t speak.\n\nThat\'s a chord. That isn\'t a silence at all, that\'s a chord with nothing on top of it. They\'ve been holding it for me. They\'ve been holding it for anybody. For four thousand years they\'ve been standing there with the accompaniment, and nobody\'s come in!\n\nHave you got a pencil? Have you got anything? I\'ll write on that. Is it your map? You know the way down, it\'s down.',
    goals: [use('humming_stone', 5, 'Stones put in tune', 'stone_choir')], pay: { gear: ['neck', 'wrists'] },
  },
  basses: {
    level: 45, name: 'The Basses Have Left', giver: 'lucas', after: ['humming'], minLevel: 43, hard: true,
    text: 'It\'s finished! Well, it\'s nearly finished. It\'s got no bottom to it. I came out this morning with the parts, and the whole back row had gone for a walk.\n\nIt\'s basses. It\'s always basses. They\'ve got one note, and they get four hundred bars\' rest, and they wander off. They\'re lumbering round behind the others, humming whatever they like, and the rocks come down.\n\nThree of them. You\'ll have to be quite sharp with them. I\'d say "with respect", but I used to conduct, and there isn\'t any.',
    wait: 'You\'ll feel them before you hear them. It comes up through your boots.',
    done: 'They\'re lying down. That\'s perfect. They\'re much better lying down. Listen to that!\n\nI\'ve been thinking about who it\'s for. My old choirmaster always asked that. "Who\'s it for, Thole?" And I never knew, and I\'d say, for the glory of something.\n\nThere\'s an old man goes by here at night, on the way to his beasts. He\'s deaf as a post. He puts his hand on that one there, as he goes past, and he stands a bit. I\'m giving it to the stones. He\'ll get it through the hand.',
    goals: [kill('choir_stone', 3, 'Basses, spoken to', 'stone_choir')], pay: { gear: ['shoulders', 'legs'] },
  },
  arrived: {
    level: 44, name: 'Nearly There', giver: 'gundel', minLevel: 42,
    text: 'Wipe your feet. Sign there. Next of kin there. Soup\'s a silver, and it\'s a gold on the way down, because you\'ll pay it.\n\nI\'ve had two hundred up through this hut. You\'d be amazed how many went past my window in the end with "nearly there" on their lips. They\'re still at it. All over the Last Pitch, out to the south-west. Frozen as a gate, and climbing. They\'ll never get there, there\'s nothing left in them that would notice.\n\nSo somebody\'s got to tell them. Calm them down, get hold of their arm, and say it slowly. "This is it. You\'re there. Well done." They only want to be told.',
    wait: 'Mean it. They\'ve come a long way, and they can tell.',
    done: 'Did they sit down? That\'s it. They just sit down, and they look at the view.\n\nI\'ve got their names here, in the book for going up. I\'ve never known what to write in the other one. I can\'t put "came down". But I can put "arrived", can\'t I? It\'s true. I\'ve got a witness.\n\nSix. That\'s more than I\'ve written in it since the spring. Have some soup. It\'s a silver.',
    goals: [useOn('A Kind Word', 'Telling them that this is it', 'weak', 'nearly_there', 6, 'Climbers who have arrived', 'last_pitch')], pay: { gear: ['feet', 'hands', 'legs'] },
  },
  kettle: {
    level: 46, name: 'First to the Top', giver: 'ranulf', after: ['arrived'], minLevel: 44,
    text: 'Peake. Sir Ranulf. You\'ve read the book? No matter, I haven\'t finished it. It\'s called "First to the Top", and I\'ve written up to the evening before.\n\nNot the Crown. That\'s a needle, nobody\'s sat on that but birds. I mean the highest ground that a man can walk to. It\'s well to the south, above the Eyrie. And I\'ll be frank with you. The knees. And there are giants up there, throwing snow at one another over a hedge. If a companion went ahead, purely in order to describe it, then I\'d still be first. In spirit.\n\nThere\'s a flag. I imagine something bare, and terrible.',
    wait: 'Bare and terrible. I\'ve put "bare and terrible" in chapter one, so do keep an eye out for it.',
    done: 'A chair. One. Facing out.\n\nAnd a kettle? What sort of a kettle? Was it warm? And a washing line. With a sock on it.\n\nI see. I shall have to think about chapter one.\n\nYou can sit in it, I suppose, and see everything? All the way down? Every roof? And somebody goes up there of an evening, with a bad knee or a bad ear, I shouldn\'t wonder, and has a cup of tea, and looks at them. Well. That isn\'t conquering a mountain at all. It\'s looking in on somebody.',
    goals: [explore('crown', 'The top, and what is there', { at: by('crown', { want: 'flat', within: 60 }), r: 24 }), kill('mountain_giant', 2, 'Neighbours asked to keep it down', 'crown')], pay: { gear: ['chest', 'back', 'offhand'] },
  },
  her_upstairs: {
    level: 46, name: 'Her Upstairs', giver: 'gundel', after: ['arrived'], minLevel: 44, weight: 1.4, hard: true,
    text: 'She\'s had my book. The thin one. I\'d left it on the sill to dry, and there was a draught, and there went the sill.\n\nI call her Her Upstairs. She lives above me, she drops things, and she keeps odd hours. I\'ve had half a cart on the roof. I\'ve had a cow, and the cow was all right, she\'s round the back, she won\'t go near a window.\n\nI\'d let it be, I would. But I\'ve six names in that book now, and I promised every one of those lads that it\'d be written down. She\'s on her Ledges, out to the north-west, past the little lake. She\'ll be lining the nest with it.',
    wait: 'Keep something heavy on your back. She doesn\'t like to bend down for something light and find that it\'s work.',
    done: 'There it is. It\'s got egg on it. That\'s the page, though. That\'s all six.\n\nYou know, I went up there once with a broom, to have it out with her. She\'d a wing over the little ones, in the hail. And I stood there with my broom. I came down again and I bought a stronger roof.\n\nSo I\'m not glad. I want that understood. I\'ll write her in as well. What\'ll I put? She never came down in her life. "Arrived", then.',
    goals: [kill('her_upstairs', 1, 'Her Upstairs, brought down', 'ledges')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
};
