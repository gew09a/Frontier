import * as THREE from 'three';
import type { AnchorName, ClientEntity, GameContext } from '../../contracts.ts';
import type { PlayAt, Stage } from './core/stage.ts';
import type { Matter } from './matter.ts';

/** Fallback anchor heights as a share of body height, for entities whose model is not built yet. */
const HEIGHTS: Readonly<Record<AnchorName, number>> = { head: 0.92, chest: 0.64, handR: 0.55, handL: 0.55, muzzle: 0.7, feet: 0 };

/** Effects are authored for people and man-sized champions; a world boss needs them bigger to be seen past his own body. */
export const heft = (radius: number): number => Math.min(1.75, Math.max(1, radius / 1.05));

export interface Place {
  entity(id: number | null): ClientEntity | null;
  anchor(id: number, name: AnchorName, out: THREE.Vector3): boolean;
  /**
   * Aim the stage's scratch record at an entity's anchor, pointing toward another entity (or along
   * its own facing). Null when the entity is unknown.
   */
  from(id: number, name: AnchorName, toward: number | null): PlayAt | null;
  /** On the victim's chest, along the blow, pulled out to the surface of the body. */
  struck(src: number, dst: number): PlayAt | null;
  /** On the ground under an entity. */
  under(id: number): PlayAt | null;
  height(e: ClientEntity): number;
  radius(e: ClientEntity): number;
}

export function createPlace(ctx: GameContext, stage: () => Stage, matter: Pick<Matter, 'of' | 'between'> | null = null): Place {
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const entity = (id: number | null): ClientEntity | null => (id === null ? null : ctx.state.entities.get(id) ?? null);
  const height = (e: ClientEntity): number => e.view?.height ?? 1.8;
  const radius = (e: ClientEntity): number => e.view?.radius ?? 0.5;

  const anchor = (id: number, name: AnchorName, out: THREE.Vector3): boolean => {
    const e = entity(id);
    if (!e) return false;
    // Feet are the true ground position: knock-back is only drawn on the model.
    if (name === 'feet') { out.set(e.x, e.y, e.z); return true; }
    if (e.view) { e.view.getAnchor(name, out); return true; }
    out.set(e.x, e.y + 1.8 * HEIGHTS[name], e.z);
    return true;
  };

  const fill = (e: ClientEntity, p: PlayAt): PlayAt => { p.height = height(e); p.radius = Math.max(0.35, radius(e)); return p; };

  const point = (p: PlayAt, fx: number, fy: number, fz: number, tx: number, ty: number, tz: number, yaw: number): void => {
    const dx = tx - fx, dy = ty - fy, dz = tz - fz, l = Math.hypot(dx, dy, dz);
    if (l < 0.05) { p.dx = Math.sin(yaw); p.dy = 0; p.dz = Math.cos(yaw); p.yaw = yaw; p.reach = 1; return; }
    p.dx = dx / l; p.dy = dy / l; p.dz = dz / l; p.reach = l;
    p.yaw = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : yaw;
  };

  return {
    entity, anchor, height, radius,
    from(id, name, toward) {
      const e = entity(id);
      if (!e || !anchor(id, name, a)) return null;
      const p = fill(e, stage().aim(a.x, a.y, a.z));
      if (matter) p.matter = matter.of(id);
      if (toward !== null && toward !== id && anchor(toward, 'chest', b)) point(p, a.x, a.y, a.z, b.x, b.y, b.z, e.yaw);
      else { p.dx = Math.sin(e.yaw); p.dz = Math.cos(e.yaw); p.yaw = e.yaw; }
      return p;
    },
    struck(src, dst) {
      const e = entity(dst);
      if (!e || !anchor(dst, 'chest', b)) return null;
      const p = fill(e, stage().aim(b.x, b.y, b.z));
      if (matter) p.matter = matter.between(src, dst);
      if (src !== dst && anchor(src, 'chest', a)) point(p, a.x, a.y, a.z, b.x, b.y, b.z, e.yaw + Math.PI);
      // On the surface that faces the blow, not in the middle of the body.
      const out = p.radius * 0.95 + 0.08;
      p.bloom = 0.56;
      p.x -= p.dx * out; p.y -= p.dy * out; p.z -= p.dz * out;
      return p;
    },
    under(id) {
      const e = entity(id);
      if (!e) return null;
      const p = fill(e, stage().aim(e.x, ctx.groundHeight(e.x, e.z), e.z));
      if (matter) p.matter = matter.of(id);
      p.dx = Math.sin(e.yaw); p.dz = Math.cos(e.yaw); p.yaw = e.yaw;
      return p;
    },
  };
}
