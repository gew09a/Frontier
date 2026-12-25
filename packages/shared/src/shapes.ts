import { joined, trueDx } from './caves/under.ts';
import type { TelegraphShape } from './data/types.ts';

/** Is a point (with body radius r) inside a telegraph drawn at (ox, oz) facing `yaw`? */
export function insideShape(shape: TelegraphShape, ox: number, oz: number, yaw: number, x: number, z: number, r = 0): boolean {
  if (!joined(ox, oz, x, z)) return false;
  const dx = trueDx(ox, x), dz = z - oz;
  const d = Math.hypot(dx, dz);
  switch (shape.k) {
    case 'circle': return d <= shape.r + r;
    case 'ring': return d <= shape.r + r && d >= shape.inner - r;
    case 'cone': {
      if (d > shape.r + r) return false;
      if (d < 0.6) return true;
      const a = Math.atan2(dx, dz) - yaw;
      const wrapped = Math.atan2(Math.sin(a), Math.cos(a));
      return Math.abs(wrapped) <= shape.angle / 2 + Math.asin(Math.min(1, r / d));
    }
    case 'line': {
      const s = Math.sin(yaw), c = Math.cos(yaw);
      const along = dx * s + dz * c, across = dx * c - dz * s;
      return along >= -r && along <= shape.len + r && Math.abs(across) <= shape.width / 2 + r;
    }
  }
}
