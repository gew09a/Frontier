import * as THREE from 'three';
import { GATHER_BEATS, GATHER_MS, TRADES, WORK_BEATS, materialOf, type TradeId } from '@frontier/shared/crafts';
import { createWorldBatch } from '../render/env/frontier/batch.ts';
import { propGeometrySliced } from '../render/env/kit/prop.ts';
import { createLightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';
import { nodeProp } from '../render/crafts/models.ts';
import { toonStructureMaterial } from '../render/materials/index.ts';
import { simulate, spawnUnit } from './simulate.ts';

/**
 * What there is to take and how one works at it: a row for each, first from ten metres off, then the blows one after the other, seen
 * past the shoulder as in the game, and last what is left. A white dot is where sparks and chips come from.
 *   ?mode=craft&list=bloom,lark_ash,nettle,hide,smith,leatherworker[&unit=warrior][&yaw=140][&side]   `side`: the blows from his left, to see what they land on. `bare`: nobody in the way
 */
const WORK: Readonly<Record<string, readonly [clip: string, tool: string, off: number, high: number, land: number]>> = {
  metal: ['mine', 'tool_pick/iron', 1.8, 0.62, 0.9], timber: ['hew', 'tool_hatchet/iron', 0.95, 0.46, 0.2], fibre: ['reap', 'tool_hook/iron', 1.6, 0.42, 0.8],
  smith: ['forge', 'tool_hammer/iron', 1.1, 0.98, 0], leatherworker: ['stitch', 'tool_awl/walnut', 1.2, 1.02, 0], hide: ['flay', 'tool_knife/iron', 1, 0.35, 0.3],
};
const LARGE: Readonly<Record<string, number>> = { metal: 1.32, timber: 1.12, fibre: 1.22 };

export function craftScene(q: URLSearchParams, renderer: THREE.WebGLRenderer): void {
  const list = (q.get('list') ?? 'bloom,lark_ash,nettle,smith,leatherworker').split(','), unit = q.get('unit') ?? 'warrior', turn = (Number(q.get('yaw') ?? 145) * Math.PI) / 180, cols = 6;
  const W = Math.floor(innerWidth / cols), H = Math.floor(innerHeight / list.length), sheet = document.createElement('canvas'), ctx = sheet.getContext('2d')!;
  sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  renderer.setSize(W, H, false);
  const finish = createFinish(renderer), camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 200); finish.setSize(W, H);
  list.forEach((id, row) => {
    const m = materialOf(id), station = m ? null : (id as TradeId), [clip, tool, off, high, land] = WORK[m ? m.family : id]!, ms = station && station in TRADES ? TRADES[station].ms : GATHER_MS, beats = station ? WORK_BEATS : GATHER_BEATS;
    const scene = new THREE.Scene(), rig = createLightRig(14); scene.background = new THREE.Color('#9aa38c');
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#7b8052' })); floor.receiveShadow = true; scene.add(rig.group, floor);
    const shape = (taken: boolean): THREE.Mesh => { const next = propGeometrySliced(nodeProp(m!, 1, taken), 4000); let g = next(); while (!g) g = next(); const o = new THREE.Mesh(g, toonStructureMaterial()); o.castShadow = o.receiveShadow = true; o.position.set(0, m!.family === 'metal' ? -0.12 : -0.03, off); o.scale.setScalar(LARGE[m!.family] ?? 1); o.rotation.y = m!.family === 'timber' ? Math.PI / 2 : Math.PI; return o; };
    const whole = m ? shape(false) : null, rest = m ? shape(true) : null;
    if (station) { const batch = createWorldBatch(60, ['smithy_room', 'armory_room']); batch.add(station === 'smith' ? 'smithy_room' : 'armory_room', 0, 0, 0, off, Math.PI, 1, 1, 1, 400, 900); batch.refresh(); scene.add(batch.mesh); }
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035), new THREE.MeshBasicMaterial({ color: '#ffffff' })); dot.position.set(0, high, off - land); scene.add(dot);
    if (whole) scene.add(whole);
    rig.follow(new THREE.Vector3(0, 0.6, off / 2));
    const times = [-1, beats[0]! - 0.09, beats[0]!, beats[1]!, beats[2]!, 0.99];
    times.forEach((p, col) => {
      const v = spawnUnit(unit); v.object.visible = !q.has('bare'); v.setTool?.(`mainhand/${tool}`); const far = col === 0, last = col === cols - 1, look = q.has('side') && !far ? (90 * Math.PI) / 180 : turn;
      if (p < 0) simulate(v, unit, 'idle', 0); else simulate(v, unit, `cast:${clip}`, (p * ms) / 1000, ms);
      if (last && whole && rest) { scene.remove(whole); scene.add(rest); }
      v.object.position.set(far ? -1.9 : 0, 0, far ? off - 0.6 : 0); dot.visible = !far && !q.has('bare'); scene.add(v.object);
      const at = new THREE.Vector3(0, 0.75, off * 0.55), d = far ? 11 : 5, pitch = 0.24;
      camera.position.set(Math.sin(look) * Math.cos(pitch) * d, 0.75 + Math.sin(pitch) * d, at.z + Math.cos(look) * Math.cos(pitch) * d); camera.lookAt(at); camera.updateMatrixWorld();
      finish.render(scene, camera);
      ctx.drawImage(renderer.domElement, col * W, row * H, W, H);
      ctx.font = '600 12px system-ui'; ctx.fillStyle = '#fff8e6'; ctx.shadowColor = '#000'; ctx.shadowBlur = 3; ctx.fillText(far ? `${id}, from 11 m` : last ? 'what is left' : `${Math.round(p * ms)} ms`, col * W + 8, row * H + H - 8); ctx.shadowBlur = 0;
      scene.remove(v.object); v.dispose();
    });
  });
}
