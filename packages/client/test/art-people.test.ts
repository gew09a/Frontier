import { describe, expect, it, vi } from 'vitest';
import { ART_VERSION, type ArtIndex, type Piece } from '../src/render/models/format.ts';
import { gripOf, handsOf } from '../src/render/models/hands.ts';
import { armFor, cloakFor, clothFor } from '../src/render/models/cast/wardrobe.ts';
import type { Motion } from '../src/render/models/motion.ts';
import { STYLES } from '@frontier/shared';

const REGIONS = ['torso', 'neck', 'upper_arms', 'forearms', 'hands', 'hips', 'thighs', 'shins', 'feet', 'face'], SLOTS = ['chest', 'shoulders', 'wrists', 'waist', 'legs', 'feet'];
const piece = (p: Partial<Piece>): Piece => ({ kind: 'armor', skeleton: 'human', file: 'x.pack', levels: [], hides: [], ...p });
/** A delivery of names only: two bodies, six suits, two cloaks, a few weapons. */
const pieces: Record<string, Piece> = Object.fromEntries([
  ...['human_m', 'human_f'].flatMap((b) => REGIONS.map((r) => [`${b}_${r}`, piece({ kind: r === 'face' ? 'head' : 'body', region: r })])), ...['human_m_hair_waves', 'human_m_beard_full', 'human_f_hair_bun'].map((h) => [h, piece({ kind: 'hair' })]),
  ...['town_guard', 'ashen_cloth', 'ranger_leather', 'scale_mail', 'villager', 'ironclad'].flatMap((s) => SLOTS.flatMap((x) => [[`${s}_${x}`, piece({ slot: x })], [`${s}_${x}_human_f`, piece({ slot: x })]])), ...['town_guard_hands', 'town_guard_head', 'town_guard_hands_human_f', 'town_guard_head_human_f', 'villager_head', 'bag_pouch_waist'].map((x) => [x, piece({})]), ['cape_royal_back', piece({ slot: 'back', without: ['villager_shoulders'] })], ...['cape_wolf_back', 'quiver_leather_back', 'cape_ranger_back'].flatMap((x) => [[x, piece({ slot: 'back' })], [`${x}_human_f`, piece({ slot: 'back' })]]),
  ...Object.entries({ worn_sword: 'sword', iron_greatsword: 'greatsword', worn_staff: 'staff', ranger_bow: 'bow', worn_shield: 'shield', billhook: 'polearm', sword_cleaver: 'sword', sword_arming: 'sword', shield_heater: 'shield' }).map(([k, w]) => [k, piece({ kind: 'weapon', weapon: w })]), ['blood_levy', piece({ kind: 'enemy', moves: 'human', holds: { grip_r: 'billhook' } })], ['blood_archer', piece({ kind: 'enemy' })], ['tithe_captain', piece({ kind: 'enemy' })],
]);
async function cast(): Promise<typeof import('../src/render/models/cast/people.ts') & typeof import('../src/render/models/cast/players.ts') & typeof import('../src/render/models/cast/person.ts')> {
  vi.resetModules(); vi.stubGlobal('__ART__', '/assets/art/index.json'); vi.stubGlobal('fetch', async () => Response.json({ v: ART_VERSION, skeletons: {}, moves: {}, skins: {}, pieces } satisfies ArtIndex));
  await (await import('../src/render/models/store.ts')).loadArt(); const p = { ...await import('../src/render/models/cast/people.ts'), ...await import('../src/render/models/cast/players.ts'), ...await import('../src/render/models/cast/person.ts') }; vi.unstubAllGlobals();
  return p;
}

describe('people are put together out of words', () => {
  it('from what somebody has on, each piece in its own colour, and nothing that is not there', async () => {
    const { hero, personFor } = await cast(), r = hero('warrior', 5, { chest: 'chest/footman/iron', legs: 'legs/warforged/crimson', back: 'back/furred/wine', hands: 'hands/footman/iron', mainhand: 'mainhand/sword_plain/iron', offhand: 'offhand/shield_fine/steel' }), body = r.worn[0]!.startsWith('human_f') ? '_human_f' : '';
    expect(r.worn).toEqual(expect.arrayContaining([`town_guard_chest${body}`, `ironclad_legs${body}`, `town_guard_hands${body}`, `cape_wolf_back${body}`, 'sword_arming', 'shield_heater'])); expect(r.worn.every((w) => pieces[w.split('@')[0]!])).toBe(true);
    expect(r.coats![`town_guard_chest${body}`]!.cloth).not.toBe(r.coats![`ironclad_legs${body}`]!.cloth); expect(r.coats!.sword_arming!.metal).toMatch(/^#9/);
    // Arrows hang over a cloak. Nothing over the shoulders: then there is an arm in the sleeve.
    expect(hero('ranger', 5, null).worn.some((w) => /^quiver_leather_back(_human_f)?@over$/.test(w))).toBe(true); expect(hero('warrior', 5, { chest: 'chest/footman/iron' }).worn.some((w) => w.endsWith('_upper_arms@shown'))).toBe(true); expect(hero('mage', 5, null).worn.some((w) => w.endsWith('@shown'))).toBe(false);
    // The same words are the same role, and a name decides who is under it.
    const who = { kind: 'player', def: 'mage', seed: 77, gear: null } as const; expect(personFor('mage', who)!.role).toBe(personFor('mage', { ...who })!.role);
    expect(new Set(Array.from({ length: 40 }, (_, i) => hero('ranger', i * 7919, null).worn[0]!.slice(0, 7))).size).toBe(2);
  });
  it('whatever an item looks like, there is something for it, and what is special looks like its family', () => {
    for (const s of Object.values(STYLES)) {
      if (['cloth', 'leather', 'mail'].includes(s.kind)) for (const slot of ['chest', 'head', 'hands']) expect(clothFor(s.id, slot), s.id).toMatch(/^[a-z_]+$/);
      else if (s.kind === 'cloak') expect(cloakFor(s.id), s.id).toMatch(/^cape_/); else if (s.kind !== 'jewel') expect(armFor(s.id), s.id).toMatch(/^[a-z_]+(@grip_l)?$/);
    }
    expect(clothFor('cinderplate', 'chest')).toBe(clothFor('kingsguard', 'chest')); expect(clothFor('no_such_thing', 'chest')).toBeUndefined(); expect(armFor('jewel')).toBeNull(); expect(armFor('greataxe_winter')).toBe(armFor('greataxe_runed'));
  });
  it('a name decides which way somebody dresses, his hair, his skin and how tall he is, and it is the same tomorrow', async () => {
    const { personFor } = await cast(), npc = (name: string) => personFor('folk_farmer', { kind: 'npc', def: 'folk_farmer', name })!.role, names = Array.from({ length: 30 }, (_, i) => `Farmer ${i}`), all = names.map(npc);
    expect((await cast()).personFor('folk_farmer', { kind: 'npc', def: 'folk_farmer', name: 'Farmer 3' })!.role).toEqual(all[3]);
    // Each way to dress is a body to be sewn; colours are not.
    expect(new Set(all.map((r) => r.worn.join())).size).toBeLessThanOrEqual(9); expect(new Set(all.map((r) => JSON.stringify([r.worn, r.colours, r.height]))).size).toBeGreaterThan(27); for (const r of all) expect(Math.abs(r.height / 1.92 - 1)).toBeLessThan(0.04);
  });
  it('there are three faces for everybody, the old one for whoever is called old; the enslaved are men and women, and each of them has irons and ears', async () => {
    const more = ['human_m', 'human_f', 'elf_f', 'elf_m', 'dwarf_m', 'dwarf_f'].flatMap((b) => ['face', 'face_b', 'face_c', ...(b.startsWith('human') ? [] : ['ears', 'ears_b', 'ears_c', 'torso', 'neck'])].map((f) => [`${b}_${f}`, piece({ kind: 'head', skeleton: b, ...(f.startsWith('ears') ? { region: 'ears' } : {}) })])); for (const [id, p] of more) pieces[id as string] ??= p as Piece;
    const { personFor, person } = await cast(), { slaveFor, SLAVES_ALIKE } = await import('../src/render/models/cast/slaves.ts'), faces = (n: string) => personFor('folk_farmer', { kind: 'npc', def: 'folk_farmer', name: n })!.role.worn.find((w) => w.includes('_face'))!;
    expect(new Set(Array.from({ length: 40 }, (_, i) => faces(`Farmer ${i}`)))).toEqual(new Set(['human_m_face', 'human_m_face_b', 'human_m_face_c'])); expect(faces('Old Perkin')).toBe('human_m_face_b');
    expect(new Set(Array.from({ length: 40 }, (_, i) => personFor('ours.spear', { kind: 'npc', def: 'ours.spear', seed: i, name: `Maud ${i}` })!.role.worn.join())).size).toBeLessThanOrEqual(3);
    const elves = Array.from({ length: 60 }, (_, i) => slaveFor('front:elf_spear', i)!); expect(new Set(elves.map((e) => e.name)).size).toBe(SLAVES_ALIKE); expect(new Set(elves.map((e) => e.role.worn[0]))).toEqual(new Set(['elf_f_torso', 'elf_m_torso']));
    for (const { role } of elves) { const face = role.worn.find((w) => w.includes('_face'))!; expect(role.worn).toContain(face.replace('_face', '_ears')); } expect(slaveFor('front:spear', 1)).toBeNull();
    expect(person({ body: 'dwarf_f', face: 'face_c' }).worn).toEqual(expect.arrayContaining(['dwarf_f_face_c', 'dwarf_f_ears_c']));
  });
  it('a cloak takes the place of what does not fit under it, a bag hangs beside the belt, and an arm in a sleeve is of its cloth', async () => {
    const { person } = await cast(), r = person({ body: 'human_m', clothes: { chest: { set: 'ashen_cloth', dye: { cloth: '#808080' } }, shoulders: 'villager', back: 'cape_royal', waist: 'villager', bag: 'bag_pouch' } });
    expect(r.worn).toEqual(expect.arrayContaining(['cape_royal_back', 'villager_waist', 'bag_pouch_waist', 'human_m_upper_arms@shown'])); expect(r.worn).not.toContain('villager_shoulders'); expect(r.coats!['human_m_upper_arms@shown']).toEqual({ skin: '#808080' });
  });
  it('a trade may be a man or a woman, the Host has what it was delivered with or something else, and whoever nobody plays has nobody', async () => {
    const { personFor } = await cast(), npc = (def: string) => personFor(def, { kind: 'npc', def }), foe = (def: string, body: string) => personFor(body, { kind: 'enemy', def });
    expect(npc('folk_warden')!.role.worn[0]).toMatch(/^human_f/); expect(npc('folk_warden_m')!.role.worn[0]).toMatch(/^human_m/); expect(npc('folk_captain')!.role.worn).toContain('cape_royal_back'); expect(npc('folk_child')).toBeNull(); expect(npc('hound')).toBeNull();
    expect(foe('front:spear', 'skirmisher')!.role.worn).toEqual(['blood_levy']); expect(foe('front:shield', 'skirmisher')!.role.worn).toEqual(['blood_levy@bare', 'sword_cleaver']); expect(foe('front:outlaw_ned', 'poacher')!.role.worn).toContain('ranger_leather_chest'); expect(foe('crab', 'crab_giant')).toBeNull();
  });
});

describe('what is in the hands', () => {
  const clip = (secs: number, blow = 0): Motion => ({ secs, loop: false, speed: 0, blow, moved: [], swelled: [], at() {} }), all = new Map(Object.entries({ 'bow.draw': clip(0.9), 'bow.hold': clip(2), 'bow.release': clip(0.8, 0.03), 'staff.cast_start': clip(0.6), 'staff.cast_loop': clip(1.6), 'staff.cast_end': clip(1, 0.2), 'one_hand.swing_1': clip(1, 0.4), 'one_hand.bash': clip(1, 0.3), 'one_hand.shield_idle': clip(2), 'two_hand.swing_1': clip(1.4, 0.6) }));
  it('says how he holds it', () => {
    expect([['sword'], ['sword', 'shield'], ['greatsword'], ['maul'], ['greathammer'], ['polearm'], ['bow'], ['wand', 'orb'], ['wand'], ['staff'], ['axe'], ['book'], ['mace', 'tool'], []].map((w) => gripOf(w))).toEqual(['one', 'shield', 'two', 'pole', 'pole', 'pole', 'bow', 'off', 'wand', 'staff', 'one', 'off', 'one', 'fists']);
  });
  it('and what he does with it: a shot is drawn first and then let go, a blow has the clip of its weapon, and for the rest he has none', () => {
    const bow = handsOf(all, 'bow'), shot = bow.acts.get('shoot')![0]!; expect(shot.secs).toBeCloseTo(1.7); expect(shot.blow).toBeCloseTo(0.93); expect(shot.top).toBe(0.9); expect(bow.acts.get('bash')).toBeUndefined(); expect(bow.casts.get('channel')!.start.secs).toBe(0.9);
    expect(handsOf(all, 'two').acts.get('attack')![0]!.secs).toBe(1.4); expect(handsOf(all, 'one').acts.get('attack')![0]!.secs).toBe(1); expect(handsOf(all, 'one').acts.get('bash')).toBeUndefined(); expect(handsOf(all, 'shield').acts.get('bash')).toHaveLength(1);
    expect(handsOf(all, 'staff').casts.size).toBeGreaterThan(3); expect(handsOf(all, 'one').casts.size).toBe(0); expect(handsOf(all, 'pole').ease).not.toBeNull(); expect(handsOf(all, 'one').ease).toBeNull();
  });
});
