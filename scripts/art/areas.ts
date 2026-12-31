/** The points of a .png, four bytes each. Only what a mask is saved as: eight bits, grey or in colours, in one go from top to bottom. `inflate`: zlib's. */
export type Inflate = (b: Uint8Array) => Uint8Array;
export function readPng(b: Uint8Array, inflate: Inflate): { wide: number; high: number; rgba: Uint8Array } {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (b.length < 33 || v.getUint32(12) !== 0x49484452) throw new Error('not a .png');
  const wide = v.getUint32(16), high = v.getUint32(20), each = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Readonly<Record<number, number>>)[b[25]!]; if (b[24] !== 8 || !each || b[28] !== 0) throw new Error('a mask has to be a plain .png of eight bits');
  const parts: Uint8Array[] = []; for (let o = 8; o + 8 <= b.length;) { const n = v.getUint32(o); if (v.getUint32(o + 4) === 0x49444154) parts.push(b.subarray(o + 8, o + 8 + n)); o += n + 12; }
  const joined = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let to = 0; for (const p of parts) { joined.set(p, to); to += p.length; }
  const raw = inflate(joined), row = wide * each, px = new Uint8Array(row * high), rgba = new Uint8Array(wide * high * 4); if (raw.length < (row + 1) * high) throw new Error('a .png that ends too early');
  for (let y = 0; y < high; y++) {
    const how = raw[y * (row + 1)]!;
    for (let x = 0; x < row; x++) {
      const at = y * row + x, l = x >= each ? px[at - each]! : 0, u = y > 0 ? px[at - row]! : 0, c = y > 0 && x >= each ? px[at - row - each]! : 0, p = l + u - c, dl = Math.abs(p - l), du = Math.abs(p - u), dc = Math.abs(p - c);
      px[at] = raw[y * (row + 1) + 1 + x]! + (how === 1 ? l : how === 2 ? u : how === 3 ? (l + u) >> 1 : how === 4 ? (dl <= du && dl <= dc ? l : du <= dc ? u : c) : 0);
    }
  }
  for (let i = 0; i < wide * high; i++) for (let k = 0; k < 4; k++) rgba[i * 4 + k] = each > 2 ? (k < each ? px[i * each + k]! : 255) : k < 3 ? px[i * each]! : each === 2 ? px[i * each + 1]! : 255;
  return { wide, high, rgba };
}

/**
 * What a set of things is made of: hide, cloth, bone, wood, four colours on one sheet, and iron and stone that keep their own. The shader has room for less. But every triangle of
 * such a set lies in one area of the mask, so a corner can say which colour it is, and of the mask it is enough to know where there is one. Null: the mask runs from one into the
 * other, as moss does on a rock, and is needed as it is.
 */
export type AreaAt = (u: number, v: number) => number;
export function areasOf(png: Uint8Array, inflate: Inflate): AreaAt | null {
  const { wide, high, rgba } = readPng(png, inflate), area = new Uint8Array(wide * high);
  for (let i = 0; i < area.length; i++) { let n = 0; for (let k = 0; k < 4; k++) { const v = rgba[i * 4 + k]!; if (v > 24 && v < 231) return null; if (v >= 231) { n++; area[i] = k + 1; } } if (n > 1) return null; }
  const on = (t: number, n: number): number => { const f = t - Math.floor(t); return Math.min(n - 1, Math.floor(f * n)); };
  return (u, v) => area[on(v, high) * wide + on(u, wide)]!;
}
