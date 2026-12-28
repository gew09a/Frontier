import type { Giant } from '../realm/giants/list.ts';
import { FRONT_NODES } from './plan.ts';

/** The trees of Underbough that one would have to walk around: the one people steer by, and the lesser ones near her. How they grow is in realm/giants. */
const { x, z } = FRONT_NODES.find((n) => n.landmark.kind === 'giant')!.landmark;
export const FRONT_GIANTS: readonly Giant[] = [{ id: 'f_bough', name: 'The Quartermaster', x, z, thick: 34, high: 215, season: 'green', lean: [9, -6] }];
/** East and south of her, thickness, height. */
const NEAR: readonly (readonly [dx: number, dz: number, thick: number, high: number])[] = [[124, -52, 14, 118], [-128, -36, 13, 108], [64, 112, 15, 128], [-96, 92, 12, 96]];
export const frontNieces = (g: Giant): readonly Giant[] => (g.id === 'f_bough' ? NEAR.map(([dx, dz, thick, high], i) => ({ id: `f_bough~${i}`, name: '', x: g.x + dx, z: g.z + dz, thick, high, season: g.season, lean: [0, 0] as const })) : []);
