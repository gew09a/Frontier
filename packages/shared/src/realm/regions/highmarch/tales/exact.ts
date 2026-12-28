import { by, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The ogres, who were there, and would like it to be right. Levels 23 to 26. */
export const EXACT: Readonly<Record<string, TaleDraft>> = {
  third_verse: {
    level: 23, name: 'At the Third Verse', giver: 'pim', after: ['other_half'], minLevel: 21,
    text: 'That\'s sky, that is! Always at the third verse there\'s a rock comes through my roof.\n\nIt\'s the ogres, up on Gale Scarp. Fetch me five they haven\'t thrown yet.',
    calls: 'We\'re doing it quietly tonight! We\'ve put a mattress up!',
    wait: 'We\'re doing it quietly tonight. We\'ve put a mattress up.',
    done: 'There\'s a bull scratched on it, crossed out. And next to it a smaller bull. And a table, forty people, and two crossed out.\n\nHe\'s not attacking us. He\'s correcting us!',
    goals: [use('thrown_rock', 5, 'Rocks turned over', 'gale_scarp')], pay: { gear: ['head', 'feet'] },
  },
  was_there: {
    page: 6, level: 23, name: 'Somebody Who Was There', giver: 'pim', ender: 'uhl', after: ['third_verse', 'other_half'], weight: 0.6, minLevel: 21,
    text: 'If he knows how many dogs there were, he was there! Nobody\'s left who was there.\n\nOne of them sits by himself, south, at the foot of the Scarp, with a small neat pile. Ask him? I\'m terrified.',
    calls: 'Don\'t say "about"! Don\'t say "roughly"!',
    wait: 'South, at the foot of the Scarp. Don\'t say "about". Don\'t say "roughly". I said "roughly" to one of them once, out of a window.',
    done: 'You have come from the inn. You stopped twice. It was the left boot.\n\nI am Uhl. I was there. There were thirty-eight people at the table. They sing "forty". I have told them. It is a small rock, for "forty".',
    goals: [see('Speak with whoever was there')],
  },
  it_was_jam: {
    level: 24, name: 'It Was Jam', giver: 'uhl', after: ['was_there'], minLevel: 22,
    text: 'They sing, "And the falls ran red." It was jam. A dog knocked over the jam.\n\nGo to Clatter Falls. Stand where the table stood, where it was red, and where they went.',
    calls: 'The third place is behind the water. Nobody was looking there. I was.',
    wait: 'The falls are loud. This is not my opinion. It is a loud place.',
    done: 'Your sleeve is wet. So you saw the steps. He held out his hand. She did not take it, because she was carrying her shoes. Then she took it.\n\nThey were making a noise. I asked what it was. It was laughing.',
    goals: [{ t: 'explore', area: 'clatter_falls', at: by('clatter_falls', { want: 'flat', within: 50 }), r: 22, label: 'Where the table stood' }, { t: 'explore', area: 'clatter_falls', at: by('clatter_falls', 's', 80), r: 20, label: 'Where it was red' }, { t: 'explore', area: 'clatter_falls', at: by('clatter_falls', 'ne', 55, { want: 'shallows', within: 30 }), r: 14, label: 'Where they went' }], pay: { gear: ['chest', 'neck'] },
  },
  the_wall: {
    page: 10, level: 25, name: 'Not Shouting', giver: 'uhl', after: ['it_was_jam', 'quorum'], minLevel: 23,
    text: 'You will tell them, and they will say, "Who says so?" You will say, "An ogre." They will throw something.\n\nSo bring them our wall. It is north. Copy six panels. The masons do not like hands.',
    calls: 'Do not add anything. People add a little hat. I do not know why.',
    wait: 'Chalk, and lay the cloth flat. If there is a crease you have copied a crease.',
    done: 'That is the man. That is the woman. The stone is dark there because people touch it. I have never seen anybody do it. I have done it.\n\nMy mother could not carve laughing. She wrote underneath, "Not shouting."',
    goals: [use('carved_panel', 6, 'Panels copied', 'ogre_ground')], pay: { gear: ['shoulders', 'wrists'] },
  },
  ugmund: {
    level: 25, name: 'Two Sheep', giver: 'uhl', after: ['say_it'], hard: true, weight: 1.8,
    text: 'One of us says things that did not happen. First the sheep was larger. Then it was a wolf. Now he is a king.\n\nUgmund, on the Cold Grazing. Stop him. He is my brother.',
    calls: 'There is no throne. It is a wall that fell down. He sits on it.',
    wait: 'He is on the Cold Grazing. There is no throne. It is a wall that fell down. He sits on it.',
    done: 'He is lying down. We gave him food. He said, "It is like eating the sun." I said, "It is mutton." He looked at me for a long time.\n\nI do not think it was a mistake, what he said.',
    goals: [kill('ugmund', 1, 'Ugmund put down', 'cold_grazing')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  carved_ahead: {
    level: 26, name: 'Carved Ahead', giver: 'uhl', after: ['the_wall'], hard: true, group: 3, weight: 2.1, minLevel: 25,
    text: 'Galehold is burnt. It is on the wall. I walked past Galehold this morning. A woman was washing a window.\n\nOrm, our High Mason, carves first now, and then we are sent to do it. Stop him, in the halls.',
    calls: 'He will carve where you are going to stand. Do not stand there.',
    wait: 'He will carve where you are going to stand. Do not stand there.',
    done: 'We are going to carve "not" underneath. It is the first mistake in four hundred years. Many of us have come to look at it.\n\nOne of them put his hand on it. There seems to be more room in there.',
    goals: [kill('orm', 1, 'Orm the Exact, stopped short', 'ogre_ground', { inside: 'ogre_halls' })], pay: { gear: ['weapon', 'head', 'trinket'], rarity: 'rare' },
  },
};
