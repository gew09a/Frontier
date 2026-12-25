import * as THREE from 'three';
import { createLightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * Contact sheets: many small pictures in one, each its own unit, moment and eye.
 *   ?mode=cells&cols=4&cells=unit~anim~t~yaw~pitch~size~label;…   what is left out comes from the cell before
 *   an eighth number says what height to look at, as a share of the body's: 0.92 is a face
 *   &sil=1 silhouettes   &game=9 as the player's camera sees it from so many metres away
 *   &unit=wyrm&anim=slam&from=0&to=1&n=8&yaw=60     a motion strip, without writing the cells out
 * `size` is half the height of the picture in metres; in the air (fly, hover, …) the camera goes along.
 */
interface Cell { unit: string; anim: string; t: number; yaw: number; pitch: number; size: number; label: string; /** Height one looks at, as a share of the body's own; 0: its middle. */ up: number }
const AIR = new Set(['hover', 'fly', 'cruise', 'climb', 'dive', 'bankL', 'bankR', 'sink']);
const flat = new THREE.MeshBasicMaterial({ color: '#15121c' });

export function cellScene(q: URLSearchParams, renderer: THREE.WebGLRenderer): void {
  const num = (k: string, d: number) => { const v = q.get(k); return v === null ? d : Number(v); };
  let prev: Cell = { unit: q.get('unit') ?? 'warrior', anim: q.get('anim') ?? 'ready', t: num('t', 0), yaw: num('yaw', 35), pitch: num('pitch', 10), size: num('size', 0), label: '', up: 0 };
  const list: Cell[] = [];
  if (q.has('cells')) for (const c of q.get('cells')!.split(';')) {
    const [unit, anim, t, yaw, pitch, size, label, up] = c.split('~');
    prev = { unit: unit || prev.unit, anim: anim || prev.anim, t: t ? Number(t) : prev.t, yaw: yaw ? Number(yaw) : prev.yaw, pitch: pitch ? Number(pitch) : prev.pitch, size: size ? Number(size) : prev.size, label: label ?? '', up: up ? Number(up) : prev.up };
    list.push(prev);
  } else { const n = num('n', 8), a = num('from', 0), b = num('to', 1); for (let i = 0; i < n; i++) { const t = a + ((b - a) * i) / Math.max(1, n - 1); list.push({ ...prev, t, label: `${Math.round(t * 1000)} ms` }); } }

  const cols = num('cols', Math.min(4, list.length)), rows = Math.ceil(list.length / cols), W = Math.floor(innerWidth / cols), H = Math.floor(innerHeight / rows), sil = q.has('sil'), game = num('game', 0);
  const sheet = document.createElement('canvas'); sheet.width = innerWidth; sheet.height = innerHeight;
  sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  const ctx = sheet.getContext('2d')!;
  renderer.setSize(W, H, false);
  const finish = createFinish(renderer); finish.setSize(W, H);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(game ? 58 : 24, W / H, 0.1, 600), rig = createLightRig(num('shade', 14));
  scene.background = new THREE.Color(sil ? '#e8e2d2' : q.get('sky') ?? '#9aa38c');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: q.get('floor') ?? '#8b9058' })); floor.receiveShadow = true;
  if (!sil) scene.add(rig.group, floor);
  let most = 0;
  list.forEach((c, i) => {
    const v = spawnUnit(c.unit), inAir = AIR.has(c.anim);
    const lift = inAir ? num('up', 9) : 0;
    simulate(v, c.unit, c.anim, c.t);
    v.object.position.y += lift;
    scene.add(v.object); floor.visible = !inAir || q.has('ground');
    most = Math.max(most, v.triangles);
    if (sil) v.object.traverse((o) => { if (o instanceof THREE.Mesh) o.material = flat; });
    // A corpse is looked at where it lies, a flyer where it flies.
    const size = c.size || v.height * 0.72, at = new THREE.Vector3(0, lift + (c.anim === 'takeoff' || c.anim === 'land' ? size * 0.62 : c.up ? v.height * c.up : Math.min(size * 0.8, v.height * 0.5)), 0), ya = c.yaw * Math.PI / 180, pi = c.pitch * Math.PI / 180, dist = game || size / Math.tan((camera.fov * Math.PI) / 360);
    rig.follow(at);
    camera.position.set(Math.sin(ya) * Math.cos(pi), Math.sin(pi), Math.cos(ya) * Math.cos(pi)).multiplyScalar(dist).add(at); camera.lookAt(at); camera.updateMatrixWorld();
    if (sil) renderer.render(scene, camera); else finish.render(scene, camera);
    ctx.drawImage(renderer.domElement, (i % cols) * W, Math.floor(i / cols) * H, W, H);
    const text = c.label || (q.has('mute') ? '' : `${c.unit} ${c.anim} ${c.t}`);
    ctx.font = '600 12px system-ui'; ctx.fillStyle = sil ? '#333' : '#fff8e6'; ctx.shadowColor = '#000'; ctx.shadowBlur = sil ? 0 : 3;
    ctx.fillText(text, (i % cols) * W + 8, Math.floor(i / cols) * H + H - 8); ctx.shadowBlur = 0;
    scene.remove(v.object); v.dispose();
  });
  Object.assign(window, { __extra: { triangles: most } });
}
