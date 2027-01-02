import { contHeight } from '@frontier/shared';
import { FRONT_PLAN, benchSpot, forgeSpot } from '@frontier/shared/frontline';
import type { ClientState, FrontView } from '../../contracts.ts';
import { div, flagOf, placeOf, shownOf, styleOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { askedFor } from '../logic/workbench.ts';
import type { Part, Ui } from '../ui.ts';
import { isOurs } from './words.ts';

/**
 * Where one can make things, for whoever looks for it: a name over each bench that is read from across the camp, a sign of its own on both maps (parts/minimap.ts,
 * atlas/signs.ts), and a mark above it as long as one of my quests wants something made ("FAR more visible and intuitive", the owner, 2 January).
 */
export interface Bench { readonly x: number; readonly z: number; readonly name: string }
export const BENCH_ICON = iconClass('mn', 'craft'), BENCH_LINE = 'Craft weapons and armor here.';
let of: FrontView['nodes'] | null | undefined, built: readonly Bench[] = [];
/** Those that belong to a place: the smithy at the portal, and the workshop of whatever place of ours has one. */
function ofPlaces(f: FrontView | null): readonly Bench[] {
  if (of === (f?.nodes ?? null)) return built;
  of = f?.nodes ?? null; const out: Bench[] = [];
  for (const d of FRONT_PLAN.nodes) {
    const at = benchSpot(d), n = f?.nodes.get(d.id), shop = d.plots.find((p) => p.kind === 'workshop');
    if (at) out.push({ x: at.x, z: at.z, name: 'Crafting Bench' });
    if (shop && n && isOurs(n) && (n.plots.workshop ?? 0) >= 1) { const w = forgeSpot(shop); out.push({ x: w.x, z: w.z, name: 'Workshop' }); }
  }
  return built = out;
}
const SAME_M = 3;
/** All of them, those in people's own camps as well, as long as I see them. */
export function benchesNow(state: ClientState): readonly Bench[] {
  const out = [...ofPlaces(state.front)];
  for (const e of state.entities.values()) if (e.meta.station !== undefined && !out.some((b) => Math.hypot(b.x - e.x, b.z - e.z) < SAME_M)) out.push({ x: e.x, z: e.z, name: e.name });
  return out;
}

/** From so far off the name is there, and the mark as well; and it goes when one stands at it, for then the line with the key says it. */
const NEAR_M = 75, FAR_M = 95, UP_M = 3.1, LOOK_MS = 500, MOST = 3;
/** Px from the right edge that belong to the column of buttons and half of the sign: it stops there and does not go under them. */
const EDGE_PX = 160, OFF_PX = 60;
export function createBenchSigns(ui: Ui): Part {
  const { state } = ui.g, layer = div('benches', ui.layers.world), at = { x: 0, y: 0, depth: 0 };
  const signs = Array.from({ length: MOST }, () => { const el = div('bsign', layer), mark = div(`bsign__mark ${iconClass('mk', 'goal')}`, el), row = div('bsign__row', el); div(`bsign__art ${BENCH_ICON}`, row); const t = div('', row), name = textOf(div('bsign__name', t)); textOf(div('bsign__sub', t))('Weapons and armor'); el.hidden = true; return { el, mark, name, shown: shownOf(el), place: placeOf(el), alpha: styleOf(el, 'opacity'), wanted: flagOf(el, 'is-wanted'), near: flagOf(el, 'is-near') }; });
  let next = 0, near: (Bench & { y: number })[] = [], wanted = false;
  return {
    update(_dt, now) {
      const me = state.me, there = me && state.zone === 'continent';
      if (there && now >= next) {
        next = now + LOOK_MS; wanted = askedFor(state.tales.log, state.classId ?? 'warrior', state.inv) !== null;
        near = benchesNow(state).map((b) => ({ b, d: Math.hypot(b.x - me.x, b.z - me.z) })).filter((o) => o.d < FAR_M).sort((a, b) => a.d - b.d).slice(0, MOST).map(({ b }) => ({ ...b, y: contHeight(b.x, b.z) }));
      }
      for (const [i, s] of signs.entries()) {
        const b = there ? near[i] : undefined, d = b ? Math.hypot(b.x - me!.x, b.z - me!.z) : Infinity, on = b !== undefined && d < FAR_M && ui.g.project(b.x, b.y + UP_M, b.z, at) === true && at.x / ui.scale > -OFF_PX && at.x / ui.scale < ui.w + OFF_PX;
        s.shown(on); if (!on) continue;
        s.name(b.name); s.wanted(wanted); s.near(d < 14); s.alpha(d <= NEAR_M ? '1' : ((FAR_M - d) / (FAR_M - NEAR_M)).toFixed(2)); s.place(Math.min(at.x / ui.scale, ui.w - EDGE_PX), Math.max(64, at.y / ui.scale));
      }
    },
  };
}
