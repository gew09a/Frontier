import * as THREE from 'three';
import { CLASS_IDS, type ClassId } from '@frontier/shared';
import { createCharacter, type FrontierCharacter } from '../render/characters/index.ts';
import { suit } from '../render/characters/outfits/dress.ts';
import { familiesOf, STYLES, type StyleDef } from '../render/characters/outfits/contract.ts';
import type { Looks } from '../render/characters/outfits/types.ts';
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
 */
interface Ctx { q: URLSearchParams; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer }
const HOME: Readonly<Record<string, ClassId>> = { cloth: 'mage', leather: 'ranger', mail: 'warrior', cloak: 'ranger', bow: 'ranger', quiver: 'ranger', staff: 'mage', wand: 'mage', orb: 'mage', tome: 'mage' };
const OFF = new Set(['shield', 'offblade', 'orb', 'tome', 'quiver']), CLOTHES = new Set(['cloth', 'leather', 'mail']);

export interface Dressed { cls: ClassId; seed: number; looks: Looks; label: string }
export function readPerson(s: string): Dressed {
  const cut = s.indexOf(':'), who = cut < 0 ? s : s.slice(0, cut), what = cut < 0 ? '' : s.slice(cut + 1), [cls = '', seed] = who.split('#');
  const looks: Record<string, string> = {};
  for (const g of what.split('+').filter(Boolean)) {
    if (g.startsWith('-')) { delete looks[g.slice(1)]; continue; }
    const p = g.split('/');
    if (p.length === 3) looks[p[0]!] = g; else Object.assign(looks, suit(p[0]!, p[1] ?? STYLES[p[0]!]?.palettes[0] ?? 'undyed'));
  }
  return { cls: (CLASS_IDS as readonly string[]).includes(cls) ? (cls as ClassId) : 'warrior', seed: Number(seed ?? 1), looks, label: what.split('+')[0] || cls };
}
function kindRow(q: URLSearchParams): Dressed[] {
  const kind = q.get('kind')!, cls = (q.get('cls') as ClassId | null) ?? HOME[kind] ?? 'warrior', pal = q.get('pal'), more = q.get('more') ?? '';
  const styles: readonly StyleDef[] = q.has('special') ? Object.values(STYLES).filter((s) => s.kind === kind && s.like) : familiesOf(kind as StyleDef['kind']);
  return styles.map((s, i) => {
    const p = pal ?? s.palettes[Number(q.get('n') ?? i) % s.palettes.length]!, own = CLOTHES.has(kind) ? `${s.id}/${p}` : `${kind === 'cloak' ? 'back' : OFF.has(kind) ? 'offhand' : 'mainhand'}/${s.id}/${p}`;
    return { ...readPerson(`${cls}#${i + 1}:${more ? `${more}+` : ''}${own}`), label: `${s.id} / ${p}` };
  });
}

export function wearScene({ q, scene, camera }: Ctx): void {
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
