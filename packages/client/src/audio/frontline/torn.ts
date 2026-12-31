import { FRONT_PLAN, comingNow } from '@frontier/shared/frontline';
import { wallNow } from '../../wallClock.ts';
import { CARRIES } from './far.ts';
import type { Stage } from './index.ts';
import { PIECE_S } from './place.recipes.ts';

/** What has torn: the hole we came by. It hums in tune; that is how one tells home from the rest. */
/** Whoever lives beside a waterfall does not hear it: after so many seconds near the portal so little of it is left, until he has been away as long again. */
const USED_S = 45, USED_TO = 0.3, GLASS = [5, 15] as const, LOOK_S = 0.25;

export function createTorn(s: Stage): { update(): void } {
  let look = 0, used = 0, air = 0, glass = 0, came = -1;
  return {
    update() {
      if (s.now < look) return;
      look = s.now + LOOK_S;
      const me = s.ctx.state.me!, soft = s.fight ? 0.6 : 1, p = FRONT_PLAN.portal, far = Math.hypot(p.x - me.x, p.z - me.z);
      used = Math.min(USED_S, Math.max(0, used + (far < CARRIES.portal.gone ? LOOK_S : -LOOK_S)));
      if (far >= CARRIES.portal.gone) return;
      // Whoever steps through it is heard before he is seen: it rings, and then there are voices (render/frontline/refuge/).
      const { group } = comingNow(wallNow()); if (group && group.n !== came) { const since = wallNow() - group.at; came = group.n; if (since < 2000) for (let i = 0; i < 5; i++) { s.later(i * 0.24 + s.random() * 0.1, () => { s.say('portal_glass', CARRIES.portal, p.x + (s.random() - 0.5) * 7, p.z, { gain: soft * (1.15 - i * 0.12), up: 2 + i * 1.6 }); }); if (i % 2) s.later(1.2 + i, () => { s.say('talk', CARRIES.portal, p.x + Math.sin(p.yaw) * 6, p.z + Math.cos(p.yaw) * 6, { gain: 0.9 * soft, up: 1.5 }); }); } }
      const left = 1 - (1 - USED_TO) * (used / USED_S);
      if (s.now >= air) { air = Math.max(s.now - LOOK_S, air) + PIECE_S / 2; s.say('portal_air', CARRIES.portal, p.x, p.z, { gain: soft * left, up: 6 }); }
      if (s.now >= glass) { glass = s.now + (GLASS[0] + (GLASS[1] - GLASS[0]) * s.random()) / left; s.say('portal_glass', CARRIES.portal, p.x + (s.random() - 0.5) * 14, p.z, { gain: soft, up: 9 }); }
    },
  };
}
