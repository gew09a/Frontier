import { FRONT_PLAN, wildOf, type WireTrouble } from '@frontier/shared/frontline';
import { CARRIES, type Carry } from './far.ts';
import type { Stage } from './index.ts';
import { PIECE_S } from './place.recipes.ts';

/**
 * What has torn: the hole we came by, and the smaller ones that open behind the lines. A tear is felt before it is heard, and the longer it
 * is left alone the lower and the further off. The great one hums in tune; that is how one tells home from the rest.
 */
/** By stage: how far, how loud, how low. */
const TEARS: readonly { c: Carry; gain: number; rate: number }[] = [
  { c: { full: 9, half: 26, gone: 130 }, gain: 0.55, rate: 1.06 }, { c: { full: 14, half: 42, gone: 210 }, gain: 0.8, rate: 0.98 }, { c: { full: 22, half: 64, gone: 340 }, gain: 0.85, rate: 0.89 },
];
/** Whoever lives beside a waterfall does not hear it: after so many seconds near the portal so little of it is left, until he has been away as long again. */
const USED_S = 45, USED_TO = 0.3;
const NEWS: Carry = { full: 30, half: 110, gone: 700 }, CRACK = [5, 14] as const, GLASS = [5, 15] as const, LOOK_S = 0.25, UP = 4, ARRIVED_S = 4;

export function createTorn(s: Stage): { update(list: readonly WireTrouble[]): void } {
  let was: Map<number, WireTrouble> | null = null, look = 0, since = -1, used = 0, hum = 0, crack = 0, air = 0, glass = 0;
  const between = ([a, b]: readonly [number, number]): number => a + (b - a) * s.random();
  const news = (list: readonly WireTrouble[]): void => {
    const now = new Map(list.filter((t) => t.kind === 'rift').map((t) => [t.id, t]));
    // Whoever has only just come in has not heard it tear, and is told of it a moment after everything else.
    if (was && s.now - since > ARRIVED_S) {
      for (const [id, t] of now) {
        const old = was.get(id), p = wildOf(FRONT_PLAN, t.place); if (!p || old === t) continue;
        if (!old || t.stage > old.stage) s.say('tear_open', NEWS, p.x, p.z, { gain: 0.7 + 0.15 * t.stage, rate: 1 - 0.06 * t.stage, up: UP });
        // One post less: it narrows, and complains.
        else if (t.left < old.left) s.say('tear_crack', NEWS, p.x, p.z, { gain: 1.6, rate: 0.7, up: UP });
      }
      for (const [id, t] of was) { const p = now.has(id) ? undefined : wildOf(FRONT_PLAN, t.place); if (p) s.say('tear_shut', NEWS, p.x, p.z, { up: UP }); }
    }
    was = now;
  };
  let seen: readonly WireTrouble[] | null = null;
  return {
    update(list) {
      if (since < 0) since = s.now;
      if (list !== seen) { seen = list; news(list); }
      if (s.now < look) return;
      look = s.now + LOOK_S;
      const me = s.ctx.state.me!, soft = s.fight ? 0.6 : 1;
      let near: WireTrouble | null = null, d = Infinity;
      for (const t of was?.values() ?? []) { const p = wildOf(FRONT_PLAN, t.place), q = p ? Math.hypot(p.x - me.x, p.z - me.z) : Infinity; if (q < d) { d = q; near = t; } }
      const at = near && wildOf(FRONT_PLAN, near.place), k = near && TEARS[Math.min(near.stage, TEARS.length - 1)]!;
      if (at && k && d < k.c.gone) {
        if (s.now >= hum) { hum = Math.max(s.now - LOOK_S, hum) + PIECE_S / 2 / k.rate; s.say('tear_hum', k.c, at.x, at.z, { gain: k.gain * soft, rate: k.rate, up: UP }); }
        if (s.now >= crack) { crack = s.now + between(CRACK) / (1 + 0.5 * near!.stage); s.say('tear_crack', k.c, at.x, at.z, { gain: 0.8 * soft, up: UP }); }
      }
      const p = FRONT_PLAN.portal, far = Math.hypot(p.x - me.x, p.z - me.z);
      used = Math.min(USED_S, Math.max(0, used + (far < CARRIES.portal.gone ? LOOK_S : -LOOK_S)));
      if (far < CARRIES.portal.gone) {
        const left = 1 - (1 - USED_TO) * (used / USED_S);
        if (s.now >= air) { air = Math.max(s.now - LOOK_S, air) + PIECE_S / 2; s.say('portal_air', CARRIES.portal, p.x, p.z, { gain: soft * left, up: 6 }); }
        if (s.now >= glass) { glass = s.now + between(GLASS) / left; s.say('portal_glass', CARRIES.portal, p.x + (s.random() - 0.5) * 14, p.z, { gain: soft, up: 9 }); }
      }
    },
  };
}
