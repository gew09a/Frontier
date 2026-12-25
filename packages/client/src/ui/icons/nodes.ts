import { at, INK, inked, line, p, poly } from './draw.ts';

/**
 * What stands on a node, one drawing per step. The player side grows in cream stone and teal roofs
 * from a tent to a skyline; the enemy in violet-black spikes with fire behind them.
 */
const WALL = '#f0dfb6', WALL_D = '#c9b283', ROOF = '#2f9d96', ROOF_D = '#1d6a70', WOOD = '#8f6038', DOOR = '#6b4326', THATCH = '#d9a24a', THATCH_D = '#a8712e', GOLD = '#ffd15c', GOLD_D = '#d9861c', RED = '#d6463c';
const OBS = '#5d4d74', OBS_D = '#382c49', FIRE = '#ff7a24', FIRE_HI = '#ffd36b';

/** Gabled house standing on y, lit from the left. */
const house = (x: number, y: number, w: number, h: number, roof: string, roofD: string): string => {
  const m = x + w * 0.55, r = h * 0.75;
  return p(WALL, `M${x} ${y - h}H${m}V${y}H${x}z`) + p(WALL_D, `M${m} ${y - h}H${x + w}V${y}H${m}z`)
    + p(roof, `M${x - 3} ${y - h}L${x + w * 0.42} ${y - h - r}L${m + 2} ${y - h}z`) + p(roofD, `M${x + w * 0.42} ${y - h - r}L${x + w - 1} ${y - h - r * 0.82}L${x + w + 3} ${y - h}H${m + 2}z`);
};
/** Tower with a pointed roof. */
const tower = (x: number, y: number, w: number, h: number, roofH: number): string =>
  p(WALL, `M${x} ${y - h}H${x + w * 0.55}V${y}H${x}z`) + p(WALL_D, `M${x + w * 0.55} ${y - h}H${x + w}V${y}H${x + w * 0.55}z`)
  + p(ROOF, `M${x - 2.500} ${y - h}L${x + w / 2} ${y - h - roofH}L${x + w * 0.6} ${y - h}z`) + p(ROOF_D, `M${x + w / 2} ${y - h - roofH}L${x + w + 2.500} ${y - h}H${x + w * 0.6}z`);
const crenels = (x: number, y: number, w: number, n: number, h = 4): string => { const s = w / (n * 2 - 1); return Array.from({ length: n }, (_, i) => p(i < n / 2 ? WALL : WALL_D, `M${x + i * 2 * s} ${y - h}h${s}v${h + 1}h${-s}z`)).join(''); };
const flag = (x: number, y: number, h: number, color: string): string => line(INK, 1.800, `M${x} ${y}V${y - h}`) + p(color, `M${x} ${y - h}L${x + 9} ${y - h + 3}L${x} ${y - h + 6.500}z`);
const spike = (x: number, y: number, w: number, h: number, lean = 0): string =>
  p(OBS, `M${x} ${y}L${x + w * 0.4 + lean} ${y - h}L${x + w * 0.62} ${y}z`) + p(OBS_D, `M${x + w * 0.4 + lean} ${y - h}L${x + w} ${y}H${x + w * 0.62}z`);
const slit = (x: number, y: number, h: number): string => p(FIRE, `M${x - 2} ${y}L${x} ${y - h}L${x + 2} ${y}L${x} ${y + 2}z`) + p(FIRE_HI, `M${x - 0.800} ${y - 1}L${x} ${y - h * 0.6}L${x + 0.800} ${y - 1}z`);

/** Big ones fill the square; keep their outline inside it. */
const fit = (inner: string): string => at('translate(3.500 4) scale(.89)', inner);

export const NODE_ICONS: Readonly<Record<string, string>> = {
  /** Something one can see from afar: old stones on a hill, and a bent tree. */
  landmark: inked(p('#8a9a5e', 'M1 60C9 46 24 40 37 42C50 44 60 51 63 60z') + p('#66763f', 'M37 42C50 44 60 51 63 60H40C46 54 44 47 37 42z'), 6) + inked(p('#cfc2a8', 'M13 48L15 22L22 17L25 45z') + p('#9c8d78', 'M22 17L28 22L30 44L25 45z') + p('#cfc2a8', 'M34 44L35 29L40 26L42 44z') + p('#9c8d78', 'M40 26L45 30L46 46L42 44z'), 5)
    + inked(line(WOOD, 4, 'M53 53C52 44 54 38 50 31') + p('#7f9150', 'M37 25C39 17 51 13 57 19C64 23 60 32 53 31C47 36 36 32 37 25z'), 5),
  /** A door that somebody should have left shut: steps going down into the dark. */
  delve: inked(p('#b3a690', 'M5 60V27L14 13L32 6L50 13L59 27V60z') + p('#857867', 'M32 6L50 13L59 27V60H46V34L32 22z'), 6) + p('#17111c', 'M17 60V33C17 20 47 20 47 33V60z') + p('#54485a', 'M17 60V55H47V60z') + p('#40364a', 'M20 55V50H44V55z') + p('#2d2536', 'M23 50V45H41V50z') + p(FIRE, 'M11 38L13 31L15 38z') + p(FIRE, 'M49 38L51 31L53 38z'),
  /** Nobody's ground: a cairn and a snapped banner pole. */
  wild: inked(p('#b9aa90', 'M12 57L17 45H34L40 57z') + p('#8d7e6a', 'M27 45H34L40 57H27z') + p('#cfc2a8', 'M17 45L21 35H31L34 45z') + p('#9c8d78', 'M27 35H31L34 45H27z') + p('#ded3ba', 'M21 35L25 27L31 35z'), 6)
    + inked(line(WOOD, 4, 'M43 57V9') + p('#c2b7a6', 'M44 11L61 15L55 20L60 25L52 28L56 34L44 32z') + p('#91877a', 'M44 24L52 28L56 34L44 32z'), 5),
  /** A tent and a fire. */
  tier0: inked(p(WALL, 'M6 55L26 18L34 55z') + p(WALL_D, 'M26 18L46 50L34 55z') + p(DOOR, 'M16 55L25 33L29 55z'), 6)
    + inked(line(WOOD, 4, 'M43 58L58 53M43 53L58 58') + p(FIRE, 'M50 54C43 51 45 44 50 38C51 43 57 45 56 50C55 53 53 54 50 54z'), 5) + p(FIRE_HI, 'M50 53C47 51 48 48 51 45C52 49 54 50 53 52z') + inked(flag(26, 19, 13, ROOF), 3),
  /** Two thatched houses. */
  tier1: inked(house(30, 48, 25, 15, THATCH, THATCH_D), 6) + inked(house(8, 57, 30, 18, THATCH, THATCH_D), 6) + p(DOOR, 'M14 57V46H21V57z') + p(INK, 'M44 48V40H49V48z'),
  /** Teal roofs around a bell tower. */
  tier2: inked(tower(25, 48, 14, 28, 17), 6) + p(INK, 'M30 27H34V33H30z') + inked(house(38, 54, 21, 15, ROOF, ROOF_D), 6) + inked(house(5, 58, 24, 17, ROOF, ROOF_D), 6) + p(DOOR, 'M10 58V48H16V58z') + p(INK, 'M46 54V46H51V54z'),
  /** Walls, a gate, a keep behind. */
  tier3: fit(inked(p(WALL, 'M20 14H33V46H20z') + p(WALL_D, 'M33 14H44V46H33z') + crenels(20, 14, 24, 4) + flag(32, 12, 12, RED), 6)
    + inked(p(WALL, 'M8 38H32V58H8z') + p(WALL_D, 'M32 38H56V58H32z') + crenels(14, 38, 36, 5), 6) + inked(tower(3, 60, 13, 27, 15) + tower(48, 60, 13, 27, 15), 6)
    + p('#4e3224', 'M25 58V49C25 43 39 43 39 49V58z') + p(INK, 'M28 21H32V28H28z')),
  /** A skyline: five towers, a golden dome. */
  tier4: fit(inked(tower(10, 44, 9, 26, 14) + tower(45, 44, 9, 26, 14), 5) + inked(p(WALL, 'M22 22H33V46H22z') + p(WALL_D, 'M33 22H42V46H33z') + p(GOLD, 'M20 22C20 11 27 8 32 3C37 8 44 11 44 22z') + p('#c98427', 'M32 3C37 8 44 11 44 22H34z'), 6)
    + inked(p(WALL, 'M6 42H32V60H6z') + p(WALL_D, 'M32 42H58V60H32z') + crenels(12, 42, 40, 6), 6) + inked(tower(0.500, 62, 12, 27, 14) + tower(51.500, 62, 12, 27, 14), 6)
    + p('#4e3224', 'M24 60V51C24 44 40 44 40 51V60z') + p(GOLD, 'M29.500 47L32 43L34.500 47L32 51z') + p(INK, 'M30 28H34V37H30z')),
  /** Broken walls, smoke. */
  ruin: inked(line('#8d8188', 5, 'M42 26C36 20 48 16 41 8'), 5) + inked(p('#a99c8a', 'M6 57V30L12 33L16 24L22 36L25 57z') + p('#7c7068', 'M17 27L22 36L25 57H15z') + p('#a99c8a', 'M36 57L38 40L43 43L48 32L57 46V57z') + p('#7c7068', 'M48 32L57 46V57H46z'), 6)
    + inked(line('#5c3b26', 5, 'M20 53L42 40') + p('#8f8378', 'M24 58L29 51L36 53L39 58z'), 5) + p(FIRE, 'M12 57L15 49L18 57z'),
  /** Palisade and a war tent. */
  hold1: inked(p('#a2293a', 'M14 50L32 17L36 50z') + p('#6b1a2c', 'M32 17L50 50H36z') + p(INK, 'M26 50L32 33L35 50z') + line(INK, 2, 'M32 18V7') + p(FIRE, 'M32 6L42 9L32 13z'), 6)
    + inked([4, 13, 22, 31, 40, 49].map((x, i) => spike(x, 59, 11, i % 2 ? 18 : 23)).join(''), 5) + slit(32, 47, 8),
  /** One black tower with horns. */
  hold2: inked(p(OBS, 'M20 57L23 20L17 6L30 14H34V57z') + p(OBS_D, 'M34 14L47 6L41 20L44 57H34z'), 6) + slit(32, 38, 15) + slit(27, 23, 5) + slit(37, 23, 5)
    + inked(spike(3, 60, 15, 28, -2) + spike(46, 60, 15, 28, 2) + spike(14, 60, 11, 16) + spike(39, 60, 11, 16), 5),
  /** A crown of spires with fire inside. */
  hold3: fit(inked(spike(3, 52, 17, 40, -2) + spike(44, 52, 17, 40, 2), 6) + inked(p(OBS, 'M17 58L24 22L32 -1L34 58z') + p(OBS_D, 'M32 -1L40 22L47 58H34z'), 6)
    + p(FIRE, 'M32 12L28 30L31 36L27 48L32 57L36 46L33 38L36 28z') + p(FIRE_HI, 'M32 20L30.500 31L33 37L30 47L32 53L34 46L32 38L34 29z')
    + inked(spike(0, 61, 14, 21, -1) + spike(50, 61, 14, 21, 1) + spike(12, 61, 12, 24) + spike(40, 61, 12, 24), 5) + slit(18, 52, 7) + slit(46, 52, 7)),
};

const question = (a: string, b: string) => p(a, 'M12 22C12 8 22 3 32 3C43 3 52 9 52 21C52 32 40 32 39 41H26C26 28 38 28 38 21C38 17 35 15 32 15C28 15 25 17 25 22z') + p(b, 'M40 5C47 8 52 13 52 21C52 32 40 32 39 41H33C33 30 46 32 45 20C45 13 43 8 40 5z') + p(a, 'M32 45L40 53L32 61L24 53z') + p(b, 'M32 45L40 53L32 61z');

/** Marks used by quests, the compass and the map. */
export const MARK_ICONS: Readonly<Record<string, string>> = {
  offer: inked(p(GOLD, 'M24 4H40L37 40H27z') + p(GOLD_D, 'M33 4H40L37 40H33z') + p(GOLD, 'M32 45L40 53L32 61L24 53z') + p(GOLD_D, 'M32 45L40 53L32 61z'), 8),
  ready: inked(question(GOLD, GOLD_D), 8),
  active: inked(question('#c3b8c4', '#91869a'), 8),
  crate: inked(p('#c98b45', 'M6 18L34 8L58 18V48L32 59L6 48z') + p('#e0ab62', 'M6 18L34 8L58 18L32 28z') + p('#8f5f28', 'M32 28L58 18V48L32 59z') + line(DOOR, 4, 'M9 24L29 52M9 46L29 32M36 32L55 46M36 52L55 24'), 6),
  hand: inked(p('#ffe9bd', 'M18 60C13 50 6 42 8 36C10 32 15 34 19 39V13C19 7 27 7 27 13V28V8C27 2 35 2 35 8V28V11C35 5 43 5 43 11V30V18C43 12 51 12 51 18V40C51 50 47 54 46 60z') + p('#d9b98a', 'M43 30V18C43 12 51 12 51 18V40C51 50 47 54 46 60H38C40 48 43 44 43 30z'), 6),
  /** Points up; turned with CSS. */
  /** The way to go. With a shaft: a bare head has three sharp corners, and small as it is one takes the wrong one for its point. */
  way: inked(poly(GOLD, '32 3L58 33H43V60H21V33H6') + poly(GOLD_D, '32 3L58 33H43V60H32') + poly('#fff6d0', '32 11L43 25H21'), 8),
  arrow: inked(poly('#ffe9bd', '32 4L56 56L32 44') + poly('#fff8e6', '32 4L32 44L8 56'), 8),
  town: inked(house(16, 56, 33, 23, ROOF, ROOF_D), 8) + p(DOOR, 'M22 56V43H30V56z'),
  goal: inked(p(GOLD, 'M32 3L58 32L32 61L6 32z') + p(GOLD_D, 'M32 3L58 32L32 61z') + p('#fff6d0', 'M32 20L43 32L32 44L21 32z'), 7),
  travel: inked(p('#a9b6c4', 'M14 60L18 14L30 3L44 10L50 60z') + p('#76869a', 'M34 5L44 10L50 60H36z'), 7) + line('#8ff0ff', 4, 'M32 18V46M24 28L32 20L40 28M25 40L32 47L39 40'),
  /** It is over, and it might have gone better: the sand has run through. */
  over: inked(p('#c9b48a', 'M12 7h40v8H12zM12 49h40v8H12z') + p('#8f8aa6', 'M18 15h28L35 32L46 49H18L29 32z') + p('#e8c06a', 'M22 49L32 38L42 49z'), 8),
  done: inked(p('#a5e86a', 'M6 34L17 22L27 33L49 7L60 18L28 56z') + p('#5fae35', 'M27 33L49 7L60 18L28 56L20 47z'), 8),
  push: inked(at('rotate(-90 32 32)', p(FIRE, 'M4 24H34V10L60 32L34 54V40H4L12 32z') + p('#c4341c', 'M4 40L12 32H60L34 54V40z')), 6),
  grow: inked(p('#a5e86a', 'M32 5L56 30H42V44H22V30H8z') + p('#5fae35', 'M32 5L56 30H42V44H32z') + p('#a5e86a', 'M22 49H42V59H22z') + p('#5fae35', 'M32 49H42V59H32z'), 7),
  /** An iron-bound chest: what I store is still there tomorrow. */
  bank: inked(p('#a9713c', 'M6 28C6 14 14 9 22 9H42C50 9 58 14 58 28V30H6z') + p('#7c4f28', 'M42 9C50 9 58 14 58 28V30H46V20C46 14 45 11 42 9z') + p('#8f5f33', 'M6 32H58V56H6z') + p('#6b4326', 'M46 32H58V56H46z') + p('#aab6c4', 'M14 10H20V56H14zM44 10H50V56H44z'), 6) + inked(p(GOLD, 'M26 25H38V41H26z') + p(GOLD_D, 'M33 25H38V41H33z'), 4) + p(INK, 'M30 30H34V37H30z'),
  map: inked(p(WALL, 'M4 13L22 7V51L4 57z') + p('#d2b982', 'M22 7L42 13V57L22 51z') + p(WALL, 'M42 13L60 7V51L42 57z') + line('#a33a22', 4, 'M11 45L18 36L28 40L36 27L49 22') + line('#a33a22', 4, 'M46 17L53 26M53 17L46 26'), 6),
};
