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
import { gzipSync, inflateSync } from 'node:zlib';
import { ART_VERSION, readTrack, writeCorners, writeTrack, type ArtIndex, type Corners, type Piece, type Skin } from '../../packages/client/src/render/models/format.ts';
import { clipsOf } from './clips.ts';
import { farthest, jointsOf, moved, readMesh, readSkeleton, share, stringOf, thinner, type Bones } from './meshes.ts';
import { readGlb, type Glb } from './glb.ts';
import { readManifest, type Entry } from './manifest.ts';
import { groundSpeed } from './soles.ts';
import { packIcons } from './icons.ts';
import { packLand } from './world.ts';

/** Bodies nobody in the game has. Each of them has clothes of its own, 4.5 MB of them. `--without none` takes them all along; `land` among them leaves out trees and rocks. */
const NOBODY = ['orc_f', 'orc_m', 'goblin_m', 'goblin_f'];
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), args = process.argv.slice(2), option = (name: string): string | undefined => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args.splice(i, 2)[1] ?? ''; };
const to = option('out'), without = new Set((option('without') ?? NOBODY.join()).split(','));
const out = resolve(to ?? join(root, 'packages', 'client', 'public', 'assets', 'art')), art = resolve(args[0] ?? process.env.ART_DIR ?? join(root, '..', 'frontier-art'));
if (!existsSync(join(art, 'manifest.json'))) { console.error(`[art] no delivery in ${art}: there is no manifest.json. Say where it is: npm run art -- <folder>`); process.exit(1); }

const openGlb = (path: string): Glb => readGlb(readFileSync(path), path);
const { ready: all, props: stand, waiting, refused } = readManifest(JSON.parse(readFileSync(join(art, 'manifest.json'), 'utf8')) as unknown), ready = all.filter((e) => !without.has(whose(e) ?? '')), props = without.has('land') ? [] : stand, notes: string[] = [];
const index: ArtIndex = { v: ART_VERSION, skeletons: {}, moves: {}, skins: {}, pieces: {} }, work = mkdtempSync(join(tmpdir(), 'frontier-art-')), files = new Map<string, string>();
/** The body a thing was made for, or whose it is; a creature by its own name. Null: anybody's. */
function whose(e: Entry): string | null { return e.kind === 'weapon' || e.kind === 'animation' ? null : e.fits[0] ?? e.body ?? e.files[0]!.split('/').at(-2) ?? null; }
const print = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex').slice(0, 10);
const keep = (name: string, b: Uint8Array): string => { const f = `${name}-${print(b)}`.replace(/[^\w.-]/g, '_'); return f; };
const put = (name: string, end: string, b: Uint8Array): string => { const f = `${keep(name, b)}.${end}`; writeFileSync(join(work, f), b); files.set(f, f); return f; };

// Bones. Whoever is built like a person hangs on the one skeleton of people.
const roles = (JSON.parse(readFileSync(join(art, 'skeleton', 'bones.json'), 'utf8')) as { roles: Record<string, string | null> }).roles, bones: Record<string, Bones> = {};
const bonesOf = (name = 'human'): Bones => (bones[name] ??= readSkeleton(openGlb(join(art, 'skeleton', name === 'human' ? 'skeleton.glb' : `${name}.glb`)), name, name === 'human' ? roles : null));
/** Counts up when pictures.py makes something else of the same pictures. */
const PICTURES = 1;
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
/**
 * How wide a picture gets, at most. A coat fills the screen in the character window; a face, a sword, a cloak or a bag has a finger's breadth of it, and a whole page of the book
 * (render/models/book.ts) for each of them would leave no room for the coats.
 */
const MOST: Readonly<Record<string, number>> = { weapon: 512, hair: 512, head: 512, 'armor head': 512, 'armor back': 512, 'armor bag': 256 };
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
  const size = 2 ** Math.round(Math.log2(Math.min(MOST[e.slot ? `${e.kind} ${e.slot}` : e.kind] ?? 1024, wide(base)))), known = jobs.get(id);
  // A hat may share the picture of the coat that belongs to it: then the coat decides.
  if (known) { if (size > known.size) index.skins[id]!.size = known.size = known.job.size = size; return id; }
  const maps = normal ?? mask ?? glow, outBase = join(work, `${id}.base`), outMaps = join(work, `${id}.maps`);
  jobs.set(id, { id, size, job: { base, size, outBase, ...(maps ? { outMaps } : {}), ...(normal ? { normal } : {}), ...(glow && !mask ? { glow } : mask ? { mask } : {}) } });
  if (glow && mask) notes.push(`${id}: has light of its own and a colour mask; the mask is used, the light is not`);
  const usual = (h: string | undefined): number => (h ? parseInt(h.slice(1, 3), 16) / 255 : 1);
  index.skins[id] = { size, base: '', maps: null, glow: glow !== null && !mask, neutral: usual(e.neutral), colours: mask ? (e.colours as Skin['colours']) : {} };
  return id;
}

/**
 * What lies in one file is what is always wanted together: a body, a set of armour, a creature with all that it can do. Heads and hair one by one,
 * and the moves of people, which everybody needs, in a file of their own.
 */
const bundles = new Map<string, { parts: Uint8Array[]; at: number; owners: { file: string }[] }>();
const into = (name: string, bytes: Uint8Array, owner: { file: string }): number => { let b = bundles.get(name); if (!b) bundles.set(name, (b = { parts: [], at: 0, owners: [] })); const at = b.at; b.parts.push(bytes); b.at += bytes.length; b.owners.push(owner); return at; };
const regions = new Map<string, Corners>(), whole = new Map<string, { mesh: Corners; bones: Bones }>(), bundleOf = new Map<string, string>();
/**
 * Hair is the heaviest thing on a head, and it comes in four ways to lie: 25 cuts for six bodies were 34 MB. Its finest shape is left out where the next one is fine enough, and under a
 * hat, where little of it is seen, always.
 */
const HAIR_TRIS = 2600, HAIR_LEAST = 800;
const rank = (e: Entry): number => (e.kind === 'body' ? 0 : 1);
for (const e of [...ready].sort((a, b) => rank(a) - rank(b))) {
  if (e.kind === 'animation') continue;
  try {
    if (e.kind === 'hair' && e.files.length > 2) { const tris = (f: string): number => { const g = openGlb(join(art, f)); return (g.doc.meshes ?? []).reduce((a, m) => a + m.primitives.reduce((b, q) => b + g.read(q.indices!).length / 3, 0), 0); }; if (tris(e.files[0]!) > HAIR_TRIS && tris(e.files[1]!) >= HAIR_LEAST) e.files = e.files.slice(1); }
    const family = e.skeleton ?? 'human', body = whose(e) ?? family, b = e.kind === 'weapon' ? bonesOf(family) : buildOf(openGlb(join(art, e.files[0]!)), family, body), grip = e.kind === 'weapon' ? (e.hand === 'left' ? 'grip_l' : 'grip_r') : undefined, held = grip ? b.roles[grip] : undefined;
    if (grip && held === undefined) throw new Error(`no bone for ${grip}`);
    let pull: Piece['pull'];
    const say = (s: string): void => { notes.push(`${e.id}: ${s}`); }, levels = e.files.map((f) => { const glb = openGlb(join(art, f)), mesh = readMesh(glb, b, held, say), string = held === undefined ? null : stringOf(glb, b, held, mesh, say); if (string) pull ??= string; return { mesh, skin: skinOf(glb, f, e) }; });
    if (levels.length === 1 && levels[0]!.mesh.index.length > 3 * 60) for (const [share, open] of [[0.45, false], [0.12, true]] as const) levels.push({ mesh: await thinner(levels[0]!.mesh, share, open), skin: levels[0]!.skin });
    const name = e.kind === 'hair' || e.kind === 'head' ? e.id : dirname(e.files[0]!).split('/').slice(1).join('_') || e.id, holds = Object.fromEntries(Object.entries(e.holds).flatMap(([bone, what]) => { const r = Object.entries(b.roles).find(([, k]) => k === b.named.get(bone))?.[0]; if (r) return [[r, what]]; notes.push(`${e.id} holds ${what} at ${bone}, and there is no such bone`); return []; }));
    const piece: Piece = { kind: e.kind, skeleton: b.name, file: '', levels: [], hides: [...new Set([...e.hides, ...e.hidesAlso])], ...(e.region ? { region: e.region } : {}), ...(e.slot ? { slot: e.slot } : {}), ...(e.fits.length ? { fits: e.fits } : {}), ...(e.body ? { body: e.body } : {}), ...(grip ? { grip } : {}), ...(e.weapon ? { weapon: e.weapon } : {}), ...(pull ? { pull } : {}), ...(e.kind === 'enemy' ? { moves: movesFor(e) } : {}), ...(Object.keys(holds).length ? { holds } : {}) };
    // Two centimetres up inside it nobody sees where the hair ends.
    if (e.slot === 'head' && e.hidesAlso.length) { let y = Infinity; const at = levels[0]!.mesh.position; for (let i = 1; i < at.length; i += 3) y = Math.min(y, at[i]!); piece.brim = Number((y + 0.02).toFixed(3)); }
    if (e.kind === 'body') regions.set(e.id, levels[0]!.mesh);
    if (e.kind === 'enemy' || (e.kind === 'body' && e.region === 'feet')) { const m = piece.moves ?? 'human'; if (!whole.has(m)) whole.set(m, { mesh: levels[0]!.mesh, bones: b }); if (e.kind === 'enemy' && m !== 'human' && !bundleOf.has(m)) bundleOf.set(m, name); }
    for (const { mesh, skin } of levels) piece.levels.push({ at: into(name, writeCorners(mesh), piece), verts: mesh.uv.length / 2, tris: mesh.index.length / 3, skin });
    if (e.flat) piece.flat = true;
    if (e.over) piece.over = true;
    if (e.notWith.length) piece.without = e.notWith;
    if (e.itemScale) b.items = e.itemScale;
    index.pieces[e.id] = piece;
    // Hair under a hat and hair over a cloak, a headband on a bald head: the same again, one piece for each way it can lie.
    if (e.kind === 'hair' || e.slot === 'head') for (const shapes of [['under_hat'], ['over_cape'], ['over_cape', 'under_hat'], ['no_hair']]) if (shapes.every((s) => e.shapes.includes(s))) {
      const form: Piece = { ...piece, levels: [] }, id = `${e.id}.${shapes.join('.')}`; delete form.forms;
      const less = e.kind === 'hair' && shapes.includes('under_hat') && e.files.length > 2 ? 1 : 0; e.files.slice(less).forEach((f, i) => { const mesh = readMesh(openGlb(join(art, f)), b, held, () => {}, shapes); form.levels.push({ at: into(name, writeCorners(mesh), form), verts: mesh.uv.length / 2, tris: mesh.index.length / 3, skin: levels[i + less]!.skin }); });
      index.pieces[id] = form; (piece.forms ??= {})[shapes.length > 1 ? 'both' : ({ under_hat: 'hat', over_cape: 'cape', no_hair: 'bald' } as const)[shapes[0] as 'no_hair']] = id;
    }
  } catch (err) { refused.push(`${e.id}: ${(err as Error).message}`); }
}
/** The set a creature names, or the first there is for its skeleton. Whoever is built like a person moves like one. */
function movesFor(e: Entry): string { return e.moves ?? (e.skeleton ? ready.find((a) => a.kind === 'animation' && a.skeleton === e.skeleton)?.id ?? '' : 'human'); }
// A piece that lies over a whole region and does not say so: then both would be drawn, one inside the other.
for (const e of ready) {
  const p = index.pieces[e.id]; if (e.kind !== 'armor' || !p || e.slot !== 'hands') continue;
  const own = readMesh(openGlb(join(art, e.files[0]!)), bones[p.skeleton]!, undefined, () => {});
  for (const [id, mesh] of regions) { const r = index.pieces[id]!; if (!r.region || r.region === 'head' || p.hides.includes(r.region) || r.skeleton !== p.skeleton) continue; const s = share(own, mesh); if (s > HIDDEN) { p.hides.push(r.region); notes.push(`${e.id} lies over ${Math.round(s * 100)} % of ${r.region} and does not hide it; it is hidden here`); } }
}

/** What a clip says of its speed may be so far off before the ground is believed instead; and what is further off than that does not walk on soles: slime, snails. */
const OFF = 0.06, SOLES = 0.4;
for (const e of ready) {
  if (e.kind !== 'animation') continue;
  const b = bonesOf(e.skeleton), set = e.skeleton ? e.id : 'human', soles = whole.get(set);
  try {
    for (const f of e.files) {
      const glb = openGlb(join(art, f)), group = basename(f, '.glb'), front = /^(one_hand|two_hand|bow|staff|wand)$/.test(group) ? `${group}.` : '', hips = glb.doc.nodes.findIndex((x) => x.name === (e.skeleton ? 'hips' : roles.hips)); let tall = 0; for (let k = hips; k >= 0; k = glb.parent[k]!) tall += glb.doc.nodes[k]!.translation?.[1] ?? 0;
      const to = (index.moves[set] ??= { tall: Number(tall.toFixed(5)), clips: {} });
      for (const c of clipsOf(glb, b, e, (s) => notes.push(`${e.id}: ${s}`))) {
        const bytes = writeTrack(c.turns, c.moves, c.swells), clip = { ...c.clip, file: '', at: 0 }, said = clip.speed, soled = said && soles ? groundSpeed({ family: soles.bones.family, bones: soles.bones.bones, roles: soles.bones.roles }, clip, readTrack(bytes.buffer as ArrayBuffer, bytes.byteOffset, clip), [soles.mesh]) : 0;
        if (said && Math.abs(soled / said - 1) > OFF && Math.abs(soled / said - 1) < SOLES) { clip.speed = Number(soled.toFixed(2)); notes.push(`${e.id}: ${c.name} says ${said} m/s, but the feet that stand on the ground go ${soled.toFixed(2)} m/s; that is what the game uses`); }
        clip.at = into(bundleOf.get(set) ?? `moves_${set}`, bytes, clip); to.clips[front + c.name] = clip;
      }
    }
  } catch (err) { refused.push(`${e.id}: ${(err as Error).message}`); }
}
for (const p of Object.entries(index.pieces)) if (p[1].kind === 'enemy' && !index.moves[p[1].moves ?? '']) { refused.push(`${p[0]}: there are no moves called ${p[1].moves}`); delete index.pieces[p[0]]; }
for (const [name, b] of bundles) { const file = put(name, 'pack', gzipSync(Buffer.concat(b.parts), { level: 9 })); for (const o of b.owners) o.file = file; }
for (const [name, b] of Object.entries(bones)) index.skeletons[name] = { family: b.family, bones: b.bones, roles: b.roles, ...(b.items ? { items: b.items } : {}) };

// Pictures. What was made of the same pictures before is taken from there: they take longest.
const old = existsSync(out) ? readdirSync(out) : [], fresh: Record<string, unknown>[] = [];
for (const j of jobs.values()) {
  const s = index.skins[j.id]!, from = ['base', 'normal', 'mask', 'glow'].flatMap((k) => (typeof j.job[k] === 'string' ? [readFileSync(j.job[k] as string)] : [])), key = print(Buffer.concat([Buffer.from(`${PICTURES} ${j.size}`), ...from])), name = j.id.replace(/[^\w.-]/g, '_');
  s.base = `${name}-${key}.webp`; if (j.job.outMaps) s.maps = `${name}.maps-${key}.webp`;
  const need = [s.base, ...(s.maps ? [s.maps] : [])]; for (const f of need) files.set(f, f);
  if (!need.every((f) => old.includes(f))) fresh.push({ ...j.job, outBase: join(work, s.base), ...(s.maps ? { outMaps: join(work, s.maps) } : {}) });
}
// What stands in the land wears sheets that whole families share.
const land = packLand((f) => readFileSync(join(art, f)), props, { inflate: inflateSync, job(id, { cut, areas, size, ...of }) {
  const from = Object.fromEntries(Object.entries(of).map(([k, f]) => [k, join(art, f)])) as typeof of;
  const key = print(Buffer.concat([Buffer.from(`${PICTURES} ${size} ${cut ? 'cut' : ''}${areas ? 'areas' : ''}`), ...Object.values(from).map((f) => readFileSync(f))])), base = `land_${id}-${key}.webp`, maps = from.normal || from.mask ? `land_${id}.maps-${key}.webp` : null, need = [base, ...(maps ? [maps] : [])];
  for (const f of need) files.set(f, f);
  if (!need.every((f) => old.includes(f))) fresh.push({ ...from, size, cut, areas, outBase: join(work, base), ...(maps ? { outMaps: join(work, maps) } : {}) });
  return { base, maps };
} }, (name, b) => put(name, 'pack', gzipSync(b, { level: 9 })), (why) => { refused.push(why); }), stands = Object.keys(land.models).length;
if (stands > 0) index.land = land;
const icons = packIcons(art, print, (why) => { refused.push(why); });
for (const i of icons) { files.set(i.file, i.file); if (!old.includes(i.file)) fresh.push({ base: i.from, size: i.size, cut: true, outBase: join(work, i.file) }); }
if (fresh.length > 0) {
  const lines = fresh.map((j) => JSON.stringify(j)).join('\n'), run = ['python3', 'python', 'py'].map((p) => ({ p, r: spawnSync(p, [join(root, 'scripts', 'art', 'pictures.py')], { input: lines, encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 26 }) })).find((x) => x.r.error === undefined && !/was not found/.test(x.r.stderr));
  if (!run || run.r.status !== 0) { console.error(`[art] the pictures need Python with Pillow (python -m pip install pillow). ${run?.r.stderr.trim().split('\n').at(-1) ?? 'There is no Python.'}`); rmSync(work, { recursive: true, force: true }); process.exit(1); }
}

const list = `index-${print(Buffer.from(JSON.stringify(index)))}.json`; writeFileSync(join(work, list), JSON.stringify(index));
mkdirSync(out, { recursive: true });
for (const f of files.keys()) if (existsSync(join(work, f))) moveIn(f);
moveIn(list);
for (const f of old) if (f !== list && !files.has(f) && /\.(pack|webp|json)$/.test(f)) rmSync(join(out, f));
rmSync(work, { recursive: true, force: true });
function moveIn(f: string): void { try { renameSync(join(work, f), join(out, f)); } catch { writeFileSync(join(out, f), readFileSync(join(work, f))); } }

for (const n of new Set(notes)) console.log(`[art] note: ${n}`);
for (const r of refused) console.log(`[art] left out: ${r}`);
const bytes = [...files.keys(), list].reduce((a, f) => a + readFileSync(join(out, f)).length, 0);
console.log(`[art] ${Object.keys(index.pieces).length} models, ${Object.values(index.moves).reduce((a, c) => a + Object.keys(c.clips).length, 0)} clips and ${jobs.size} sets of pictures in ${files.size} files, ${(bytes / 1e6).toFixed(2)} MB; ${waiting} not ready yet. ${out}`);
if (icons.length > 0) console.log(`[art] ${icons.length} icons`);
if (stands > 0) console.log(`[art] for the land ${stands} models on ${land.sheets.length} sheets, ${props.filter((p) => land.models[p.id] && !p.ready).length} of them still being made: the game shows them with ?land=new only`);
if (Object.keys(index.pieces).length === 0) process.exitCode = 1;
