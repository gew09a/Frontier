import { describe, expect, it, vi } from 'vitest';
import { ART_VERSION, type ArtIndex, type Piece } from '../src/render/models/format.ts';
import { gripOf, handsOf } from '../src/render/models/hands.ts';
import type { Motion } from '../src/render/models/motion.ts';

const REGIONS = ['torso', 'neck', 'upper_arms', 'forearms', 'hands', 'hips', 'thighs', 'shins', 'feet', 'face'], SLOTS = ['chest', 'shoulders', 'wrists', 'waist', 'legs', 'feet'];
const piece = (p: Partial<Piece>): Piece => ({ kind: 'armor', skeleton: 'human', file: 'x.pack', levels: [], hides: [], ...p });
/** A delivery of names only: two bodies, four suits, five weapons. */
const pieces: Record<string, Piece> = Object.fromEntries([
  ...['human_m', 'human_f'].flatMap((b) => REGIONS.map((r) => [`${b}_${r}`, piece({ kind: r === 'face' ? 'head' : 'body', region: r })])), ...['human_m_hair_waves', 'human_m_beard_full', 'human_f_hair_bun'].map((h) => [h, piece({ kind: 'hair' })]),
  ...['town_guard', 'ashen_cloth', 'ranger_leather', 'scale_mail'].flatMap((s) => SLOTS.flatMap((x) => [[`${s}_${x}`, piece({ slot: x })], [`${s}_${x}_human_f`, piece({ slot: x })]])), ...['town_guard_hands', 'town_guard_head', 'town_guard_hands_human_f', 'town_guard_head_human_f'].map((x) => [x, piece({})]),
  ...Object.entries({ worn_sword: 'sword', iron_greatsword: 'greatsword', worn_staff: 'staff', ranger_bow: 'bow', worn_shield: 'shield', billhook: 'polearm' }).map(([k, w]) => [k, piece({ kind: 'weapon', weapon: w })]), ['blood_levy', piece({ kind: 'enemy', moves: 'human', holds: { grip_r: 'billhook' } })], ['blood_archer', piece({ kind: 'enemy' })], ['tithe_captain', piece({ kind: 'enemy' })],
]);
async function cast(): Promise<typeof import('../src/render/models/cast/people.ts')> {
  vi.resetModules(); vi.stubGlobal('__ART__', '/assets/art/index.json'); vi.stubGlobal('fetch', async () => Response.json({ v: ART_VERSION, skeletons: {}, moves: {}, skins: {}, pieces } satisfies ArtIndex));
  await (await import('../src/render/models/store.ts')).loadArt(); const p = await import('../src/render/models/cast/people.ts'); vi.unstubAllGlobals();
  return p;
}

describe('people are put together out of words', () => {
  it('from what somebody has on, each piece in its own colour, and nothing that is not there', async () => {
    const { hero, personFor } = await cast(), r = hero('warrior', 5, { chest: 'chest/footman/iron', legs: 'legs/warforged/crimson', back: 'back/furred/wine', hands: 'hands/footman/iron', mainhand: 'mainhand/sword_plain/iron', offhand: 'offhand/shield_fine/steel' }), body = r.worn[0]!.startsWith('human_f') ? '_human_f' : '';
    expect(r.worn).toEqual(expect.arrayContaining([`town_guard_chest${body}`, `scale_mail_legs${body}`, `town_guard_hands${body}`, `ranger_leather_shoulders${body}`, 'worn_sword', 'worn_shield'])); expect(r.worn.every((w) => pieces[w.split('@')[0]!])).toBe(true);
    expect(r.coats![`town_guard_chest${body}`]!.cloth).not.toBe(r.coats![`scale_mail_legs${body}`]!.cloth);
    // A cloak is a cape. Nothing over the shoulders: then there is an arm in the sleeve.
    expect(r.worn.some((w) => w.endsWith('_upper_arms@shown'))).toBe(false); expect(hero('warrior', 5, { chest: 'chest/footman/iron' }).worn.some((w) => w.endsWith('_upper_arms@shown'))).toBe(true); expect(hero('mage', 5, null).worn.some((w) => w.endsWith('@shown'))).toBe(false);
    // The same words are the same role, and a name decides who is under it.
    const who = { kind: 'player', def: 'mage', seed: 77, gear: null } as const; expect(personFor('mage', who)!.role).toBe(personFor('mage', { ...who })!.role);
    expect(new Set(Array.from({ length: 40 }, (_, i) => hero('ranger', i * 7919, null).worn[0]!.slice(0, 7))).size).toBe(2);
  });
  it('a trade may be a man or a woman, the Host has what it was delivered with or something else, and whoever nobody plays has nobody', async () => {
    const { personFor } = await cast(), npc = (def: string) => personFor(def, { kind: 'npc', def }), foe = (def: string, body: string) => personFor(body, { kind: 'enemy', def });
    expect(npc('folk_warden')!.role.worn[0]).toMatch(/^human_f/); expect(npc('folk_warden_m')!.role.worn[0]).toMatch(/^human_m/); expect(npc('folk_captain')!.role.worn).toContain('ranger_leather_shoulders'); expect(npc('folk_child')).toBeNull(); expect(npc('hound')).toBeNull();
    expect(foe('front:spear', 'skirmisher')!.role.worn).toEqual(['blood_levy']); expect(foe('front:shield', 'skirmisher')!.role.worn).toEqual(['blood_levy@bare', 'worn_sword', 'worn_shield']); expect(foe('front:outlaw_ned', 'poacher')).toBeNull(); expect(foe('crab', 'crab_giant')).toBeNull();
  });
});

describe('what is in the hands', () => {
  const clip = (secs: number, blow = 0): Motion => ({ secs, loop: false, speed: 0, blow, moved: [], swelled: [], at() {} }), all = new Map(Object.entries({ 'bow.draw': clip(0.9), 'bow.hold': clip(2), 'bow.release': clip(0.8, 0.03), 'staff.cast_start': clip(0.6), 'staff.cast_loop': clip(1.6), 'staff.cast_end': clip(1, 0.2), 'one_hand.swing_1': clip(1, 0.4), 'one_hand.bash': clip(1, 0.3), 'one_hand.shield_idle': clip(2), 'two_hand.swing_1': clip(1.4, 0.6) }));
  it('says how he holds it', () => {
    expect([['sword'], ['sword', 'shield'], ['greatsword'], ['maul'], ['polearm'], ['bow'], ['wand', 'orb'], ['axe'], []].map((w) => gripOf(w))).toEqual(['one', 'shield', 'two', 'pole', 'pole', 'bow', 'staff', 'one', 'fists']);
  });
  it('and what he does with it: a shot is drawn first and then let go, a blow has the clip of its weapon, and for the rest he has none', () => {
    const bow = handsOf(all, 'bow'), shot = bow.acts.get('shoot')![0]!; expect(shot.secs).toBeCloseTo(1.7); expect(shot.blow).toBeCloseTo(0.93); expect(shot.top).toBe(0.9); expect(bow.acts.get('bash')).toBeUndefined(); expect(bow.casts.get('channel')!.start.secs).toBe(0.9);
    expect(handsOf(all, 'two').acts.get('attack')![0]!.secs).toBe(1.4); expect(handsOf(all, 'one').acts.get('attack')![0]!.secs).toBe(1); expect(handsOf(all, 'one').acts.get('bash')).toBeUndefined(); expect(handsOf(all, 'shield').acts.get('bash')).toHaveLength(1);
    expect(handsOf(all, 'staff').casts.size).toBeGreaterThan(3); expect(handsOf(all, 'one').casts.size).toBe(0); expect(handsOf(all, 'pole').ease).not.toBeNull(); expect(handsOf(all, 'one').ease).toBeNull();
  });
});
