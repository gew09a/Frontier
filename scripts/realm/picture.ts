import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

/** A plain picture in memory: dots, lines, words, and a PNG at the end. No browser, no libraries. */
export type Rgb = readonly [number, number, number];
/** Three by five dots a letter, as five octal digits from top to bottom. */
const FONT: Readonly<Record<string, string>> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '-': '00700', '.': '00002', "'": '22000', '#': '57575', ':': '02020', '/': '11244', '_': '00007',
};
export interface Picture { w: number; h: number; dot(x: number, y: number, c: Rgb, k?: number): void; disc(x: number, y: number, r: number, c: Rgb): void; line(x0: number, y0: number, x1: number, y1: number, c: Rgb, r?: number): void; words(text: string, x: number, y: number, c: Rgb, size?: number): void; save(file: string): void }
export function createPicture(w: number, h: number): Picture {
  const px = new Uint8Array(w * h * 3);
  const p: Picture = {
    w, h,
    dot(x, y, c, k = 1) { const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= w || Y >= h) return; const i = (Y * w + X) * 3; for (let j = 0; j < 3; j++) px[i + j] = Math.max(0, Math.min(255, px[i + j]! * (1 - k) + c[j]! * k)); },
    disc(x, y, r, c) { for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (dx * dx + dy * dy <= r * r + 0.3) p.dot(x + dx, y + dy, c); },
    line(x0, y0, x1, y1, c, r = 0) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (r > 0) p.disc(x, y, r, c); else p.dot(x, y, c); } },
    words(text, x, y, c, size = 2) {
      const all = [...text.toUpperCase()], x0 = Math.round(x - (all.length * 4 * size) / 2);
      for (const [shade, off] of [[[20, 18, 16] as Rgb, 1], [c, 0]] as const) all.forEach((ch, i) => { const f = FONT[ch]; if (f) for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if ((Number(f[r]) >> (2 - q)) & 1) for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) p.dot(x0 + (i * 4 + q) * size + a + off, y + r * size + b + off, shade); });
    },
    save(file) {
      const raw = Buffer.alloc((w * 3 + 1) * h);
      for (let y = 0; y < h; y++) raw.set(px.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
      const chunk = (type: string, data: Buffer): Buffer => { const t = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); t.copy(out, 4); out.writeUInt32BE(crc32(t), 8 + data.length); return out; };
      const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
      writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
    },
  };
  return p;
}
