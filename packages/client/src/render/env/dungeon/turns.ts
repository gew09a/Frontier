import * as THREE from 'three';
import { turnShare, type DungeonDef, type DungeonGround, type WireDungeon, type WireTurn } from '@frontier/shared';
import type { LightAt } from './light.ts';
import { shellMaterial } from './material.ts';
import { chance, createLitMesh, mixLay, type Lay } from './mesh.ts';
import type { Surface } from '../../materials/surfaces.ts';

/**
 * Floors that turn: a ring let into the floor, of pieces that taper toward the middle, between two bands of iron. At rest one
 * sees what it is; when it goes round, it goes as fast as it carries (shared/src/dungeons/turns.ts).
 */
interface Look { a: string; b: string; surf: Surface; band: string }
const TURNS: Readonly<Record<string, Look>> = {
  boards: { a: '#6a5640', b: '#4f3f2f', surf: 'timber', band: '#3f3a36' },
  parquet: { a: '#6b4030', b: '#4a2b22', surf: 'timber', band: '#8f6c3a' },
  staging: { a: '#7d5a33', b: '#5e4224', surf: 'timber', band: '#4a3a2a' },
  stone: { a: '#7c786b', b: '#5f5c52', surf: 'stone', band: '#4a463f' },
  rings: { a: '#7a5230', b: '#553720', surf: 'bark', band: '#a8752c' },
};
export interface Turns { readonly object: THREE.Group; set(state: WireDungeon['turning']): void; update(dt: number, now: number): void; refresh(rooms: ReadonlySet<string>): void; dispose(): void }

const LIFT = 0.035, WIDE = 1.25;

export function createTurns(def: Pick<DungeonDef, 'turns'>, g: Pick<DungeonGround, 'height' | 'roomAt'>, light: LightAt): Turns {
  const object = new THREE.Group(), l = new Float32Array(3), lay: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
  object.name = 'turns';
  const list = (def.turns ?? []).map((t) => {
    const mid = (t.from + t.to) / 2, y = g.height(t.x, t.z + mid), room = g.roomAt(t.x, t.z + mid)?.id ?? '', look = TURNS[t.look ?? 'stone'] ?? TURNS.stone!;
    // It goes round, so it cannot have the shadow of one place on it: the mean of what falls on the whole of it.
    const mean = [0, 0, 0], N = 12;
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; light(t.x + Math.sin(a) * mid, y + 0.05, t.z + Math.cos(a) * mid, 0, 1, 0, room, l); for (const k of [0, 1, 2] as const) mean[k]! += l[k]! / N; }
    const mesh = createLitMesh((_x, _y, _z, _nx, _ny, _nz, _room, out) => { out[0] = mean[0]!; out[1] = mean[1]!; out[2] = mean[2]!; return out; });
    const n = Math.max(8, Math.round((mid * Math.PI * 2) / WIDE)), at = (r: number, a: number): [number, number, number] => [Math.sin(a) * r, 0, Math.cos(a) * r];
    for (let i = 0; i < n; i++) {
      const a0 = ((i + 0.03) / n) * Math.PI * 2, a1 = ((i + 0.97) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      mixLay(look.a, look.b, chance(i, t.to), 0.86 + 0.28 * chance(i, 7), look.surf, lay);
      mesh.face([...at(t.from + 0.14, a0), ...at(t.to - 0.16, a0), ...at(t.to - 0.16, am), ...at(t.to - 0.16, a1), ...at(t.from + 0.14, a1), ...at(t.from + 0.14, am)], 0, 1, 0, lay, room);
    }
    const m = Math.max(24, n * 2);
    for (const [r0, r1] of [[t.from, t.from + 0.13], [t.to - 0.15, t.to]] as const) for (let i = 0; i < m; i++) {
      const a0 = (i / m) * Math.PI * 2, a1 = ((i + 1) / m) * Math.PI * 2;
      // A stud every so often: without it one would not see a plain band move.
      mixLay(look.band, '#1f1c19', i % 4 === 0 ? 0.7 : 0.1, 1, 'metal', lay);
      mesh.face([...at(r0, a0), ...at(r1, a0), ...at(r1, a1), ...at(r0, a1)], 0, 1, 0, lay, room);
    }
    const o = new THREE.Mesh(mesh.build()!, shellMaterial(null, false));
    o.name = `turn:${t.id}`; o.position.set(t.x, y + LIFT, t.z); o.receiveShadow = true;
    object.add(o);
    return { t, o, room };
  });
  let state: Readonly<Record<string, WireTurn>> = {};
  return {
    object,
    set(next) { state = next ?? {}; },
    update(dt, now) { for (const { t, o } of list) { const w = state[t.id]; if (w) o.rotation.y = (o.rotation.y + (t.mps / t.to) * turnShare(w, now) * dt) % (Math.PI * 2); } },
    refresh(rooms) { for (const { o, room } of list) o.visible = rooms.has(room); },
    dispose() { for (const { o } of list) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } },
  };
}
