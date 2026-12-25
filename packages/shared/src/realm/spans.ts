import { atan2, cos, hypot, sin } from '../exact.ts';
import { contHeight, contRoadDistance, waterAt } from '../continent/index.ts';
import { PLACE_SPAN } from '../continent/places.ts';
import type { Structure } from '../frontier/layout.ts';
import type { Spot } from './ground.ts';

/**
 * Where a cart track comes to water that is too deep to walk through, whoever keeps it has laid boards on piles. One walks on them and
 * keeps one's feet dry; what they look like is one of the ready-made ways over things (continent/places.ts), end to end.
 */
export interface Span extends Spot { yaw: number; long: number; /** Height of the boards at the near and the far end; `yaw` looks from the one to the other. */ from: number; to: number }
/** Deeper than this nobody drives a cart through it. */
export const TOO_DEEP = 0.35;
/** Longer than this nobody builds one. */
const LONGEST = 46, /** Boards above the water, metres, and how far they reach on to the bank. */ OVER = 0.45, BANK = 1.6, /** A bridge so near that one goes to it. */ BESIDE = 13, /** And so far from the middle of a road it is over, with what leads up to it. */ OFF_ROAD = 5, /** The end slopes down to the ground: metres out, and metres down per metre. */ RAMP = 2.2, FALL = 0.55;
const { long: PIECE, wide: WIDE } = PLACE_SPAN.long_pier;
const deep = (p: Spot): number => waterAt(p.x, p.z)?.depth ?? 0;
/** Dry; or beside a road that goes through the same brook, if feet get through here. Boards laid on across the road would be a wall to everybody on it. */
const ashore = (p: Spot): boolean => deep(p) < 0.05 || (deep(p) <= TOO_DEEP && contRoadDistance(p.x, p.z) < OFF_ROAD);

/** The same track with a bridge wherever it needs one; null where the water is too wide. `have`: bridges there are already. Nobody builds a second one a stone's throw beside the first, he goes over that. */
export function bridged(lane: readonly Spot[], have: readonly Span[] = []): { lane: Spot[]; spans: Span[] } | null {
  const out: Spot[] = [], spans: Span[] = [];
  for (let i = 0; i < lane.length; i++) {
    if (deep(lane[i]!) <= TOO_DEEP) { out.push(lane[i]!); continue; }
    let k = i; while (k < lane.length && !(ashore(lane[k]!) && (deep(lane[k]!) >= 0.05 || ashore(lane[Math.min(k + 1, lane.length - 1)]!)))) k++;
    while (out.length > 1 && !ashore(out.at(-1)!)) out.pop();
    const a = out.at(-1), b = lane[k]; if (!a || !b) return null;
    const l = hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l; if (l > LONGEST) return null;
    const there = have.find((s) => hypot(s.x - (a.x + b.x) / 2, s.z - (a.z + b.z) / 2) < BESIDE && Math.abs(sin(s.yaw) * ux + cos(s.yaw) * uz) > 0.7);
    if (there) { const way = sin(there.yaw) * ux + cos(there.yaw) * uz > 0 ? 1 : -1, half = there.long / 2 + RAMP * 0.6; for (let t = -half; t <= half + 0.01; t += half / 3) out.push({ x: r1(there.x + sin(there.yaw) * t * way), z: r1(there.z + cos(there.yaw) * t * way) }); i = k - 1; continue; }
    let level = -Infinity; for (let t = 0; t <= l; t += 1) { const w = waterAt(a.x + ux * t, a.z + uz * t); if (w) level = Math.max(level, w.level); }
    const long = l + 2 * BANK, end = (s: number): number => Math.max(level + OVER, contHeight(a.x + ux * s, a.z + uz * s) + 0.06);
    spans.push({ x: r1((a.x + b.x) / 2), z: r1((a.z + b.z) / 2), yaw: Math.round(atan2(ux, uz) * 1000) / 1000, long: r1(long), from: r1(end(-BANK), 100), to: r1(end(l + BANK), 100) });
    for (let t = 4; t < l; t += 4) out.push({ x: r1(a.x + ux * t), z: r1(a.z + uz * t) });
    i = k - 1;
  }
  return { lane: out, spans };
}
const r1 = (v: number, k = 10): number => Math.round(v * k) / k;

/** Height of the boards here, or of what leads up to them; minus infinity beside them. */
export function boardsAt(spans: readonly Span[], x: number, z: number): number {
  let y = -Infinity;
  for (const s of spans) {
    const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) > 32 || Math.abs(dz) > 32) continue;
    const c = cos(s.yaw), n = sin(s.yaw), across = dx * c - dz * n, along = dx * n + dz * c, half = s.long / 2, over = Math.abs(along) - half;
    if (Math.abs(across) > WIDE / 2 || over > RAMP) continue;
    const t = Math.max(0, Math.min(1, (along + half) / s.long)); y = Math.max(y, s.from + (s.to - s.from) * t - Math.max(0, over) * FALL);
  }
  return y;
}
/** What of it is drawn: whole pieces from end to end, pushed together a little so that they fit. */
export function piecesOfSpan(s: Span): (Structure & { y: number; tilt: number })[] {
  const n = Math.max(1, Math.ceil(s.long / PIECE - 0.12)), step = n === 1 ? 0 : (s.long - PIECE) / (n - 1), tilt = (s.to - s.from) / s.long;
  return Array.from({ length: n }, (_, i) => { const a = n === 1 ? 0 : -s.long / 2 + PIECE / 2 + i * step; return { kind: 'long_pier' as const, x: s.x + sin(s.yaw) * a, z: s.z + cos(s.yaw) * a, yaw: s.yaw, s: 1, seed: i * 7 + Math.abs(Math.round(s.x)), y: (s.from + s.to) / 2 + tilt * a, tilt }; });
}
