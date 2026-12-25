import { cellGround, contHeight, CELL_M } from '../continent/index.ts';
import { BOOKS } from './books.ts';
import { forgetTowns, townOf } from './builtTown.ts';
import { planOf } from './plan.ts';

/**
 * A fingerprint of everything that server and browser work out each for itself, down to the last digit: the towns, the lie of the land and what grows
 * on it. If the two do not agree, somebody bumps into something he does not see. Asked by scripts/realm/print.ts and by the page `?mode=print`.
 */
export function printed(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16);
}
const told = (_: string, v: unknown): unknown => (v instanceof Map ? [...v] : v);
export function printOfTowns(): Record<string, string> {
  const out: Record<string, string> = {}; forgetTowns();
  for (const b of BOOKS) for (const [id, p] of planOf(b.id)!.places) { const t = p.hub && townOf(p.hub); if (t) out[id] = printed(JSON.stringify(t, told)); }
  return out;
}
/** Forty strips across the continent, and all that grows in as many cells. */
export function printOfLand(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let k = 0; k < 40; k++) { const z = -4900 + k * 251.3, h: number[] = []; for (let x = -4900; x < 4900; x += 23.7) h.push(contHeight(x, z)); out[`heights ${k}`] = printed(JSON.stringify(h)); }
  for (let k = 0; k < 40; k++) { const cx = Math.floor((-4200 + ((k * 1733) % 8400)) / CELL_M), cz = Math.floor((-4200 + ((k * 2911) % 8400)) / CELL_M); out[`cell ${cx},${cz}`] = printed(JSON.stringify(cellGround(cx, cz), told)); }
  return out;
}
