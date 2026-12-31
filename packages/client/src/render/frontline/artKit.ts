import { AT_HOME } from '@frontier/shared';
import { join, tube, type V3 } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import type { ArtFire, ArtPart, ArtThing } from '../env/kit/grown/thing.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { banner, horns, IRON, TARRED, TOOTH } from './empireKit.ts';

/**
 * The Empire's things as the art team has made them, in the place of ours: one row for each kind, one entry for each of its looks. No row, or null: ours stays. Sizes are
 * those of our colliders (shared/frontline/kinds.ts), for the server knows of none of this. Fire is ours in all of them: theirs are bowls to put one in.
 *
 * What stands there once it is taken stays another thing altogether, or has other colours: a burnt banner is theirs without its cloth, black; the stone on the square is a heap
 * of rubble by then, and the cold pyre and temple are ours still (templeKit.ts).
 */
/** What they were delivered in, but for three: in our light their bone is duller than the teeth and tusks that are still ours, their red a little louder than cloth that has hung there for years, and thirty tents of their hides would be a field of corn. */
const STOCK = { bone: '#dccba5', cloth: '#871d18', hide: '#6f5a45' };
const p = (model: string, size: ArtPart['size'] = 1, at: V3 = [0, 0, 0], more: Omit<ArtPart, 'model' | 'size' | 'at'> = {}): ArtPart => ({ model: `empire_${model}`, size, at, ...more, dyes: { ...STOCK, ...more.dyes } }), only = (...parts: ArtPart[]): ArtThing => ({ parts });
const fire = (at: V3, h: number, size: number, reach: number): ArtFire => ({ at, h, size, reach });
/** A bowl on three tusks, `k` times as large, and what burns in it. */
const bowls = (k: number, ...at: V3[]): { parts: ArtPart[]; fires: ArtFire[] } => ({ parts: at.map((a, i) => p('brazier_a', k, a, { yaw: i * 0.7 })), fires: at.map(([x, y, z]) => fire([x, y + 1.36 * k, z], 1.15 * k, 1.05 * k, 7 * k)) });
const with_ = (parts: readonly ArtPart[], b: ReturnType<typeof bowls>): ArtThing => ({ parts: [...parts, ...b.parts], fires: b.fires });
const torch = (k: number): ArtThing => ({ parts: [p('torch_a', k)], fires: [fire([0, 2.18 * k, 0], 0.62 * k, 0.8 * k, 6.6 * k)] });

/** Wood of another tree, and hides of another beast. */
const DARK = { wood: '#48392f' }, RED_WOOD = { wood: '#604535' }, BROWN = { hide: '#5c4837', wood: '#4d3e33' }, GREY = { hide: '#776a5a' };
/** What fire has been at. */
const BURNT = { wood: '#1c1613', bone: '#40362d' };
const rag = (at: V3, d: Detail, seed: number): Prop => banner({ at, w: 0.8, l: 1.9, seed, wind: 0.12, sign: false }, d).map((q) => part(q.poly, { ...q.paint, c: '#3a120e', glow: 0 }));
/** Cloth down a wall: theirs, without the pole, on a beam of ours over the edge. `y`: how high the beam lies; `k`: how large the cloth is. */
const hung = (y: number, z: number, k: number, wall: boolean): ArtThing => ({
  parts: [p('banner_b', k, [0, y - 6.43 * k, z - 0.02], { without: ['wood', 'bone'] })],
  own: (d) => [part(tube([[-1.15 * k, y - 0.03, z], [1.15 * k, y + 0.04, z]], [0.075], d ? 4 : 6), TARRED), ...(d ? [] : [part(join(...horns(1.9 * k, y, z, 0.08, d)), TOOTH), ...(wall ? [part(join(...[-0.36, 0.36].map((t) => tube([[t * 1.9 * k, y - 0.1, z + 0.12], [t * 1.9 * k, y + 0.12, z], [t * 1.9 * k, y + 0.1, z - 0.55]], [0.035, 0.045, 0.05], 5))), IRON)] : [])])],
});
/** Five metres of wall, as every length of ours is; theirs has four. */
const wall = (model: 'wall_a' | 'wall_b', high: number, y = 0, dyes: ArtPart['dyes'] = {}): ArtThing => only(p(model, [1.245, high, 1.15], [0, y, -0.4], { dyes }));
/** A gate: the stones its tusks stand in are moved apart to where our collider has its feet, and stand in the ground up to the first step, or one would walk through them. */
const gate = (k: number, y: number, by: number): ArtPart => p('gate_a', k, [0, y, 0], { spread: { from: 0.8, to: 2.1, by: by / k } });
const cages = (turn: 1 | -1, dyes: ArtPart['dyes']): ArtThing => only(...[-2.2, 0.45, 3.1].map((x, i) => p('cage_a', 1.12 + ((i * 7) % 3) * 0.05, [x * turn, 0, 0], { yaw: turn < 0 ? Math.PI : 0, dyes })));

export const ART: Readonly<Record<string, readonly (ArtThing | null)[]>> = {
  vhar_banner: [only(p('banner_b', 1.17)), only(p('banner_a', 1.5, [0, 0, 0], { dyes: RED_WOOD })), only(p('banner_b', 1.29, [0, 0, 0], { dyes: DARK }))],
  vhar_burnt_banner: [{ parts: [p('banner_b', 0.78, [0, 0, 0], { without: ['cloth'], dyes: BURNT })], own: (d) => rag([-0.42, 5.02, 0.12], d, 40) }, { parts: [p('banner_a', 0.92, [0, 0, 0], { without: ['cloth'], dyes: BURNT })], own: (d) => rag([0.3, 4.1, 0.12], d, 41) }],
  vhar_hanging: [hung(5.05, 1.42, 1.08, true), hung(5.05, 1.42, 0.96, true), hung(5.05, 1.42, 1.14, true), hung(8.4, 0.2, 1.46, false)],
  vhar_torch: [torch(1.2), torch(1.36)],
  vhar_mask: [only(p('totem_a', 1.05)), only(p('totem_a', 0.94, [0, 0, 0], { yaw: 0.25, dyes: DARK })), only(p('totem_a', 1.14, [0, 0, 0], { yaw: -0.2, dyes: RED_WOOD })), only(p('totem_a', 1, [0, 0, 0], { yaw: 0.1 }))],
  vhar_post: [only(p('standard_a', 1.05)), only(p('totem_a', 0.8, [0, 0, 0], { dyes: RED_WOOD })), only(p('standard_a', 1.2, [0, 0, 0], { dyes: DARK })), only(p('totem_a', 0.9, [0, 0, 0], { yaw: 0.3 }))],
  vhar_cages: [cages(1, {}), cages(-1, DARK)],
  vhar_altar: [with_([p('altar_a', 1.22)], bowls(0.62, [-2, 0.1, 1.15], [2, 0.1, 1.15]))],
  vhar_spikes: [wall('wall_a', 1.2), wall('wall_a', 1.12, 0, DARK), wall('wall_b', 1.22, 0, RED_WOOD)],
  vhar_drum: [with_([p('drum_a', 1.95, [0, 0, -0.5])], bowls(1.05, [-2.65, 0, 1.8], [2.65, 0, 1.8]))],
  vhar_tusk_gate: [with_([gate(1.15, -0.45, 0.5)], bowls(0.85, [-3.9, 0, 1.55], [3.9, 0, 1.55]))],
  vhar_great_tusk_gate: [with_([gate(1.62, -0.6, 0.78)], bowls(1.3, [-5.4, 0, 2.3], [5.4, 0, 2.3]))],
  vhar_firetower: [{ parts: [p('tower_a', 1.35)], fires: [fire([0, 9.6, 0], 2.7, 4, 16)] }, { parts: [p('tower_a', 1.35, [0, 0, 0], { dyes: DARK, yaw: Math.PI / 2 })], fires: [fire([0, 9.6, 0], 2.7, 4, 16)] }],
  field_barricade: [only(p('barricade_a', 0.95, [-1.36, 0, 0.12], { yaw: 0.07 }), p('barricade_a', 0.95, [1.4, 0, -0.14], { yaw: Math.PI - 0.1, dyes: RED_WOOD })), only(p('barricade_a', 1, [-1.3, 0, -0.1], { yaw: -0.1, dyes: DARK }), p('barricade_a', 0.9, [1.42, 0, 0.16], { yaw: 0.14 }))],
  field_palisade: [wall('wall_b', 0.9), wall('wall_a', 0.88, 0, RED_WOOD), wall('wall_b', 0.94, 0, DARK)],
  // As high as a man's chest: what is driven in already. One shoots over it.
  field_half_palisade: [wall('wall_b', 0.9, -1.85), wall('wall_b', 0.9, -1.95, DARK)],
  field_gate: [only(gate(0.95, -0.4, 0.5))],
  field_lookout: [only(p('tower_a', 0.74)), only(p('tower_a', 0.7, [0, 0, 0], { dyes: RED_WOOD, yaw: Math.PI / 2 }))],
  war_tent: [only(p('tent_b', 1.06)), only(p('tent_b', 1, [0, 0, 0], { dyes: BROWN })), only(p('tent_b', 1.1, [0, 0, 0], { dyes: GREY }))],
  host_tower: [{ parts: [p('tower_a', 1.06)], fires: [fire([0, 7.5, 0], 1.5, 1.6, 11)] }, { parts: [p('tower_a', 1.02, [0, 0, 0], { dyes: RED_WOOD, yaw: Math.PI / 2 })], fires: [fire([0, 7.2, 0], 1.5, 1.6, 11)] }],
  host_tent: [only(p('tent_b', 1.12, [0, 0, 0], { dyes: BROWN }))], host_pavilion: [only(p('tent_a', 1.06, [0, 0, -0.4]))],
  ember_brazier: [bowls(1.06, [0, 0, 0])],
  spike_wall: [wall('wall_a', 0.9), wall('wall_b', 0.94, 0, DARK), wall('wall_a', 0.86, 0, RED_WOOD)],
  cage: [only(p('cage_a', 1.05, [0.46, 0, 0])), only(p('cage_a', 1.12, [0.46, 0, 0], { yaw: 0.4, dyes: DARK }))],
};
/** By what a look of one of our kinds is played. Null: by ourselves. In the old world nothing is. */
export function artFor(kind: string, look: number): ArtThing | null { const row = AT_HOME ? undefined : ART[kind]; return row?.[look % row.length] ?? null; }
