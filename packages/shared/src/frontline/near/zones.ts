import type { RegionDef, RegionId } from '../../continent/api.ts';

/**
 * The four zones round the Saltmouth Coast and the one behind them: names and countries. With NEAR=1 one walks into them (lands.ts); without it they can only be looked at (preview: `&world=frontline&land=eastwood`). Each has a land file of its own, in assets/frontline/<zone>, on a grid
 * of its own; `at` in its land.json says where its nought lies on the map of the coast. Made by scripts/worldgen/nearzone.py. A leaf: imports nothing but types.
 */
export type NearId = 'eastwood' | 'moors' | 'westcape' | 'southcape' | 'forest';
export interface NearZone { readonly name: string; readonly countries: readonly RegionDef[] }
const c = (id: string, name: string, blurb: string): RegionDef => ({ id: id as RegionId, name, levels: [20, 30], blurb });
export const NEAR_ZONES: Readonly<Record<NearId, NearZone>> = {
  eastwood: { name: 'Eastwood Vale', countries: [c('f_eastwood', 'Eastwood Vale', 'A valley full of autumn wood, shut in by grey rock.'), c('f_eastrim', 'Eastwood Heights', 'Fir and larch wood below the walls of the valley.')] },
  moors: { name: 'Western Moors', countries: [c('f_moor', 'Western Moors', 'Open moor of heather and pale grass.'), c('f_moorhigh', 'The High Moor', 'Bare ground below the northern mountains.')] },
  westcape: { name: 'Western Cape', countries: [c('f_westcape', 'Western Cape', 'Sheep hills over a flat grey shore.'), c('f_westshore', 'The Tidal Shore', 'Wet sand between the hills and the sea.')] },
  southcape: { name: 'Southwest Cape', countries: [c('f_southcape', 'Southwest Cape', 'Short grass on white cliffs over deep water.')] },
  forest: { name: 'Giant Forest', countries: [c('f_forest', 'Giant Forest', 'Ancient forest. The trunks are as thick as castles, and the elves were here before the Vhar.'), c('f_highwood', 'The High Wood', 'A bench of old wood at the height of the crowns, below the Forest Pass.')] },
};
/** The one this process shows, if it shows one: `frontierLand` for a page (preview.html), NEAR_LAND for a script, its name for a helper of the page. Said before the first module runs, as with the world itself (which.ts). */
export const NEAR_SHOWN: NearId | null = ((): NearId | null => {
  const g = globalThis as { frontierLand?: unknown; process?: { env?: Readonly<Record<string, string | undefined>> }; name?: unknown };
  const told = g.frontierLand ?? g.process?.env?.NEAR_LAND ?? (typeof g.name === 'string' ? /\bnear=(\w+)/.exec(g.name)?.[1] : undefined);
  return typeof told === 'string' && Object.hasOwn(NEAR_ZONES, told) ? told as NearId : null;
})();
