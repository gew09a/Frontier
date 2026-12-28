import { DUNGEONS, groundOf, isWide, type DungeonId, type FloorPiece, type Pt } from '@frontier/shared';
import { pageWith, wideSheet } from './widePaper.ts';

/** The plan of a dungeon, drawn from the same pieces of floor one walks on. No room lies above another, so one sheet shows all storeys; what lies lower is drawn darker. */
export interface HallSheet { readonly w: number; readonly h: number; readonly image: string; to(x: number, z: number): { x: number; y: number }; /** Outline of a room, for the veil over what nobody has seen. */ outline(room: string): string; middle(room: string): { x: number; y: number }; /** Which of its pages; '' where there is only one. */ readonly page?: string; /** Square metres a room has, where that is known. */ size?(room: string): number; /** Drawn over everything nobody has seen. Left out: one path for each such room. */ veil?(seen: ReadonlySet<string>): string }

const sheets = new Map<string, HallSheet>();
/** Px per metre on the sheet itself. */
export const HALL_K = 5;
const TONES = ['#9fa79b', '#cdbd93', '#e6d6ab'] as const;
const p1 = (v: number): string => v.toFixed(1);

/** `room`: whichever page that is on, where there are several. */
export function hallSheet(id: DungeonId, room?: string): HallSheet {
  if (isWide(DUNGEONS[id])) return wideSheet(id, pageWith(id, room));
  let s = sheets.get(id);
  if (s) return s;
  const def = DUNGEONS[id], g = groundOf(id), { minX, minZ, maxX, maxZ } = g.bounds, w = (maxX - minX) * HALL_K, h = (maxZ - minZ) * HALL_K, to = (x: number, z: number) => ({ x: (x - minX) * HALL_K, y: (z - minZ) * HALL_K });
  const path = (shape: readonly Pt[]): string => `M${shape.map(([x, z]) => { const p = to(x, z); return `${p1(p.x)} ${p1(p.y)}`; }).join('L')}z`;
  const rooms = new Map(def.rooms.map((r) => [r.id, r]));
  const lowest = Math.min(...def.rooms.map((r) => r.storey));
  const fill = (f: FloorPiece): string => TONES[Math.min(TONES.length - 1, rooms.get(f.room)!.storey - lowest)]!;
  let out = `<rect width="100%" height="100%" fill="#2b211a"/>`;
  // The masonry around it, then the floors in the order they lie on each other.
  out += `<g stroke="#5b4a3a" stroke-width="9" stroke-linejoin="round" fill="none">${def.floors.map((f) => `<path d="${path(f.shape)}"/>`).join('')}</g>`;
  for (const f of def.floors) {
    out += `<path d="${path(f.shape)}" fill="${fill(f)}"${f.steps ? ' stroke="#00000030" stroke-width="2"' : ''}/>`;
    if (!f.ramp) continue;
    const a = to(...f.ramp.from), b = to(...f.ramp.to), n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 6)), dx = (b.x - a.x) / n, dy = (b.y - a.y) / n, l = Math.hypot(dx, dy) || 1, half = 11;
    for (let i = 1; i < n; i++) { const x = a.x + dx * i, y = a.y + dy * i; out += `<path d="M${p1(x - (dy / l) * half)} ${p1(y + (dx / l) * half)}L${p1(x + (dy / l) * half)} ${p1(y - (dx / l) * half)}" stroke="#4a3422" stroke-width="1.6"/>`; }
  }
  for (const q of def.pools) if (q.look !== 'film') for (const sh of q.shapes) out += `<path d="${path(sh)}" fill="#3f7f8c" opacity=".3"/>`;
  out += `<g stroke="#1b1322" stroke-width="3.4" stroke-linecap="round">${g.walls.map((v) => { const a = to(v.ax, v.az), b = to(v.bx, v.bz); return `<path d="M${p1(a.x)} ${p1(a.y)}L${p1(b.x)} ${p1(b.y)}"/>`; }).join('')}</g>`;
  out += `<g stroke="#4a3422" stroke-width="1.6" stroke-dasharray="4 3">${g.ledges.filter((l) => l.hiA - l.loA > 1.4).map((v) => { const a = to(v.ax, v.az), b = to(v.bx, v.bz); return `<path d="M${p1(a.x)} ${p1(a.y)}L${p1(b.x)} ${p1(b.y)}"/>`; }).join('')}</g>`;
  for (const q of def.props) if (q.kind.includes('pillar') || q.kind === 'column' || q.kind === 'arcade_pier' || q.kind === 'bell') { const a = to(q.x, q.z); out += `<circle cx="${p1(a.x)}" cy="${p1(a.y)}" r="${q.kind === 'bell' ? 11 : 3.4}" fill="#1b1322"/>`; }
  const image = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${out}</svg>`)}")`;
  const of = (room: string): readonly FloorPiece[] => def.floors.filter((f) => f.room === room);
  s = {
    w, h, image, to,
    outline: (room) => of(room).map((f) => path(f.shape)).join(''),
    middle: (room) => { const big = [...of(room)].sort((a, b) => area(b.shape) - area(a.shape))[0]!, x = big.shape.reduce((t, p) => t + p[0], 0) / big.shape.length, z = big.shape.reduce((t, p) => t + p[1], 0) / big.shape.length; return to(x, z); },
  };
  sheets.set(id, s);
  return s;
}
const area = (s: readonly Pt[]): number => Math.abs(s.reduce((t, [x, z], i) => { const [x2, z2] = s[(i + 1) % s.length]!; return t + x * z2 - x2 * z; }, 0)) / 2;
