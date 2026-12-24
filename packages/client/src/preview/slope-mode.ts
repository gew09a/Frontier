import * as THREE from 'three';
import { FOOTPRINTS, growthDef, type ScatterKind, type StructureKind } from '@frontier/shared';
import { createWorldBatch } from '../render/env/frontier/batch.ts';
import { KIT, type KitId } from '../render/env/kit/structures.ts';
import { createLightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';

/**
 * What stands on a hill: the same trees on slopes of different steepness, a rock, a crate and a fence that runs uphill.
 *   ?mode=slope&deg=12,27,40&eye=side|below|foot&list=oak:0,fir:0,birch:0[&size=5]
 * One column per slope, one row per eye. Everything is put down by the rules of the game (env/lie.ts).
 */
const RULES = import.meta.glob('../render/env/lie.ts', { eager: true }) as Record<string, typeof import('../render/env/lie.ts') | undefined>;
export function slopeScene(q: URLSearchParams, renderer: THREE.WebGLRenderer): void {
  const rules = Object.values(RULES)[0], degs = (q.get('deg') ?? '12,27,40').split(',').map(Number), eyes = (q.get('eye') ?? 'below,side').split(','), list = (q.get('list') ?? 'oak:0,fir:0,birch:0').split(',').map((s) => s.split(':')), size = Number(q.get('size') ?? 5);
  const W = Math.floor(innerWidth / degs.length), H = Math.floor(innerHeight / eyes.length), sheet = document.createElement('canvas'), ctx = sheet.getContext('2d')!;
  sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  renderer.setSize(W, H, false);
  const finish = createFinish(renderer); finish.setSize(W, H);
  const kinds = [...new Set([...list.map(([k]) => k as KitId), 'boulder', 'fence', 'crates', 'bush'] as KitId[])];
  degs.forEach((deg, i) => {
    const t = Math.tan((deg * Math.PI) / 180), height = (x: number, z: number): number => -z * t + 0.12 * Math.sin(x * 0.9) + 0.1 * Math.sin(z * 0.7), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 400), rig = createLightRig(16);
    scene.background = new THREE.Color('#9aa4a4');
    const land = new THREE.PlaneGeometry(90, 90, 120, 120).rotateX(-Math.PI / 2), p = land.getAttribute('position');
    for (let k = 0; k < p.count; k++) p.setY(k, height(p.getX(k), p.getZ(k)));
    land.computeVertexNormals();
    const floor = new THREE.Mesh(land, new THREE.MeshToonMaterial({ color: '#5c6248' })); floor.receiveShadow = true;
    const batch = createWorldBatch(60, kinds);
    const tree = (kind: string, v: number, x: number, z: number, s = 1): void => {
      const lie = rules?.lieOf(height, x, z, rules.footOf(kind as ScatterKind, s)), tall = growthDef(kind as ScatterKind).h > 5;
      batch.add(kind as KitId, v % KIT[kind as KitId].variants, x, (lie?.y ?? height(x, z)) - 0.05, z, 0.6 + x, s, s, s, 400, 900, lie, lie ? rules!.leaning(lie, tall) : undefined);
    };
    list.forEach(([k, v], j) => tree(k!, Number(v ?? 0), (j - (list.length - 1) / 2) * size * 0.92, 0));
    tree('boulder', 1, -size * 1.55, size * 0.35);
    { const lie = rules?.lieOf(height, size * 1.45, size * 0.7, 0.9), y = lie?.y ?? height(size * 1.45, size * 0.7); batch.add('bush', 0, size * 1.45, y - 0.08, size * 0.7, 1, 1, 1, 1, 400, 900, lie); }
    { const x = size * 0.5, z = size * 0.8, lie = rules?.lieOfThing(height, 'crates', x, z, 1); batch.add('crates', 0, x, lie?.y ?? height(x, z), z, 0.3, 1, 1, 1, 400, 900, lie); }
    const f = FOOTPRINTS['fence' as StructureKind], hx = f.k === 'box' ? f.hx : 1.5;
    for (let j = 0; j < 4; j++) {
      const x = size * 1.95, z = size * 0.9 - j * hx * 2, yaw = Math.PI / 2, lie = rules?.lieOfRow(height, x, z, yaw, hx), a = height(x, z - hx), b = height(x, z + hx);
      batch.add('fence', j % KIT.fence.variants, x, lie ? lie.y - 0.03 : Math.min(height(x, z), Math.min(a, b) + 0.2 * Math.abs(a - b)), z, yaw, 1, 1, 1, 400, 900, lie);
    }
    batch.refresh(0, 0); scene.add(floor, batch.mesh, rig.group); rig.follow(new THREE.Vector3(0, 0, 0));
    eyes.forEach((eye, r) => {
      const [from, to] = eye === 'side' ? [[size * 4.6, 1.8 + height(size * 4.6, size * 0.4), size * 1.2], [0, 1.4, 0]] : eye === 'foot' ? [[size * 0.35, height(0, size * 1.25) + 1.3, size * 1.25], [0, 0.6, 0]] : [[0, height(0, size * 4.4) + 1.7, size * 4.4], [0, 1.6, 0]];
      camera.position.set(from![0]!, from![1]!, from![2]!); camera.lookAt(to![0]!, to![1]!, to![2]!); camera.updateMatrixWorld();
      finish.render(scene, camera);
      ctx.drawImage(renderer.domElement, i * W, r * H, W, H);
      ctx.font = '600 13px system-ui'; ctx.fillStyle = '#fff8e6'; ctx.shadowColor = '#000'; ctx.shadowBlur = 3; ctx.fillText(`${deg} degrees, ${eye}`, i * W + 8, r * H + H - 8); ctx.shadowBlur = 0;
    });
  });
}
