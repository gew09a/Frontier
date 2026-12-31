import { FRONT_PLAN } from '@frontier/shared/frontline';
import type { CreateModule, GameModule } from '../contracts.ts';

/**
 * The people round the portal (render/frontline/refuge/). Fetched only when somebody has been standing near them for a moment: everybody begins there, and nobody shall
 * wait one second longer at the door for people who are only there to be looked at.
 */
const NEAR_M = 170, AFTER_S = 2;
export const createRefugeLater: CreateModule = (ctx) => {
  let inner: GameModule | null = null, asked = false, gone = false, here = 0;
  return {
    update(dt, now) {
      if (inner) { inner.update(dt, now); return; } const me = ctx.state.me; if (asked || !me || ctx.state.zone !== 'continent' || Math.hypot(me.x - FRONT_PLAN.portal.x, me.z - FRONT_PLAN.portal.z) > NEAR_M || (here += dt) < AFTER_S) return;
      asked = true; void import('../render/frontline/refuge/index.ts').then((m) => { if (!gone) inner = m.createRefuge(ctx); }).catch((err: unknown) => { console.error('the people at the portal could not come', err); });
    },
    dispose() { gone = true; inner?.dispose(); },
  };
};
