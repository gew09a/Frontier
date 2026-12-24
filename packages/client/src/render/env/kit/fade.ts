import { seeThroughUniforms } from '../../seeThrough.ts';

/** Seconds a house takes to give way to its room. Long enough not to be a jump, short enough that nobody waits. */
const FADE = 0.15;
/** Anything drawn from a batch that is told how far it is seen. */
interface Shell { x: number; z: number; hide: number }
/**
 * Whoever goes into a house takes the roof off for himself: it dissolves, and grows back behind him. Only one house does
 * so at a time; if a second one follows at once, the first is there or gone in the same moment.
 */
export function createFader(changed: () => void): { away(s: Shell): void; back(s: Shell): void; update(dt: number): void; done(): void } {
  const u = seeThroughUniforms.uSeeFade.value, stood = new Map<Shell, number>();
  let now: { s: Shell; to: 0 | 1; k: number } | null = null;
  const settle = (): void => { if (!now) return; if (now.to) now.s.hide = -1; else stood.delete(now.s); u.set(0, 0, -1, 0); now = null; changed(); };
  const start = (s: Shell, to: 0 | 1): void => { const k = now && now.s === s ? now.k : 1 - to; if (now && now.s !== s) settle(); now = { s, to, k }; u.set(s.x, s.z, 0.25, k); };
  return {
    away(s) { if (!stood.has(s)) stood.set(s, s.hide); start(s, 1); },
    back(s) { const h = stood.get(s); if (h !== undefined) s.hide = h; start(s, 0); changed(); },
    update(dt) { if (!now) return; now.k += ((now.to ? 1 : -1) * dt) / FADE; if (now.k <= 0 || now.k >= 1) settle(); else u.w = now.k; },
    done() { for (const [s, h] of stood) s.hide = h; stood.clear(); now = null; u.set(0, 0, -1, 0); },
  };
}
