import { cos, sin } from '../../exact.ts';
import { FRONT_HERDS, OLD_ONES } from '../gear/beasts.ts';
import type { FrontPlan, WildDef } from '../types.ts';
import { TROUBLES, stageNow } from './kinds.ts';
import type { Trouble, Who } from './types.ts';

/** Where everything of a trouble is, on its piece of ground (the stones that lie there already: wayside.ts). */
export interface TroubleFoe { /** The same as long as nothing there has begun anew. */ key: string; who: Who; x: number; z: number; yaw: number; part: number | null; keeper: boolean; /** They come together. */ group: number }
export const spotAt = (p: Pick<WildDef, 'x' | 'z' | 'yaw'>, x: number, z: number, yaw = 0): { x: number; z: number; yaw: number } => { const c = cos(p.yaw), s = sin(p.yaw); return { x: p.x + x * c + z * s, z: p.z - x * s + z * c, yaw: p.yaw + yaw }; };
export function foesAt(p: WildDef, t: Trouble): TroubleFoe[] {
  const s = stageNow(t), pre = `${t.id}.${t.turn}`, out: TroubleFoe[] = [];
  s.parts.at.forEach(([x, z, yaw], i) => { if (t.parts[i]) out.push({ key: `${pre}.p${i}`, who: s.parts.who, ...spotAt(p, x, z, yaw), part: i, keeper: false, group: 0 }); });
  if (s.keeper && t.keeper === 'out') out.push({ key: `${pre}.k`, who: s.keeper.who, ...spotAt(p, 0, 3), part: null, keeper: true, group: 0 });
  // Round the place, out of earshot of each other: one careful person takes them group by group.
  s.guards.forEach((g, k) => { const a = ((k + 0.5) / s.guards.length) * Math.PI * 2 + 0.4; g.forEach((who, i) => { const r = s.far + (i % 2 ? 1.6 : -0.6), b = a + (i - (g.length - 1) / 2) * 0.13; out.push({ key: `${pre}.g${k}.${i}`, who, ...spotAt(p, sin(b) * r, cos(b) * r, b), part: null, keeper: false, group: k + 1 }); }); });
  return out;
}
/** Whom that means in this country. */
export function whoIn(who: Who, country: string | null, luck: number): string {
  if (who === '@old') return (OLD_ONES.find((o) => o.in === country) ?? OLD_ONES[0]!).enemy;
  if (who !== '@pack') return who;
  const wild = FRONT_HERDS.filter((b) => !b.mild), here = wild.filter((b) => country !== null && b.in.includes(country)), of = here.length ? here : wild;
  return of[Math.floor(luck * of.length)]!.enemy;
}
/** Who comes at a banner out of this place of the wild, one after the other; null: it is nobody of ours (incidents), let the war send its own. */
export function behindOf(plan: FrontPlan, place: string | undefined, i: number): string | null {
  const p = place === undefined ? undefined : plan.wilds.find((w) => w.id === place), press = p && Object.values(TROUBLES).find((k) => k.where === p.kind)?.stages.at(-1)!.press;
  return press ? press.who[i % press.who.length]! : null;
}
