import * as THREE from 'three';
import { CLASS_IDS, mulberry32, type ClassId } from '@frontier/shared';
import { createCharacter, type FrontierCharacter } from '../render/characters/index.ts';
import { createDoll } from '../render/characters/outfits/doll.ts';
import { suit, workshop } from '../render/characters/outfits/dress.ts';
import { familiesOf, STYLES, type StyleDef } from '../render/characters/outfits/contract.ts';
import type { Looks } from '../render/characters/outfits/types.ts';
import { castStats } from '../render/models/cast/index.ts';
import { simulate } from './simulate.ts';

/**
 * The wardrobe on a shelf. Everything in the query string:
 *   ?mode=wear&who=<person>;<person>…[&yaw=20,200][&anim=idle,run][&t=0.3][&zoom=1][&tags=0]
 * One column per person, one row per yaw (or per anim). A person is
 *   [warrior|mage|ranger][#seed]:<garment>+<garment>…   and a garment
 *   <style>/<palette>            all eight pieces of a style
 *   <slot>/<style>/<palette>     one piece ("-<slot>" takes one off again)
 * ?mode=wear&kind=cloth|leather|mail|cloak|sword|…[&special=1][&pal=…][&more=<garments>]   every style of a kind, plainest first
 * ?mode=wear&cam=game …          from behind, as far away as one plays
 * ?mode=wear&who=...&bust       heads only, as large as they go
 * ?mode=wear&crowd=30            that many strangers, each dressed differently, made in slices as in the game; says what it cost
 * ?mode=wear&doll=<person>;…     the same people in windows of their own (outfits/doll.ts)
 */
interface Ctx { q: URLSearchParams; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer }
const HOME: Readonly<Record<string, ClassId>> = { cloth: 'mage', leather: 'ranger', mail: 'warrior', cloak: 'ranger', bow: 'ranger', quiver: 'ranger', staff: 'mage', wand: 'mage', orb: 'mage', tome: 'mage' };
const OFF = new Set(['shield', 'offblade', 'orb', 'tome', 'quiver']), CLOTHES = new Set(['cloth', 'leather', 'mail']);

export interface Dressed { cls: ClassId; seed: number; looks: Looks; label: string }
export function readPerson(s: string): Dressed {
  const cut = s.indexOf(':'), who = cut < 0 ? s : s.slice(0, cut), what = cut < 0 ? '' : s.slice(cut + 1), [cls = '', seed] = who.split('#');
  const looks: Record<string, string> = {};
  for (const g of what.split(/[+ ]/).filter(Boolean)) {
    if (g.startsWith('-')) { delete looks[g.slice(1)]; continue; }
    const p = g.split('/');
    if (p.length === 3) looks[p[0]!] = g; else Object.assign(looks, suit(p[0]!, p[1] ?? STYLES[p[0]!]?.palettes[0] ?? 'undyed'));
  }
  return { cls: (CLASS_IDS as readonly string[]).includes(cls) ? (cls as ClassId) : 'warrior', seed: Number(seed ?? 1), looks, label: what.split(/[+ ]/)[0] || cls };
}
function kindRow(q: URLSearchParams): Dressed[] {
  const kind = q.get('kind')!, cls = (q.get('cls') as ClassId | null) ?? HOME[kind] ?? 'warrior', pal = q.get('pal'), more = q.get('more') ?? '';
  const styles: readonly StyleDef[] = q.has('special') ? Object.values(STYLES).filter((s) => s.kind === kind && s.like) : familiesOf(kind as StyleDef['kind']);
  return styles.map((s, i) => {
    const p = pal ?? s.palettes[Number(q.get('n') ?? i) % s.palettes.length]!, own = CLOTHES.has(kind) ? `${s.id}/${p}` : `${kind === 'cloak' ? 'back' : OFF.has(kind) ? 'offhand' : 'mainhand'}/${s.id}/${p}`;
    return { ...readPerson(`${cls}#${i + 1}:${more ? `${more}+` : ''}${own}`), label: `${s.id} / ${p}` };
  });
}

/** Everybody from another tailor: the worst that can walk into view at once. */
function crowdScene({ q, scene, camera, renderer }: Ctx): void {
  const n = Number(q.get('crowd')) || 30, all = Object.values(STYLES), rnd = mulberry32(Number(q.get('seed') ?? 5)), pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!, across = Math.ceil(Math.sqrt(n * 1.8));
  const views: FrontierCharacter[] = [], look = (slot: string, fits: (s: StyleDef) => boolean): string => { const s = pick(all.filter(fits)); return `${slot}/${s.id}/${pick(s.palettes)}`; };
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const cls = pick(CLASS_IDS), armour = { warrior: 'mail', mage: 'cloth', ranger: 'leather' }[cls], gear: Record<string, string> = {};
    for (const slot of ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet']) if (rnd() > 0.08) gear[slot] = look(slot, (s) => s.kind === armour);
    if (rnd() > 0.3) gear.back = look('back', (s) => s.kind === 'cloak');
    gear.mainhand = look('mainhand', (s) => (cls === 'warrior' ? ['sword', 'axe', 'mace', 'greatsword', 'maul', 'greataxe'] : cls === 'mage' ? ['staff', 'wand'] : ['bow', 'dagger']).includes(s.kind));
    if (cls === 'warrior') gear.offhand = look('offhand', (s) => s.kind === 'shield');
    const v = createCharacter({ kind: 'player', def: cls, seed: i * 7919, scale: 1, level: 1, gear, later: true });
    v.object.position.set(((i % across) - (across - 1) / 2) * 1.9, 0, -Math.floor(i / across) * 2.3); v.object.rotation.y = q.has('front') ? 0 : Math.PI;
    scene.add(v.object); views.push(v);
  }
  const ordered = performance.now() - t0, slices: number[] = [], posing: number[] = [];
  let pictures = 0;
  while (views.some((v) => v.dressing) && pictures < 4000) { pictures++; const t = performance.now(); for (const v of views) v.update(1 / 60, { speed: 5, moveAngle: 0, grounded: true, vy: 0 }); slices.push(performance.now() - t); }
  for (let i = 0; i < 60; i++) { const t = performance.now(); for (const v of views) v.update(1 / 60, { speed: 5, moveAngle: 0, grounded: true, vy: 0 }); posing.push(performance.now() - t); }
  const mid = (a: number[]): number => Number(([...a].sort((x, y) => x - y)[a.length >> 1] ?? 0).toFixed(1)), t = renderer.info;
  camera.fov = 58; camera.updateProjectionMatrix(); camera.position.set(0, 5, 9.5); camera.lookAt(0, 1, -3); camera.updateMatrixWorld();
  Object.assign(window, { __extra: { people: n, models: castStats(), orderMs: Number(ordered.toFixed(1)), pictures, sliceMs: mid(slices), worstSliceMs: Number(Math.max(0, ...slices).toFixed(1)), poseMs: mid(posing), pieces: workshop.pieces, outfits: workshop.outfits, megabytes: Number((workshop.bytes() / 1e6).toFixed(1)), average: Math.round(views.reduce((s, v) => s + v.triangles, 0) / n), most: Math.max(...views.map((v) => v.triangles)), textures: t.memory.textures } });
}

/** Everybody's head from every side, each in a frame of its own. */
function bustScene({ q, scene, camera, renderer }: Ctx): void {
  const people = q.get('who')!.split(';').map((w) => (w.includes(':') ? readPerson(w) : { ...readPerson(w), looks: {} })), yaws = (q.get('yaw') ?? '20,-70,170').split(',').map(Number), w = innerWidth / people.length, h = innerHeight / yaws.length, at = new THREE.Vector3();
  renderer.setScissorTest(true);
  camera.fov = 20; camera.aspect = w / h; camera.updateProjectionMatrix();
  people.forEach((p, i) => {
    const v = createCharacter({ kind: 'player', def: p.cls, seed: p.seed * 7919, scale: 1, level: 1, gear: p.looks });
    simulate(v, p.cls, 'idle', 0); scene.add(v.object); v.getAnchor('head', at);
    const y = at.y - Number(q.get('low') ?? 0.1), d = Number(q.get('size') ?? 0.42) / Math.tan(Math.PI / 18) / Math.min(1, w / h);
    camera.position.set(0, y + 0.12, d); camera.lookAt(0, y, 0);
    yaws.forEach((a, r) => { v.object.rotation.y = (a * Math.PI) / 180; renderer.setViewport(i * w, innerHeight - (r + 1) * h, w, h); renderer.setScissor(i * w, innerHeight - (r + 1) * h, w, h); renderer.render(scene, camera); });
    scene.remove(v.object);
  });
  Object.assign(window, { __tiled: true, __extra: { people: people.length } });
}

async function dollScene(q: URLSearchParams): Promise<void> {
  const people = q.get('doll')!.split(';').map(readPerson), dolls = people.map((p, i) => {
    const c = document.createElement('canvas');
    c.style.cssText = `position:fixed;top:4vh;height:88vh;width:${92 / people.length}vw;left:${4 + (92 / people.length) * i}vw;background:#241f2b;border:1px solid #6b5a43`;
    document.body.append(c);
    return createDoll(c, { classId: p.cls, seed: p.seed * 7919, looks: p.looks, ready: q.has('ready'), ...(q.has('yaw') ? { yaw: (Number(q.get('yaw')!.split(',')[i % q.get('yaw')!.split(',').length]) * Math.PI) / 180 } : {}) });
  });
  await new Promise((r) => { setTimeout(r, 2500); });
  Object.assign(window, { __extra: { drawn: dolls.map((d) => d.drawn) } });
}

export async function wearScene(c: Ctx): Promise<void> {
  if (c.q.has('crowd')) crowdScene(c); else if (c.q.has('bust')) bustScene(c); else if (c.q.has('doll')) await dollScene(c.q); else shelfScene(c);
}

function shelfScene({ q, scene, camera }: Ctx): void {
  const people = q.has('kind') ? kindRow(q) : (q.get('who') ?? 'warrior;mage;ranger').split(';').map((w) => (w.includes(':') ? readPerson(w) : { ...readPerson(w), looks: {} })), rad = Math.PI / 180;
  const classic = q.has('classic'), yaws = (q.get('yaw') ?? '20,200').split(',').map(Number), anims = (q.get('anim') ?? 'idle').split(','), times = (q.get('t') ?? '0').split(',').map(Number), rows = Math.max(yaws.length, anims.length, times.length), dur = q.has('dur') ? Number(q.get('dur')) : undefined;
  const W = Number(q.get('gap') ?? 2), H = Number(q.get('high') ?? 2.75), game = q.get('cam') === 'game', tags: [string, THREE.Vector3][] = [];
  const disc = new THREE.CylinderGeometry(W * 0.47, W * 0.47, 0.06, 28).translate(0, -0.03, 0), stone = new THREE.MeshToonMaterial({ color: '#8b9058' });
  let triangles = 0, far = 0;
  const views: FrontierCharacter[] = [];
  for (let r = 0; r < rows; r++) people.forEach((p, i) => {
    const v = createCharacter({ kind: 'player', def: p.cls, seed: p.seed * 7919, scale: 1, level: 1, gear: classic ? null : p.looks });
    simulate(v, p.cls, anims[r % anims.length]!, times[r % times.length]!, dur);
    const x = (i - (people.length - 1) / 2) * W, y = game ? 0 : (rows - 1 - r) * H;
    v.object.position.x = x; v.object.position.y += y; v.object.rotation.y = (yaws[r % yaws.length]! + (game ? 180 : 0)) * rad;
    if (game) v.object.position.z = -r * 2.4;
    scene.add(v.object); views.push(v);
    if (!game) { const d = new THREE.Mesh(disc, stone); d.position.set(x, y, 0); d.receiveShadow = true; scene.add(d); }
    triangles = Math.max(triangles, v.triangles); far += v.triangles;
    if (r === rows - 1 && q.get('tags') !== '0') tags.push([p.label, new THREE.Vector3(x, y - 0.12, 0.6)]);
  });
  const wide = people.length * W, tall = rows * H;
  if (game) { camera.fov = 58; camera.updateProjectionMatrix(); camera.position.set(0, 4.1, 8.4); camera.lookAt(0, 1.5, 0); }
  else {
    const t = Math.tan((camera.fov * Math.PI) / 360), mid = new THREE.Vector3(Number(q.get('x') ?? 0), tall / 2 - 0.25 + Number(q.get('up') ?? 0), 0), z = Math.max((tall / 2 + 0.05) / t, wide / 2 / (t * camera.aspect)) / Number(q.get('zoom') ?? 1), pitch = Number(q.get('pitch') ?? 6) * rad;
    camera.position.set(mid.x, mid.y + Math.sin(pitch) * z, Math.cos(pitch) * z); camera.lookAt(mid);
  }
  camera.updateMatrixWorld();
  if (!game) for (const [text, p] of tags) {
    p.project(camera);
    const d = document.createElement('div');
    d.className = 'tag'; d.textContent = text; d.style.left = `${(p.x * 0.5 + 0.5) * 100}%`; d.style.top = `${Math.min(97, (-p.y * 0.5 + 0.5) * 100)}%`;
    document.body.append(d);
  }
  Object.assign(window, { __extra: { most: triangles, average: Math.round(far / views.length) } });
}
