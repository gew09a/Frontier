import * as THREE from 'three';
import type { DungeonDef, DungeonGround, GateDef } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, propGeometry, type Prop } from '../kit/prop.ts';
import type { LightAt } from './light.ts';
import { thingMaterial } from './material.ts';
import { cutStone, dice, oak, oakDark, rust, type Where } from './pieces/common.ts';
import { styleOf } from './styles.ts';
import { paintLight } from './things.ts';

/** Doors and what else bars the way. Each is one or two leaves with a hinge or a slot; open is 1, shut is 0. */
interface Leaf { mesh: THREE.Mesh; move(open: number, m: THREE.Mesh): void }
interface Gate { def: GateDef; leaves: Leaf[]; open: number; want: number; room: string }
export interface Gates { readonly object: THREE.Group; /** Ids of the ones that stand open. `snap`: without watching it move. */ set(open: readonly string[], snap: boolean): void; update(dt: number): void; refresh(rooms: ReadonlySet<string>): void; dispose(): void }

const boards = (w: number, h: number, x0: number): Poly[] => { const n = Math.max(2, Math.round(w / 0.34)); return Array.from({ length: n }, (_, i) => xf(block(w / n - 0.02, h, 0.12, { y0: 0 }), { p: [x0 + ((i + 0.5) * w) / n, 0, 0] })); };
/** Hinge at x = 0, the leaf runs to `w`. */
function leaf(w: number, h: number, great: boolean): Prop {
  const k = great ? 1.5 : 1, straps = [0.16, 0.5, 0.84].map((t) => xf(block(w * 0.94, 0.12 * k, 0.17), { p: [w * 0.48, h * t, 0] })), studs = [0.16, 0.5, 0.84].flatMap((t) => [0.2, 0.45, 0.7, 0.92].flatMap((u) => [-1, 1].map((s) => xf(loft([{ y: 0, r: 0.045 * k }, { y: 0.05, r: 0.012 }], { n: 7 }), { r: [(s * Math.PI) / 2, 0, 0], p: [w * u, h * t, s * 0.085] }))));
  const ring = [-1, 1].map((s) => tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI * 2; return [w - 0.34 + Math.sin(a) * 0.12 * k, h * 0.42 + Math.cos(a) * 0.12 * k, s * 0.13]; }), Array.from({ length: 9 }, () => 0.02 * k), 5));
  return [part(join(...boards(w, h, 0)), great ? oakDark : oak), part(join(...straps, ...studs, ...ring), rust)];
}
/** Between two of the irons that lie across, and where the lowest lies. */
const IRONS_M = 0.7, LOWEST_M = 0.4, ironsOf = (h: number): number => Math.round(h / IRONS_M);
/** The upright bars, and what lies across them, the lowest first. Two things, because a gate that goes up goes into the wall over it, or into nothing where there is none: see `move`. */
function grid(w: number, h: number, spikes: boolean): [Prop, Prop] {
  const n = Math.max(3, Math.round(w / 0.42)), bars = Array.from({ length: n + 1 }, (_, i) => xf(loft([{ y: spikes ? -0.12 : 0, r: spikes ? 0.004 : 0.04 }, { y: 0.12, r: 0.045 }, { y: h, r: 0.045 }], { n: 6 }), { p: [-w / 2 + (i * w) / n, 0, 0] }));
  return [[part(join(...bars), rust)], [part(join(...Array.from({ length: ironsOf(h) }, (_, i) => xf(block(w, 0.08, 0.1), { p: [0, LOWEST_M + i * IRONS_M, 0] }))), rust)]];
}

function leavesOf(g: GateDef, where: Where, make: (prop: Prop, off?: V3) => THREE.Mesh): Leaf[] {
  switch (g.kind) {
    case 'great_door': case 'door': {
      const two = g.w > 2.6, w = two ? g.w / 2 : g.w, great = g.kind === 'great_door';
      return (two ? [-1, 1] : [-1]).map((s) => {
        const mesh = make(leaf(w - 0.03, g.h, great), [(s * g.w) / 2, 0, 0]), base = mesh.rotation.y + (s > 0 ? Math.PI : 0);
        return { mesh, move: (o, m) => { m.rotation.y = base + s * o * 1.62; } };
      });
    }
    case 'portcullis': case 'bars': {
      // Nothing of it is ever seen above its lintel: the bars grow shorter, and one iron after the other is gone.
      const [bars, irons] = grid(g.w, g.h, g.kind === 'portcullis').map((q) => make(q)) as [THREE.Mesh, THREE.Mesh], y = bars.position.y, n = ironsOf(g.h), lift = (o: number): number => o * (g.h + 0.2);
      return [{ mesh: bars, move: (o, m) => { m.position.y = y + lift(o); m.scale.y = Math.max(0.01, 1 - lift(o) / g.h); m.visible = o < 0.985; } },
        { mesh: irons, move: (o, m) => { const q = m.geometry, all = q.index?.count ?? q.getAttribute('position').count, left = Math.max(0, Math.min(n, Math.ceil((g.h - LOWEST_M - lift(o)) / IRONS_M))); m.position.y = y + lift(o); q.setDrawRange(0, (all / n) * left); m.visible = o < 0.985 && left > 0; } }];
    }
    case 'secret': {
      // Looks like the wall it stands in, or like the back of a fireplace. It sinks into the floor.
      const st = cutStone(where), blocks: Poly[] = [], q = dice(5);
      for (let y = 0; y < g.h - 0.1; y += 0.46) for (let x = -g.w / 2; x < g.w / 2 - 0.05;) { const l = Math.min(0.5 + q() * 0.6, g.w / 2 - x); blocks.push(xf(block(l - 0.02, 0.44, 0.5 + q() * 0.05, { bev: 0.02 }), { p: [x + l / 2, y + 0.23, 0] })); x += l; }
      const mesh = make([part(join(...blocks), { ...st, c: (f) => (f.g % 5 === 0 ? where.style.wall.c[1] : where.style.wall.c[0]), surf: where.style.wall.surf })]), y = mesh.position.y;
      return [{ mesh, move: (o, m) => { m.position.y = y - o * (g.h + 0.1); m.visible = o < 0.985; } }];
    }
    case 'rubble': { const q = dice(9), mesh = make([part(join(...Array.from({ length: 26 }, () => { const k = 0.4 + q() * 0.6; return xf(rock(q, k, { cuts: 6 }), { p: [(q() - 0.5) * g.w, q() * g.h * 0.8, (q() - 0.5) * 1.1] }); })), cutStone(where))]), y = mesh.position.y; return [{ mesh, move: (o, m) => { m.position.y = y - o * (g.h + 0.6); m.visible = o < 0.985; } }]; }
    // Deep water is water (see water.ts); nothing stands there.
    case 'deep': return [];
  }
}

/** Frame around an opening: jambs and an arch. Never moves. */
function frame(g: GateDef, where: Where): Prop {
  if (g.kind === 'deep' || g.kind === 'secret' || g.kind === 'rubble') return [];
  const st = cutStone(where), post = (s: number): Poly => xf(block(0.5, g.h, 0.8, { y0: -0.1, bev: 0.05 }), { p: [s * (g.w / 2 + 0.02), 0, 0] }), arch = warp(block(g.w + 0.9, 0.5, 0.86, { bev: 0.05, n: 8 }), (x, y, z) => [x, y + g.h + 0.12 + 0.12 * Math.cos((x / g.w) * 2.6), z]);
  return [part(join(post(-1), post(1), arch), st)];
}

export function createGates(def: DungeonDef, g: DungeonGround, light: LightAt): Gates {
  const object = new THREE.Group(), gates: Gate[] = [], frames: { mesh: THREE.Mesh; room: string }[] = [], m = new THREE.Matrix4(), own: THREE.BufferGeometry[] = [];
  object.name = 'gates';
  for (const d of def.gates) {
    // It stands on its own storey: read off the ground floor, a door on a bridge would hang under the valley, and what one runs into would be nothing one sees.
    const tier = d.tier ? g.tiers.find((t) => t.id === d.tier) : undefined, room = (tier ? tier.at(d.x, d.z)?.room.id : undefined) ?? g.roomAt(d.x, d.z)?.id ?? def.rooms[0]!.id, where: Where = { style: styleOf(def.rooms.find((r) => r.id === room)!.style), tall: d.h, s: 1 }, y = (tier ?? g).height(d.x, d.z);
    const make = (prop: Prop, off: V3 = [0, 0, 0]): THREE.Mesh => {
      const s = Math.sin(d.yaw), c = Math.cos(d.yaw), mesh = new THREE.Mesh(undefined, thingMaterial()); mesh.name = `gate:${d.kind}`;
      mesh.position.set(d.x + off[0] * c + off[2] * s, y + off[1], d.z - off[0] * s + off[2] * c); mesh.rotation.y = d.yaw;
      mesh.updateMatrix(); m.copy(mesh.matrix);
      const raw = propGeometry(prop);
      raw.computeBoundingSphere();
      mesh.geometry = paintLight(raw, light, m, room); mesh.receiveShadow = true;
      own.push(mesh.geometry); object.add(mesh);
      return mesh;
    };
    const f = frame(d, where);
    if (f.length) { const mesh = make(f); mesh.name = `frame:${d.kind}`; frames.push({ mesh, room }); }
    const leaves = leavesOf(d, where, make), open = d.open ? 1 : 0, gate: Gate = { def: d, leaves, open, want: open, room };
    for (const l of leaves) l.move(open, l.mesh);
    if (leaves.length) gates.push(gate);
  }
  return {
    object,
    set(open, snap) { for (const q of gates) { q.want = open.includes(q.def.id) ? 1 : 0; if (snap && q.open !== q.want) { q.open = q.want; for (const l of q.leaves) l.move(q.open, l.mesh); } } },
    update(dt) {
      for (const q of gates) {
        if (q.open === q.want) continue;
        // What is held up by a chain falls; everything else has to be moved.
        const falls = q.want === 0 && (q.def.kind === 'portcullis' || q.def.kind === 'bars'), v = falls ? 2.8 : q.def.kind === 'secret' || q.def.kind === 'door' ? 0.8 : 0.45;
        q.open = q.want > q.open ? Math.min(1, q.open + dt * v) : Math.max(0, q.open - dt * v);
        const e = falls ? 1 - (1 - q.open) ** 2 : q.open * q.open * (3 - 2 * q.open);
        for (const l of q.leaves) l.move(e, l.mesh);
      }
    },
    refresh(rooms) { for (const f of frames) f.mesh.visible = rooms.has(f.room); for (const q of gates) for (const l of q.leaves) l.mesh.layers.mask = rooms.has(q.room) ? 1 : 0; },
    dispose() { for (const o of own) o.dispose(); },
  };
}
