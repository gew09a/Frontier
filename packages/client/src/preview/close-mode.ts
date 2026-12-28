import * as THREE from 'three';
import { stamp } from '../render/env/kit/index.ts';
import { KIT, type KitId } from '../render/env/kit/structures.ts';
import { createLightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';
import { joiner } from '../render/materials/kitPage.ts';
import { createMeshBuilder } from '../render/materials/geo/index.ts';
import { toonBatchMaterial } from '../render/materials/index.ts';
import { readPerson } from './wear-mode.ts';
import { createCharacter } from '../render/characters/index.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * Close-ups, many in one picture: is an edge round, does a thing sit in the ground, what does it cost.
 *   ?mode=close&cols=4&list=<what>~yaw~pitch~half height~up~side~label;…
 * `what` is a model of the kit (barrels:0, with a + the far version), a unit (u.wolf, u.villager.walk)
 * or somebody dressed (w.warrior:mail/…).
 */
export function closeScene(q: URLSearchParams, renderer: THREE.WebGLRenderer): void {
  const num = (k: string, d: number) => Number(q.get(k) ?? d), list = q.get('list')!.split(';').filter(Boolean);
  const cols = num('cols', Math.min(4, list.length)), rows = Math.ceil(list.length / cols), W = Math.floor(innerWidth / cols), H = Math.floor(innerHeight / rows);
  const sheet = document.createElement('canvas'); sheet.width = innerWidth; sheet.height = innerHeight;
  sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  const ctx = sheet.getContext('2d')!, tris: Record<string, number> = {};
  renderer.setSize(W, H, false);
  const finish = createFinish(renderer); finish.setSize(W, H);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, W / H, 0.05, 600);
  scene.background = new THREE.Color('#9aa4a4');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#5c6248' })); floor.receiveShadow = true;
  scene.add(floor);
  list.forEach((text, i) => {
    const [what = '', yaw = '35', pitch = '14', size = '1.2', up = '', side = '0', label = ''] = text.split('~'), half = Number(size), rig = createLightRig(Math.max(4, half * 2.6));
    scene.add(rig.group);
    let thing: THREE.Object3D, high = 1, n = 0;
    if (what.startsWith('u.') || what.startsWith('w.')) {
      const [name, anim = 'idle'] = what.slice(2).split('!'), p = what.startsWith('w.') ? readPerson(name!) : null;
      const v = p ? createCharacter({ kind: 'player', def: p.cls, seed: p.seed * 7919, scale: 1, level: 1, gear: p.looks }) : spawnUnit(name!);
      simulate(v, p ? p.cls : name!, anim, 0.2); thing = v.object; high = v.height; n = v.triangles;
    } else {
      const far = what.endsWith('+'), [kind, v] = (far ? what.slice(0, -1) : what).split(':'), mb = createMeshBuilder(false);
      stamp(mb, KIT[kind as KitId].build(Number(v ?? 0), far ? 1 : 0), { p: [0, 0, 0] });
      const cut = joiner.carved?.(kind as KitId, Number(v ?? 0), far ? 1 : 0), m = new THREE.Mesh(cut ?? mb.build(false), toonBatchMaterial()); if (cut) n = cut.index!.count / 3; m.castShadow = m.receiveShadow = true; thing = m; n ||= mb.triangles;
      m.geometry.computeBoundingBox(); high = m.geometry.boundingBox!.max.y;
    }
    tris[what] = n; scene.add(thing);
    const a = (Number(yaw) * Math.PI) / 180, b = (Number(pitch) * Math.PI) / 180, d = half / Math.tan((camera.fov * Math.PI) / 360), at = new THREE.Vector3(Math.cos(a) * Number(side), up === '' ? high * 0.5 : Number(up), -Math.sin(a) * Number(side));
    rig.follow(at);
    camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d).add(at); camera.lookAt(at); camera.updateMatrixWorld();
    finish.render(scene, camera);
    ctx.drawImage(renderer.domElement, (i % cols) * W, Math.floor(i / cols) * H, W, H);
    ctx.font = '600 12px system-ui'; ctx.fillStyle = '#fff8e6'; ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
    ctx.fillText(`${label || what}  ${n}`, (i % cols) * W + 8, Math.floor(i / cols) * H + H - 8); ctx.shadowBlur = 0;
    scene.remove(thing, rig.group);
  });
  Object.assign(window, { __extra: { tris } });
}
