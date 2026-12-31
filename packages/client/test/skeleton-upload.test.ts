import { describe, expect, it } from 'vitest';
import { definitionFor } from '../src/render/characters/registry.ts';
import { createRig, instantiateRig } from '../src/render/characters/rig.ts';
import type { Card } from '../src/render/straight.ts';

/** A graphics card that remembers what it was sent, and can lose its memory. */
function card() {
  const known = new Map<object, { __webglTexture?: object }>(), sent: { w: number; h: number; data: Float32Array }[] = [];
  const gl = { TEXTURE_2D: 1, RGBA: 2, FLOAT: 3, NONE: 0, TEXTURE0: 100, texSubImage2D: (_t: number, _l: number, _x: number, _y: number, w: number, h: number, _f: number, _k: number, data: Float32Array) => { sent.push({ w, h, data }); } };
  const c = { properties: { get: (o: object) => { let p = known.get(o); if (!p) known.set(o, p = {}); return p; } }, state: { activeTexture() {}, bindTexture() {}, pixelStorei() {} }, getContext: () => gl } as unknown as Card;
  return { c, sent, learn: (o: object) => { known.set(o, { __webglTexture: {} }); }, forget: () => known.clear() };
}

describe('the bones of somebody', () => {
  it('go to the card when he has moved, straight and only once, and the long way when the card does not know him', () => {
    const inst = instantiateRig(createRig(definitionFor('wolf', 'enemy').rig)), { skeleton } = inst, { c, sent, learn, forget } = card(), tex = skeleton.boneTexture!, was = tex.version;
    // Drawn for the first time: three.js makes the texture and sends it.
    skeleton.send(c); expect(sent).toHaveLength(0); expect(tex.version).toBe(was + 1); learn(tex);
    // Two meshes, picture and shadow: nothing new.
    for (let i = 0; i < 4; i++) skeleton.send(c); expect(sent).toHaveLength(0);
    inst.root.position.y += 0.1; inst.commit(); skeleton.update(); skeleton.send(c); skeleton.send(c);
    expect(sent).toHaveLength(1); expect(tex.version).toBe(was + 1); expect(sent[0]!.data).toBe(skeleton.boneMatrices);
    // Every bone is in it, and no more rows than that takes.
    expect(sent[0]!.w * sent[0]!.h).toBeGreaterThanOrEqual(inst.bones.length * 4); expect(sent[0]!.w * (sent[0]!.h - 1)).toBeLessThan(inst.bones.length * 4);
    forget(); inst.commit(); skeleton.send(c); expect(sent).toHaveLength(1); expect(tex.version).toBe(was + 2);
  });
  it('get into their own texture also where nobody else has been drawn since', () => {
    // As three.js does it: what lies in a slot already is not put there again, and then that slot is not turned to either.
    const slots = new Map<number, object>(), known = new Map<object, { __webglTexture?: object }>(), into: (object | undefined)[] = []; let active = 0;
    const turn = (slot: number): void => { active = slot; }, bind = (_t: number, tex: object, slot: number): void => { if (slots.get(slot) !== tex) { turn(slot); slots.set(slot, tex); } };
    const c = { properties: { get: (o: object) => known.get(o) ?? {} }, state: { activeTexture: turn, bindTexture: bind, pixelStorei() {} }, getContext: () => ({ TEXTURE_2D: 1, TEXTURE0: 100, texSubImage2D() { into.push(slots.get(active)); } }) } as unknown as Card;
    const inst = instantiateRig(createRig(definitionFor('wolf', 'enemy').rig)), { skeleton } = inst, bones = {}; known.set(skeleton.boneTexture!, { __webglTexture: bones });
    for (let i = 0; i < 3; i++) { inst.commit(); skeleton.update(); skeleton.send(c); /* His paint, in the slots behind. */ bind(1, {}, 101); bind(1, {}, 102); }
    expect(into).toEqual([bones, bones, bones]);
  });
});
