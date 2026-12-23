import { by, defend, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The honest light, which was let go out, and the other one, which has a storm in it. Levels 19 to 22. */
export const LIGHTS: Readonly<Record<string, TaleDraft>> = {
  oil: {
    level: 19, name: 'What I Cost', giver: 'loy',
    text: 'Eleven pound four a year. That\'s oil, and wick, and me. The Box used to pay it. Then Mrs Thole came out here in a very nice bonnet, and told me it didn\'t come out even, and that there was the other light now, by the Glass Sands, which cost them nothing. I said, what does it burn? She said, "Well, Ferris, it doesn\'t."\n\nI\'m going to light mine. I want five kegs of oil, and the Pennant\'s got the lot, down at Tarpot. Don\'t let them tell you that it\'s fish.',
    wait: 'Don\'t smoke. I\'m not joking. I had eyebrows.',
    done: 'That\'s the stuff. Four nights, if I\'m mean with it, and I was always mean with it.\n\nThey still look for her, you know. You see a ship come up past the Cape, in the dark, and her head comes round to where the light was. And she waits. And then there\'s that other one, over there, all pretty colours, and so she goes to that.',
    goals: [use('oil_keg', 5, 'Kegs of oil', 'tarpot')], pay: { gear: ['feet', 'hands'] },
  },
  up_the_cape: {
    level: 20, name: 'She\'ll Be Cold', giver: 'loy', after: ['oil'], weight: 1.2,
    text: 'I\'m seventy-three. I can carry the can, or I can carry the wick, or I can look behind me. I can\'t do all the three.\n\nThere\'s some of that Pennant sat in my kitchen. They\'ve had the door for firewood. Would you walk up there with me? I shan\'t be long. I only want to put my hand on her. She\'ll be cold. I\'d come down at noon, when she\'d been out for hours, and she\'d still be warm, like a horse.',
    wait: 'I\'m not slow. I\'m looking at it.',
    done: 'I\'d a speech ready. I was going to say, "Well, old girl." And then I just stood there and cleaned her. I used my good scarf. That\'s eleven years of gulls.\n\nShe\'ll go. I\'ve trimmed her. She only wants somebody to put a match to her who isn\'t going to mind what comes.',
    goals: [escort('loy', 'cape', [['pennant_hand', 'pennant_hand'], ['squall'], ['pennant_hand', 'pennant_gunner']], 20, 'Ferris Loy walked up the Cape', 'They\'ve had the brass. They\'ve had the stairs, near enough. They never got the lens! They couldn\'t get it out through the door. I said to the fellow who built it, you\'ll never get that out through the door.')], pay: { gear: ['shoulders', 'wrists'] },
  },
  lit: {
    level: 21, name: 'Never Lost a Dinghy', giver: 'loy', after: ['up_the_cape'], hard: true, weight: 1.6,
    text: 'Here\'s how it\'ll be. The minute she\'s lit they\'ll see her for twenty miles, and that\'s the point of her. But every ship she turns round is a month\'s money to the Pennant. And harpies can\'t leave a light alone. And the weather won\'t care for it, it\'s got used to having its own way.\n\nSo it wants somebody to light her, and then to go and stand in the door. I\'d do it. I\'d get as far as the door. Go gently with her. The wick sticks.',
    wait: 'Light her and stand there. She\'ll do the rest, she knows how.',
    done: 'I was down here with my back to her. I hadn\'t the nerve to look. And then I saw my own shadow go by.\n\nThere was a ship out there. You\'ll not have seen, you were busy. She\'d got her head round to the pretty one, and she stopped. Like somebody who\'s heard their name called in a crowd. And then she went about.\n\nThat\'s one. That\'s one! I\'m going to have to sit down.',
    goals: [defend('cape_lamp', [['pennant_hand', 'pennant_gunner'], ['harpy', 'harpy', 'harpy'], ['squall', 'squall'], ['pennant_bosun', 'pennant_hand']], 21, 'The old light kept burning', 'cape')], pay: { gear: ['chest', 'head', 'offhand'], rarity: 'rare' },
  },
  as_ordered: {
    level: 20, name: 'As Ordered', giver: 'merrin',
    text: 'Wind west, four. There\'s hail coming down out of a clear sky in a strip as wide as a cart. No sky did that.\n\nHe throws the empties out on to the sands. I used to collect them, when I was small, I\'d a whole shelf. Then I learnt to read. Go and look at the labels on seven of them, and tell me who they\'re made out to. I\'ve known it for years. I should like to have been told.',
    wait: 'Don\'t shake them. If one\'s still got the cork in, put it down and walk away from it slowly.',
    done: '"North-west, seven, two hours. For Thursday. A. T." "Fog, thin, for the Halcyon." "Squall, small. As ordered."\n\nLook how careful he is. He\'s underlined "small". He was twenty years a lightkeeper, and all he wanted was to be some use to somebody. So they came to him with the one thing he can do, and a good reason.\n\nThis hasn\'t got an order on. It\'s only got a date, eight years ago. "Wind south-west, eleven. Mine."',
    goals: [use('storm_bottle', 7, 'Labels read', 'glass_sands')], pay: { gear: ['ring', 'waist'] },
  },
  sky_glass: {
    level: 20, name: 'That\'s Only a Tuesday', giver: 'merrin', after: ['as_ordered'],
    text: 'Whatever he lets out has to come down in the end, and it comes down on the sands. Where it strikes there\'s a finger of glass left standing. Lately they\'ve begun to walk.\n\nI want seven that haven\'t. If I hold one up to the lamp I can see the storm that made it, very small, going round. I\'m looking for one in particular. And break up six of those that have, before they get as far as the village. They come and stand outside the windows, and ring.',
    wait: 'Snap them low down. They\'re sharp, and one or two are still cross.',
    done: 'That\'s only a Tuesday. That\'s another. That\'s the one that had the henhouse.\n\nIt isn\'t here. So it never struck. It\'s eight years old, and it hasn\'t once come down. Then it\'s still up there.\n\nHe got it back. He let the wrong one out, and he saw what it did, and he went out on that gallery, in it, and got it back into the glass. And he\'s been sitting on the lid ever since. That\'s why he can\'t come down to dinner.',
    goals: [use('sky_glass', 7, 'Fingers of glass', 'glass_sands'), kill('fulgur', 6, 'Struck sand broken up', 'glass_sands')], pay: { gear: ['shoulders', 'legs'] },
  },
  wedding_gale: {
    level: 21, name: 'Not on the List', giver: 'merrin', after: ['as_ordered'], hard: true, weight: 1.6,
    text: 'We give them names here. It\'s so that one can complain about them properly. There was one that came to my cousin\'s wedding. It took the tent, the cake, and the best man. We did get the best man back. He\'s never been able to look at a dove since.\n\nIt had been let out for a ship, and it went to the wedding instead, and it won\'t go back in. It\'s still down there. It\'s got hold of the ribbons and a trestle, and it goes round and round with them, as if somebody might ask it to dance. Would you stop it? I can\'t. It\'s the ribbons.',
    wait: 'If a chair goes by, there are eleven more behind it.',
    done: 'Wind dropped at twenty past. I\'d written it down before I knew why.\n\nYou\'ve got cake on you. It can\'t be cake, it\'s six years. That\'s marzipan!\n\nShe\'ll be so pleased. They\'re very happy, they\'ve got four. It\'s only that she\'s never since been able to hang out a tablecloth.',
    goals: [kill('wedding_gale', 1, 'The Wedding Gale shown out', 'glass_sands')], pay: { gear: ['weapon', 'back', 'ring'], rarity: 'rare' },
  },
  long_wednesday: {
    level: 21, name: 'Nine Days of It', giver: 'merrin', after: ['sky_glass'], hard: true, group: 3, weight: 2,
    text: 'Wind nothing. Visibility nothing. It\'s been like that round the door since March. He\'s let one out inside, to keep people off the stairs, and I know which it is. We call it the Long Wednesday. It went on for nine days. It doesn\'t do anything to you. You just stop seeing the point.\n\nIt\'s on the third landing. I hear him come down on the other side of it, and stand there, and I don\'t believe that he can get through it himself any more. Go up and finish it. Take the sort of people who nag.',
    wait: 'If you notice that you\'re sitting down, get up.',
    done: 'You\'ve been gone an hour. You came out, and asked me what year it was. Don\'t worry, everybody does.\n\nThe plate\'s gone from the landing.\n\nSo he\'s only got the other one with him now. I wrote him a note to send up. It said, "Father, it\'s only dinner." I\'ve torn it up. There\'s somebody else who should decide about that one. I\'m going to go and see her. I\'ve got as far as the hat.',
    goals: [kill('long_wednesday', 1, 'The Long Wednesday over', 'glass_sands', { inside: 'stormglass_light' })], pay: { gear: ['legs', 'chest', 'neck'], rarity: 'rare' },
  },
  rowan_night: {
    level: 22, name: 'It\'s Only Wind', giver: 'isa', after: ['last_boat', 'long_wednesday'], hard: true, group: 3, weight: 2.4,
    text: 'It\'s quiet down here. They\'re all indoors, being told about the gate.\n\nThat girl from Wrackstead came. She\'d ironed her hat. She says they\'ve still got it. The one that did it. It\'s up there in a glass, and her father\'s held the lid down for eight years, so it can\'t hurt anybody else.\n\nI don\'t want it killed. It\'s weather. But I don\'t want it kept, either. I\'ve had enough of people keeping things from me, so as I shouldn\'t be upset. Go up there, with somebody sensible. Get the old man down to his dinner. Then let it out, and stand well back, and let it go.',
    wait: 'I\'ll be on the quay. I want to have a look at it.',
    done: 'It came right over. I had my hat on a string.\n\nIt\'s only wind. I don\'t know what I\'d thought. It was very big, and very loud, and it hadn\'t an idea in its head. It went out past the Needles, and then you could see the stars.\n\nI said good night to it. Well, you\'ve got to say something.\n\nSo that\'s me done waiting. What wants doing?',
    goals: [kill('rowan_night', 1, 'The Rowan Night let go', 'glass_sands', { inside: 'stormglass_light' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 23 },
  },
  her_light: {
    level: 22, name: 'Somebody to Count Them', giver: 'isa', ender: 'loy', after: ['rowan_night', 'lit'], weight: 0.6,
    text: 'Ferris Loy wants somebody for the light. He\'s told me that it\'s cold, and there\'s nobody to talk to, and you\'ve to be up all night. I said, is that supposed to put me off?\n\nI\'ve shut up the house, and I\'ve had the rope down. Here\'s the stone off it. There\'s only the one, it\'s mine. Take it up to the Cape and leave it on the step. I\'ll be along. I\'m bringing the cat. The boy gave it to me. It\'s that cat. It\'s nineteen, and it\'s got a lot to answer for.',
    wait: 'By the door, on the left. So the wind knows I\'m in.',
    done: 'Is that all of it? One stone? Well, she\'s not a big woman. Put it there.\n\nShe\'s been up already, on Sunday. She\'s moved my chair. She stood out on the gallery, and there was a sail came round the point, and she said "One," and wrote it down. And then another. I said, you\'ve to count them out again as well, you know.\n\nShe looked at me. She said, "Mr Loy. I\'m very good at it."',
    goals: [explore('cape', 'The step of the old light', { at: by('skerrow_ruin_1'), r: 24 }), see('Tell Ferris Loy she\'s coming')], pay: { gear: ['neck', 'ring'], goods: { suet_pudding: 3 } },
  },
};
