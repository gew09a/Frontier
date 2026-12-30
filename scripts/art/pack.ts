#!/usr/bin/env node
/**
 * Takes a delivery of models (a repository of its own, laid out as its SPEC.md says) and packs what the game needs of it:
 *
 *   npm run art [-- <folder of the delivery>] [--out <folder>]
 *
 * The delivery is looked for in ART_DIR, else beside this project in ../frontier-art. What comes out lies in packages/client/public/assets/art, which
 * git does not see: the models belong to those who made them, and this project is public. Without that folder the game is what it was before.
 *
 * Only entries that are `ready` are taken. Geometry and clips become short numbers, pictures WebP (scripts/art/pictures.py: Python with Pillow).
 * Missing levels of detail are made here. Every file has its print in its name, and the list is written last: a half finished run changes nothing.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { ART_VERSION, readTrack, writeCorners, writeTrack, type ArtIndex, type Corners, type Level, type Piece, type Skin } from '../../packages/client/src/render/models/format.ts';
import { clipsOf } from './clips.ts';
import { farthest, jointsOf, moved, readMesh, readSkeleton, share, thinner, type Bones } from './meshes.ts';
import { readGlb, type Glb } from './glb.ts';
import { readManifest, type Entry } from './manifest.ts';
import { groundSpeed } from './soles.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), args = process.argv.slice(2), said = args.indexOf('--out');
const out = resolve(said >= 0 ? args.splice(said, 2)[1] ?? '' : join(root, 'packages', 'client', 'public', 'assets', 'art')), art = resolve(args[0] ?? process.env.ART_DIR ?? join(root, '..', 'frontier-art'));
if (!existsSync(join(art, 'manifest.json'))) { console.error(`[art] no delivery in ${art}: there is no manifest.json. Say where it is: npm run art -- <folder>`); process.exit(1); }

const openGlb = (path: string): Glb => readGlb(readFileSync(path), path);
const { ready, waiting, refused } = readManifest(JSON.parse(readFileSync(join(art, 'manifest.json'), 'utf8')) as unknown), notes: string[] = [];
const index: ArtIndex = { v: ART_VERSION, skeletons: {}, clips: {}, skins: {}, pieces: {} }, work = mkdtempSync(join(tmpdir(), 'frontier-art-')), files = new Map<string, string>();
const print = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex').slice(0, 10);
const keep = (name: string, b: Uint8Array): string => { const f = `${name}-${print(b)}`.replace(/[^\w.-]/g, '_'); return f; };
const put = (name: string, end: string, b: Uint8Array): string => { const f = `${keep(name, b)}.${end}`; writeFileSync(join(work, f), b); files.set(f, f); return f; };

// Bones. Whoever is built like a person hangs on the one skeleton of people.
const roles = (JSON.parse(readFileSync(join(art, 'skeleton', 'bones.json'), 'utf8')) as { roles: Record<string, string | null> }).roles, bones: Record<string, Bones> = {};
const bonesOf = (name = 'human'): Bones => (bones[name] ??= readSkeleton(openGlb(join(art, 'skeleton', name === 'human' ? 'skeleton.glb' : `${name}.glb`)), name, name === 'human' ? roles : null));
/** So much of a region under a piece, and nothing of it is worth drawing. */
const HIDDEN = 0.75;
/** Two joints further apart than this belong to different builds. */
const SAME_M = 0.002;
/** A woman or a dwarf has the same bones in other places. Whoever has them where this file has them, or a new one, called after the body. */
function buildOf(glb: Glb, family: string, body: string): Bones {
  const usual = bonesOf(family), at = jointsOf(glb, usual); if (farthest(usual, at) <= SAME_M) return usual;
  const known = Object.values(bones).find((b) => b.family === family && farthest(b, at) <= SAME_M); if (known) return known;
  if (bones[body]) throw new Error(`its joints are ${(farthest(bones[body]!, at) * 100).toFixed(1)} cm away from those of ${body}`);
  return (bones[body] = moved(usual, body, at));
}

// Pictures: one job for each set of them, whoever wears it.
interface Job { id: string; size: number; job: Record<string, unknown> }
const jobs = new Map<string, Job>();
const wide = (png: string): number => { const b = readFileSync(png); if (b.length < 26 || b.readUInt32BE(12) !== 0x49484452) throw new Error(`${png}: not a .png`); return Math.max(b.readUInt32BE(16), b.readUInt32BE(20)); };
function skinOf(glb: Glb, file: string, e: Entry): string {
  const m = glb.doc.materials?.[glb.doc.meshes?.[0]?.primitives[0]?.material ?? 0], picture = (t: { index: number } | undefined, what: string): string | null => {
    if (!t) return null;
    const im = glb.doc.images?.[glb.doc.textures?.[t.index]?.source ?? -1]; if (!im) return null;
    if (im.uri && !im.uri.startsWith('data:')) return join(dirname(join(art, file)), decodeURIComponent(im.uri));
    if (im.bufferView === undefined) return null;
    const own = join(work, `in-${basename(file, '.glb')}-${what}.png`); writeFileSync(own, glb.bytes(im.bufferView)); return own;
  };
  const base = picture(m?.pbrMetallicRoughness?.baseColorTexture, 'base'), normal = picture(m?.normalTexture, 'normal'), glow = picture(m?.emissiveTexture, 'glow'), mask = e.mask ? join(art, e.mask) : null;
  if (!base) throw new Error(`${file}: no base colour`);
  const id = base.startsWith(work) ? basename(file, '.glb') : base.slice(art.length + 1).replace(/\.png$/, '').replace(/basecolor/, '').split(/[/\\]/).slice(1).join('.').replace(/[._]+$/, '').replace(/\._?/, '.');
  if (jobs.has(id)) return id;
  const size = 2 ** Math.round(Math.log2(Math.min(1024, wide(base)))), maps = normal ?? mask ?? glow, outBase = join(work, `${id}.base`), outMaps = join(work, `${id}.maps`);
  jobs.set(id, { id, size, job: { base, size, outBase, ...(maps ? { outMaps } : {}), ...(normal ? { normal } : {}), ...(glow && !mask ? { glow } : mask ? { mask } : {}) } });
  if (glow && mask) notes.push(`${id}: has light of its own and a colour mask; the mask is used, the light is not`);
  const usual = (h: string | undefined): number => (h ? parseInt(h.slice(1, 3), 16) / 255 : 1);
  index.skins[id] = { size, base: '', maps: null, glow: glow !== null && !mask, neutral: usual(e.neutral), colours: mask ? (e.colours as Skin['colours']) : {} };
  return id;
}

// Models, bundled by what is always wanted together: a body, a set of armour, a creature. Heads and hair one by one.
const bundles = new Map<string, { parts: Uint8Array[]; at: number; levels: Level[]; pieces: Piece[] }>();
const regions = new Map<string, Corners>();
const rank = (e: Entry): number => (e.kind === 'body' ? 0 : 1);
for (const e of [...ready].sort((a, b) => rank(a) - rank(b))) {
  if (e.kind === 'animation') continue;
  try {
    const family = e.skeleton ?? 'human', body = e.fits[0] ?? e.body ?? e.files[0]!.split('/').at(-2) ?? family, b = e.kind === 'weapon' ? bonesOf(family) : buildOf(openGlb(join(art, e.files[0]!)), family, body), skeleton = b.name, grip = e.kind === 'weapon' ? (e.hand === 'left' ? 'grip_l' : 'grip_r') : undefined, held = grip ? b.roles[grip] : undefined;
    if (grip && held === undefined) throw new Error(`no bone for ${grip}`);
    const levels = e.files.map((f) => { const glb = openGlb(join(art, f)); return { mesh: readMesh(glb, b, held, (s) => notes.push(`${e.id}: ${s}`)), skin: skinOf(glb, f, e) }; });
    if (levels.length === 1 && levels[0]!.mesh.index.length > 3 * 60) for (const [share, open] of [[0.45, false], [0.12, true]] as const) levels.push({ mesh: await thinner(levels[0]!.mesh, share, open), skin: levels[0]!.skin });
    const name = e.kind === 'hair' || e.kind === 'head' ? e.id : dirname(e.files[0]!).split('/').slice(1).join('_') || e.id;
    let to = bundles.get(name); if (!to) bundles.set(name, (to = { parts: [], at: 0, levels: [], pieces: [] }));
    const piece: Piece = { kind: e.kind, skeleton, file: '', levels: [], hides: [...e.hides, ...e.hidesAlso], ...(e.region ? { region: e.region } : {}), ...(e.slot ? { slot: e.slot } : {}), ...(e.fits.length ? { fits: e.fits } : {}), ...(e.body ? { body: e.body } : {}), ...(grip ? { grip } : {}) };
    // Two centimetres up inside it nobody sees where the hair ends.
    if (e.slot === 'head' && e.hidesAlso.length) { let y = Infinity; const at = levels[0]!.mesh.position; for (let i = 1; i < at.length; i += 3) y = Math.min(y, at[i]!); piece.brim = Number((y + 0.02).toFixed(3)); }
    if (e.kind === 'body') regions.set(e.id, levels[0]!.mesh);
    for (const { mesh, skin } of levels) { const bytes = writeCorners(mesh); piece.levels.push({ at: to.at, verts: mesh.uv.length / 2, tris: mesh.index.length / 3, skin }); to.parts.push(bytes); to.at += bytes.length; }
    to.pieces.push(piece); index.pieces[e.id] = piece;
  } catch (err) { refused.push(`${e.id}: ${(err as Error).message}`); }
}
// A piece that lies over a whole region and does not say so: then both would be drawn, one inside the other.
for (const e of ready) {
  const p = index.pieces[e.id]; if (e.kind !== 'armor' || !p) continue;
  const own = readMesh(openGlb(join(art, e.files[0]!)), bonesOf(), undefined, () => {});
  for (const [id, mesh] of regions) { const r = index.pieces[id]!; if (!r.region || r.region === 'head' || p.hides.includes(r.region) || r.skeleton !== p.skeleton) continue; const s = share(own, mesh); if (s > HIDDEN) { p.hides.push(r.region); notes.push(`${e.id} lies over ${Math.round(s * 100)} % of ${r.region} and does not hide it; it is hidden here`); } }
}
for (const [name, b] of bundles) { const file = put(name, 'pack', gzipSync(Buffer.concat(b.parts), { level: 9 })); for (const p of b.pieces) p.file = file; }

/** Whose soles are looked at to see how fast a clip really walks: the feet of people, all of a creature. */
const soles = new Map<string, Corners[]>();
for (const e of ready) if (e.kind === 'enemy' || (e.kind === 'body' && e.region === 'feet')) { const f = e.skeleton ?? 'human'; try { if (!soles.has(f)) soles.set(f, [readMesh(openGlb(join(art, e.files[0]!)), bonesOf(f), undefined, () => {})]); } catch { /* it has been said above */ } }
/** What a clip says of its speed may be so far off before the ground is believed instead. */
const OFF = 0.06;

// Clips: all of one skeleton together.
const moves = new Map<string, { parts: Uint8Array[]; at: number }>();
for (const e of ready) {
  if (e.kind !== 'animation') continue;
  const skeleton = e.skeleton ?? 'human', b = bonesOf(skeleton), group = basename(e.files[0]!, '.glb'), front = /^(one_hand|two_hand|bow|staff|wand)$/.test(group) ? `${group}.` : ''; let to = moves.get(skeleton); if (!to) moves.set(skeleton, (to = { parts: [], at: 0 }));
  try {
    for (const f of e.files) for (const c of clipsOf(openGlb(join(art, f)), b, e, (s) => notes.push(`${e.id}: ${s}`))) {
      const bytes = writeTrack(c.turns, c.moves), said = c.clip.speed, soled = said && soles.has(skeleton) ? groundSpeed({ family: b.family, bones: b.bones, roles: b.roles }, { ...c.clip, file: '', at: 0 }, readTrack(bytes.buffer as ArrayBuffer, bytes.byteOffset, c.clip), soles.get(skeleton)!) : 0;
      if (said && soled > 0 && Math.abs(soled / said - 1) > OFF) { c.clip.speed = Number(soled.toFixed(2)); notes.push(`${e.id}: ${c.name} says ${said} m/s, but the feet that stand on the ground go ${soled.toFixed(2)} m/s; that is what the game uses`); } (index.clips[skeleton] ??= {})[front + c.name] = { ...c.clip, file: '', at: to.at }; to.parts.push(bytes); to.at += bytes.length;
    }
  } catch (err) { refused.push(`${e.id}: ${(err as Error).message}`); }
}
for (const [skeleton, m] of moves) { const file = put(`clips_${skeleton}`, 'pack', gzipSync(Buffer.concat(m.parts), { level: 9 })); for (const c of Object.values(index.clips[skeleton] ?? {})) c.file = file; }
for (const [name, b] of Object.entries(bones)) index.skeletons[name] = { family: b.family, bones: b.bones, roles: b.roles };

// Pictures.
if (jobs.size > 0) {
  const lines = [...jobs.values()].map((j) => JSON.stringify(j.job)).join('\n'), run = ['python3', 'python', 'py'].map((p) => ({ p, r: spawnSync(p, [join(root, 'scripts', 'art', 'pictures.py')], { input: lines, encoding: 'utf8', windowsHide: true }) })).find((x) => x.r.error === undefined && !/was not found/.test(x.r.stderr));
  if (!run || run.r.status !== 0) { console.error(`[art] the pictures need Python with Pillow (python -m pip install pillow). ${run?.r.stderr.trim().split('\n').at(-1) ?? 'There is no Python.'}`); rmSync(work, { recursive: true, force: true }); process.exit(1); }
  for (const j of jobs.values()) { const s = index.skins[j.id]!; s.base = put(j.id, 'webp', readFileSync(join(work, `${j.id}.base`))); if (j.job.outMaps) s.maps = put(`${j.id}.maps`, 'webp', readFileSync(join(work, `${j.id}.maps`))); }
}

const list = `index-${print(Buffer.from(JSON.stringify(index)))}.json`; writeFileSync(join(work, list), JSON.stringify(index));
mkdirSync(out, { recursive: true });
const old = readdirSync(out);
for (const f of files.keys()) moveIn(f);
moveIn(list);
for (const f of old) if (f !== list && !files.has(f) && /\.(pack|webp|json)$/.test(f)) rmSync(join(out, f));
rmSync(work, { recursive: true, force: true });
function moveIn(f: string): void { try { renameSync(join(work, f), join(out, f)); } catch { writeFileSync(join(out, f), readFileSync(join(work, f))); } }

for (const n of new Set(notes)) console.log(`[art] note: ${n}`);
for (const r of refused) console.log(`[art] left out: ${r}`);
const bytes = [...files.keys(), list].reduce((a, f) => a + readFileSync(join(out, f)).length, 0);
console.log(`[art] ${Object.keys(index.pieces).length} models, ${Object.values(index.clips).reduce((a, c) => a + Object.keys(c).length, 0)} clips and ${jobs.size} sets of pictures in ${files.size} files, ${(bytes / 1e6).toFixed(2)} MB; ${waiting} not ready yet. ${out}`);
if (Object.keys(index.pieces).length === 0) process.exitCode = 1;
