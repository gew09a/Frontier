import type { CharacterDefinition } from '../../body.ts';
import { type Paint, type V3 } from '../../../materials/geo/index.ts';
import { wolfAnims } from '../../clips/fourlegs.ts';
import { bigHead, hideWeights, tufts } from '../beast-kit.ts';
import { WOLF_FIT, WOLF_RIG, wolfBody } from '../wolves.ts';

/** Frostmere wolves: winter coat, blue shadows in the fur, and rime where they have been breathing. */
export const snowWolf: CharacterDefinition = {
  rig: WOLF_RIG, anim: wolfAnims(WOLF_FIT), height: 1.36, radius: 0.55, rim: '#cfe6ff', rimStrength: 0.9,
  muzzle: { bone: 'head', at: [0, -0.02, 0.32] }, glows: [],
  build(body) {
    wolfBody(body, { back: '#b7c0cc', flank: '#dfe2e2', belly: '#f0ecdf', legs: '#c9ccd0', muzzle: '#eee9dd', dark: '#6b7688', eye: '#7fd8ff', ruff: 1.34, skin: '#b4a6a4' });
    const b = bigHead(body, 1.24), hide = hideWeights(b, [['hips', -0.36], ['spine', 0.1], ['spine', 0.26], ['chest', 0.5]]), thick: Paint = { c: (f) => (f.g % 3 ? '#e8e9e8' : '#aab6c6'), v: 0.08, top: 0.14 };
    // Twice the coat of a wolf from the south: skirts of it under the belly and behind the elbows.
    const coat: [V3, V3, number][] = [];
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = 0.3 - i * 0.11; coat.push([[s * 0.13, 0.78 + (i > 4 ? 0.06 : 0), z], [s * 0.17, 0.58 + (i % 2) * 0.05 + (i > 4 ? 0.08 : 0), z - 0.12], 0.07]); }
    for (const s of [-1, 1]) coat.push([[s * 0.1, 1.05, -0.1], [s * 0.2, 1.12, -0.32], 0.07], [[s * 0.1, 1.02, -0.34], [s * 0.19, 1.02, -0.58], 0.08]);
    b.part('root', tufts(coat), thick, hide);
    // Frost on the lips and along the spine.
    const crest: [V3, V3, number][] = [];
    for (let i = 0; i < 6; i++) crest.push([[0, 1.07 + (i < 3 ? 0.03 : -0.02 * i + 0.06), 0.34 - i * 0.13], [(i % 2 ? 0.05 : -0.05), 1.27 - i * 0.03, 0.14 - i * 0.15], 0.075]);
    b.part('root', tufts(crest), { c: (f) => (f.y > 1.14 ? '#8fa6bf' : '#c3cdd8'), v: 0.1, top: 0.2 }, hide);
    b.part('head', tufts([[[0.03, -0.04, 0.26], [0.035, -0.11, 0.25], 0.014], [[-0.03, -0.04, 0.28], [-0.03, -0.1, 0.27], 0.012], [[0.0, -0.03, 0.32], [0.0, -0.08, 0.325], 0.011]]), { c: '#d6f2ff', glow: 0.35, line: 0.4 });
  },
};
