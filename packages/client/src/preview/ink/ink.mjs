// Contact sheets of characters without a browser; see sheet.ts for how a row is written.
//   node src/preview/ink/ink.mjs out.png 260x260 "ogre: ready, ready/90, *ready, attack@0.2" "line: warrior, ogre"
import { deflateSync } from 'node:zlib';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const [out, size, ...rows] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const dir = mkdtempSync(join(tmpdir(), 'ink-')), file = join(dir, 'sheet.mjs');
await build({ entryPoints: [join(dirname(fileURLToPath(import.meta.url)), 'sheet.ts')], bundle: true, platform: 'node', format: 'esm', outfile: file, loader: { '.webp': 'empty' }, logLevel: 'error' });
globalThis.location = { search: process.env.Q ?? '' };
if (process.env.CARDS) globalThis.__cards = readFileSync(process.env.CARDS);
const { sheet } = await import(pathToFileURL(file).href);
const t0 = performance.now(), pic = sheet(rows, w, h);
rmSync(dir, { recursive: true });

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
const head = Buffer.alloc(13); head.writeUInt32BE(pic.w, 0); head.writeUInt32BE(pic.h, 4); head[8] = 8; head[9] = 2;
const raw = Buffer.alloc((pic.w * 3 + 1) * pic.h);
for (let y = 0; y < pic.h; y++) Buffer.from(pic.rgb.buffer, y * pic.w * 3, pic.w * 3).copy(raw, y * (pic.w * 3 + 1) + 1);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out} ${pic.w}x${pic.h} in ${Math.round(performance.now() - t0)} ms`);
