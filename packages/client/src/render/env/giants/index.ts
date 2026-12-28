import * as THREE from 'three';
import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { overhead } from '../../camera.ts';
import { PLAIN, rules } from '../../graphics.ts';
import { giantShade, worldUniforms } from '../../materials/index.ts';
import { createFarLamps, createFlat, createShafts, flatShape, flatUniforms, ROOF_M, type Shafts } from './air.ts';
import { boughSkin, FOLIAGE, leafSteps, roofOf } from './crown.ts';
import { floraSteps } from './flora.ts';
import { createLife, type Life } from './life.ts';
import { barkMaterial, floraMaterial, leafMaterial } from './material.ts';
import { lampLight, lampsOf, runnerSteps } from './runner.ts';
import { stairs } from './stairs.ts';
import { createSkin, smooth } from './skin.ts';
import { GRADES, trunkSteps } from './trunk.ts';

export { loadGiants } from './material.ts';

/** For whoever gets shaders ready before they are needed. */
export const giantMaterials = (): THREE.Material[] => (giants.giantForms().length ? [barkMaterial(), barkMaterial(true), leafMaterial(), floraMaterial()] : []);

/**
 * The giants that stand, drawn. Each of them is there twice: as one sees her who stands at her foot, and with a tenth of that from the road on. Nothing of it is made before somebody is
 * that near, a little in every picture; and nothing of it is known here that the shared side does not say (shared/realm/giants).
 */
export interface GiantsView {
  readonly object: THREE.Group;
  look(eye: { readonly x: number; readonly z: number }): void;
  /** How much of the land is drawn (continent/detail.ts): on the lower half of its steps she is a lighter one from close by, too. */
  detail(level: number): void;
  /** True while something is still to be made. */
  work(until: number): boolean;
  /** Something nearer than so many metres is missing. */
  wants(within: number): boolean;
  update(eye: THREE.Vector3, sun: THREE.Vector3, light: { colour: THREE.Color; strength: number; day: number }, air: THREE.Color): void;
  dispose(): void;
}
/** Metres up to which she is whole, and how much earlier that is made; and up to which she is drawn at all: beyond that hills and haze have her. */
const WHOLE_M = 470, EARLY_M = 260, SEEN_M = 5200, GAPS = 6;
/** Towards this the flat shape of weak machines leans out of the colour of the air. */
const DARKER = new THREE.Color(0.16, 0.27, 0.29);
type Made = 'near' | 'lean' | 'far';
interface One { form: giants.Form; groups: Readonly<Record<Made, THREE.Group>>; making: Steps<void> | null; has: Record<Made, boolean>; extra: THREE.Group; shafts: Shafts | null; life: Life | null; gaps: { x: number; z: number; r: number }[]; d: number }

export function createGiants(ground: (x: number, z: number) => number): GiantsView {
  const object = new THREE.Group(), drop: (() => void)[] = []; object.name = 'giants';
  const all: One[] = giants.giantForms().map((form) => { const near = new THREE.Group(), lean = new THREE.Group(), far = new THREE.Group(), extra = new THREE.Group(); near.visible = lean.visible = far.visible = extra.visible = false; object.add(near, lean, far, extra); return { form, groups: { near, lean, far }, extra, making: null, has: { near: false, lean: false, far: false }, shafts: null, life: null, gaps: [], d: Infinity }; });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Group, name: string): void => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.matrixAutoUpdate = false; to.add(o); drop.push(() => g.dispose()); };
  let close: 'near' | 'lean' = PLAIN || rules().detail === 0 ? 'lean' : 'near';
  function* make(o: One, what: Made): Steps<void> {
    const f = o.form, company = giants.companyOf(f), roof = roofOf(f, company, GAPS), lamps = lampsOf(f, ground), skin = createSkin(), green = createSkin(), boards = what === 'far' ? skin : createSkin(), light = lampLight(lamps);
    yield* trunkSteps(f, skin, GRADES[PLAIN ? 'plain' : what], ground, light);
    for (const c of company) yield* trunkSteps(c, skin, GRADES[PLAIN ? 'plain' : what], ground, () => 0);
    if (!PLAIN) for (const b of roof.boughs) { boughSkin(b.list, skin, what === 'near' ? 6 : 3, b.of.giant.season); yield 0.6; }
    yield* runnerSteps(f, skin, what === 'lean' ? 'plain' : what, lamps, green, boards); if (what !== 'far') stairs(f, skin, boards, green, what === 'near', ground, light); yield 0.75;
    if (what !== 'far' && !PLAIN) yield* floraSteps(f, green, roof.gaps, what === 'lean' ? 0.45 : 1, ground, light); yield 0.8;
    mesh(yield* skin.build(), barkMaterial(), o.groups[what], `giant-bark-${what}`); if (boards !== skin && boards.faces) mesh(yield* boards.build(), barkMaterial(true), o.groups[what], `giant-boards-${what}`); if (green.faces) mesh(yield* green.build(), floraMaterial(), o.groups[what], `giant-flora-${what}`); yield 0.85;
    const heaps = PLAIN ? roof.heaps.filter((h) => h.roof) : roof.heaps; if (heaps.length) mesh(yield* leafSteps(f, heaps, roof.gaps, FOLIAGE[PLAIN ? 'plain' : what]), leafMaterial(), o.groups[what], `giant-leaves-${what}`);
    if (!o.extra.children.length) {
      o.gaps = roof.gaps; if (lamps.length) { const far = createFarLamps(lamps, worldUniforms.uDark); o.extra.add(far.object); drop.push(far.dispose); }
      if (PLAIN) { const flat = createFlat(flatShape(f, company, roof.heaps)); o.extra.add(flat.object); drop.push(flat.dispose); }
      else { o.life = createLife(f, o.gaps, ground); o.extra.add(o.life.object); drop.push(o.life.dispose); if (o.gaps.length) { o.shafts = createShafts(f, o.gaps, ground); o.extra.add(o.shafts.object); drop.push(o.shafts.dispose); } }
    }
    o.has[what] = true;
  }
  const next = (o: One): Made | null => (o.d < WHOLE_M + EARLY_M && !o.has[close] ? close : o.d < SEEN_M && !o.has.far && !PLAIN ? 'far' : o.d < SEEN_M && PLAIN && !o.has.lean ? 'lean' : null);
  const begin = (o: One): void => { const what = next(o); o.making = what ? make(o, what) : null; };
  return {
    object,
    look(eye) { for (const o of all) { o.d = Math.hypot(eye.x - o.form.giant.x, eye.z - o.form.giant.z); if (!o.making) begin(o); } },
    detail(level) { const was = close; close = PLAIN || rules().detail === 0 || level < 2 ? 'lean' : 'near'; if (was !== close) for (const o of all) if (!o.making) begin(o); },
    work(until) {
      // One piece at least, however late it is: whoever waits for all of it asks with no time to spare.
      for (const o of all) while (o.making) { if (o.making.next().done) begin(o); if (performance.now() > until) return o.making !== null; }
      return false;
    },
    wants: (within) => all.some((o) => o.making !== null && o.d < Math.max(within, SEEN_M)),
    update(eye, sun, light, air) {
      let nearest: One | null = null;
      for (const o of all) {
        const d = (o.d = Math.hypot(eye.x - o.form.giant.x, eye.z - o.form.giant.z)), seen = d < SEEN_M, own: Made = o.has[close] ? close : o.has.near ? 'near' : 'lean', near = seen && o.has[own] && (PLAIN ? d < 260 : d < WHOLE_M || !o.has.far);
        o.groups.near.visible = near && own === 'near'; o.groups.lean.visible = near && own === 'lean'; o.groups.far.visible = seen && !near && o.has.far; o.extra.visible = seen; o.shafts?.update(light.strength, eye, sun, light.colour); if (seen) o.life?.update(light.day, light.colour, air, d, sun); if (!nearest || d < nearest.d) nearest = o;
      }
      overhead.tall = nearest ? 1 - smooth(140, 250, nearest.d) : 0;
      const high = nearest ? nearest.form.giant.high : 0, k = nearest && nearest.form.giant.season !== 'bare' && nearest.d < high * 0.42 + 900 ? 1 : 0;
      giantShade.uGiant.value.set(nearest?.form.giant.x ?? 0, nearest?.form.giant.z ?? 0, high * 0.42, k);
      if (nearest && k) { const s = Math.max(0.62, sun.y); giantShade.uGiantSun.value.set(sun.x / s, sun.z / s, nearest.form.y + ROOF_M, nearest.form.y); for (let i = 0; i < GAPS; i++) { const g = nearest.gaps[i]; giantShade.uGaps.value[i]!.set(g?.x ?? 0, g?.z ?? 0, g?.r ?? 0.001); } }
      // A little darker than the air, and less so the further off.
      if (PLAIN && nearest) flatUniforms.uFlat.value.copy(air).convertLinearToSRGB().lerp(DARKER, 0.12 + 0.24 * Math.exp(-nearest.d / 1500));
    },
    dispose() { object.removeFromParent(); for (const f of drop) f(); overhead.tall = 0; giantShade.uGiant.value.w = 0; },
  };
}
