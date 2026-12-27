import type { ClassId } from '@frontier/shared';
import { NO_CRAFTS, pointsFor, valeStations, type CraftState, type TradeId } from '@frontier/shared/crafts';
import type { Fake } from './fake.ts';
import { gearUp } from './gearScenes.ts';
import type { Scene } from './scenes.ts';
import { serveVale } from './valeServer.ts';

const q = new URLSearchParams(location.search);
const cls = (or: ClassId): ClassId => (q.get('class') as ClassId | null) ?? or;
const num = (k: string, or: number): number => Number(q.get(k) ?? or);
const STORES = { bloom: 34, lark_ash: 12, nettle: 21, thin_hide: 18, candle_iron: 9, ridge_fir: 3, heath_flax: 7, sound_hide: 11 };

/** In front of the anvil or the bench of Larkwell, knowing this much. */
function at_(f: Fake, trade: TradeId, crafts: CraftState, level: number): number {
  // Loom and workbench stand beyond Briarvale; for a picture the anvil's floor will do.
  const all = valeStations(), s = all.find((x) => x.trade === trade) ?? { ...all[0]!, name: trade === 'weaver' ? 'Loom' : 'Workbench' };
  f.player(cls(trade === 'smith' ? 'warrior' : 'ranger'), level); f.vale(s.x, s.z + 2, { coins: 1_260, goods: { ...STORES, bread: 4, potion: 2 } });
  gearUp(f, f.state.classId!, level, { empty: 3, bag: 9 });
  f.state.crafts = crafts;
  return f.person('object', 'station', s.name, 0, -2, { station: trade }).id;
}
const knows = (hand: number, ...now: TradeId[]): CraftState => ({ ...NO_CRAFTS, now, trades: Object.fromEntries(now.map((t) => [t, pointsFor(hand) + 4])), made: ['smith:sword/bloom', 'smith:head_mail/bloom', 'leatherworker:leather_hands/thin_hide'] });

export const CRAFT_SCENES: Record<string, Scene> = {
  /** ?trade=leatherworker&hand=7 */
  craft: { freeze: 1000, run(f, at) { const t = (q.get('trade') as TradeId | null) ?? 'smith', npc = at_(f, t, knows(num('hand', 6), t), num('level', 8)); at(150, () => f.bus.emit({ e: 'local:workshop', npc, trade: t })); } },
  craftnew: { freeze: 1000, run(f, at) { const t = (q.get('trade') as TradeId | null) ?? 'leatherworker', npc = at_(f, t, NO_CRAFTS, 4); at(150, () => f.bus.emit({ e: 'local:workshop', npc, trade: t })); } },
  /** The first order. */
  craftorder: { freeze: 1000, run(f, at) { const npc = at_(f, 'leatherworker', { ...NO_CRAFTS, now: ['leatherworker'], trades: { leatherworker: 0 } }, 4), s = serveVale(f); s.log([['gloves', 'active', 1]], ['pelts']); at(150, () => f.bus.emit({ e: 'local:workshop', npc, trade: 'leatherworker' })); } },
  stores: { freeze: 1000, run(f, at, open) { at_(f, 'smith', knows(6, 'smith', 'leatherworker'), 8); at(150, () => open('KeyK')); at(300, () => [...document.querySelectorAll<HTMLElement>('.craft__tabs .pick')].at(-1)?.click()); } },
  bagstores: { freeze: 1000, run(f, at, open) { at_(f, 'smith', knows(6, 'smith'), 8); at(150, () => open('KeyB')); } },
};
