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

const STILTS = '<path fill="none" d="M-2.500 0V2M0 0V2M2.500 0V2"/>';
const HOST: Paint = { wall: '#b5afa4', shade: '#7f7a73', roof: '#5a5550', dark: '#3a3634' };
/** What is left when a roof has gone: two walls, one of them high. */
const burnt = (w: number): string => `<path fill="#7d6a58" d="M${n(-w / 2)} 0V${n(-w * 0.7)}L${n(-w * 0.2)} ${n(-w * 0.4)}L0 ${n(-w * 0.5)}L${n(w * 0.2)} ${n(-w * 0.2)}L${n(w / 2)} ${n(-w * 0.35)}V0z"/><path fill="#2b2028" stroke="none" d="M${n(-w * 0.12)} 0V${n(-w * 0.24)}H${n(w * 0.08)}V0z"/>`;

const FRONT: Partial<Record<StructureKind, () => string>> = {
  cottage: () => house(7, THATCHED), townhouse: () => house(6, TILED, 0.95), lodge: () => house(9, THATCHED), barn: () => house(11, THATCHED, 0.6), storehouse: () => house(8, THATCHED, 0.55), store: () => house(9, TILED), smithy: () => house(8, STONE), armory: () => house(8, STONE),
  inn: () => house(13, TILED, 0.62), guildhall: () => house(12, TILED, 0.8) + tower(3, 11, TILED), chapel: () => house(8, STONE, 0.8) + `<g transform="translate(-3 0)">${tower(3, 11, STONE)}</g>`, mage_tower: () => tower(6, 14, STONE),
  windmill: () => tower(5, 10, THATCHED) + '<path fill="none" stroke-width="1.300" d="M-6 -17L6 -7M6 -17L-6 -7"/>', watchtower: () => tower(3, 8, THATCHED), round_tower: () => tower(5, 11, STONE), castle_tower: () => tower(6, 13, STONE, false), broken_tower: () => '<path fill="#8a8078" d="M-5 0V-13L-2 -10L0 -15L2 -9L5 -11V0z"/>',
  tent: () => tent(6, '#b7a37c', '#87745a'), bandit_tent: () => tent(6.500, '#8a3b34', '#5c2428'), crypt: () => house(6, STONE, 0.6), mine_entrance: () => '<path fill="#2b2028" d="M-3 0V-4C-3 -7 3 -7 3 -4V0z"/>', burrow_hut: () => '<path fill="#9a7a4e" d="M-3 0C-3 -5 3 -5 3 0z"/>',
  fountain: () => '<circle r="3.200" fill="#8c8478"/><circle r="1.900" fill="#6f98a0"/>', waystone: () => '<path fill="#7f8f98" d="M-1.600 0L-1 -5.500L1 -6.500L1.800 0z"/>', ruin_house: () => '<path fill="#857a6d" d="M-4 0V-5L-2 -4L-1 -6L1 -2L3 -5L4 0z"/>', stone_gate: () => tower(4, 8, STONE, false),
  longhouse: () => house(11, THATCHED, 0.45), stables: () => house(9, THATCHED, 0.45), warehouse: () => house(10, THATCHED, 0.6), harbour_house: () => house(10, TILED, 0.7), stilt_house: () => house(7, THATCHED, 0.55) + STILTS, stilt_hut: () => house(5, THATCHED, 0.55) + STILTS, watch_house: () => house(8, STONE, 0.7), tree_house: () => house(6, THATCHED), keep: () => tower(9, 12, STONE, false) + tower(4, 17, STONE),
  burnt_house: () => burnt(7), burnt_barn: () => burnt(10), abbey_tower: () => tower(5, 11, STONE, false), tomb_gate: () => house(6, STONE, 0.7), host_hall: () => house(11, HOST, 0.6), host_pavilion: () => tent(9, '#c9c2b4', '#6b6660'), host_tent: () => tent(6.5, '#a39c90', '#5a5550'), host_tower: () => tower(3.2, 9, HOST, false) + '<path fill="#b23a2c" stroke="none" d="M.6 -13V-9H4.500z"/>', host_beacon: () => tower(3, 6, HOST, false) + '<path fill="#e08a3a" stroke="none" d="M-1.500 -6L0 -10L1.500 -6z"/>', castle_gate: () => tower(8, 9, STONE, false), jetty: () => '',
  stair_tower: () => tower(5, 9, STONE, false) + '<path fill="none" stroke-width="1.100" d="M-3.400 0L3.400 -4.500L-2.500 -9"/><circle cy="-10.500" r="1.300" fill="#e0973c"/>', burnt_frame: () => burnt(6), chimney_stack: () => '<path fill="#5b534a" d="M-1.500 0V-2.500L-.8 -3.400V-7H.8V-3.400L1.500 -2.500V0z"/>', silk_tree: () => '<path fill="#5f5662" d="M-1 0L-.5 -13H.5L1 0z"/><path fill="#d6d8df" d="M0 -15C4 -12 4 -8 0 -6C-4 -8 -4 -12 0 -15z"/><path fill="none" stroke="#d6d8df" stroke-width=".6" d="M-2.500 -8L-6 0M2.500 -8L6 0"/>',
  oak_stair: () => '<path fill="#6b4c30" d="M-1.600 0L-1 -6H1L1.600 0z"/><path fill="#5f7f3f" d="M0 -15C5 -15 8 -11 6.500 -8C5 -4.500 -5 -4.500 -6.500 -8C-8 -11 -5 -15 0 -15z"/><path fill="none" stroke="#c9a14c" stroke-width=".9" d="M-2.400 -1L2.200 -3L-1.800 -5"/>', tree_ring: () => '<path fill="#6b4c30" d="M-.7 0V-3H.7V0z"/><circle cy="-5.200" r="3.200" fill="#7d9a4a"/>',
  throne_ruin: () => '<path fill="#5f5662" d="M-3 0V-7L-1 -5L0 -9L1 -5L3 -7V0z"/>', clamp: () => '<path fill="#5a4936" d="M-3.500 0C-3.200 -3.600 -1.200 -4.600 0 -4.600S3.200 -3.600 3.500 0z"/><path fill="none" stroke="#6b625c" stroke-width=".9" d="M0 -5C-1.500 -7 1.500 -8 0 -10"/>', sod_hut: () => tent(5, '#6d6a40', '#4a4630'), hull_house: () => '<path fill="#5a4936" d="M-4 0V-2C-4 -5 4 -5 4 -2V0z"/><path fill="#2b2028" d="M-1 0V-2H1V0z"/>',
  mother_hive: () => '<path fill="#c9a14c" d="M-2.600 0C-3 -5 -1.500 -7 0 -7S3 -5 2.600 0z"/><path fill="none" stroke-width=".7" d="M-2.700 -2H2.700M-2.500 -4H2.500"/><path fill="#7c592c" d="M-4 -6.500L0 -9.500L4 -6.500z"/>', pay_wagon: () => '<path fill="#6b4c30" d="M-4 -1V-4.500H4V-1z"/><path fill="#8b2f2a" d="M-4.500 -4.500H4.500L4 -6H-4z"/><circle cx="-2.500" r="1.200" fill="#4a3226"/><circle cx="2.500" r="1.200" fill="#4a3226"/>',
  sash_mast: () => '<path fill="none" stroke-width="1.100" d="M0 0V-12M-3.500 -9H3.500"/><path fill="none" stroke="#a3302a" stroke-width="1.100" d="M-3 -9V-5.500M-1.200 -9V-4M1.300 -9V-5M3 -9V-6"/>', barrow_door: () => '<path fill="#857a6d" d="M-4 0L-3.600 -6H-2L-1.800 0zM1.800 0L2 -6H3.600L4 0zM-5 -6L-4 -7.500H4L5 -6z"/>', lake_gate: () => '<path fill="#6b4a35" d="M-4.500 0C-4.500 -5 -3.800 -7 -3.200 -8C-2.600 -7 -2 -5 -2 0z"/><path fill="#3f5f6b" d="M2 0C2 -5 2.600 -7 3.200 -8C3.800 -7 4.500 -5 4.500 0z"/>',
  ferry_post: () => '<path fill="none" stroke-width="1.200" d="M-2 0V-7M2 0V-7M-3 -7H3"/><circle cy="-4" r="1.500" fill="none"/>', tithe_scale: () => '<path fill="none" stroke-width="1" d="M0 0V-9M-5 -8L5 -10M-5 -8V-5M5 -10V-6"/><path fill="#7c5b38" d="M-6.500 -5H-3.500L-4.200 -4H-5.800zM3.500 -6H6.500L5.800 -5H4.200z"/>', spring_head: () => '<path fill="#8c8478" d="M-3.500 0C-4 -4 -2 -5.500 0 -5.500S4 -4 3.500 0z"/><path fill="#8fb2b8" d="M-1 0L-.6 -4H.6L1 0z"/>',
  web_veil: () => '', web_gate: () => '<path fill="none" stroke="#5d5662" stroke-width=".9" d="M-4 0V-8M4 0V-8M-4 -7L4 -2M4 -7L-4 -2M0 -8V-3"/>', web_wall: () => '', rowboat: () => '<path fill="#7c5b38" d="M-3 -1H3L2 1H-2z"/>',
};
/** Walls run along their own line, seen from above. Garden fences and single graves are left out: at this size they are dirt on the paper. */
const LINES: Partial<Record<StructureKind, readonly [width: number, colour: string]>> = { fold_wall: [1.500, '#8f887a'], queue_rail: [0.900, '#7c5b38'], boardwalk: [2.200, '#8a6a42'], palisade: [2, '#7c5b38'], castle_wall: [3.200, '#7a7067'], ruin_wall: [1.600, '#857a6d'], barricade: [1.400, '#7c5b38'], dock: [2.600, '#8a6a42'], jetty: [2.200, '#8a6a42'], hedge: [1.800, '#5d6b3c'], stone_wall: [1.800, '#857a6d'], abbey_wall: [2.400, '#7a7067'], host_palisade: [2.200, '#4f4a48'], spike_wall: [1.600, '#6a4a34'], thorn_wall: [1.600, '#5a3a44'] };

const FIELD = (): string => '<path fill="#b59a55" stroke="#4a3226" stroke-width=".6" d="M-7 -5H7V5H-7z"/><path fill="none" stroke="#7d6232" stroke-width=".9" d="M-6 -3H6M-6 -.8H6M-6 1.400H6M-6 3.600H6"/>';

interface Run { kind: StructureKind; a: P; b: P; yaw: number }
/** Pieces laid end to end are one line on paper. */
function runs(list: readonly Structure[], to: (x: number, z: number) => P, k: number): Run[] {
  const out: Run[] = [];
  for (const s of list) {
    if (!LINES[s.kind]) continue;
    const foot = FOOTPRINTS[s.kind], p = to(s.x, s.z), half = (foot.k === 'box' ? foot.hx : 4.500) * s.s * k, dx = Math.cos(s.yaw) * half, dy = -Math.sin(s.yaw) * half, a = { x: p.x - dx, y: p.y - dy }, b = { x: p.x + dx, y: p.y + dy }, last = out.at(-1);
    if (last && last.kind === s.kind && Math.abs(last.yaw - s.yaw) < 0.06 && Math.hypot(last.b.x - a.x, last.b.y - a.y) < 1) last.b = b; else out.push({ kind: s.kind, a, b, yaw: s.yaw });
  }
  return out;
}

/** `to`: metres to sheet. `k`: units per metre there. `big`: how much larger than life, so a cottage is more than a dot. A picture of its own: what is drawn often is drawn once and used. */
export function drawBuildings(list: readonly Structure[], to: (x: number, z: number) => P, k = 1, big = 1.25): string {
  let fields = '', fronts = '';
  const ink = new Map<number, string>(), paint = new Map<string, string>(), used = new Map<StructureKind, string>();
  for (const { kind, a, b } of runs(list, to, k)) {
    const [width, colour] = LINES[kind]!, d = `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`, stroke = `stroke="${colour}" stroke-width="${n(width * k)}"`, under = (width + 1.6) * k;
    ink.set(under, (ink.get(under) ?? '') + d);
    paint.set(stroke, (paint.get(stroke) ?? '') + d);
  }
  for (const s of [...list].sort((a, b) => a.z - b.z)) {
    const p = to(s.x, s.z), field = s.kind === 'field', draw = field ? FIELD : LINES[s.kind] ? undefined : FRONT[s.kind];
    if (!draw) continue;
    if (!used.has(s.kind)) used.set(s.kind, draw());
    if (field) fields += `<use href="#b-field" transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n((-s.yaw * 180) / Math.PI)}) scale(${n(k * s.s)})"/>`;
    else fronts += `<use href="#b-${s.kind}" transform="translate(${n(p.x)} ${n(p.y + 1.500 * k)}) scale(${n(k * big)})"/>`;
  }
  const defs = [...used].map(([kind, d]) => `<g id="b-${kind}">${d}</g>`).join('');
  return `<defs>${defs}</defs>${fields}<g fill="none" stroke="#2a1a14" stroke-linecap="round">${[...ink].map(([w, d]) => `<path stroke-width="${n(w)}" d="${d}"/>`).join('')}</g><g fill="none" stroke-linecap="butt">${[...paint].map(([a, d]) => `<path ${a} d="${d}"/>`).join('')}</g><g stroke="#2a1a14" stroke-width=".8" stroke-linejoin="round">${fronts}</g>`;
}
