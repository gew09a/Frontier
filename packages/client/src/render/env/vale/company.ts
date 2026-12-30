import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { dist } from '../noise.ts';
import type { Stage } from './herd.ts';

/**
 * Small animals wherever one goes. A handful of them, not a world full: whoever has fallen behind settles again
 * ahead, at the edge of what one can see, as something that belongs on the ground it finds there. They mind the
 * player, never the other way round, and the server knows nothing of them.
 *
 * It asks its country three things (`CompanyLand`), so any land can have one. The models are the caller's: one
 * BatchedMesh with everything small in it, one draw call.
 */
export type Species = 'rabbit' | 'squirrel' | 'frog' | 'deer' | 'sparrow' | 'jay' | 'crow' | 'pigeon' | 'gull' | 'hen' | 'goose' | 'cow' | 'sheep' | 'goat' | 'pig' | 'fox' | 'rat' | 'vulture';
export interface CompanyLand {
  height(x: number, z: number): number;
  /** Who might be met here, the likeliest first; empty where nothing small dares to be. */
  who(x: number, z: number): readonly Species[];
  clear(x: number, z: number, r: number): boolean;
}
/** `still`, `low` and `moving` are names of models in the batch. `size` is larger than life throughout: a squirrel as big as a squirrel is two pixels in the grass. */
interface Kind { n: number; still: string; low: string; moving: string; size: number; /** Metres it stands apart from the others. */ spread: number; /** Closer than this and it is off. */ shy: number; pace: number; bound: number; hop: number; flies?: boolean; /** There is none of our own, only one that somebody has made by hand. */ made?: true }
export const SPECIES: Readonly<Record<Species, Kind>> = {
  rabbit: { n: 3, still: 'rabbit', low: 'rabbit', moving: 'rabbitRun', size: 2.1, spread: 3.2, shy: 7.5, pace: 6.4, bound: 11, hop: 0.26 },
  squirrel: { n: 2, still: 'squirrel', low: 'squirrelEat', moving: 'squirrelRun', size: 2.6, spread: 2.4, shy: 6.5, pace: 6, bound: 13, hop: 0.16 },
  frog: { n: 4, still: 'frog', low: 'frog', moving: 'frogLeap', size: 2.4, spread: 2.6, shy: 3.6, pace: 3.4, bound: 7, hop: 0.42 },
  deer: { n: 3, still: 'deer', low: 'deer', moving: 'deerRun', size: 1.15, spread: 5, shy: 17, pace: 9.5, bound: 7.5, hop: 0.42 },
  sparrow: { n: 6, still: 'sparrow', low: 'sparrow', moving: 'sparrowFly', size: 1.9, spread: 2.2, shy: 5.5, pace: 8, bound: 0, hop: 0, flies: true },
  jay: { n: 2, still: 'jay', low: 'jay', moving: 'jayFly', size: 1.9, spread: 3, shy: 8, pace: 8.5, bound: 0, hop: 0, flies: true },
  crow: { n: 5, still: 'crow', low: 'crow', moving: 'crowFly', size: 1.55, spread: 3, shy: 8, pace: 8.5, bound: 0, hop: 0, flies: true },
  pigeon: { n: 5, still: 'pigeon', low: 'pigeon', moving: 'pigeonFly', size: 1.5, spread: 2, shy: 5, pace: 8.5, bound: 0, hop: 0, flies: true },
  gull: { n: 4, still: 'gull', low: 'gull', moving: 'gullFly', size: 1.45, spread: 3, shy: 7, pace: 9, bound: 0, hop: 0, flies: true },
  goose: { n: 5, still: 'goose', low: 'gooseGraze', moving: 'goose', size: 1.1, spread: 2.6, shy: 2.4, pace: 3.4, bound: 11, hop: 0.05 },
  // She has seen people before, and goes on chewing.
  cow: { n: 2, still: 'cow', low: 'cowGraze', moving: 'cow', size: 1, spread: 5, shy: 1.4, pace: 2.6, bound: 5, hop: 0.03 },
  hen: { n: 4, still: 'hen', low: 'henPeck', moving: 'hen', size: 1.25, spread: 2, shy: 2.2, pace: 3, bound: 12, hop: 0.06 },
  sheep: { n: 4, still: 'sheep', low: 'sheep', moving: 'sheep', size: 1, spread: 4, shy: 3.2, pace: 3.4, bound: 0, hop: 0, made: true },
  goat: { n: 3, still: 'goat', low: 'goat', moving: 'goat', size: 1, spread: 4, shy: 2.2, pace: 3.6, bound: 0, hop: 0, made: true },
  pig: { n: 3, still: 'pig', low: 'pig', moving: 'pig', size: 1, spread: 2.6, shy: 1.6, pace: 2.8, bound: 0, hop: 0, made: true },
  rat: { n: 3, still: 'rat', low: 'rat', moving: 'rat', size: 1, spread: 2.2, shy: 4.5, pace: 4.5, bound: 0, hop: 0, made: true },
  vulture: { n: 2, still: 'vulture', low: 'vulture', moving: 'vulture', size: 1, spread: 2.4, shy: 5, pace: 3.2, bound: 0, hop: 0, made: true },
  fox: { n: 1, still: 'fox', low: 'fox', moving: 'fox', size: 1, spread: 3, shy: 10, pace: 6.5, bound: 0, hop: 0, made: true },
};
/** Groups, and the most there are of one: six times six bodies to move, and seldom more than twenty of them there. */
const GROUPS = 7, MOST = 6;
export const COMPANY_SIZE = GROUPS * MOST;
/** Settles so far away, and is given up beyond that. Nearer in front than behind: behind nobody looks. */
const FROM = 15, TO = 38, LOST = 54, APART = 12;
const GROWS_S = 0.5;

interface Beast { id: number; x: number; z: number; y: number; yaw: number; tx: number; tz: number; t: number; state: 'idle' | 'low' | 'walk' | 'flee' | 'gone'; age: number; seed: number; shown: string | null }
interface Group { kind: Kind | null; x: number; z: number; born: number; again: number; beasts: Beast[] }

export interface Company { update(dt: number, time: number, px: number, pz: number): void }

/** `ids`: the models in the batch by name. Adds its own instances to it. */
export function createCompany(mesh: Stage, ids: Readonly<Record<string, number>>, land: CompanyLand, seed = 41): Company {
  const dice = mulberry32(seed), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const groups: Group[] = Array.from({ length: GROUPS }, (_, g) => ({ kind: null, x: 0, z: 0, born: 0, again: g * 0.35, beasts: Array.from({ length: MOST }, () => { const id = mesh.addInstance(Object.values(ids)[0]!); mesh.setVisibleAt(id, false); return { id, x: 0, z: 0, y: 0, yaw: 0, tx: 0, tz: 0, t: 0, state: 'gone' as const, age: 0, seed: dice(), shown: null }; }) }));
  let ox = NaN, oz = NaN, hx = 0, hz = 0;

  const show = (b: Beast, model: string | null): void => {
    if (b.shown === model) return;
    if ((b.shown === null) !== (model === null)) mesh.setVisibleAt(b.id, model !== null);
    if (model && ids[model] !== undefined) mesh.setGeometryIdAt(b.id, ids[model]);
    b.shown = model;
  };
  /** Somewhere ahead, or to the side, where somebody of that kind would be and nobody else is. */
  const settle = (g: Group, time: number, px: number, pz: number, first: boolean): boolean => {
    const ahead = Math.hypot(hx, hz) > 0.2 ? Math.atan2(hx, hz) : dice() * 6.283, a = ahead + (dice() + dice() - 1) * (first ? 3.1 : 1.9), d = (first ? 9 : FROM) + dice() * (TO - FROM), x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d;
    const who = land.who(x, z).filter((s) => !SPECIES[s].made || mesh.plays?.(SPECIES[s].still));
    if (who.length === 0 || groups.some((o) => o !== g && o.kind && dist(o.x - x, o.z - z) < APART) || !land.clear(x, z, 0.8)) return false;
    // The first of the list twice as often as the second, and so on.
    let pick = 0; while (pick < who.length - 1 && dice() > 0.5) pick++;
    const kind = SPECIES[who[pick]!];
    if (groups.some((o) => o !== g && o.kind === kind) && dice() < 0.6) return false;
    g.kind = kind; g.x = x; g.z = z; g.born = time; g.again = 0;
    g.beasts.forEach((b, i) => {
      b.state = 'gone'; if (i >= kind.n) return;
      for (let k = 0; k < 8; k++) { const q = dice() * 6.283, r = kind.spread * Math.sqrt(dice()), bx = x + Math.sin(q) * r, bz = z + Math.cos(q) * r; if (!land.clear(bx, bz, 0.4)) continue; b.x = b.tx = bx; b.z = b.tz = bz; b.y = land.height(bx, bz); b.state = 'idle'; b.t = dice() * 3; b.yaw = dice() * 6.283; b.age = 0; break; }
    });
    return true;
  };
  const step = (b: Beast, pace: number, dt: number, agility: number): boolean => {
    const dx = b.tx - b.x, dz = b.tz - b.z, d = dist(dx, dz);
    if (d < 0.12) return true;
    const turn = Math.atan2(dx, dz) - b.yaw; b.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * agility);
    const go = Math.min(d, pace * dt); b.x += (dx / d) * go; b.z += (dz / d) * go;
    return false;
  };
  const live = (g: Group, b: Beast, k: Kind, dt: number, px: number, pz: number): void => {
    const dx = b.x - px, dz = b.z - pz, near = dist(dx, dz);
    b.t -= dt;
    if (near < k.shy && b.state !== 'flee') {
      // One is off, and all of them are, each a heartbeat later than the last.
      for (const o of g.beasts) if (o.state !== 'gone' && o.state !== 'flee') {
        const a = Math.atan2(o.x - px, o.z - pz) + (o.seed - 0.5) * 1.1, far = k.flies ? 60 : 30;
        o.tx = o.x + Math.sin(a) * far; o.tz = o.z + Math.cos(a) * far; o.state = 'flee'; o.age = -o.seed * (k.flies ? 0.4 : 0.25);
      }
    }
    if (b.state === 'flee') { b.age += dt; if (b.age > 0 && (step(b, k.pace, dt, 9) || b.age > (k.flies ? 6 : 4.5))) b.state = 'gone'; } else if (b.state === 'walk') { if (step(b, k.pace * 0.17, dt, 5) || b.t <= 0) { b.state = 'idle'; b.t = 0.6 + dice() * 3; } } else if (b.t <= 0) {
      const roll = dice();
      if (roll < 0.5) { b.state = b.state === 'low' ? 'idle' : 'low'; b.t = 0.6 + dice() * 2.4; } else {
        const a = dice() * 6.283, r = k.spread * Math.sqrt(dice()), x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r;
        if (land.clear(x, z, 0.35)) { b.tx = x; b.tz = z; b.state = 'walk'; b.t = 6; } else b.t = 0.5;
      }
    }
    if (b.state !== 'idle' && b.state !== 'low') b.y = land.height(b.x, b.z);
  };

  return {
    update(dt, time, px, pz) {
      if (Number.isNaN(ox) || dist(px - ox, pz - oz) > 20) { hx = hz = 0; for (const g of groups) g.kind = null; } else { const k = 1 - Math.exp(-dt * 1.5); hx += ((px - ox) / Math.max(dt, 0.001) - hx) * k; hz += ((pz - oz) / Math.max(dt, 0.001) - hz) * k; }
      const first = Number.isNaN(ox) || dist(px - ox, pz - oz) > 20; ox = px; oz = pz;
      for (const g of groups) {
        if (g.kind && (dist(g.x - px, g.z - pz) > LOST || g.beasts.every((b) => b.state === 'gone'))) { g.kind = null; g.again = time + 0.4 + dice() * 2; }
        if (!g.kind) { for (const b of g.beasts) show(b, null); if (first || time > g.again) { if (!settle(g, time, px, pz, first)) g.again = time + 0.12; } if (!g.kind) continue; }
        const k = g.kind, grown = Math.min(1, (time - g.born) / GROWS_S);
        for (const b of g.beasts) {
          if (b.state !== 'gone') live(g, b, k, dt, px, pz);
          if ((b.state as string) === 'gone') { show(b, null); continue; }
          const runs = b.state === 'flee' && b.age > 0, walks = b.state === 'walk';
          let lift = 0, pitch = 0, roll = 0; const own = mesh.plays?.(k.still) ?? false;
          if (k.flies && runs) { lift = Math.min(15, b.age * 3.4 + b.age * b.age * 0.4); pitch = -0.25; roll = Math.sin(b.age * 2 + b.seed * 6) * 0.25; }
          else if (own) { /* He knows how to walk. */ } else if (k.flies && walks) lift = Math.abs(Math.sin(time * 14 + b.seed * 9)) * 0.05;
          else if (runs || walks) { const h = (runs ? b.age : time) * k.bound * (runs ? 1 : 0.55) + b.seed * 6; lift = Math.abs(Math.sin(h)) * k.hop * (runs ? 1 : 0.35); pitch = -Math.cos(h) * 0.24 * Math.sign(Math.sin(h)) * (runs ? 1 : 0.4); }
          show(b, runs || (walks && !k.flies) ? k.moving : b.state === 'low' ? k.low : k.still);
          mesh.becomes?.(b.id, b.shown!, b.state === 'low');
          mesh.setMatrixAt(b.id, M.compose(P.set(b.x, b.y + lift, b.z), Q.setFromEuler(E.set(pitch, b.yaw, roll)), S.setScalar(k.size * (0.9 + b.seed * 0.2) * Math.max(0.01, grown))));
        }
      }
    },
  };
}
