import { CLASS_IDS, type ClassId } from '@frontier/shared';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CharacterAction } from '../src/contracts.ts';
import { createCharacter, type FrontierCharacter } from '../src/render/characters/index.ts';
import { garment, KNOWN_STYLES, OWN_STYLES, type Garment } from '../src/render/characters/outfits/catalogue.ts';
import { LOOK_SLOTS, STYLES, type StyleDef } from '../src/render/characters/outfits/contract.ts';
import { cancel, CLASSIC, giveBack, order, rigOf, suit, work, workshop } from '../src/render/characters/outfits/dress.ts';
import { FRAMES } from '../src/render/characters/outfits/frames.ts';
import { merge, type Pack } from '../src/render/characters/outfits/pack.ts';
import { gripOf } from '../src/render/characters/outfits/stance.ts';
import { sew } from '../src/render/characters/outfits/tailor.ts';
import { SLOTS, type Company, type Looks, type Slot } from '../src/render/characters/outfits/types.ts';

const BODY: readonly Slot[] = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'], LEFT = new Set(['shield', 'offblade', 'orb', 'tome', 'quiver']);
const slotsOf = (s: StyleDef): readonly Slot[] => (s.kind === 'cloth' || s.kind === 'leather' || s.kind === 'mail' ? BODY : s.kind === 'cloak' ? ['back'] : s.kind === 'jewel' ? [] : LEFT.has(s.kind) ? ['offhand'] : ['mainhand']);
const ALONE: Company = { skirt: false, bulk: false, cloak: false, hooded: false }, CROWDED: Company = { skirt: true, bulk: true, cloak: true, hooded: true };
const make = (g: Garment, c: ClassId, company = ALONE): Pack => sew({ rig: rigOf(c), home: FRAMES[g.piece.home], frame: FRAMES[c], pal: g.pal, with: company }, g.piece.build);
const triangles = (p: Pack) => (p.idx.length + p.fine.length) / 3;
/** Most triangles a garment may have. An outfit is eleven of them. */
const MOST: Readonly<Record<Slot, number>> = { head: 1100, shoulders: 1400, back: 1300, chest: 2200, wrists: 800, hands: 600, waist: 1300, legs: 1300, feet: 1400, mainhand: 1400, offhand: 1200 };

function box(p: Pack): { lo: number[]; hi: number[] } {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.pos.length; i++) { const k = i % 3, v = p.pos[i]!; lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v); }
  return { lo, hi };
}
/** Everything that would show as a hole, a spike across the screen or a black patch. */
function sound(p: Pack, slot: Slot, c: ClassId, name: string): void {
  const at = `${name} on a ${c}`, bones = rigOf(c).names.length;
  expect(triangles(p), at).toBeGreaterThan(3);
  expect(triangles(p), at).toBeLessThanOrEqual(MOST[slot]);
  expect(p.pos.every(Number.isFinite), at).toBe(true);
  expect(p.pos.length, at).toBe(p.verts * 3);
  expect(p.idx.every((i) => i < p.verts) && p.fine.every((i) => i < p.verts), at).toBe(true);
  expect(p.bones.every((b) => b > 0 && b < bones), at).toBe(true);
  let light = 0;
  for (let i = 0; i < p.verts; i++) {
    if (p.sw[i * 4]! + p.sw[i * 4 + 1]! + p.sw[i * 4 + 2]! + p.sw[i * 4 + 3]! !== 255) expect.fail(`${at}: weights`);
    light += p.col[i * 3]! + p.col[i * 3 + 1]! + p.col[i * 3 + 2]!;
  }
  expect(light / p.verts, `${at}: colour`).toBeGreaterThan(800);
  const { lo, hi } = box(p), arms = slot === 'mainhand' || slot === 'offhand', most = arms ? 2.1 : 1.05;
  expect(Math.max(-lo[0]!, hi[0]!, -lo[2]!, hi[2]!), `${at}: width`).toBeLessThan(most);
  // Nobody wears anything under the ground.
  if (!arms) { expect(lo[1]!, `${at}: hem`).toBeGreaterThan(-0.05); expect(hi[1]!, `${at}: top`).toBeLessThan(2.6); }
}

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { const said = errors.mock.calls.map((c: unknown[]) => c.map(String).join(' ')); errors.mockRestore(); expect(said).toEqual([]); });

describe('every look there is', () => {
  const styles = Object.values(STYLES);

  it('has a garment of its own: nothing falls back any more', () => {
    for (const s of styles) for (const slot of slotsOf(s)) expect(garment(slot, `${slot}/${s.id}/${s.palettes[0]}`, 'warrior').key, s.id).toBe(`${slot}/${s.id}/${s.palettes[0]}`);
    for (const s of styles) if (s.kind === 'cloth' || s.kind === 'leather' || s.kind === 'mail' || s.kind === 'cloak') expect(KNOWN_STYLES, s.id).toContain(s.id);
    // Special weapons are more than the family they grew out of.
    for (const s of styles) if (s.like && s.kind !== 'cloth' && s.kind !== 'leather' && s.kind !== 'mail') { const slot = slotsOf(s)[0]!; expect(garment(slot, `${slot}/${s.id}/x`, 'mage').piece, s.id).not.toBe(garment(slot, `${slot}/${s.like}/x`, 'mage').piece); }
  });

  it.each(styles.filter((s) => slotsOf(s).length > 0).map((s) => [s.id, s] as const))('%s can be made for every body', (_id, s) => {
    for (const slot of slotsOf(s)) for (const c of CLASS_IDS) {
      const g = garment(slot, `${slot}/${s.id}/${s.palettes[0]}`, c), p = make(g, c);
      sound(p, slot, c, g.key);
      if (g.piece.asks) sound(make(g, c, CROWDED), slot, c, `${g.key} in company`);
    }
  });

  it.each(OWN_STYLES.map((s) => [s]))('%s, which only the wardrobe knows, as well', (id) => {
    for (const slot of [...BODY, 'back'] as const) { const g = garment(slot, `${slot}/${id}/hero_teal`, 'mage'); if (g.key.includes(id)) sound(make(g, 'mage'), slot, 'mage', g.key); }
  });

  it('comes in all of its colours', () => {
    for (const s of styles) for (const slot of slotsOf(s).slice(0, 1)) {
      const seen = new Set(s.palettes.map((p) => { const { col } = make(garment(slot, `${slot}/${s.id}/${p}`, 'ranger'), 'ranger'); return col.reduce((h, v) => (h * 31 + v) | 0, 7); }));
      expect(seen.size, s.id).toBe(s.palettes.length);
    }
  });

  it('is seen from behind: the families of one armour class differ in outline, not only in colour', () => {
    for (const kind of ['cloth', 'leather', 'mail']) {
      const outline = styles.filter((s) => s.kind === kind).map((s) => {
        const shape = BODY.map((slot) => { const p = make(garment(slot, `${slot}/${s.id}/${s.palettes[0]}`, 'warrior'), 'warrior'), { lo, hi } = box(p); return [...lo, ...hi].map((v) => Math.round(v * 40)).join(',') + `:${triangles(p)}`; });
        return [s, shape] as const;
      });
      // A special one may keep the boots of the family it grew out of, not its shoulders.
      for (const [a, x] of outline) for (const [b, y] of outline) if (a.id < b.id) expect(x.filter((v, i) => v !== y[i]).length, `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(a.like === b.id || b.like === a.id ? 3 : 5);
    }
  });
});

describe('looks nobody has heard of', () => {
  it.each(['', '/', 'chest', 'chest//', 'chest/toString/constructor', 'x/__proto__/__proto__', 'head/crown_of_the_far_future/ultraviolet', 'mainhand/sword_from_nowhere/iron', 'offhand/jewel/gold'])('"%s" still dresses everybody', (look) => {
    for (const slot of SLOTS) for (const c of CLASS_IDS) sound(make(garment(slot, look, c), c), slot, c, `${slot} "${look}"`);
  });

  it('leaves out what is not a place on the body', () => {
    const f = order('mage', 1, { finger1: 'finger/jewel/gold', neck: 'neck/jewel/gold', tail: 'tail/fox/russet' }, { now: true });
    expect(f.clothes!.triangles).toBeGreaterThan(500);
    cancel(f);
  });
});

describe('an outfit', () => {
  const FULL: Looks = suit('kingsguard', 'gold', { back: 'back/starfall/frost', mainhand: 'mainhand/sword_exalted/dawn', offhand: 'offhand/shield_exalted/storm' });

  it('is one mesh, and has less to draw from afar', () => {
    for (const s of Object.values(STYLES)) {
      if (s.kind !== 'cloth' && s.kind !== 'leather' && s.kind !== 'mail') continue;
      const f = order('warrior', 3, suit(s.id, s.palettes[0]!, { back: `back/${s.band > 3 ? 'starfall/ember' : 'mantled/wine'}`, mainhand: 'mainhand/staff_exalted/frost' }), { now: true }), c = f.clothes!;
      expect(c.triangles, s.id).toBeLessThanOrEqual(10_500);
      expect(c.farTriangles, s.id).toBeLessThanOrEqual(c.triangles);
      expect(c.farTriangles, s.id).toBeGreaterThan(c.triangles * 0.4);
      expect(c.near.getAttribute('position')).toBe(c.far.getAttribute('position'));
      expect(c.bytes, s.id).toBeLessThan(1_500_000);
      cancel(f);
    }
  });

  it('is shared by everybody who looks the same, and thrown away in the end', () => {
    const a = order('warrior', 8, FULL, { now: true }).clothes!, b = order('warrior', 8, { ...FULL }).clothes!;
    expect(b).toBe(a);
    let gone = 0;
    a.near.addEventListener('dispose', () => gone++);
    giveBack(a);
    for (let i = 0; i < 30; i++) giveBack(order('ranger', i + 100, { chest: 'chest/hide/dun' }, { now: true }).clothes!);
    expect(gone).toBe(0);
    giveBack(b);
    for (let i = 0; i < 30; i++) giveBack(order('ranger', i + 200, { chest: 'chest/hide/dun' }, { now: true }).clothes!);
    expect(gone).toBe(1);
    expect(workshop.outfits).toBeLessThanOrEqual(12);
  });

  it('is made a little at a time, and an order can be taken back', () => {
    const f = order('ranger', 77, suit('wyrmhide', 'tide', { back: 'back/bannered/tide' })), g = order('mage', 78, suit('astral', 'blood'));
    expect(f.clothes).toBeNull();
    cancel(g);
    let turns = 0;
    for (; !f.clothes && turns < 200; turns++) work(f);
    expect(f.clothes).not.toBeNull();
    expect(turns).toBeGreaterThan(1);
    while (workshop.waiting > 0) work(f);
    expect(g.clothes).toBeNull();
    cancel(f);
  });

  it('hides what is under it, and shows what is not', () => {
    const bones = (l: Looks) => { const f = order('mage', 5, l, { now: true }), n = f.clothes!.triangles; cancel(f); return n; };
    const bare = bones({});
    expect(bare).toBeGreaterThan(700);
    // A closed helmet replaces hair, beard and face: it must cost less than itself.
    const g = garment('head', 'head/kingsguard/gold', 'mage');
    expect(g.piece.hides!.length).toBeGreaterThan(2);
    expect(bones({ head: g.key })).toBeLessThan(bare + triangles(make(g, 'mage')));
  });

  it('merges no more than it is given', () => {
    const packs = SLOTS.map((s) => make(garment(s, CLASSIC.warrior[s] ?? '', 'warrior'), 'warrior')), m = merge(packs);
    expect(m.triangles).toBe(packs.reduce((n, p) => n + triangles(p), 0));
    expect(m.near.getAttribute('position').count).toBe(packs.reduce((n, p) => n + p.verts, 0));
  });
});

describe('how it is held', () => {
  it.each([
    ['warrior', 'greatsword', undefined, 'two'], ['ranger', 'maul', undefined, 'two'], ['mage', 'greataxe', undefined, 'two'], ['warrior', 'sword', 'shield', 'shield'], ['warrior', 'mace', 'offblade', 'pair'], ['ranger', 'dagger', undefined, 'one'],
    ['mage', 'wand', 'orb', 'wand'], ['mage', 'dagger', 'tome', 'wand'], ['mage', 'staff', undefined, 'staff'], ['ranger', 'bow', 'quiver', 'bow'], ['warrior', undefined, undefined, 'fists'], ['warrior', undefined, 'shield', 'shield'],
  ] as const)('a %s with %s and %s: %s', (c, main, off, grip) => { expect(gripOf(c, main, off)).toBe(grip); });
});

describe('somebody who changes clothes', () => {
  const still = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const skin = (v: FrontierCharacter): THREE.SkinnedMesh => { let m: THREE.SkinnedMesh | null = null; v.object.traverse((o) => { if (o instanceof THREE.SkinnedMesh) m ??= o; }); return m!; };
  const somebody = (def: ClassId, gear: Looks | null, later = false) => createCharacter({ kind: 'player', def, seed: 4, scale: 1, level: 1, gear: gear as Record<string, string> | null, later });
  const whole = (v: FrontierCharacter, what: string): void => { v.object.updateMatrixWorld(true); let ok = true; v.object.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) ok = false; }); const { skeleton } = skin(v); expect(ok && skeleton.boneMatrices!.every(Number.isFinite), what).toBe(true); };

  it('is there at once if it is me, and appears dressed or not at all if it is not', () => {
    expect(skin(somebody('warrior', null)).visible).toBe(true);
    const v = somebody('warrior', suit('warforged', 'ember'), true);
    expect(skin(v).visible).toBe(false);
    for (let i = 0; i < 400 && v.dressing; i++) v.update(1 / 60, still);
    expect(skin(v).visible).toBe(true);
    v.dispose();
  });

  it('keeps the old things on until the new ones are ready', () => {
    const v = somebody('ranger', suit('trapper', 'moss')), old = skin(v).geometry;
    v.setGear({ ...suit('drakescale', 'gold'), mainhand: 'mainhand/bow_wyrmgut/ember' });
    expect(v.dressing).toBe(true);
    expect(skin(v).geometry).toBe(old);
    // Changed their mind twice before it was done.
    v.setGear(suit('scout', 'wine')); v.setGear({ chest: 'chest/scout/soot' });
    for (let i = 0; i < 400 && v.dressing; i++) { expect(skin(v).geometry.getAttribute('position').count).toBeGreaterThan(0); v.update(1 / 60, still); }
    expect(skin(v).geometry).not.toBe(old);
    v.dispose();
  });

  it.each([['sword_fine', 'shield_fine'], ['mace_runed', 'offblade_ornate'], ['axe_plain', ''], ['greatsword_dawn', ''], ['maul_furnace', ''], ['staff_nightfall', ''], ['wand_exalted', 'orb_exalted'], ['bow_harrow', 'quiver_runed'], ['', '']])('moves with "%s" and "%s" without a broken bone, also when it changes in mid-swing', (main, off) => {
    for (const c of CLASS_IDS) {
      const gear: Record<string, string> = { ...(main ? { mainhand: `mainhand/${main}/iron` } : {}), ...(off ? { offhand: `offhand/${off}/iron` } : {}), back: 'back/furred/wine' }, v = somebody(c, gear);
      const run = (s: number, speed = 0): void => { for (let i = 0; i < s * 30; i++) v.update(1 / 30, { ...still, speed }); whole(v, `${c} ${main}`); };
      run(0.5); run(0.6, 5.5);
      v.setCombat(true); run(0.4);
      for (const a of ['attack', 'swing', 'slam', 'throw', 'shoot', 'nova', 'bless'] as CharacterAction[]) { v.strike(a, 0.25); run(0.15); v.setGear(null, true); run(0.2); v.setGear(gear, true); run(0.3); }
      v.setCasting({ school: 'fire', kind: 'throw' }, 0.5); run(0.3); v.setCasting(null);
      v.setDead(true); run(1.5);
      v.dispose();
    }
  });
});
