import { cos, sin } from '../../exact.ts';
import { linkBetween, pointOn } from '../paths.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { NodeId } from '../types.ts';

/** Spots that go along when the land is laid anew: measured from a road or from a place, never written down as they lie on the map. */
export interface Frame { readonly x: number; readonly z: number; /** Which way "ahead" is. */ readonly yaw: number }
const round = (v: number): number => Math.round(v * 10) / 10;
/** So many metres along the road from `a` to `b`, and so many to the right of whoever walks there. It looks at the road; on the road it looks along it. */
export function byRoad(a: NodeId, b: NodeId, at: number, right = 0): Frame {
  const l = linkBetween(FRONT_PLAN, a, b); if (!l) throw new Error(`there is no road from ${a} to ${b}`);
  const p = pointOn(FRONT_PLAN, l.way, a, at), c = cos(p.yaw), s = sin(p.yaw);
  return { x: round(p.x + c * right), z: round(p.z - s * right), yaw: right === 0 ? p.yaw : p.yaw - (Math.sign(right) * Math.PI) / 2 };
}
/** So many metres east and south of the middle of a place. */
export function off(node: NodeId, east: number, south: number, yaw = 0): Frame { const n = FRONT_PLAN.nodes.find((q) => q.id === node)!; return { x: round(n.x + east), z: round(n.z + south), yaw }; }
/** Before what one knows a place by: so many metres to its right and ahead of it. */
export function atMark(node: NodeId, right: number, ahead: number): Frame { const { x, z, yaw } = FRONT_PLAN.nodes.find((q) => q.id === node)!.landmark; return inFrame({ x, z, yaw }, right, ahead); }
/** From measures of its own to those of the land. */
export function inFrame(f: Frame, right: number, ahead: number, turn = 0): Frame { const s = sin(f.yaw), c = cos(f.yaw); return { x: round(f.x + right * c + ahead * s), z: round(f.z - right * s + ahead * c), yaw: f.yaw + turn }; }
