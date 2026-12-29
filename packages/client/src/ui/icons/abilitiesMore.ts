import { at, dot, ground, inked, line, p, poly, star } from './draw.ts';
import { MOTIFS } from './motifs.ts';

/** What came with levels beyond the first few, and with talents. Composed of the motifs in motifs.ts, each on a ground of its own. */
const CREAM = '#fff3d2', GOLD = '#ffd84a', RED = '#e2323a', ICE = '#dff7ff', FIRE = '#ff8a24', FIRE_H = '#ffd86b';
const m = (id: string, tf = ''): string => (tf ? at(tf, MOTIFS[id]!) : MOTIFS[id]!);
const big = (id: string, s = 0.88, x = 4, y = 4): string => m(id, `translate(${x} ${y}) scale(${s})`);
const speed = (c = CREAM): string => inked(line(c, 5, 'M2 18H16M0 32H12M2 46H16'), 4);
const rays = (c = GOLD): string => inked(line(c, 5, 'M32 2V11M10 10L17 17M54 10L47 17M2 32H11M62 32H53'), 4);
const swoosh = (a = CREAM, b = '#ffb98a'): string => inked(p(a, 'M3 47C8 17 34 1 61 9C41 12 24 25 17 53z')) + p(b, 'M10 47C15 25 32 12 51 10C35 15 23 28 17 53z');
const mini = (id: string, x: number, y: number, s: number): string => m(id, `translate(${x} ${y}) scale(${s})`);

export const MORE_ABILITY_ICONS: Readonly<Record<string, string>> = {
  // ── Warrior ────────────────────────────────────────────────────────────────────
  rush: ground('#b5542a', '#de7f3e', '#73301a') + speed() + mini('helm', 14, 3, 0.86),
  rouse: ground('#c23a2a', '#ee6a3c', '#7d1e1c') + rays() + mini('mouth', 6, 14, 0.82),
  split_plate: ground('#4c5c74', '#7488a4', '#2e3b50') + mini('shoulders', 1, 4, 0.96) + inked(poly(GOLD, '34 14L26 32L34 34L24 60L46 32L36 30L44 14'), 5),
  put_down: ground('#3c1420', '#6b2432', '#220a14') + mini('skull', 12, 12, 0.72) + at('translate(2 -6) rotate(24 32 32) scale(.8)', MOTIFS.sword!),
  grit: ground('#7b6a55', '#a4917a', '#4d4033') + inked(p('#7a2430', 'M4 22C16 12 48 12 60 22V42C48 54 16 54 4 42z')) + p(CREAM, 'M8 24C16 17 24 16 24 16V31H8zM26 16H38V31H26zM40 16C48 17 56 24 56 24V31H40zM8 34H24V49C16 48 8 41 8 41zM26 34H38V50H26zM40 34H56V41C56 41 48 48 40 49z'),
  hobble: ground('#5c5340', '#857a60', '#393325') + mini('boot', 2, 2, 0.86) + mini('chain', 14, 22, 0.7),
  reaping_wheel: ground('#8f2a1e', '#c9482c', '#581512') + big('wheel', 1.02, -1, -1),
  brace: ground('#355e7a', '#5690b0', '#1f3c50') + big('shield', 0.82, 2, 4) + inked(line('#ffd84a', 6, 'M62 12L46 22M63 32H48M62 52L46 42'), 4),
  no_one_passes: ground('#8a6b2a', '#c09a45', '#574218') + big('wall', 0.94, 2, 6) + mini('mouth', 14, 12, 0.56),
  last_stone: ground('#27384a', '#456079', '#15212e') + rays('#9fd8ff') + mini('shield', 10, 12, 0.7) + mini('sword', 14, 14, 0.56),
  gut: ground('#8a1626', '#bb2f38', '#520a17') + big('wound', 1.02, 0, 0) + mini('knife', 18, -8, 0.7),
  harvest: ground('#5a1230', '#8d2446', '#35081c') + big('scythe', 0.94, 2, 2) + mini('drops', 30, 28, 0.55),
  red_work: ground('#a3161e', '#e23a30', '#640a14') + rays('#ffc0a0') + mini('hand', 14, 12, 0.76) + inked(at('translate(44 50) scale(.5)', p(RED, 'M0 -20C9 -7 14 1 14 9A14 14 0 0 1 -14 9C-14 1 -9 -7 0 -20z')), 5),
  hail: ground('#c06a1e', '#eb9a38', '#7d3f10') + mini('sword', -8, 8, 0.7) + mini('sword', 6, 2, 0.76) + mini('sword', 22, -4, 0.8),
  blood_up: ground('#9c1f1a', '#d8452c', '#5f0f12') + big('heart', 0.8, 6, 8) + inked(line(GOLD, 5, 'M4 34H18L24 22L32 46L40 28L46 34H60'), 4),
  eye_of_storm: ground('#5b4a1a', '#93792c', '#382c0e') + swoosh('#fff3d2', '#ffcf5a') + at('rotate(180 32 32)', swoosh('#ffd98a', '#e89a2c')) + mini('storm', 18, 14, 0.56),

  // ── Mage ───────────────────────────────────────────────────────────────────────
  hush: ground('#3a2f6a', '#6353a4', '#221a42') + inked(p('#e9bf94', 'M14 40C14 22 22 12 34 12C48 12 54 24 52 36C50 50 42 58 32 58C22 58 14 52 14 40z')) + p('#8c3b46', 'M24 42C30 38 40 38 46 42C40 47 30 47 24 42z') + inked(p('#f3d1a8', 'M31 22C31 17 39 17 39 22V62H31z'), 4),
  rime_lance: ground('#1f6fa8', '#4aa3d6', '#12456f') + at('rotate(45 32 32)', inked(poly(ICE, '32 -12L40 8L36 56H28L24 8') + poly('#8fdcff', '32 -12L40 8L36 56H32'))) + inked(line('#ffffff', 4, 'M8 24L18 18M22 60L30 46'), 4),
  ember_brand: ground('#6b2414', '#a5431e', '#3f120c') + inked(line('#6f4527', 7, 'M4 60L30 34') + dot('#4a3a40', 38, 26, 17)) + dot(FIRE, 38, 26, 12) + star(FIRE_H, 38, 26, 5, 11, 5),
  glass_ward: ground('#2f6f94', '#58a4c8', '#1b4660') + big('glass', 0.92, 3, 3),
  clear_mind: ground('#30508e', '#5a82c8', '#1c325e') + rays('#cfe6ff') + mini('orb', 12, 13, 0.64),
  hoarfrost: ground('#245c86', '#4a94c2', '#143b58') + mini('snow', 12, -2, 0.62) + inked(p(ICE, 'M2 56C8 44 14 56 18 42C24 56 28 46 32 40C38 54 42 46 46 40C50 54 56 46 62 56L58 62H6z') + p('#8fdcff', 'M32 62V40C38 54 42 46 46 40C50 54 56 46 62 56L58 62z')),
  lull: ground('#2c2f63', '#4e54a0', '#181a3c') + big('moon', 0.8, 0, 6) + inked(p('#ffffff', 'M38 6H56V11L46 20H56V25H38V20L48 11H38z') + p('#cbb4ff', 'M46 32H60V36L52 43H60V47H46V43L54 36H46z'), 5),
  flashfire: ground('#a5381a', '#e0692a', '#661c10') + inked(p(FIRE, 'M2 32C14 18 22 26 30 14C36 22 50 6 62 4C56 16 64 26 60 34C64 42 56 50 62 60C48 58 38 44 30 50C22 40 14 46 2 32z')) + p(FIRE_H, 'M8 32C18 24 28 28 36 22C42 28 50 20 56 14C52 24 58 30 54 36C56 42 52 48 54 52C46 48 40 40 34 42C26 38 18 40 8 32z'),
  stoke: ground('#7a3a1a', '#b5642a', '#4c200e') + big('coal', 0.94, 2, 4) + inked(line('#cfd3d6', 6, 'M60 4L38 26'), 5),
  pyre: ground('#401014', '#7a231c', '#24080c') + inked(line('#7a5636', 8, 'M6 58L58 42M6 42L58 58'), 5) + mini('flame', 8, -8, 0.8),
  splinters: ground('#4a35a0', '#7a5fd6', '#2c1d68') + big('shards', 0.96, 1, 1) + inked(line(CREAM, 4, 'M4 10L14 16M46 6L52 16'), 4),
  stillness: ground('#1c4f74', '#3f86b0', '#10304a') + inked(p(ICE, 'M14 4H50L58 20V46L46 62H18L6 46V20z') + p('#8fdcff', 'M32 4H50L58 20V46L46 62H32z')) + mini('hourglass', 19, 14, 0.42) + line('#ffffff', 3.5, 'M14 22L22 12'),
  hollow_star: ground('#1a1440', '#3a2c80', '#0d0a24') + inked(star('#b48cf5', 32, 32, 8, 30, 17)) + dot('#120a2a', 32, 32, 14) + inked(`<circle cx="32" cy="32" r="15" fill="none" stroke="#f0e6ff" stroke-width="3.500"/>`, 0),
  banked_embers: ground('#a8782a', '#d9a84e', '#6e4a16') + inked(p('#5a4a44', 'M4 36H60C58 52 48 60 32 60C16 60 6 52 4 36z')) + dot(FIRE, 20, 36, 8) + dot('#d1391f', 34, 36, 9) + dot(FIRE_H, 46, 36, 7) + mini('cross', 20, -2, 0.42),
  hearthward: ground('#b98a2c', '#eabf58', '#785616') + big('house', 0.8, 6, 2) + inked(line('#fff8dc', 5, 'M4 40C4 58 20 62 32 62C44 62 60 58 60 40'), 4),
  gather_round: ground('#9c5a26', '#cf8840', '#623714') + mini('flame', 20, 2, 0.46) + inked([[10, 40], [24, 50], [40, 50], [54, 40]].map(([x, y]) => dot('#f3d1a8', x!, y! - 8, 6) + p('#6f8a9c', `M${x! - 8} ${y! + 12}C${x! - 8} ${y! - 2} ${x! + 8} ${y! - 2} ${x! + 8} ${y! + 12}z`)).join(''), 5),
  last_lantern: ground('#3a2c12', '#7a5c22', '#211808') + rays('#ffe9a6') + mini('lantern', 10, 9, 0.72),

  // ── Ranger ─────────────────────────────────────────────────────────────────────
  pinning_shot: ground('#7a6240', '#a68a5e', '#4c3b24') + mini('boot', 2, 12, 0.78) + mini('arrow', 10, -4, 0.82),
  rattling_shot: ground('#4f6f8a', '#7ba0bd', '#304759') + mini('bell', 14, 12, 0.76) + mini('arrow', -4, -2, 0.9),
  mark_prey: ground('#8a2430', '#bf4644', '#55121e') + big('target', 0.92, 3, 3),
  jaw_trap: ground('#5a5348', '#857c6c', '#38332a') + big('jaws', 1, 0, 2),
  field_dressing: ground('#5f8a4a', '#8bb86a', '#3b592d') + big('bandage', 1, 0, 0),
  smoke_pot: ground('#4a4a52', '#74747e', '#2d2d34') + mini('smoke', 4, -6, 0.86) + inked(p('#7a4a2c', 'M18 40H46L42 62H22z') + p('#52301c', 'M32 40H46L42 62H32z')),
  last_word: ground('#3f3220', '#6e5a3a', '#251d11') + mini('skull', 14, 14, 0.66) + mini('arrow', 2, -2, 0.94),
  held_breath: ground('#5a6f86', '#8ba2b8', '#384757') + big('lungs', 0.94, 2, 2),
  through: ground('#6d3a1c', '#a4602e', '#43210f') + inked([14, 32, 50].map((x) => `<ellipse cx="${x}" cy="32" rx="6" ry="17" fill="none" stroke="${CREAM}" stroke-width="4"/>`).join(''), 4) + at('translate(66 32)', MOTIFS.arrow!.replace('translate(54 10) rotate(-45)', 'scale(1.150)')),
  long_knife: ground('#516a3a', '#7b985a', '#324324') + big('knife', 1, 0, 0),
  flense: ground('#7d3324', '#b0523a', '#4d1d14') + big('knives', 0.96, 1, 1),
  thornbed: ground('#33602a', '#548c40', '#1d3b18') + mini('thorns', 4, -10, 0.86) + mini('thorns', 2, 14, 0.94),
  knife_dance: ground('#4a5a1e', '#7d9234', '#2d3812') + swoosh('#f4ffe0', '#a8d85a') + at('rotate(180 32 32)', swoosh('#dff0b8', '#7fb53a')) + mini('knives', 13, 13, 0.6),
  call_hound: ground('#8a6238', '#bb8d5a', '#573c20') + mini('hound', 14, 14, 0.76) + inked(line(CREAM, 4, 'M6 8C12 4 18 4 24 8M8 18C12 15 15 15 19 18'), 4),
  sic_em: ground('#93402a', '#c96a42', '#5a2416') + speed() + mini('teeth', 14, 4, 0.86),
  worry_heels: ground('#665040', '#917660', '#403126') + mini('boot', 0, 0, 0.84) + mini('teeth', 28, 24, 0.6),
  both_of_us: ground('#557040', '#82a064', '#344628') + mini('hound', -2, 12, 0.72) + mini('bow', 22, -2, 0.76),
  old_pack: ground('#3a4c60', '#647c96', '#222e3c') + mini('hound', -4, -2, 0.6) + mini('hound', 28, -2, 0.6) + mini('hound', 11, 20, 0.68),
};

const same = (id: string): string => MORE_ABILITY_ICONS[id]!;
/** What they leave on people. Where it is the ability itself, it wears the same picture. */
export const MORE_AURA_ICONS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(['rouse:roused', 'split_plate', 'grit', 'hobble:hobbled', 'brace:braced', 'last_stone', 'gut:gutted', 'red_work', 'blood_up', 'eye_of_storm', 'ember_brand', 'glass_ward', 'clear_mind', 'hoarfrost:chilled', 'hoarfrost:needled', 'lull:lulled', 'stoke:stoked', 'stillness', 'hollow_star:dragged', 'banked_embers', 'hearthward', 'last_lantern:lantern_light', 'rime_lance:rimed',
    'pinning_shot:pinned', 'mark_prey:marked', 'jaw_trap:jawed', 'field_dressing', 'smoke_pot:smoked', 'held_breath', 'thornbed:thorned', 'knife_dance', 'sic_em:hound_bite', 'worry_heels:worried', 'both_of_us'].map((x) => { const [a, b = a] = x.split(':') as [string, string?]; return [b, same(a)]; })),
  blessed: same('hearthward'), blessed_long: same('hearthward'), at_home: same('hearthward'),
  bowled_over: ground('#6b5f9c', '#9689c9', '#453c6d') + inked(line('#ffe27a', 5, 'M8 40C8 28 20 22 32 22C46 22 56 28 56 38C56 48 44 53 32 52'), 6) + inked(star(GOLD, 20, 22, 5, 15, 6.5) + star('#fff3b0', 46, 44, 5, 13, 6), 5),
  open_vein: ground('#6d1420', '#a32a34', '#430c18') + big('drops', 1, 0, 0), gut_wound: ground('#6a3a2c', '#985848', '#42221a') + big('chain', 0.96, 1, 1), ringing_ears: ground('#6a5a2c', '#98854a', '#42371a') + big('bell', 0.9, 3, 3),
  red_fist: ground('#a3231c', '#d8472a', '#661320') + big('fist', 0.88, 4, 3), rhythm: ground('#b0631c', '#d98f35', '#73390f') + swoosh() + mini('storm', 24, 22, 0.56), next_one: ground('#1f7f9c', '#47b5cf', '#13566e') + big('boot', 0.9, 4, 2),
  smoulder: ground('#7a3412', '#b8641f', '#4d1d0e') + big('embers', 1, 0, 0), backdraft: ground('#a5381a', '#e0692a', '#661c10') + big('wind', 0.94, 1, 4) + mini('flame', 34, 26, 0.5), loose_thread: ground('#5a35a8', '#8a5fdc', '#371d72') + big('thread', 0.96, 1, 1), slipped: ground('#3b2c86', '#7a5cd0', '#231a57') + big('icicle', 0.86, 5, 3),
  wool_blanket: ground('#8a5a3a', '#b98258', '#573722') + big('quilt', 0.84, 5, 5), second_helping: ground('#8a6a2a', '#bd974a', '#574016') + big('pan', 0.9, 2, 3), nothing_wasted: ground('#a07a24', '#d2aa48', '#664c14') + big('coin', 0.9, 3, 3),
  clear_line: ground('#5f6b34', '#8a9a50', '#3b4420') + big('hawk_eye', 0.94, 2, 1), through_the_gap: ground('#7d1e2c', '#b03436', '#4d1022') + big('wound', 1, 0, 0), nettle_poison: ground('#3f7d23', '#70b035', '#24531c') + big('leaves', 0.94, 2, 2), riled: ground('#8a4a2c', '#bd7048', '#572c18') + big('paw', 0.92, 3, 2),
};
