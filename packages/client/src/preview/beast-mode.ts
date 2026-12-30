import * as THREE from 'three';
import { createLightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * Creatures of the game in a row, at the size they have in the game, with a person between them (cast/beasts.ts):
 *   ?mode=beasts&rows=front:wild_low_wolf,bear|front:dog,front:wild_shawl      a line of the picture for every |
 *   &anim=idle&t=0.4&yaw=38   &night   &box=1: name plate, circle on the ground and hit area, as the game takes them   &floor=5c6248
 * An enemy with ~ takes a pose of its own: bear~chase~0.3. `models=old` for the old bodies.
 */
export function beastScene(q: URLSearchParams, renderer: THREE.WebGLRenderer): void {
  const rows = (q.get('rows') ?? 'wolf,bear').split('|').map((r) => r.split(',').filter(Boolean)), W = innerWidth, H = Math.floor(innerHeight / rows.length), yaw = (Number(q.get('yaw') ?? 38) * Math.PI) / 180;
  const sheet = document.createElement('canvas'); sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  const g = sheet.getContext('2d')!, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(16, W / H, 0.5, 400), finish = createFinish(renderer), floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: `#${q.get('floor') ?? '7d8452'}` }));
  renderer.setSize(W, H, false); finish.setSize(W, H); floor.receiveShadow = true; scene.add(floor); scene.background = new THREE.Color(q.has('night') ? '#1a2440' : '#aeb9b4');
  rows.forEach((row, line) => {
    const all: THREE.Object3D[] = [], labels: { x: number; text: string; top: number }[] = []; let x = 0;
    for (const u of ['warrior', ...row]) {
      const [unit = '', anim = q.get('anim') ?? 'idle', t = q.get('t') ?? '0.4'] = u.split('~'), v = spawnUnit(unit); simulate(v, unit, unit === 'warrior' ? 'idle' : anim, Number(t));
      const wide = Math.max(0.55, v.radius, v.height * 0.42); x += wide; v.object.position.x = x; v.object.position.z = 0; v.object.rotation.y = yaw; scene.add(v.object); all.push(v.object); labels.push({ x, text: `${unit}  ${v.height.toFixed(2)} m  r ${v.radius.toFixed(2)}`, top: v.height });
      if (q.has('box')) {
        const line2 = new THREE.LineBasicMaterial({ color: '#ff5030' }), ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(Math.sin((i / 20) * Math.PI) * v.radius, 0.03, Math.cos((i / 20) * Math.PI) * v.radius))), line2), top = ring.clone(); top.position.set(x, v.height, 0); ring.position.x = x;
        const spots = (['muzzle', 'head', 'chest'] as const).map((n, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: ['#ffd020', '#40c0ff', '#60ff60'][i]!, depthTest: false })); m.renderOrder = 9; v.getAnchor(n, m.position); return m; });
        scene.add(ring, top, ...spots); all.push(ring, top, ...spots);
      }
      x += wide;
    }
    const rig = createLightRig(Math.max(10, x)), mid = new THREE.Vector3(x / 2, 0, 0), tops = Math.max(...labels.map((l) => l.top)), t = Math.tan((camera.fov * Math.PI) / 360), d = Math.max((x / 2) / (t * (W / H)), (tops * 0.62) / t) * 1.04;
    rig.follow(mid); if (q.has('night')) { rig.sun.color.set('#a9c4ff'); rig.sun.intensity = 0.9; rig.hemi.color.set('#5670b8'); rig.hemi.groundColor.set('#38406a'); rig.hemi.intensity = 1; }
    scene.add(rig.group); camera.position.set(mid.x, tops * 0.5 + d * 0.12, d); camera.lookAt(mid.x, tops * 0.47, 0); camera.updateMatrixWorld(); finish.render(scene, camera);
    g.drawImage(renderer.domElement, 0, line * H, W, H); g.font = '600 12px system-ui'; g.fillStyle = '#fff8e6'; g.shadowColor = '#000'; g.shadowBlur = 3; g.textAlign = 'center';
    labels.forEach((l, i) => { const p = new THREE.Vector3(l.x, 0, 0).project(camera); g.fillText(l.text, ((p.x + 1) / 2) * W, line * H + H - (i % 2 ? 6 : 22)); }); g.shadowBlur = 0;
    scene.remove(rig.group, ...all);
  });
  Object.assign(window, { __tiled: true });
}
