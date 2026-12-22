import { NODE_IDS, type NodeId, type WireNode, type WireSiege } from '@frontier/shared';
import { isCutOff, isRunning } from '../logic/siege.ts';
import { emblemOf, isHeld, pushers, sideOf, type Nodes, type Side } from '../logic/world.ts';
import { borders, chain, ground, marchPath, poly, pushArrow, roadBetween, teeth } from './geometry.ts';

/** Drawn size of a node in map units: growing up shows from across the room. */
const SIZE: Readonly<Record<string, number>> = { wild: 32, tier0: 34, tier1: 42, tier2: 50, tier3: 59, tier4: 70, ruin: 42, hold1: 46, hold2: 55, hold3: 68 };
export const sizeOf = (n: WireNode): number => SIZE[emblemOf(n)] ?? 40;

const TINT: Readonly<Record<Side, string>> = { ours: '#1f8f8a', theirs: '#c4241c', open: '#8a7a5c' };
const EMBER = '#ff6a24', INK = '#1b1322';
const grounds = Object.fromEntries(NODE_IDS.map((id) => [id, ground(id)])) as Record<NodeId, string>;

/** The state of the war, drawn over the paper: who holds what, where the line runs, who pushes, who is chained. */
export function mapOverlay(nodes: Nodes, sieges: readonly WireSiege[] = []): string {
  let march = '', land = '', inner = '', front = '', arrows = '', chains = '';
  for (const id of NODE_IDS) {
    const n = nodes.get(id);
    if (!n) continue;
    const side = sideOf(n), tint = TINT[side];
    // Old political maps: a pale wash with a strong band inside the border.
    land += `<clipPath id="g-${id}"><path d="${grounds[id]}"/></clipPath><path fill="${tint}" opacity="${side === 'open' ? 0.04 : side === 'ours' ? 0.1 : 0.19}" d="${grounds[id]}"/><path clip-path="url(#g-${id})" fill="none" stroke="${tint}" stroke-width="${side === 'open' ? 7 : 14}" opacity="${side === 'open' ? 0.3 : 0.55}" d="${grounds[id]}"/>`;
    for (const b of borders[id]) {
      const o = b.with ? nodes.get(b.with) : undefined;
      if (!o) continue;
      if (side === 'theirs' && sideOf(o) !== 'theirs') {
        const line = poly(b.points), t = teeth(b);
        front += `<path fill="none" stroke="${INK}" stroke-width="6.500" d="${line}"/><path fill="${EMBER}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" d="${t}"/><path fill="none" stroke="${EMBER}" stroke-width="3" d="${line}"/>`;
      } else if (id < o.id && !(sideOf(o) === 'theirs' && side !== 'theirs')) inner += poly(b.points);
    }
    for (const from of pushers(nodes, id)) {
      // The army on the march says it louder.
      if (sieges.some((s) => s.node === id && s.from === from && isRunning(s))) continue;
      const road = roadBetween(from, id);
      if (road) arrows += `<path fill="${n.pressure >= 50 ? '#ff4a22' : '#e58a4a'}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" d="${pushArrow(road, n.pressure / 100)}"/>`;
    }
    if (isHeld(n)) {
      const by = nodes.get(n.capBy!)!;
      const c = chain(by.id, id, sizeOf(by) / 2 + 2, sizeOf(n) / 2 + 4);
      chains += `<path fill="none" stroke="${INK}" stroke-width="6.500" stroke-linecap="round" d="${c.d}"/><path fill="none" stroke="#ffd27a" stroke-width="3.400" stroke-linecap="round" stroke-dasharray="6 5.500" d="${c.d}"/>`
        + `<g transform="translate(${c.lock.x.toFixed(1)} ${c.lock.y.toFixed(1)})" stroke="${INK}" stroke-linejoin="round"><path fill="none" stroke-width="6" d="M-4 -2V-6a4 4 0 0 1 8 0V-2"/><path fill="none" stroke="#e8d7ac" stroke-width="2.600" d="M-4 -2V-6a4 4 0 0 1 8 0V-2"/><path fill="#d79f45" stroke-width="2" d="M-7 -2H7V8H-7z"/></g>`;
    }
  }
  for (const s of sieges) {
    const a = nodes.get(s.from), b = nodes.get(s.node);
    if (!a || !b || !isRunning(s)) continue;
    const way = marchPath(s.from, s.node);
    let len = 0;
    for (let i = 1; i < way.length; i++) len += Math.hypot(way[i]!.x - way[i - 1]!.x, way[i]!.y - way[i - 1]!.y);
    const body = pushArrow(way, 0.9, { from: Math.min(0.3, (sizeOf(a) / 2 + 2) / len), to: Math.max(0.6, 1 - (sizeOf(b) / 2 + 13) / len) });
    const colour = isCutOff(s, nodes) ? ['#9b8078', '#d9c7b0'] : ['#e02a1c', '#ffb45e'];
    march += `<path fill="${colour[0]}" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round" d="${body}"/><clipPath id="m-${s.id.replace(/\W/g, '')}"><path d="${body}"/></clipPath>`
      + `<path class="march" clip-path="url(#m-${s.id.replace(/\W/g, '')})" fill="none" stroke="${colour[1]}" stroke-width="5" stroke-dasharray="4 11" d="${poly(way)}"/>`;
  }
  return `${land}<path fill="none" stroke="#5c3b26" stroke-width="1.300" stroke-dasharray="5 4" opacity=".6" d="${inner}"/>${front}${chains}${arrows}${march}`;
}
