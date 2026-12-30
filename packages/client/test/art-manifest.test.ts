import { describe, expect, it } from 'vitest';
import { readManifest } from '../../../scripts/art/manifest.ts';

/** The list of a delivery is written by somebody else (npm run art): what is wrong in it has to be said, and must not stop the rest. */
const good = { id: 'my_set_chest', type: 'armor', slot: 'chest', files: ['armor/my_set/chest_lod0.glb'], mask: 'armor/my_set/mask.png', hides: ['torso'], fits: ['body_a'], status: 'ready', origin: 'made by somebody', license: 'ours to use', info: { colors: { neutral: '#D7D7D7', R: { what: 'cloth', default: '#9a7a65' }, G: { what: 'broken', default: 'red' } }, hides_also: ['hair'] } };

describe('the list of a delivery', () => {
  it('takes what is ready, and nothing of who made it', () => {
    const { ready, waiting, refused } = readManifest([good, { ...good, id: 'later', status: 'wip' }]);
    expect(refused).toEqual([]); expect(waiting).toBe(1);
    expect(ready).toEqual([{ id: 'my_set_chest', kind: 'armor', files: good.files, mask: good.mask, slot: 'chest', hides: ['torso'], hidesAlso: ['hair'], fits: ['body_a'], hits: {}, clips: {}, holds: {}, flat: false, over: false, notWith: [], shapes: [], neutral: '#d7d7d7', colours: { R: { what: 'cloth', usual: '#9a7a65' } } }]);
    expect(JSON.stringify(ready)).not.toMatch(/somebody|ours to use/);
  });
  it('refuses what says nothing of where it comes from or what is allowed', () => {
    for (const k of ['origin', 'license'] as const) expect(readManifest([{ ...good, [k]: '' }])).toMatchObject({ ready: [], refused: ['my_set_chest: origin or license is missing'] });
  });
  it('never leaves the folder of the delivery', () => {
    for (const f of ['../secret.glb', '/etc/passwd.glb', 'armor/../../x.glb', 'C:/x.glb', 'armor/x.fbx']) expect(readManifest([{ ...good, files: [f] }]).ready).toEqual([]);
    expect(readManifest([{ ...good, mask: '../../mask.png' }]).ready).toEqual([]);
  });
  it('says what is wrong with one and goes on with the next', () => {
    const { ready, refused } = readManifest([null, { ...good, id: 'Bad Name' }, good, good, { ...good, id: 'no_slot', slot: undefined }, { ...good, id: 'odd', type: 'hat' }]);
    expect(ready.map((e) => e.id)).toEqual(['my_set_chest']); expect(refused).toHaveLength(4);
    expect(readManifest({ nothing: 1 }).refused).toEqual(['manifest.json is not a list']);
  });
  it('knows what goes with what: hats, cloaks, hair that can lie flat, and how much smaller the things of a small one are', () => {
    const more = (info: object, e: object = {}) => readManifest([{ ...good, ...e, info }]).ready[0]!;
    expect(more({ hides_also: ['hair'], hair_under_hat: true })).toMatchObject({ flat: true, over: false }); expect(more({ kind: 'cape', not_with: ['my_set_shoulders', 7] })).toMatchObject({ over: true, notWith: ['my_set_shoulders'] });
    expect(more({ shape_keys: { under_hat: '1 under a hat' } }, { type: 'hair' }).shapes).toEqual(['under_hat']); expect(more({ item_scale: 0.85 }).itemScale).toBe(0.85); expect(more({ item_scale: 0 }).itemScale).toBeUndefined(); expect(more({ part: 'ears' }, { type: 'head' }).region).toBe('ears');
  });
  it('reads clips: which loop, how fast they go, when a blow lands', () => {
    const { ready } = readManifest([{ id: 'wolf_moves', type: 'animation', files: ['animations/wolf.glb'], skeleton: 'wolf', hits: { attack_1: 20, bad: 'x' }, status: 'ready', origin: 'a', license: 'b', info: { clips: { run: { loop: true, speed: 4.6, frames: 16 }, hit: { loop: false, speed: -1 } } } }]);
    expect(ready[0]).toMatchObject({ skeleton: 'wolf', hits: { attack_1: 20 }, clips: { run: { loop: true, speed: 4.6 }, hit: { loop: false } } });
  });
});
