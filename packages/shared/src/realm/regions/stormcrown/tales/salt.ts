import { ask, defend, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** He got it in the first week. Levels 45 to 47. */
export const SALT: Readonly<Record<string, TaleDraft>> = {
  come_about: {
    level: 45, name: 'Come About the Salt', giver: 'perrock', ender: 'talla', after: ['forty_fourth', 'door', 'one_short'], minLevel: 43, weight: 1.6,
    text: 'Hello. Have they called me?\n\nYou\'ve been up? Is she well? It\'s a bad knee, isn\'t it, it always was. And he\'ll be out counting.\n\nOh, no. I couldn\'t. There\'s this gentleman before me. It wouldn\'t be fair, just because it\'s my house.\n\nIt has been a bit long. I got lost, you see. I was six. I could see it the whole time, up there, and I\'d say to people, that\'s where I live, and they\'d laugh. They were ever so nice about it. They kept giving me cups.\n\nDo you think that they\'d mind? If I went round by the side? You\'d have to come with me. I\'ve come over all nervous.',
    wait: 'Is my collar straight? I\'ve not got the bell on. It doesn\'t fit me any more. She won\'t mind, will she?',
    done: 'I was at the sink. And I heard him at the gate, he lifts it, he doesn\'t push. There\'s only one person I ever taught that to.\n\nI said, "Did you get it?"\n\nHe said, "I got it the first week, Mam."\n\nI said, "What kept you?" And he told me. It took till morning.\n\nYou go out and look at Hanno. He\'s been round the flock five times. He keeps on getting four hundred and twelve, and he sits down, and he gets up and does it again. I\'ve never seen a man so happy to be wrong.',
    goals: [escort('perrock', 'near_cloud', [['mutter', 'mutter'], ['stray_squall', 'stray_squall', 'snow_yearling'], ['unmilked', 'hail_ewe']], 45, 'Perrock walked home', 'That\'s him. That\'s his hat. Dad? DAD! It\'s only me! I\'ve come about the salt!'), see('Talla told who it is')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  fits: {
    level: 46, name: 'A Name In It', giver: 'tessa', ender: 'perrock', after: ['come_about', 'bell_names'], minLevel: 44, weight: 0.5,
    text: 'Other side, love. Say it again.\n\nSixty-one. And he\'s HERE? And there I was with my tape measure. I\'ve been making that boy\'s bells since I was nineteen years old. I\'ve had husbands that I knew less about.\n\nWell, now it can have a name. What is it? Perrock? I\'ll put it in the small letters, on the inside, where it tickles.\n\nThere. It\'s still warm. You take that to him. They say he\'s down at Thunder Steps, giving up his place properly. And come back and tell me if it fits. No, don\'t. I know it fits. Come and tell me what he said.',
    wait: 'Hold it by the clapper till you\'re there. It\'s his to ring first.',
    done: 'Is that for me? It\'s got my name in it. It says it, look, when you\n\nOh. That\'s just how she calls it. From the door.\n\nIt fits! I\'ve not had one that fits since I was seven. I had the old one in a drawer, all that time, in case. I used to put my thumb in it.\n\nAnd she made one every year? She\'d never seen me. How did she know how big I was? Somebody must have kept on thinking about it.',
    goals: [see('The bell brought to Perrock')],
  },
  licks: {
    level: 46, name: 'Salt', giver: 'talla', after: ['come_about'], minLevel: 44, weight: 1.2,
    text: 'It\'s a good sack. It\'s better than what we had. "I got the coarse, Mam," he said, "you said the coarse." I did. I\'d forgotten that I had.\n\nHe\'s asleep. They\'re both asleep. Hanno sat down by the bed to look at him, and went off like a lamp. I\'ve not seen that man asleep at night in fifty-five years.\n\nSo it\'s you and me. The full ones are all up on the Overdue, and they\'ll want it first. A good scoop in each hollow, and then go away from there. Not a step away. I mean a proper way away. They\'ve been waiting a very long time.',
    wait: 'Have you got something for your head? No, bigger.',
    done: 'Listen. That\'s it. That\'s the first one letting down. Oh, I\'d forgotten the sound. That isn\'t thunder at all, is it? That\'s just somebody saying "aah".\n\nThere goes another. That\'ll be the Highmarch. That one\'ll be for my sister\'s cabbages, she\'ll be furious.\n\nLook at you, there\'s not a dry stitch on you. Come in, come in. I\'m not crying, I\'ve been standing at the door.',
    goals: [use('salt_lick', 6, 'Licks filled', 'overdue')], pay: { gear: ['ring', 'waist', 'shoulders'] },
  },
  rope: {
    level: 47, name: 'Who Has the Rope', giver: 'talla', after: ['licks', 'what_didnt'], minLevel: 45, weight: 2, group: 2, hard: true,
    text: 'I let him sleep. I thought, one night. He\'s ninety-three. And I never thought who\'d got the rope.\n\nIt\'s Old Red. He was the bull, he was my dowry. He\'s too big for any lick, he\'s fifty-five years of rain, and if he comes down, he comes down on all of them at once. Hanno\'s had him, by himself, every night, north of here at the Ring. He never said. He said that he was "seeing to the bull".\n\nI can\'t run. I shouted it down the path, just in case, "Can somebody please come!" There\'s no one there but those people with the complaints. Go on! Take hold! I\'ll be behind you, with the lamp!',
    wait: 'Don\'t wind it round your hand! Hanno did that once, and he was in the next county!',
    done: 'They came up in order. Second, Third, "after you", "no, after you", and every one of them took hold. And that lady put her book down.\n\nAnd then the ones with the iron came over the ridge, with soup! And said, "Is it four hours on or six?"\n\nHe woke up at noon. He was out of the door in his shirt. And there were ninety people on it, with their heels in, singing. He said, "Who are all these?" I said, "It\'s their weather, Hanno. They\'ve got it. Come in and have your egg."',
    goals: [defend('the_rope', [['unmilked', 'unmilked', 'spark', 'spark'], ['thunderhead', 'spark', 'spark'], ['stray_squall', 'stray_squall', 'hail_ewe', 'hail_ewe'], ['thunderhead', 'unmilked'], ['thunderhead', 'thunderhead']], 47, 'The rope held till they came', 'anvil_ground')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 48 },
  },
  thank_you: {
    level: 47, name: 'Kindly Pass This On', giver: 'winifred', ender: 'talla', after: ['rope'], minLevel: 45, weight: 0.8,
    text: 'There is one more item. It\'s not a complaint. We hadn\'t a form for it, and so I have ruled one.\n\nIt is a letter. It was three days in committee. It started off at eleven pages, and Mr Tilley kept on crossing things out, and now it\'s two words, and then everybody\'s name, in order.\n\nIt wants a few that aren\'t ours. Would you get Mr Sole\'s, on the ridge? And that lady with the jar. And Mr Tilley has not signed. He says that he can\'t think how to put it. Kindly tell him that it has been put. Then take it up, would you? You needn\'t ring. I\'m told that one lifts it.',
    wait: 'Do mind the blot, by Nineteenth and Twentieth. They would sign it at the same time.',
    done: 'For us? It\'s a letter. HANNO! Somebody\'s written!\n\nHe\'ll want to read it himself. He has to hold it right out. "Thank you." It says thank you, Hanno. No! THANK YOU! No, not me, them! All of them! There\'s a whole page of them!\n\nHe says, what for?\n\nLeave him be. He\'ll work it out. He\'s gone over to the window. He\'s just standing there, look, with his lips going.\n\nHe\'s counting them.',
    goals: [ask('osgood', 'Get Osgood\'s name', 'Yes. Yes, I know. I\'ve had the pen for an hour. I wanted to put something about the greenhouse, and it turned out I didn\'t. There. Tilley. I haven\'t put the number.'), ask('marten', 'Get Marten\'s name', 'Where? Under who? I can\'t write small, my hand jumps. There. That\'s a bit of a bolt, that is, but they\'ll know who it\'s from.'), ask('sabeen', 'Get Sabeen\'s name', 'I have written it in our letters. It says Sabeen, and my daughter, and four hundred others. She heard it before she saw it. She came in and told her grandmother that somebody was drumming on the table.'), see('The letter taken up')], pay: { gear: ['neck', 'ring', 'back'], rarity: 'rare' },
  },
  old_red: {
    level: 47, name: 'Let Down', giver: 'hanno', after: ['rope'], minLevel: 45, hard: true, group: 3, weight: 1.6,
    text: 'He wasn\'t always like that! He was a calf! He was so high! They tied a ribbon on him, for the wedding, and he ate it.\n\nHe came up with us. He\'d eat anything, and one night he ate a cloud, and it agreed with him. And he got big. He\'d still come to me, when he was big. He\'d put his nose down out of the sky.\n\nHe doesn\'t know me now. It hurts him too much. Somebody\'ll have to go up the rope to him, from the Anvil. You\'re not to kill him! You\'re to tire him out, and then you hold the salt out on your hand. Flat! Keep your thumb in! And stand still. He\'s only a bull.',
    wait: 'Thumb IN! I\'ve told everyone, and there\'s always one!',
    done: 'What? He took it? Off your hand?\n\nI felt it. I was stood here. I couldn\'t hear a thing, and then it was running down my neck, and it was warm. It\'s fifty-five years old, that rain. That\'s from when the boy was six.\n\nShe\'s out there in it. She\'s ninety-one, and she\'s out there in the yard in it, in her good shoes. She says to come and dance. I can\'t hear any music. What? She says there isn\'t any! She says when was that ever a reason!',
    goals: [kill('old_red', 1, 'Old Red let down', 'anvil_ground', { inside: 'anvil_of_storms' })], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 49 },
  },
};
