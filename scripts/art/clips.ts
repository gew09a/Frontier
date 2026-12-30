import type { ArtClip } from '../../packages/client/src/render/models/format.ts';
import type { Glb } from './glb.ts';
import type { Entry } from './manifest.ts';
import { back, times, turned, type Bones, type Quat } from './meshes.ts';

const FPS = 30;
/** What may be lost by keeping fewer pictures of a clip than were delivered: a sixth of a degree at a joint, a millimetre at a bone that moves. */
const TURN_MAX = 0.003, MOVE_MAX = 0.001;
export interface Made { name: string; clip: Omit<ArtClip, 'file' | 'at'>; turns: Float32Array; moves: Float32Array; swells: Float32Array }

export function clipsOf(glb: Glb, b: Bones, e: Entry, note: (s: string) => void): Made[] {
  return (glb.doc.animations ?? []).map((a) => {
    const name = (a.name ?? '').toLowerCase(), said = e.clips[a.name ?? ''] ?? {}, turnOf = new Map<number, Quat[]>(), moveOf = new Map<number, [number, number, number][]>(), swellOf = new Map<number, [number, number, number][]>();
    const secs = Math.max(...a.samplers.map((s) => glb.read(s.input).at(-1)!)), n = Math.round(secs * FPS) + 1;
    for (const c of a.channels) {
      const s = a.samplers[c.sampler]!, node = glb.doc.nodes[c.target.node]!, i = b.named.get(node.name ?? ''); if (i === undefined) { note(`${name} moves ${node.name}, which is no bone`); continue; }
      const t = glb.read(s.input), v = glb.read(s.output), wide = c.target.path === 'rotation' ? 4 : 3, p = b.bones[i]!.parent, up: Quat = p < 0 ? [0, 0, 0, 1] : b.rest[p]!;
      if (s.interpolation === 'CUBICSPLINE') throw new Error(`${name}: curves; deliveries come with plain pictures, one after another`);
      if (c.target.path !== 'rotation' && c.target.path !== 'translation' && c.target.path !== 'scale') continue;
      const at = (sec: number): number[] => {
        let k = 0; while (k < t.length - 2 && t[k + 1]! < sec) k++;
        const l = Math.min(k + 1, t.length - 1), f = l === k ? 0 : Math.max(0, Math.min(1, (sec - t[k]!) / (t[l]! - t[k]!))), side = wide === 4 && [0, 1, 2, 3].reduce((x, q) => x + v[k * 4 + q]! * v[l * 4 + q]!, 0) < 0 ? -1 : 1;
        return Array.from({ length: wide }, (_, q) => v[k * wide + q]! * (1 - f) + side * v[l * wide + q]! * f);
      };
      // Said for bones that stand straight at rest: see Bones.rest.
      if (wide === 4) {
        const own = back(b.rest[i]!), list: Quat[] = [];
        for (let k = 0; k < n; k++) { const q = at(k / FPS), l = Math.hypot(...q) || 1; let r = times(times(up, [q[0]! / l, q[1]! / l, q[2]! / l, q[3]! / l]), own); const was = list[k - 1]; if (was && was[0] * r[0] + was[1] * r[1] + was[2] * r[2] + was[3] * r[3] < 0) r = [-r[0], -r[1], -r[2], -r[3]]; list.push(r); }
        turnOf.set(i, list);
      } else if (c.target.path === 'scale') {
        if (Math.abs(b.rest[i]![3]) < 0.999) note(`${name} makes ${node.name} larger or smaller, a bone that is turned at rest; its sides may be mixed up`);
        swellOf.set(i, Array.from({ length: n }, (_, k) => at(k / FPS) as [number, number, number]));
      } else {
        // As far as it is from where this file has it at rest: a relative may have the same bone somewhere else.
        const home = node.translation ?? [0, 0, 0];
        moveOf.set(i, Array.from({ length: n }, (_, k) => { const m = at(k / FPS); return turned(up, [m[0]! - home[0]!, m[1]! - home[1]!, m[2]! - home[2]!]); }));
      }
    }
    const apart = (p: Quat, q: Quat): number => 2 * Math.acos(Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3])));
    // Nobody turns a joint by a third of a circle in a thirtieth of a second: that is a leg that has been turned inside out.
    for (const [i, l] of turnOf) for (let k = 1; k < n; k++) { const a = apart(l[k - 1]!, l[k]!); if (a > 1.6) note(`${name}: ${b.bones[i]!.name} turns by ${Math.round((a * 180) / Math.PI)} degrees between frame ${k - 1} and ${k}`); }
    const still: ArtClip['still'] = [], turns: number[] = [], moves: number[] = [], swells: number[] = [];
    for (const [i, l] of turnOf) if (l.every((q) => apart(q, l[0]!) < 0.002)) { if (apart(l[0]!, [0, 0, 0, 1]) > 0.002) still.push([i, ...l[0]!.map((x) => Number(x.toFixed(5))) as Quat]); } else turns.push(i);
    for (const [i, l] of moveOf) if (l.some((m) => Math.hypot(...m) > 0.0005)) moves.push(i);
    for (const [i, l] of swellOf) if (l.some((m) => m.some((v) => Math.abs(v - 1) > 0.004))) swells.push(i);
    // As few pictures as will do.
    let step = 1;
    for (const s of [6, 5, 4, 3, 2]) if ((n - 1) % s === 0 && (n - 1) / s >= 2 && fits(s)) { step = s; break; }
    function fits(s: number): boolean {
      for (let k = 0; k < n; k++) {
        const f = (k % s) / s, lo = k - (k % s), hi = Math.min(n - 1, lo + s); if (f === 0) continue;
        for (const i of turns) { const l = turnOf.get(i)!, p = l[lo]!, q = l[hi]!, m = p.map((x, c) => x * (1 - f) + q[c]! * f) as Quat, h = Math.hypot(...m); if (apart(m.map((x) => x / h) as Quat, l[k]!) > TURN_MAX) return false; }
        for (const [of, most, list] of [[moveOf, MOVE_MAX, moves], [swellOf, 0.006, swells]] as const) for (const i of list) { const l = of.get(i)!, p = l[lo]!, q = l[hi]!; if (Math.hypot(...p.map((x, c) => x * (1 - f) + q[c]! * f - l[k]![c]!)) > most) return false; }
      }
      return true;
    }
    const keys = (n - 1) / step + 1, T = new Float32Array(keys * turns.length * 4), M = new Float32Array(keys * moves.length * 3), S = new Float32Array(keys * swells.length * 3);
    for (let k = 0; k < keys; k++) { turns.forEach((i, c) => T.set(turnOf.get(i)![k * step]!, (k * turns.length + c) * 4)); moves.forEach((i, c) => M.set(moveOf.get(i)![k * step]!, (k * moves.length + c) * 3)); swells.forEach((i, c) => S.set(swellOf.get(i)![k * step]!, (k * swells.length + c) * 3)); }
    const hit = e.hits[a.name ?? ''], loop = said.loop ?? /^(idle|walk|run|trot|strafe|sleep|sit|graze|fly|swim|hold|fall)/.test(name);
    if (loop) { const gap = Math.max(0, ...turns.map((i) => apart(turnOf.get(i)![0]!, turnOf.get(i)!.at(-1)!))); if (gap > 0.03) note(`${name} does not close: the first and the last picture are ${((gap * 180) / Math.PI).toFixed(1)} degrees apart`); }
    return { name, turns: T, moves: M, swells: S, clip: { secs: Number(((n - 1) / FPS).toFixed(5)), keys, loop, turns, still, moves, swells, ...(said.speed ? { speed: said.speed } : {}), ...(hit !== undefined ? { blow: Number((hit / FPS).toFixed(4)) } : {}) } };
  });
}
