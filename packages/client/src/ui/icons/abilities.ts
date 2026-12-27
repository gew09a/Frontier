import { MORE_ABILITY_ICONS, MORE_AURA_ICONS } from './abilitiesMore.ts';
import { at, dot, ground, INK, inked, line, p, poly, star } from './draw.ts';

const CREAM = '#fff3d2', STEEL = '#cfd3d6', STEEL_D = '#8d959e', BRASS = '#e2a94c', BRASS_D = '#a56c2b', WOOD = '#a06a3c', WOOD_D = '#6f4527';

/** Arrow lying along +x, tip at 0. */
const arrow = (len: number, head = '#e9edf0', shaft = WOOD, fletch = '#d8423a'): string =>
  line(shaft, 4, `M-8 0H${-len}`) + poly(head, '2 0L-14 -8L-10 0L-14 8') + poly(fletch, `${-len + 10} 0L${-len + 3} -7H${-len - 7}L${-len} 0L${-len - 7} 7H${-len + 3}`);

/** The mark for "this breaks a cast". The enemy cast bar shows the same one, so the two connect. */
export const brokenBolt = (hot = '#ffd84a', deep = '#f39a1f'): string =>
  inked(poly(hot, '38 4L18 30H28L24 40L34 30') + poly(deep, '38 26H50L26 60L32 40L27 46L33 33'), 6);

const kite = (body: string, shade: string, rim: string): string =>
  p(rim, 'M8 10L32 3L56 10C57 35 47 52 32 61C17 52 7 35 8 10z') + p(body, 'M14 15L32 9.500V54C20 46 13.500 33 14 15z') + p(shade, 'M50 15L32 9.500V54C44 46 50.500 33 50 15z');

export const ABILITY_ICONS: Readonly<Record<string, string>> = {
  ...MORE_ABILITY_ICONS,
  // ── Warrior ────────────────────────────────────────────────────────────────────
  savage_strike: ground('#6b1420', '#a3262c', '#3d0b16')
    + inked(p('#e2323a', 'M6 50C14 40 20 30 23 17C33 24 45 40 47 60C34 62 16 60 6 50z') + p('#ff7a62', 'M13 49C19 41 23 34 25 26C31 32 37 42 39 54C30 55 20 54 13 49z'), 5)
    + at('rotate(218 34 28)', inked(poly('#f4f6f7', '34 -10L41 2V46H27V2') + poly('#aeb8c1', '34 -10L41 2V46H34') + p(BRASS, 'M20 46H48V52H20z') + p(WOOD_D, 'M31 52H37V66H31z'))),
  shield_slam: ground('#d08a2e', '#eab155', '#9a5a1f')
    + inked(poly(CREAM, '40 32L64 8L53 28L66 32L53 37L62 57L42 40'), 5)
    + at('translate(-3 6) rotate(-9 28 28) scale(.82)', inked(kite('#d6463c', '#a42a30', CREAM) + star('#ffd34f', 32, 30, 8, 11, 5), 7)),
  cleave: ground('#a5232c', '#cf4038', '#701526')
    + inked(p(CREAM, 'M3 47C8 17 34 1 61 9C41 12 24 25 17 53z'), 6) + p('#ffb98a', 'M10 50C14 26 32 12 52 9.500C36 14 23 28 17 53z')
    + inked(p('#ffd34f', 'M24 58C27 42 39 29 57 25C46 33 38 43 36 58z'), 5),
  shield_bash: ground('#4a7fae', '#79aed4', '#2d547f')
    + at('translate(-2 3) scale(.9)', inked(kite('#e4e8ea', '#a9b3bd', '#7d8894'), 7))
    + at('translate(15 7) scale(.82)', brokenBolt()),
  taunt: ground('#e0651f', '#f8953c', '#a63c14')
    + inked(p(CREAM, 'M5 37C19 39 29 31 33 12L50 29C42 47 25 56 8 51z') + p('#d9b98a', 'M8 51C25 56 42 47 50 29L45 24C38 40 24 48 7 45z'))
    + p(BRASS_D, 'M15 37.500L18 52L24 51L20 36z') + inked(p('#3a1a18', 'M33 12C38 8 53 22 50 29C46 31 31 17 33 12z') , 5)
    + inked(line('#ffe08a', 4, 'M47 12L52 6M54 19L61 15M55 28L62 29'), 5),
  defensive_stance: ground('#2b8580', '#4fb3a4', '#185553')
    + at('translate(4 3) scale(.88)', inked(kite('#f2e2b8', '#cbb07c', BRASS), 7) + inked(poly('#2b8580', '32 17L38 27L49 29L41 37L43 48L32 42L21 48L23 37L15 29L26 27'), 0)),

  // ── Mage ───────────────────────────────────────────────────────────────────────
  firebolt: ground('#8e2417', '#c43d1c', '#5a1319')
    + inked(p('#ff7a1c', 'M58 4C64 22 56 42 38 44C28 45 24 50 5 60C12 50 10 46 16 40C8 42 6 42 3 42C14 36 18 30 21 24C26 11 42 4 58 4z'))
    + p('#ffb52e', 'M54 9C57 24 50 36 38 38C30 39 24 43 17 48C22 40 22 34 26 27C31 15 42 10 54 9z') + dot('#fff4bd', 42, 23, 9),
  arcane_blast: ground('#5a35a8', '#8a5fdc', '#371d72')
    + inked(star('#e39bff', 32, 32, 8, 30, 12, 0.2), 5) + star('#b45cf5', 32, 32, 8, 23, 10, 0.2) + star(CREAM, 32, 32, 8, 14, 6.500, 0.2),
  frost_nova: ground('#1f6fa8', '#4aa3d6', '#12456f')
    + inked([0, 60, 120, 180, 240, 300].map((a) => at(`rotate(${a} 32 32)`, poly('#dff7ff', '32 2L39 14L32 30L25 14') + poly('#8fdcff', '32 2L39 14L32 30'))).join(''), 5)
    + inked(poly('#ffffff', '32 24L39 28V36L32 40L25 36V28'), 3),
  arcane_mend: ground('#d9a02c', '#f7cf5e', '#a26c18')
    + inked(p('#ffffff', 'M24 8H40V24H56V40H40V56H24V40H8V24H24z')) + p('#9be86f', 'M28 12H36V28H52V36H36V52H28V36H12V28H28z') + p('#64bf46', 'M52 32V36H36V52H32V32z'),
  blink: ground('#3b2c86', '#7a5cd0', '#231a57')
    + inked(line('#cbb4ff', 5, 'M4 22H20M2 34H24M4 46H18'), 5)
    // The same robe twice: the hollow one stays behind.
    + at('translate(-9 2) scale(.94)', `<path d="M32 10L44 26L50 58H16L22 26z" fill="none" stroke="#b79cff" stroke-width="4" stroke-dasharray="6 5"/>`)
    + at('translate(12 0)', inked(p('#f0e6ff', 'M32 4C40 10 42 18 41 25L51 60H15L23 25C22 18 25 9 32 4z') + p('#b48cf5', 'M32 4C40 10 42 18 41 25L51 60H33z') + p('#2a1c5c', 'M27 18C29 13 35 13 37 18C37 24 34 27 32 27C30 27 27 24 27 18z'))),
  meteor: ground('#4a1420', '#8a2b1c', '#260b16')
    + inked(p('#ff7a1c', 'M62 2C50 6 26 16 16 30C8 41 10 54 22 58C35 62 45 53 47 41C50 28 56 12 62 2z') + p('#ffc23d', 'M55 9C44 15 28 24 21 35C16 44 19 52 27 53C36 54 41 46 42 37C44 27 50 16 55 9z'))
    + inked(poly('#6b4a40', '17 38L26 31L37 35L40 46L32 56L20 54L13 46') + poly('#3f2a2a', '37 35L40 46L32 56L20 54L28 47z') + poly('#ffb02e', '22 41L28 38L27 44'), 5)
    + inked(line('#ffdf8a', 4, 'M6 60H14M48 60H58'), 4),

  // ── Ranger ─────────────────────────────────────────────────────────────────────
  quick_shot: ground('#c9964a', '#e6bd70', '#94652c')
    + inked(line(CREAM, 4, 'M4 34L20 18M22 60L36 46'), 4) + at('translate(56 8) rotate(-45)', inked(arrow(52))),
  aimed_shot: ground('#7d1e2c', '#b03436', '#4d1022')
    + inked(line(CREAM, 5, 'M32 13A19 19 0 1 0 32.010 13M32 3V17M32 47V61M3 32H17M47 32H61'), 5)
    + inked(star('#ffcf3f', 32, 32, 4, 13, 5), 4) + dot('#ffffff', 32, 32, 3),
  poison_arrow: ground('#3f7d23', '#70b035', '#24531c')
    + at('translate(47 47) rotate(45)', inked(line(WOOD, 5, 'M-18 0H-62') + poly('#c6f76a', '4 0L-24 -15L-17 0L-24 15') + poly('#8fd63a', '4 0L-17 0L-24 15')))
    + inked(p('#b6f03e', 'M16 34C22 43 25 47 25 51A9 9 0 0 1 7 51C7 47 10 43 16 34z') + p('#b6f03e', 'M50 7C54 13 56 16 56 19A6 6 0 0 1 44 19C44 16 46 13 50 7z'), 5) + dot('#efffc0', 13, 51, 2.500),
  volley: ground('#4c5f94', '#7d92c4', '#303e68')
    + inked(p('#8fa3d2', 'M4 54C14 48 50 48 60 54C50 61 14 61 4 54z'), 4)
    + [[17, 44, .72], [34, 53, .86], [52, 42, .72]].map(([x, y, s]) => at(`translate(${x} ${y}) rotate(104) scale(${s})`, inked(arrow(46, '#f3f6f8', '#c08a52', '#ffcf3f')))).join(''),
  disengage: ground('#1f7f74', '#4bb59a', '#12514f')
    + at('translate(6 0)', inked(p('#b0733f', 'M22 6L42 9L39 32L55 42C58 45 57 51 55 53L18 51L17 40z') + p('#7c4c29', 'M18 51L55 53L55 58L18 57z') + p('#d79f5d', 'M22 6L42 9L41 16L21 13z')))
    + inked(line(CREAM, 5, 'M15 18L5 27L15 36M4 27H18'), 5),

  // ── Auto-attack, by class ──────────────────────────────────────────────────────
  auto_warrior: ground('#6d4a33', '#8f6747', '#472d20')
    + at('rotate(45 32 32)', inked(poly('#f1f3f4', '32 -8L38 2V38H26V2') + poly('#b4bcc4', '32 -8L38 2V38H32') + p(BRASS, 'M18 38H46V44H18z') + p(WOOD_D, 'M29 44H35V60H29z') + dot(BRASS, 32, 62, 5))),
  auto_mage: ground('#3e4a72', '#6377a8', '#26304f')
    + at('rotate(45 32 32)', inked(p(WOOD, 'M29 20H35V72H29z') + line(BRASS, 5, 'M22 4C20 16 25 21 32 21C39 21 44 16 42 4'), 6) + inked(poly('#8ff0ff', '32 -8L40 4L32 16L24 4') + poly('#49b9e8', '32 -8L40 4L32 16'), 5)),
  auto_ranger: ground('#5e6b34', '#87984d', '#3b4522')
    + at('rotate(45 32 32)', inked(line(CREAM, 2.500, 'M20 2V62') + line(WOOD, 6, 'M20 2C46 10 50 24 50 32C50 40 46 54 20 62')) + inked(at('translate(62 32)', arrow(52)), 4)),

  // ── Enemy casts ────────────────────────────────────────────────────────────────
  e_ash_bolt: ground('#3a2145', '#5e3566', '#22132c')
    + inked(p('#d02a52', 'M58 5C63 22 54 42 38 44C28 45 22 51 5 59C12 49 11 46 16 40L4 42C14 35 18 30 21 24C26 11 42 5 58 5z')) + p('#ff6d87', 'M52 11C55 24 49 35 38 37C31 38 26 41 20 45C25 37 24 33 28 27C32 16 42 12 52 11z') + dot('#2a1030', 41, 24, 8),
  e_dread_bolt: ground('#5a0f28', '#8f1f3a', '#33081c')
    + inked(star('#ff3d5e', 32, 32, 9, 32, 19), 4)
    + inked(p('#fff0dd', 'M14 28C14 15 22 9 32 9C42 9 50 15 50 28C50 36 46 38 45 42V52H19V42C18 38 14 36 14 28z'), 4) + p(INK, 'M20 27L30 31L27 38L20 36zM44 27L34 31L37 38L44 36zM32 38L35 44H29z') + line(INK, 2.500, 'M26 47V53M32 47V53M38 47V53'),
  e_ground_slam: ground('#7a5a3c', '#a07c53', '#4c3525')
    + inked(p('#d0a77c', 'M18 6H46L50 26L44 36H20L14 26z') + p('#a87f58', 'M32 6H46L50 26L44 36H32z')) + line(INK, 2.500, 'M25 24V35M32 24V35M39 24V35')
    + inked(poly('#ffb02e', '4 58L14 44L22 52L32 41L42 52L50 44L60 58'), 5),
  e_hurl_rock: ground('#6b5a52', '#958177', '#44383a')
    + inked(line(CREAM, 4, 'M5 40L17 34M8 56L22 47'), 4) + inked(poly('#b3a08a', '27 13L45 7L59 20L57 40L42 51L24 44L19 27') + poly('#85735f', '45 7L59 20L57 40L42 51L38 30') + poly('#cfc0a6', '27 13L45 7L38 30L19 27')),
  e_sweeping_blade: ground('#4b2a1f', '#7c4024', '#2d1719')
    + inked(p('#ff7a24', 'M3 47C8 17 34 1 61 9C41 12 24 25 17 53z')) + p('#ffd36b', 'M9 47C14 25 32 11 51 9.500C35 14 21 28 15 50z'),
  e_cinderfall: ground('#5a1f1c', '#8d3320', '#351117')
    + [[18, 40, .8], [44, 52, 1], [50, 20, .62]].map(([x, y, s]) => at(`translate(${x} ${y}) scale(${s})`, inked(p('#ff8a2a', 'M0 11A11 11 0 0 1 -11 0C-11 -9 -2 -18 6 -36C10 -20 11 -10 11 0A11 11 0 0 1 0 11z'), 6) + dot('#ffe08a', 0, 0, 6))).join(''),
  e_call_cinders: ground('#6f2417', '#a53d1d', '#431318')
    + inked(p('#ff8a2a', 'M20 58C6 50 10 34 18 26C19 32 22 33 24 34C22 22 28 12 36 5C35 18 44 22 48 32C53 44 46 56 34 58z')) + p('#ffd36b', 'M28 56C20 50 24 42 31 34C33 42 40 42 38 52C37 55 33 57 28 56z'),
  e_lunge: ground('#5b4a5e', '#857089', '#382c40')
    + inked(p(CREAM, 'M8 6C20 22 22 40 12 58C28 44 30 22 20 6zM28 6C38 20 40 40 32 58C48 44 48 22 40 6zM48 8C56 20 57 38 51 54C64 42 64 22 58 8z'), 5),
};

export const AURA_ICONS: Readonly<Record<string, string>> = {
  ...MORE_AURA_ICONS,
  defensive_stance: ABILITY_ICONS.defensive_stance!,
  frost_nova: ABILITY_ICONS.frost_nova!,
  deep_wound: ABILITY_ICONS.savage_strike!,
  ablaze: ABILITY_ICONS.meteor!,
  poison_arrow: ABILITY_ICONS.poison_arrow!,
  taunted: ABILITY_ICONS.taunt!,
  volley: ABILITY_ICONS.volley!,
  shield_bash_stun: ground('#6b5f9c', '#9689c9', '#453c6d')
    + inked(line('#ffe27a', 5, 'M8 40C8 28 20 22 32 22C46 22 56 28 56 38C56 48 44 53 32 52'), 6) + inked(star('#ffd84a', 20, 22, 5, 15, 6.500) + star('#fff3b0', 46, 44, 5, 13, 6), 5),
  crippling_ash: ground('#4a3352', '#6f5078', '#2e1f37')
    + inked(p('#cfc0c8', 'M20 6H36V30L50 38V48H18V30z') + p('#978794', 'M18 42H50V50H18z')) + inked(line('#ff5a7a', 5, 'M10 56H54M14 50L6 56'), 4),
  brute_daze: ground('#7c6a4a', '#a8926a', '#52442f')
    + inked(line(CREAM, 6, 'M32 32C32 28 38 28 38 33C38 40 26 41 25 32C24 21 40 17 47 27C54 40 42 53 28 51C14 48 8 34 14 20'), 6),
  champion_enrage: ground('#a3231c', '#d8472a', '#661320')
    + inked(p('#ffb02e', 'M32 3C37 14 50 18 53 34C55 50 44 61 32 61C20 61 9 50 11 34C13 25 18 24 20 14C25 18 30 14 32 3z'), 5) + p(INK, 'M17 31L30 39L27 47L18 43zM47 31L34 39L37 47L46 43z'),
  // One of two who only fall together (server/world/instances/twins.ts): down on one knee, and holding on to his sword.
  on_his_knees: ground('#4b5468', '#7c889f', '#293041')
    + inked(line('#cfd8e6', 5, 'M52 16V58') + line('#d8ab4e', 5, 'M45 27H59') + p(CREAM, 'M13 22C20 14 32 15 36 24L50 23V31L36 34L35 41L48 40V58H39V49L28 51V58H4V50H14L16 42z') + dot(CREAM, 30, 11, 7), 5)
    + p('#a3a08f', 'M28 51L39 49V58H48V40L35 41L36 34C31 41 26 45 14 50H28z'),
  // What the dungeon master does to enemies. Each has its own colour and outline: they are read at 18 px.
  affix_swift: ground('#1f7f9c', '#47b5cf', '#13566e')
    + inked(p('#e9fbff', 'M6 12H20L36 32L20 52H6L21 32z') + p('#a8e4f2', 'M28 12H42L58 32L42 52H28L43 32z'), 6),
  affix_burning: ground('#8f1f14', '#c9421d', '#5a0f12')
    + inked(p('#ff8a24', 'M32 61C16 60 10 48 14 35C17 38 20 39 22 40C18 24 28 12 40 4C38 18 52 24 52 42C52 54 44 61 32 61z') + p('#ffd86b', 'M32 58C24 56 22 48 27 40C29 44 32 44 33 46C33 40 35 36 39 33C39 43 46 50 32 58z'), 6),
  affix_armored: ground('#56637a', '#8595ad', '#37415a')
    + inked(p('#dfe7f2', 'M32 5L55 13V31C55 46 45 55 32 60C19 55 9 46 9 31V13z') + p('#9fb0c8', 'M32 5L55 13V31C55 46 45 55 32 60z'), 6) + p('#56637a', 'M28 16H36V28H46V36H36V49H28V36H18V28H28z'),
  affix_frenzied: ground('#7a1d56', '#b53b80', '#4b0f36')
    + inked(p('#ffe3ee', 'M8 5C20 20 24 40 14 60C31 44 31 20 19 4zM28 5C40 20 43 40 33 60C50 44 50 20 39 4zM48 7C56 20 58 36 52 52C64 40 64 20 57 7z'), 6),
  frenzy: ground('#a3231c', '#e0502c', '#661320')
    + inked(p('#ffe3ee', 'M8 5C20 20 24 40 14 60C31 44 31 20 19 4zM28 5C40 20 43 40 33 60C50 44 50 20 39 4zM48 7C56 20 58 36 52 52C64 40 64 20 57 7z'), 6),
  searing: ground('#7a3412', '#b8641f', '#4d1d0e')
    + inked(p('#ff8a24', 'M32 61C16 60 10 48 14 35C17 38 20 39 22 40C18 24 28 12 40 4C38 18 52 24 52 42C52 54 44 61 32 61z') + p('#ffd86b', 'M32 58C24 56 22 48 27 40C29 44 32 44 33 46C33 40 35 36 39 33C39 43 46 50 32 58z'), 6),
  spawn_shield: ground('#cda33a', '#ffe58c', '#95701f')
    + inked(dot('#fff8dc', 32, 32, 22), 6) + dot('#ffe58c', 32, 32, 16) + inked(p('#ffffff', 'M29 18H35V27H44V33H35V46H29V33H20V27H29z'), 4),
};

export { CREAM, STEEL, STEEL_D, BRASS, BRASS_D, WOOD, WOOD_D };
