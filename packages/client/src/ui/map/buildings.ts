import { FOOTPRINTS, type Structure, type StructureKind } from '@frontier/shared';
import type { P } from './geometry.ts';

/** Buildings as a cartographer draws them: walls from above, everything with a roof from the front. */
const n = (v: number): string => (Math.round(v * 10) / 10).toString();
interface Paint { wall: string; shade: string; roof: string; dark: string }
const TILED: Paint = { wall: '#cdb98f', shade: '#a08a64', roof: '#4f7470', dark: '#34504f' }, THATCHED: Paint = { wall: '#c7b184', shade: '#9a8259', roof: '#a87f42', dark: '#7c592c' }, STONE: Paint = { wall: '#a59b8b', shade: '#7a7067', roof: '#5f5a63', dark: '#443f4b' };

const house = (w: number, k: Paint, tall = 0.5): string => {
  const h = w * tall, r = w * 0.46, x = -w / 2;
  return `<path fill="${k.wall}" d="M${n(x)} ${n(-h)}H${n(x + w * 0.58)}V0H${n(x)}z"/><path fill="${k.shade}" d="M${n(x + w * 0.58)} ${n(-h)}H${n(x + w)}V0H${n(x + w * 0.58)}z"/><path fill="${k.roof}" d="M${n(x - w * 0.08)} ${n(-h)}L${n(x + w * 0.4)} ${n(-h - r)}L${n(x + w * 0.62)} ${n(-h)}z"/><path fill="${k.dark}" d="M${n(x + w * 0.4)} ${n(-h - r)}L${n(x + w * 0.96)} ${n(-h - r * 0.86)}L${n(x + w * 1.08)} ${n(-h)}H${n(x + w * 0.62)}z"/>`;
};
const tower = (w: number, h: number, k: Paint, point = true): string =>
  `<path fill="${k.wall}" d="M${n(-w / 2)} ${n(-h)}H${n(w * 0.1)}V0H${n(-w / 2)}z"/><path fill="${k.shade}" d="M${n(w * 0.1)} ${n(-h)}H${n(w / 2)}V0H${n(w * 0.1)}z"/>` + (point ? `<path fill="${k.roof}" d="M${n(-w * 0.66)} ${n(-h)}L0 ${n(-h - w * 1.1)}L${n(w * 0.66)} ${n(-h)}z"/>` : '');
const tent = (w: number, a: string, b: string): string => `<path fill="${a}" d="M${n(-w / 2)} 0L0 ${n(-w * 0.8)}L${n(w * 0.15)} 0z"/><path fill="${b}" d="M0 ${n(-w * 0.8)}L${n(w / 2)} 0H${n(w * 0.15)}z"/>`;

const FRONT: Partial<Record<StructureKind, () => string>> = {
  cottage: () => house(7, THATCHED), townhouse: () => house(6, TILED, 0.95), lodge: () => house(9, THATCHED), barn: () => house(11, THATCHED, 0.6), storehouse: () => house(8, THATCHED, 0.55), store: () => house(9, TILED), smithy: () => house(8, STONE), armory: () => house(8, STONE),
  inn: () => house(13, TILED, 0.62), guildhall: () => house(12, TILED, 0.8) + tower(3, 11, TILED), chapel: () => house(8, STONE, 0.8) + `<g transform="translate(-3 0)">${tower(3, 11, STONE)}</g>`, mage_tower: () => tower(6, 14, STONE),
  windmill: () => tower(5, 10, THATCHED) + '<path fill="none" stroke-width="1.300" d="M-6 -17L6 -7M6 -17L-6 -7"/>', watchtower: () => tower(3, 8, THATCHED), round_tower: () => tower(5, 11, STONE), castle_tower: () => tower(6, 13, STONE, false), broken_tower: () => '<path fill="#8a8078" d="M-5 0V-13L-2 -10L0 -15L2 -9L5 -11V0z"/>',
  tent: () => tent(6, '#b7a37c', '#87745a'), bandit_tent: () => tent(6.500, '#8a3b34', '#5c2428'), crypt: () => house(6, STONE, 0.6), mine_entrance: () => '<path fill="#2b2028" d="M-3 0V-4C-3 -7 3 -7 3 -4V0z"/>', burrow_hut: () => '<path fill="#9a7a4e" d="M-3 0C-3 -5 3 -5 3 0z"/>',
  fountain: () => '<circle r="3.200" fill="#8c8478"/><circle r="1.900" fill="#6f98a0"/>', waystone: () => '<path fill="#7f8f98" d="M-1.600 0L-1 -5.500L1 -6.500L1.800 0z"/>', gravestone: () => '<path fill="#8f887c" d="M-1.100 0V-2.400A1.100 1.100 0 0 1 1.100 -2.400V0z"/>', ruin_house: () => '<path fill="#857a6d" d="M-4 0V-5L-2 -4L-1 -6L1 -2L3 -5L4 0z"/>', stone_gate: () => tower(4, 8, STONE, false),
  throne_ruin: () => '<path fill="#5f5662" d="M-3 0V-7L-1 -5L0 -9L1 -5L3 -7V0z"/>', web_wall: () => '', rowboat: () => '<path fill="#7c5b38" d="M-3 -1H3L2 1H-2z"/>',
};
/** Walls run along their own line, seen from above. */
const LINES: Partial<Record<StructureKind, readonly [width: number, colour: string]>> = { palisade: [2, '#7c5b38'], castle_wall: [3.200, '#7a7067'], iron_fence: [0.800, '#5a525c'], fence: [0.800, '#7c5b38'], ruin_wall: [1.600, '#857a6d'], barricade: [1.400, '#7c5b38'], dock: [2.600, '#8a6a42'] };

/** `to`: metres to sheet. `k`: units per metre there. `big`: how much larger than life, so a cottage is more than a dot. */
export function drawBuildings(list: readonly Structure[], to: (x: number, z: number) => P, k = 1, big = 1.25): string {
  let walls = '', wallsInk = '', fields = '', fronts = '';
  for (const s of [...list].sort((a, b) => a.z - b.z)) {
    const p = to(s.x, s.z), line = LINES[s.kind], foot = FOOTPRINTS[s.kind];
    if (s.kind === 'field') { fields += `<g transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n((-s.yaw * 180) / Math.PI)}) scale(${n(k * s.s)})"><path fill="#b59a55" stroke="#4a3226" stroke-width=".6" d="M-7 -5H7V5H-7z"/><path fill="none" stroke="#7d6232" stroke-width=".9" d="M-6 -3H6M-6 -.8H6M-6 1.400H6M-6 3.600H6"/></g>`; continue; }
    if (line) {
      const half = (foot.k === 'box' ? foot.hx : 4.500) * s.s * k, dx = Math.cos(s.yaw) * half, dy = -Math.sin(s.yaw) * half, d = `M${n(p.x - dx)} ${n(p.y - dy)}L${n(p.x + dx)} ${n(p.y + dy)}`;
      wallsInk += `<path stroke-width="${n((line[0] + 1.600) * k)}" d="${d}"/>`;
      walls += `<path stroke="${line[1]}" stroke-width="${n(line[0] * k)}" d="${d}"/>`;
      continue;
    }
    const draw = FRONT[s.kind];
    if (draw) fronts += `<g transform="translate(${n(p.x)} ${n(p.y + 1.500 * k)}) scale(${n(k * big)})">${draw()}</g>`;
  }
  return `${fields}<g fill="none" stroke="#2a1a14" stroke-linecap="round">${wallsInk}</g><g fill="none" stroke-linecap="butt">${walls}</g><g stroke="#2a1a14" stroke-width=".8" stroke-linejoin="round">${fronts}</g>`;
}
