import { by, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The ogres, who were there, and would like it to be right. Levels 23 to 26. */
export const EXACT: Readonly<Record<string, TaleDraft>> = {
  third_verse: {
    level: 23, name: 'At the Third Verse', giver: 'pim', after: ['wet_loaf'], minLevel: 22,
    text: 'Look at my roof! Look at it! That\'s sky. Every night we have a bit of a sing, it\'s a free country, and verse one, lovely, and verse two, they\'re all swaying. And then it\'s the third verse, and there\'s a rock comes through my ROOF!\n\nIt\'s always the third verse! It\'s never the second. There\'s ogres sit up there on the Scarp, you can see them against the sky with their chins in their hands. If they don\'t like music, why do they come?\n\nGo up and get me some of those rocks. The ones they haven\'t thrown yet. I\'d like to see what sort of a rock a person picks out specially for a thing like that.',
    wait: 'We\'re doing it quietly tonight. We\'ve put a mattress up.',
    done: 'There\'s something scratched on it. It\'s a bull. And it\'s been crossed out, and next to it there\'s, hold on. There\'s a smaller bull.\n\nAnd this one\'s a table! With forty little people, and two of them have got a line through. And a dog. And another dog!\n\nHe\'s not attacking us. He\'s CORRECTING us!\n\nI\'ve been under that bench every night for nine years, with the good cups, and it was a man with a point.',
    goals: [use('thrown_rock', 5, 'Rocks turned over', 'gale_scarp')], pay: { gear: ['head', 'feet'] },
  },
  was_there: {
    level: 24, name: 'Somebody Who Was There', giver: 'pim', ender: 'uhl', after: ['third_verse'], weight: 0.6, minLevel: 22,
    text: 'If he knows how many dogs there were, then he was there! There\'s nobody left who was there. Morrit was four, and Ulla Tolm was three, and she had her face in the jam!\n\nThere\'s one of them who sits by himself, at the near end of the Scarp. He\'s the one with the small neat pile. I\'ve waved at him, once. He counted my fingers.\n\nYou go up. I can\'t, I\'ve got customers, and also I\'m terrified. Say that Pim sends his regards. Say that we\'re quite prepared to look at the third verse.',
    wait: 'Don\'t say "about". Don\'t say "roughly". I said "roughly" to one of them once, out of a window.',
    done: 'You have come from the inn. You walked for an hour. You stopped twice. It was the left boot.\n\nI am Uhl. I was there. I was sitting on the hill with a sheep. There was a table. There were thirty-eight people at the table, and two dogs. They sing "forty". I have told them. It is a small rock, for "forty".\n\nFor the bull I use a larger rock. It was not a big bull.',
    goals: [see('Speak with whoever was there')],
  },
  it_was_jam: {
    level: 24, name: 'It Was Jam', giver: 'uhl', after: ['was_there'], minLevel: 23,
    text: 'They say, "And the falls ran red." I was there. It was jam. A dog knocked over the jam.\n\nI can tell you this. But you were not there, so then you would only have been told. It is better if you stand in it. There are three places. There is where the table stood, it is still standing. There is where it was red. And there is where they went.\n\nThe third one is behind the water. It is not possible to see it from the table. Everybody was looking at the table. I was not looking at the table. I had a sheep, and it had moved.',
    wait: 'The falls are loud. This is not my opinion. It is a loud place.',
    done: 'You stood in all three. Your sleeve is wet. So you saw the steps.\n\nThey are cut into the rock. They were cut before me. He went first, and he held out his hand, and she did not take it, because she was carrying her shoes. Then she took it. The bull did not want to go. Then it did.\n\nThey were making a noise. I did not have a word for it. I asked. It was laughing.',
    goals: [{ t: 'explore', area: 'clatter_falls', at: by('clatter_falls', { want: 'flat', within: 50 }), r: 22, label: 'Where the table stood' }, { t: 'explore', area: 'clatter_falls', at: by('clatter_falls', 's', 80), r: 20, label: 'Where it was red' }, { t: 'explore', area: 'clatter_falls', at: by('clatter_falls', 'ne', 95), r: 20, label: 'Where they went' }], pay: { gear: ['chest', 'neck'] },
  },
  the_wall: {
    level: 25, name: 'Not Shouting', giver: 'uhl', after: ['it_was_jam'], minLevel: 24,
    text: 'You will tell them, and they will say, "Who says so?" You will say, "An ogre." They will throw something. I have watched this.\n\nSo you should bring them the wall. It is north. It is a quarter of a mile long, on the outside. What happened is on it, from left to right. The wedding is after the wet summer and before the lost shoe. Copy six panels. The masons will try to stop you. They do not like it when somebody touches it, they have seen hands.\n\nYou should not add anything. People add a little hat. I do not know why.',
    wait: 'Chalk, and lay the cloth flat. If there is a crease you have copied a crease.',
    done: 'Yes. That is what happened.\n\nThat is the man. That is the woman. There, where the stone is dark, that is their hands. It is dark because people touch it. I do not know which people. I have never seen anybody do it. I have done it.\n\nThey are laughing. We did not know how to carve that. My mother asked four masons. In the end she made the mouths open, and she wrote underneath, "Not shouting."',
    goals: [use('carved_panel', 6, 'Panels copied', 'ogre_ground')], pay: { gear: ['shoulders', 'wrists'] },
  },
  ugmund: {
    level: 25, name: 'Two Sheep', giver: 'uhl', after: ['the_wall'], hard: true, weight: 1.8,
    text: 'There is something that I have not told you. It is not on the wall. There is one of us who says things that did not happen.\n\nFirst he said that the sheep was larger. We thought that he had not looked. Then he said there were two sheep. Then it was a wolf, and he had fought it. Now he says that he is a king. There are six who go where he points. We do not have a word for him. We have had to borrow yours.\n\nHis name is Ugmund. He strikes the ground, and he throws. He says that he cannot be hurt. That is also not so. He is my brother.',
    wait: 'He is on the Cold Grazing. There is no throne. It is a wall that fell down. He sits on it.',
    done: 'He is lying down.\n\nHe was hungry for something. We gave him food. He ate it, and he said, "It is like eating the sun." I said, "It is mutton." He looked at me for a long time.\n\nI have been thinking about that. I do not think it was a mistake, what he said. I think it was something else, and I said "mutton".',
    goals: [kill('ugmund', 1, 'Ugmund put down', 'cold_grazing')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  carved_ahead: {
    level: 26, name: 'Carved Ahead', giver: 'uhl', after: ['the_wall'], hard: true, group: 3, weight: 2.1, minLevel: 25,
    text: 'Galehold is burnt. It is on the wall. It is a new panel, the dust is still there. I walked past Galehold this morning. A woman was washing a window.\n\nI went in, and told the High Mason that it had not happened. His name is Orm. He is the most exact of us. He said, "Not yet." He has begun to carve first. He says that it is more efficient. And then he sends some of us out, and they do it, because the wall cannot be wrong.\n\nI have thought about it for three days. I think that it can be wrong. Nobody has ever thought that before. I would like you to go in quickly.',
    wait: 'He will carve where you are going to stand. Do not stand there.',
    done: 'The wall says that Galehold is burnt. We have discussed it. There were some who wanted to take the panel out. In the end we are going to carve "not" underneath.\n\nIt is the first mistake there has been in four hundred years. A great many of us have come to look at it. They stand in front of it. They do not say anything. One of them put his hand on it.\n\nIt is very interesting. There seems to be more room in there.',
    goals: [kill('orm', 1, 'Orm the Exact, stopped short', 'ogre_ground', { inside: 'ogre_halls' })], pay: { gear: ['weapon', 'head', 'trinket'], rarity: 'rare' },
  },
};
