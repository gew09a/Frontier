import * as THREE from 'three';
import { CAVES, before, behind, beside, caveFloor, caveRoof, underlandOf, type Cave, type Mouth } from '@frontier/shared';
import type { Closed, EnvironmentView } from '../../../contracts.ts';
import type { Steps } from '../../../steps.ts';
import { propGeometrySliced } from '../kit/prop.ts';
import { createAir, type Air } from '../dungeon/air.ts';
import { lightOver, type Lamp, type Lit } from '../dungeon/light.ts';
import { LAMPS, caveMaterial, caveThings, caveUniforms, lampUniforms } from '../dungeon/material.ts';
import { createHallWater, type Water } from '../dungeon/water.ts';
import { worldUniforms } from '../../materials/index.ts';
import { noRoof, roofUniforms } from '../showers.ts';
import { closedCave } from './closed.ts';
import { dressFor, type Dress, type Stood } from './dress.ts';
import { paintSteps } from './paint.ts';
import { CHALK } from './rock.ts';
import { cutSteps, shellSteps, type Cut } from './shell.ts';

/**
 * Caves under the continent (docs/CAVES.md), drawn where they truly are. One is made, a little in every picture, when somebody comes near its
 * mouth. The land has a hole there, and whoever goes through it sees nothing change: the air, the sky and the land behind him stay until no
 * mouth is in sight any more, and only then all that is up there is left out.
 */
/** Made from this near a mouth on, and gone again beyond that. */
const MAKE_M = 95, DROP_M = 190;
/** Rock and things of a cave are drawn for somebody outside as far in as this. */
const GLIMPSE_M = 44;
/** So far before a mouth the lens still goes by the air of the cave. */
const OUT_M = 15;
/** Metres of rock a line may pass and still count as sight: what shows round a corner has to be there a moment before one sees it. */
const NEARLY = 1.4;
/** Light on people turns from that of the land to that of the cave over so many metres behind the line. */
const INTO_M = 9;
/** The air a cave has (its colour: rock.ts), and seconds until one's eyes have got used to it. */
const HAZE = new THREE.Color(), NEAR = 10, FAR = 74, USED_S = 0.7;
const NONE: readonly [number, number, number] = [0, 0, 0];
/** Nobody is darker than this in there, and nobody much brighter than that. */
const LEAST = 0.40, PLENTY = 0.62;
const ROOM = 'cave';

export interface CavesView {
  readonly object: THREE.Group;
  /** One of everything, for whoever gets the shaders ready. */
  readonly samples: THREE.Group;
  /** Somebody is in the rock, and it does not rain on him. */
  readonly inside: boolean;
  /** No mouth is in sight: nothing of the land has to be drawn. */
  readonly shut: boolean;
  /** Which sheet of the map one is on. */
  sheet: number;
  /** Something of the cave somebody is near to is not there yet. */
  wants(x: number, z: number): boolean;
  work(until: number): boolean;
  look(x: number, z: number): void;
  /** Lamps, water, dust. After everything else has said what the light is like: below it counts less and less. */
  update(dt: number, time: number, focus: THREE.Vector3, eye: THREE.Vector3, day: number, light: { mood: EnvironmentView['mood']; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight }): void;
  /** What is round somebody there, for the lens. Null: the open sky. */
  closed(x: number, z: number): Closed | null;
  dispose(): void;
}

interface Raised { cave: Cave; dress: Dress; group: THREE.Group; rock: THREE.Mesh[]; things: THREE.Mesh | null; water: Water; air: Air; lamps: Lamp[]; light: ReturnType<typeof lightOver> extends Generator<number, infer R> ? R : never; day: Raised['light']; cuts: Map<Mouth, Cut> }

const roomy = (c: Cave, x: number, z: number): number => caveRoof(c.sheet, x, z) - caveFloor(c.sheet, x, z);
const boundsOf = (c: Cave): Lit['bounds'] => ({ minX: c.sheet.minX, minZ: c.sheet.minZ, maxX: c.sheet.minX + (c.sheet.cols - 1) / 2, maxZ: c.sheet.minZ + (c.sheet.rows - 1) / 2 });

/** Where a thing stands, hangs or leans in the end. */
function placeOf(c: Cave, s: Stood): { x: number; y: number; z: number; yaw: number } {
  let { x, z, yaw = 0 } = s;
  if (s.wall !== undefined) {
    const y = caveFloor(c.sheet, x, z) + Math.max(1, s.wall), dx = Math.sin(yaw), dz = Math.cos(yaw); let d = 0;
    while (d < 12 && caveRoof(c.sheet, x + dx * (d + 0.1), z + dz * (d + 0.1)) > y && caveFloor(c.sheet, x + dx * (d + 0.1), z + dz * (d + 0.1)) < y) d += 0.05;
    d -= s.wall === 0 ? 0.3 : 0.02; x += dx * d; z += dz * d; return { x, y: s.wall === 0 ? caveFloor(c.sheet, x - dx * 0.4, z - dz * 0.4) : y, z, yaw: yaw + Math.PI };
  }
  if (s.aside) {
    // Towards the nearest wall, as far as somebody could still stand there.
    let best = Infinity, bx = x, bz = z;
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, dx = Math.sin(a), dz = Math.cos(a); let d = 0; while (d < 8 && roomy(c, x + dx * (d + 0.1), z + dz * (d + 0.1)) > 1.75) d += 0.1; if (d < best) { best = d; bx = x + dx * Math.max(0, d - 0.1); bz = z + dz * Math.max(0, d - 0.1); yaw = s.yaw ?? a + Math.PI; } }
    x = bx; z = bz;
  }
  return { x, y: s.hang ? caveRoof(c.sheet, x, z) : caveFloor(c.sheet, x, z), z, yaw };
}

function* raise(cave: Cave, land: (x: number, z: number) => number): Steps<Raised> {
  const dress = dressFor(cave.def), group = new THREE.Group(), lamps: Lamp[] = [], out = cave.mouths.filter((m) => m.from === 0), spots = dress.things.map((s) => placeOf(cave, s)), lit: Lit = { bounds: boundsOf(cave), inside: (x, z) => roomy(cave, x, z) > 0.4 };
  group.name = `cave:${cave.def.id}`;
  for (const [i, s] of dress.things.entries()) if (s.glim) {
    const { x, y, z, yaw } = spots[i]!, [a, b, c] = s.glim.at, k = s.glim.k, WAX = s.glim.c ?? dress.rock.wax;
    lamps.push({ x: x + a * Math.cos(yaw) + c * Math.sin(yaw), y: y + b, z: z - a * Math.sin(yaw) + c * Math.cos(yaw), r: WAX[0] * k, g: WAX[1] * k, b: WAX[2] * k, reach: s.glim.reach, flame: s.glim.c ? 0 : 0.6, room: ROOM });
  }
  // Daylight stands before every mouth and falls through every crack.
  const [bright, reach] = dress.sun ?? [2.7, 26], suns: Lamp[] = [...out.map((m) => ({ x: m.x - Math.sin(m.yaw) * 4.5, y: caveFloor(cave.sheet, m.x, m.z) + 3.4, z: m.z - Math.cos(m.yaw) * 4.5, r: bright, g: bright, b: bright, reach, flame: 0, room: ROOM })), ...dress.rays.map((r) => ({ x: r.x, y: caveFloor(cave.sheet, r.x, r.z) + 2.2, z: r.z, r: 2.5, g: 2.6, b: 2.75, reach: 19, flame: 0, room: ROOM }))];
  const light = yield* lightOver(lit, lamps, () => dress.rock.dusk), day = yield* lightOver(lit, suns, () => NONE);
  const skins = yield* shellSteps(cave, light, day, cave.mouths, land, dress.rock), rock = skins.map((geo) => { const m = new THREE.Mesh(geo, caveMaterial()); m.name = 'cave:rock'; m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); return m; });
  const done: THREE.BufferGeometry[] = [], M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  for (const [i, s] of dress.things.entries()) { const { x, y, z, yaw } = spots[i]!, next = propGeometrySliced(s.make()); let geo = next(); while (!geo) { yield 0.9; geo = next(); } yield 0.9; done.push(yield* paintSteps(geo, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), ONE).clone(), light, day)); geo.dispose(); yield 0.9; }
  let things: THREE.Mesh | null = null;
  if (done.length) { things = new THREE.Mesh(yield* joined(done), caveThings()); things.name = 'cave:things'; things.receiveShadow = true; things.matrixAutoUpdate = false; group.add(things); yield 0.94; }
  const y0 = out[0] ? caveFloor(cave.sheet, out[0].x, out[0].z) : 0, here = { inside: lit.inside, height: (x: number, z: number) => caveFloor(cave.sheet, x, z), roomAt: () => ({ id: ROOM }) as never };
  const round = (x: number, z: number, r: number): [number, number][] => Array.from({ length: 18 }, (_, i) => [x + Math.sin((i * Math.PI) / 9) * r, z + Math.cos((i * Math.PI) / 9) * r]);
  const water = createHallWater({ props: [], pools: dress.pools.map((p) => ({ id: p.id, shapes: [round(p.x, p.z, p.r)], levels: { still: y0 - p.under }, start: 'still', look: 'dark' })) }, here, light);
  yield 0.96;
  const top = Math.max(0, ...dress.rays.map((r) => caveRoof(cave.sheet, r.x, r.z))), air = createAir({ rooms: [{ id: ROOM, top } as never], floors: [], props: dress.rays.map((r) => ({ kind: 'ray', x: r.x, z: r.z, s: r.s })) }, here, [], lamps);
  group.add(water.object, air.object);
  yield 0.98;
  const cuts = new Map<Mouth, Cut>(); for (const m of out) cuts.set(m, yield* cutSteps(cave, m, land, caveFloor(cave.sheet, m.x, m.z)));
  return { cave, dress, group, rock, things, water, air, lamps, light, day, cuts };
}
/** Shapes that have the same attributes, as one. */
function* joined(list: readonly THREE.BufferGeometry[]): Steps<THREE.BufferGeometry> {
  const out = new THREE.BufferGeometry(), first = list[0]!, names = Object.keys(first.attributes).filter((k) => list.every((g) => g.getAttribute(k))), total = list.reduce((n, g) => n + g.getAttribute('position').count, 0), idx = new Uint32Array(list.reduce((n, g) => n + g.index!.count, 0));
  for (const k of names) {
    yield 0.92;
    const a = first.getAttribute(k) as THREE.BufferAttribute, all = new (a.array.constructor as new (n: number) => THREE.TypedArray)(total * a.itemSize); let at = 0;
    for (const g of list) { const b = g.getAttribute(k) as THREE.BufferAttribute; all.set(b.array.subarray(0, b.count * a.itemSize) as never, at); at += b.count * a.itemSize; }
    out.setAttribute(k, new THREE.BufferAttribute(all, a.itemSize, a.normalized));
  }
  let base = 0, o = 0; for (const g of list) { const i = g.index!; for (let n = 0; n < i.count; n++) idx[o++] = i.getX(n) + base; base += g.getAttribute('position').count; }
  yield 0.93;
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}

export function createCaves(land: (x: number, z: number) => number, known: () => readonly Cave[] = () => underlandOf('continent', land)?.caves ?? []): CavesView {
  const object = new THREE.Group(), samples = new THREE.Group(), up = new Map<Cave, Raised>(), closed = new Map<Cave, Closed>(), FIRM: Closed = { firm: true };
  object.name = 'caves'; samples.visible = false;
  // Where their mouths are is known at once; what is behind them is worked out only for somebody who comes near.
  const doors = CAVES.filter((c) => c.zone === 'continent').flatMap((c) => c.plan(land).mouths.filter((m) => m.from === 0));
  let all: readonly Cave[] | null = null, making: { cave: Cave; steps: Steps<Raised> } | null = null, here: Raised | null = null, sheet = 0, inside = false, shut = false, used = 0, deep = 0, asked = 1, rayed = Infinity, roofed = false, shade = -1;
  const caves = (x: number, z: number): readonly Cave[] => (all ??= sheet > 0 || doors.some((m) => Math.hypot(m.x - x, m.z - z) < DROP_M) ? known() : null) ?? [];
  const far = (c: Cave, x: number, z: number): number => { if (sheet > 0) { const b = boundsOf(c); return Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ)); } return Math.min(...c.mouths.filter((m) => m.from === 0).map((m) => Math.hypot(m.x - x, m.z - z))); };
  const drop = (r: Raised): void => { up.delete(r.cave); r.group.removeFromParent(); for (const m of [...r.rock, ...(r.things ? [r.things] : [])]) m.geometry.dispose(); r.water.dispose(); r.air.dispose(); for (const c of r.cuts.values()) c.map.dispose(); if (here === r) { here = null; caveUniforms.uCaveBox.value.w = 0; } };
  const closedOf = (c: Cave): Closed => { let k = closed.get(c); if (!k) closed.set(c, k = closedCave(c, dressFor(c.def), land)); return k; };

  // One of everything, never seen: shaders are made while a cover hides the picture, not in a mouth.
  { const flat = { inside: () => true, height: () => 0, roomAt: () => ({ id: ROOM }) as never }, dim: Raised['light'] = (_x, _y, _z, _a, _b, _c, _r, o) => { o.fill(0.1); }, speck = new THREE.BufferGeometry();
    speck.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    samples.add(new THREE.Mesh(speck, caveMaterial()), new THREE.Mesh(speck, caveThings()), createHallWater({ props: [], pools: [{ id: 'x', shapes: [[[0, 0], [1, 0], [0, 1]]], levels: { still: 0 }, start: 'still' }] }, flat, dim).object, createAir({ rooms: [{ id: ROOM, top: 4 } as never], floors: [], props: [{ kind: 'ray', x: 0, z: 0 }] }, flat, [], [{ x: 0, y: 0, z: 0, r: 1, g: 1, b: 1, reach: 1, flame: 1, room: ROOM }]).object); }

  /** Could one see the opening from here? A line through a little rock still counts. */
  const sees = (c: Cave, m: Mouth, x: number, z: number): boolean => {
    if (before(m, x, z)) return true;
    const co = Math.cos(m.yaw), si = Math.sin(m.yaw);
    for (let k = -2; k <= 2; k++) {
      const tx = m.x + co * k * 0.5 * m.half, tz = m.z - si * k * 0.5 * m.half, n = Math.ceil(Math.hypot(tx - x, tz - z) / 0.4); let rock = 0;
      if (n > 110) return false;
      for (let i = 1; i < n && rock < NEARLY; i++) if (roomy(c, x + ((tx - x) * i) / n, z + ((tz - z) * i) / n) < 0.3) rock += 0.4;
      if (rock < NEARLY) return true;
    }
    return false;
  };

  // ── Lamps right around one: they tremble. The others are paint. ──
  const slots = Array.from({ length: LAMPS }, () => ({ lamp: null as Lamp | null, want: null as Lamp | null, k: 0 })), near: { lamp: Lamp; d: number }[] = [];
  const flicker = (dt: number, time: number, x: number, y: number, z: number, lamps: readonly Lamp[]): void => {
    if ((asked += dt) > 0.3) {
      asked = 0; near.length = 0;
      for (const lamp of lamps) { const d = Math.hypot(lamp.x - x, (lamp.y - y) * 0.5, lamp.z - z); if (d < 24) near.push({ lamp, d }); }
      near.sort((a, b) => a.d - b.d); near.length = Math.min(near.length, LAMPS);
      for (const s of slots) s.want = near.some((n) => n.lamp === s.lamp) ? s.lamp : null;
      for (const n of near) if (!slots.some((s) => s.want === n.lamp)) { const free = slots.find((s) => !s.want); if (free) free.want = n.lamp; }
    }
    for (const [i, s] of slots.entries()) {
      if (s.want !== s.lamp) { s.k = Math.max(0, s.k - dt * 4); if (s.k === 0) s.lamp = s.want; } else if (s.lamp) s.k = Math.min(1, s.k + dt * 3);
      const at = lampUniforms.uLampAt.value[i]!, hue = lampUniforms.uLampHue.value[i]!, l = s.lamp;
      if (!l) { at.set(0, -100, 0, 1); hue.set(0, 0, 0, 0); continue; }
      const f = 0.16 * Math.sin(time * 8.3 + l.x * 3) + 0.11 * Math.sin(time * 13.7 + l.z * 5) + 0.08 * Math.sin(time * 22.1 + l.x);
      at.set(l.x, l.y, l.z, l.reach); hue.set(l.r * s.k, l.g * s.k, l.b * s.k, f * 0.6);
    }
  };

  const L = new Float32Array(3), skin = new THREE.Color(0.4, 0.4, 0.4), want = new THREE.Color(), a = new THREE.Color(), seen: ReadonlySet<string> = new Set([ROOM]);
  const self: CavesView = {
    object, samples,
    get inside() { return inside; }, get shut() { return shut; }, get sheet() { return sheet; }, set sheet(n) { sheet = n; },
    wants(x, z) { return caves(x, z).some((c) => !up.has(c) && far(c, x, z) < MAKE_M * 0.6); },
    look(x, z) {
      for (const c of caves(x, z)) {
        const d = far(c, x, z), r = up.get(c);
        if (r && d > DROP_M) drop(r); else if (!r && !making && d < MAKE_M) making = { cave: c, steps: raise(c, land) };
      }
    },
    work(until) {
      // One step at least, however little time there is: whoever arrives waits for it.
      while (making) {
        const s = making.steps.next();
        if (s.done) { up.set(making.cave, s.value); object.add(s.value.group); making = null; asked = 1; }
        if (performance.now() >= until) return making !== null;
      }
      return false;
    },
    update(dt, time, focus, eye, dayNow, { mood, sun, hemi }) {
      const { x, y, z } = focus;
      let best: Raised | null = null, d = Infinity;
      for (const r of up.values()) { const q = far(r.cave, x, z); if (q < d) { d = q; best = r; } }
      if (best !== here) { here = best; asked = 1; }
      if (!here) { if (roofed) { roofed = false; noRoof(); } inside = shut = false; used = deep = 0; if (sheet > 0) inside = true; return; }
      const { cave, cuts, group } = here, mouths = [...cuts.keys()];
      let m = mouths[0]!; for (const q of mouths) if (Math.hypot(q.x - eye.x, q.z - eye.z) < Math.hypot(m.x - eye.x, m.z - eye.z)) m = q;
      const cut = cuts.get(m)!, u = caveUniforms;
      u.uCaveCut.value = cut.map; u.uCaveBox.value.set(cut.x, cut.z, 1 / cut.size, 1); u.uCaveBase.value.set(caveFloor(cave.sheet, m.x, m.z), caveFloor(cave.sheet, m.x, m.z) - 0.4);
      const below = sheet > 0, open = !below || mouths.some((q) => sees(cave, q, eye.x, eye.z));
      inside = below && roomy(cave, x, z) > 0;
      // One's eyes get used to it, and only when nothing of the land is left in them it is left out.
      used = Math.max(0, Math.min(1, used + (open ? -dt : dt) / USED_S)); shut = !open && used >= 1;
      const into = below ? Math.max(0, Math.min(1, Math.min(...mouths.map((q) => Math.hypot(q.x - x, q.z - z) - 0.5)) / INTO_M)) : 0; deep += (into - deep) * (1 - Math.exp(-dt * 6)); if (Math.abs(deep - into) > 0.5) deep = into;
      group.visible = below || Math.hypot(m.x - eye.x, m.z - eye.z) < MAKE_M;
      for (const r of here.rock) { const s = r.geometry.boundingSphere!; r.visible = below || Math.hypot(s.center.x - m.x, s.center.z - m.z) - s.radius < GLIMPSE_M; }

      // The daylight there is outside right now, as it falls in.
      a.copy(hemi.color).multiplyScalar(hemi.intensity * 0.30); want.copy(sun.color).multiplyScalar(sun.intensity * 0.11); a.add(want);
      u.uCaveDay.value.set(a.r, a.g, a.b); u.uCaveShade.value = used;
      if (Math.abs(rayed - dayNow) > 0.02) { rayed = dayNow; here.air.refresh(seen, 0.12 + 0.88 * dayNow); }
      flicker(dt, time, x, y, z, here.lamps);

      if (deep > 0) {
        // What falls on people is what is painted round them, and never too little to see an enemy by.
        want.setRGB(0, 0, 0);
        for (let i = 0; i < 4; i++) { const nx = i === 0 ? 1 : i === 1 ? -1 : 0, nz = i === 2 ? 1 : i === 3 ? -1 : 0; here.light(x, y + 1.1, z, nx, 0.3, nz, '', L); want.r += L[0]! / 4; want.g += L[1]! / 4; want.b += L[2]! / 4; here.day(x, y + 1.1, z, nx, 0.3, nz, '', L); want.r += (L[0]! * a.r) / 4; want.g += (L[1]! * a.g) / 4; want.b += (L[2]! * a.b) / 4; }
        const bright = want.r * 0.3 + want.g * 0.56 + want.b * 0.14; if (bright < LEAST) want.lerp(a.setRGB(LEAST * 0.97, LEAST, LEAST * 1.06), 1 - bright / LEAST).multiplyScalar(1); else if (bright > PLENTY) want.multiplyScalar(PLENTY / bright);
        skin.lerp(want, deep >= 1 && used === 0 ? 1 : 1 - Math.exp(-dt * 3));
        const mix = (c: THREE.Color, i: number, to: number): void => { c.multiplyScalar(i).lerp(a.copy(skin).multiplyScalar(to), deep).multiplyScalar(1 / Math.PI); };
        mix(hemi.groundColor, hemi.intensity, Math.PI * 0.65); mix(hemi.color, hemi.intensity, Math.PI * 1.18); hemi.intensity = Math.PI;
        mix(sun.color, sun.intensity, Math.PI * 0.62); sun.intensity = Math.PI;
        worldUniforms.uShade.value.x *= 1 - deep;
      } else skin.setRGB(0.4, 0.4, 0.4);
      if (used > 0) {
        const haze = HAZE.set(here?.dress.rock.haze ?? CHALK.haze); mood.fog.lerp(haze, used); mood.sky.lerp(haze, used); mood.fogNear += (NEAR - mood.fogNear) * used; mood.fogFar += (FAR - mood.fogFar) * used;
        const h = worldUniforms.uHaze.value; if (shut) h.set(0, 0, 0, 0); else h.x += (0.022 - h.x) * used; h.y *= 1 - used; worldUniforms.uHazeSun.value.w *= 1 - used;
      }
      if (shade < 0) shade = sun.shadow.intensity;
      sun.shadow.intensity = shade * (below ? Math.max(used, 1 - deep) : 1);
      // The rain one sees out there does not come in.
      if (below && open) { const s = Math.sin(m.yaw), k = Math.cos(m.yaw), y1 = caveFloor(cave.sheet, m.x, m.z); roofUniforms.uRoof.value.set(m.x + s * 13, m.z + k * 13, 14, 13); roofUniforms.uRoofAt.value.set(k, s, y1 - 8, y1 + 7); roofed = true; } else if (roofed) { roofed = false; noRoof(); }
      here.water.update(dt, 0, mood.fog, mood.fogNear, mood.fogFar); here.air.update(x, y, z, mood.fog, mood.fogNear, mood.fogFar, below ? ROOM : '');
      here.air.object.visible = below || Math.hypot(m.x - eye.x, m.z - eye.z) < GLIMPSE_M;
    },
    closed(x, z) {
      if (sheet > 0) { const c = caves(x, z).find((k) => k.def.sheet === sheet && far(k, x, z) === 0); return c ? closedOf(c) : null; }
      if (!all) return null;
      for (const c of all) for (const m of c.mouths) {
        if (m.from !== 0) continue;
        const b = behind(m, x, z), s = Math.abs(beside(m, x, z));
        // Out there it is the same air over the grass, and the lens has time to get out from under the hill before it hangs as it does everywhere.
        if (b > -OUT_M && b < 1 && s < m.half + 0.8 - Math.min(0, b) * 0.35) return closedOf(c);
        if (b > -OUT_M - 6 && b < 8 && s < 15) return FIRM;
      }
      return null;
    },
    dispose() { making = null; for (const r of [...up.values()]) drop(r); caveUniforms.uCaveBox.value.w = 0; object.removeFromParent(); samples.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; g?.dispose(); }); },
  };
  return self;
}
